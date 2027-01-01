import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getHmacShardKey,
  getRegistryShardKey,
  normalizeStatus,
  normalizeUsername,
  type DedupKind,
  type HmacShardMap,
  type PendingChangeRow,
  type RegistryShardEntry,
  type RegistryShardMap,
} from '../src/registry.ts';

export interface ShardBundle {
  rShards: Map<string, RegistryShardMap>;
  hShards: Map<string, HmacShardMap>;
}

/**
 * Applies pending_changes events (in ascending id order) onto static directory (`r/`)
 * and keyed HMAC dedup (`h/`) shards. Pure function so tests verify merge/delist invariants.
 */
export function mergePendingIntoShards(
  bundle: ShardBundle,
  changes: PendingChangeRow[],
): { lastId: number; appliedAdds: number; appliedDelists: number } {
  const ordered = [...changes].sort((a, b) => a.id - b.id);
  let lastId = 0;
  let appliedAdds = 0;
  let appliedDelists = 0;

  // One-time O(N) reverse index (username -> [{ key, hmacHex }]) so each add/delist is O(1)
  const userToHmacs = new Map<string, Array<{ key: string; hmacHex: string }>>();
  for (const [key, map] of bundle.hShards.entries()) {
    for (const [hmacHex, entry] of Object.entries(map)) {
      if (!entry?.u) continue;
      let list = userToHmacs.get(entry.u);
      if (!list) {
        list = [];
        userToHmacs.set(entry.u, list);
      }
      list.push({ key, hmacHex });
    }
  }

  const isObjEmpty = (obj: Record<string, unknown>) => {
    for (const _ in obj) return false;
    return true;
  };

  const removeHmacsForUsername = (targetUser: string) => {
    const refs = userToHmacs.get(targetUser);
    if (!refs) return;
    for (const { key, hmacHex } of refs) {
      const map = bundle.hShards.get(key);
      if (!map) continue;
      // Only delete if this username still owns the HMAC (safe against reassignment in the same batch)
      if (map[hmacHex]?.u === targetUser) {
        delete map[hmacHex];
        if (isObjEmpty(map)) bundle.hShards.delete(key);
      }
    }
    userToHmacs.delete(targetUser);
  };

  const setHmacEntry = (hmacHex: string, username: string, kind: DedupKind) => {
    const clean = String(hmacHex ?? '').toLowerCase().trim();
    if (!clean) return;
    const key = getHmacShardKey(clean);
    let map = bundle.hShards.get(key);
    if (!map) {
      map = {};
      bundle.hShards.set(key, map);
    }
    map[clean] = { u: username, k: kind };
    let list = userToHmacs.get(username);
    if (!list) {
      list = [];
      userToHmacs.set(username, list);
    }
    list.push({ key, hmacHex: clean });
  };

  for (const ch of ordered) {
    if (ch.id > lastId) lastId = ch.id;
    const username = normalizeUsername(ch.username);
    if (!username) continue;
    const rKey = getRegistryShardKey(username);

    if (ch.action === 'delist') {
      const rMap = bundle.rShards.get(rKey);
      if (rMap && Object.prototype.hasOwnProperty.call(rMap, username)) {
        delete rMap[username];
        if (Object.keys(rMap).length === 0) bundle.rShards.delete(rKey);
      }
      removeHmacsForUsername(username);
      appliedDelists += 1;
      continue;
    }

    const sheetId = String(ch.sheetId ?? '').trim();
    if (!sheetId) continue;

    // Remove any prior HMAC tokens owned by this username before writing new ones
    removeHmacsForUsername(username);

    let rMap = bundle.rShards.get(rKey);
    if (!rMap) {
      rMap = {};
      bundle.rShards.set(rKey, rMap);
    }
    const status = normalizeStatus(ch.status);
    const entry: RegistryShardEntry = status === 'active' ? { s: sheetId } : { s: sheetId, st: status };
    rMap[username] = entry;

    setHmacEntry(ch.ownerHmac, username, 'o');
    setHmacEntry(ch.licenseHmac, username, 'l');
    setHmacEntry(ch.pharmacistHmac, username, 'p');
    setHmacEntry(ch.phoneHmac, username, 'm');
    appliedAdds += 1;
  }

  return { lastId, appliedAdds, appliedDelists };
}

async function readShardDir<T>(dir: string): Promise<Map<string, T>> {
  const result = new Map<string, T>();
  let files: string[];
  try {
    files = await readdir(dir);
  } catch {
    return result;
  }
  for (const file of files) {
    if (!file.endsWith('.json') || file.startsWith('_')) continue;
    const raw = await readFile(path.join(dir, file), 'utf8');
    result.set(file.slice(0, -5), JSON.parse(raw) as T);
  }
  return result;
}

