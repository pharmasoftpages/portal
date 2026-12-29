import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  buildRegistryShards,
  parseRegistryEntriesFromGviz,
  REGISTRY_TAB,
  type RegistryEntry,
} from '../src/registry.ts';
import { stripGvizJsonp } from '../src/utils.ts';

const registryApiUrl = (process.env.VITE_WA_WEBHOOK_URL ?? process.env.REGISTRY_API_URL ?? '').trim().replace(/\/+$/, '');
const exportToken = (process.env.EXPORT_TOKEN ?? '').trim();
const registrySheetId = (process.env.VITE_REGISTRY_SHEET_ID ?? process.env.REGISTRY_SHEET_ID ?? '').trim();
const outDir = path.resolve(process.env.REGISTRY_OUT_DIR ?? 'dist/r');
const maxAttempts = 3;

async function fetchEntriesFromWorker(): Promise<RegistryEntry[]> {
  let lastError: unknown;
  const headers: Record<string, string> = exportToken ? { 'X-Export-Token': exportToken } : {};
  for (let i = 1; i <= maxAttempts; i++) {
    try {
      const res = await fetch(`${registryApiUrl}/api/registry/export`, { headers });
      if (!res.ok) throw new Error(`HTTP ${res.status} fetching registry export from Worker`);
      const data = (await res.json()) as { ok?: boolean; entries?: RegistryEntry[] };
      if (!data.ok || !Array.isArray(data.entries)) {
        throw new Error('Malformed registry export payload from Worker');
      }
      return data.entries;
    } catch (err) {
      lastError = err;
      if (i < maxAttempts) await new Promise((r) => setTimeout(r, 1500 * i));
    }
  }
  throw lastError;
}

async function fetchWithRetry(url: string, attempts = maxAttempts): Promise<string> {
  let lastError: unknown;
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} fetching registry`);
      const text = await res.text();
      stripGvizJsonp(text);
      return text;
    } catch (err) {
      lastError = err;
      if (i < attempts) await new Promise((r) => setTimeout(r, 1500 * i));
    }
  }
  throw lastError;
}

async function main(): Promise<void> {
  let entries: RegistryEntry[];
  let source: string;

  if (registryApiUrl) {
    entries = await fetchEntriesFromWorker();
    source = 'D1 Worker';
  } else if (registrySheetId) {
    const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(registrySheetId)}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(REGISTRY_TAB)}`;
    const raw = await fetchWithRetry(url);
    entries = parseRegistryEntriesFromGviz(stripGvizJsonp(raw));
    source = 'Google Sheet gviz';
  } else {
    throw new Error('Missing VITE_WA_WEBHOOK_URL (or VITE_REGISTRY_SHEET_ID) environment variable.');
  }

  const shards = buildRegistryShards(entries);

  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });

  const shardKeys = Object.keys(shards).sort();
  let totalBytes = 0;
  let maxShardBytes = 0;

  for (const key of shardKeys) {
    const json = JSON.stringify(shards[key]);
    const bytes = Buffer.byteLength(json, 'utf8');
    totalBytes += bytes;
    if (bytes > maxShardBytes) maxShardBytes = bytes;
    await writeFile(path.join(outDir, `${key}.json`), json, 'utf8');
  }

  const meta = {
    generatedAt: new Date().toISOString(),
    source,
    count: entries.length,
    shards: shardKeys.length,
    totalBytes,
    maxShardBytes,
  };
  await writeFile(path.join(outDir, '_meta.json'), JSON.stringify(meta), 'utf8');

  console.log(
    `Exported ${entries.length} pharmacies from ${source} across ${shardKeys.length} shards ` +
      `(total ${(totalBytes / 1024).toFixed(2)} KB, max ${(maxShardBytes / 1024).toFixed(2)} KB) -> ${outDir}`,
  );
}

main().catch((err) => {
  console.error('Registry export failed:', err);
  process.exit(1);
});