async function writeShardDir<T extends Record<string, unknown>>(dir: string, shards: Map<string, T>): Promise<number> {
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const keys = Array.from(shards.keys()).sort();
  let totalBytes = 0;
  for (const key of keys) {
    const json = JSON.stringify(shards.get(key));
    totalBytes += Buffer.byteLength(json, 'utf8');
    await writeFile(path.join(dir, `${key}.json`), json, 'utf8');
  }
  return totalBytes;
}

async function fetchPendingFromWorker(apiUrl: string, exportToken: string): Promise<{ lastId: number; changes: PendingChangeRow[] }> {
  const headers: Record<string, string> = exportToken ? { 'X-Export-Token': exportToken } : {};
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(`${apiUrl}/api/registry/pending`, { headers });
      if (!res.ok) throw new Error(`HTTP ${res.status} fetching pending_changes from Worker`);
      const data = (await res.json()) as { ok?: boolean; lastId?: number; changes?: PendingChangeRow[] };
      if (!data.ok || !Array.isArray(data.changes)) {
        throw new Error('Malformed /api/registry/pending payload');
      }
      return { lastId: Number(data.lastId ?? 0), changes: data.changes };
    } catch (err) {
      lastError = err;
      if (attempt < 3) await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  throw lastError;
}

async function main(): Promise<void> {
  const apiUrl = (process.env.VITE_WA_WEBHOOK_URL ?? process.env.REGISTRY_API_URL ?? '').trim().replace(/\/+$/, '');
  const exportToken = (process.env.EXPORT_TOKEN ?? '').trim();
  const dataRoot = path.resolve(process.env.REGISTRY_DATA_DIR ?? 'registry-data');
  const lastIdFile = (process.env.LAST_ID_FILE ?? '').trim();

  if (!apiUrl) {
    throw new Error('Missing VITE_WA_WEBHOOK_URL environment variable.');
  }
  if (!exportToken) {
    throw new Error('Missing EXPORT_TOKEN environment variable.');
  }

  const rDir = path.join(dataRoot, 'r');
  const hDir = path.join(dataRoot, 'h');

  const { lastId, changes } = await fetchPendingFromWorker(apiUrl, exportToken);
  if (changes.length === 0 || lastId <= 0) {
    console.log('No pending changes in D1 buffer; skipping shard update.');
    if (lastIdFile) await writeFile(lastIdFile, '0', 'utf8');
    return;
  }

  const bundle: ShardBundle = {
    rShards: await readShardDir<RegistryShardMap>(rDir),
    hShards: await readShardDir<HmacShardMap>(hDir),
  };

  const summary = mergePendingIntoShards(bundle, changes);
  const rBytes = await writeShardDir(rDir, bundle.rShards);
  const hBytes = await writeShardDir(hDir, bundle.hShards);

  let totalPharmacies = 0;
  for (const map of bundle.rShards.values()) totalPharmacies += Object.keys(map).length;

  await writeFile(
    path.join(rDir, '_meta.json'),
    JSON.stringify({
      generatedAt: new Date().toISOString(),
      count: totalPharmacies,
      rShards: bundle.rShards.size,
      hShards: bundle.hShards.size,
      rBytes,
      hBytes,
      lastSyncedId: summary.lastId,
    }),
    'utf8',
  );

  await writeFile(
    path.join(dataRoot, '_headers'),
    `/r/*\n  Access-Control-Allow-Origin: *\n  Cache-Control: public, max-age=60\n/h/*\n  Access-Control-Allow-Origin: *\n  Cache-Control: public, max-age=60\n`,
    'utf8',
  );

  if (lastIdFile) {
    await writeFile(lastIdFile, String(summary.lastId), 'utf8');
  }

  console.log(
    `Synced ${changes.length} pending event(s) (adds=${summary.appliedAdds}, delists=${summary.appliedDelists}, lastId=${summary.lastId}) -> ` +
      `${totalPharmacies} total pharmacies across ${bundle.rShards.size} r/ + ${bundle.hShards.size} h/ shards`,
  );
}

// Execute CLI only when invoked directly (allows importing mergePendingIntoShards in tests)
const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath && invokedPath === path.resolve(fileURLToPath(import.meta.url))) {
  main().catch((err) => {
    console.error('Registry sync failed:', err);
    process.exit(1);
  });
}
