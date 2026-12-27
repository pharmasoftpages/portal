import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {
  buildRegistryShards,
  getStatusPermissions,
  isValidUsername,
  resolveEntryFromShard,
  type PharmacyStatus,
  type RegistryEntry,
  type RegistryShardMap,
} from '../src/registry.ts';

const CLOUDFLARE_MAX_FILES = 20_000;
const CLOUDFLARE_MAX_FILE_BYTES = 25 * 1024 * 1024;
const STATUSES: PharmacyStatus[] = ['active', 'overdue', 'suspended', 'reset'];

// ---------------------------------------------------------------------------
// 1. Stress test: 100,000 pharmacies sharded to disk + lookup accuracy
// ---------------------------------------------------------------------------
async function stressTestShards(): Promise<void> {
  const TOTAL = 100_000;
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const entries: RegistryEntry[] = [];

  // Deterministic pseudo-random generator
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed;
  };

  // Add boundary cases first
  entries.push(
    { username: 'a-1', sheetId: '1S0ZJHUc-umuuL9_pPePpGDKLmaThr4zMnzO118--001', status: 'active' },
    { username: '000', sheetId: '1S0ZJHUc-umuuL9_pPePpGDKLmaThr4zMnzO118--002', status: 'overdue' },
    { username: 'z'.repeat(40), sheetId: '1S0ZJHUc-umuuL9_pPePpGDKLmaThr4zMnzO118--003', status: 'suspended' },
    { username: 'reset-pharma-99', sheetId: '1S0ZJHUc-umuuL9_pPePpGDKLmaThr4zMnzO118--004', status: 'reset' },
  );

  for (let i = entries.length; i < TOTAL; i++) {
    const c1 = alphabet[i % alphabet.length];
    const c2 = alphabet[Math.floor(i / alphabet.length) % alphabet.length];
    const suffix = i.toString(36);
    const username = `${c1}${c2}-pharmacy-${suffix}`;
    assert.equal(isValidUsername(username), true, `Generated invalid username: ${username}`);
    entries.push({
      username,
      sheetId: `1S0ZJHUc-umuuL9_pPePpGDKLmaThr4zMnzO${String(i).padStart(7, '0')}`,
      status: STATUSES[i % STATUSES.length],
    });
  }

  const t0 = performance.now();
  const shards = buildRegistryShards(entries);
  const shardKeys = Object.keys(shards);
  const tmpDir = path.join(os.tmpdir(), `upfsda-stress-${Date.now()}`);
  await mkdir(tmpDir, { recursive: true });

  let totalBytes = 0;
  let maxBytes = 0;
  try {
    for (const key of shardKeys) {
      const json = JSON.stringify(shards[key]);
      const bytes = Buffer.byteLength(json, 'utf8');
      totalBytes += bytes;
      if (bytes > maxBytes) maxBytes = bytes;
      await writeFile(path.join(tmpDir, `${key}.json`), json, 'utf8');
    }
    const buildMs = performance.now() - t0;

    // Enforce Cloudflare Workers Static Assets free plan hard limits
    assert.ok(
      shardKeys.length + 1 < CLOUDFLARE_MAX_FILES,
      `Shard count ${shardKeys.length} exceeds Cloudflare 20,000 file limit`,
    );
    assert.ok(
      maxBytes < CLOUDFLARE_MAX_FILE_BYTES,
      `Max shard size ${maxBytes} exceeds Cloudflare 25 MiB limit`,
    );

    // Verify boundary cases + 1,000 random lookups read back from disk
    const checkIndices = [0, 1, 2, 3];
    for (let k = 0; k < 1_000; k++) {
      checkIndices.push(rand() % entries.length);
    }

    const tLookup = performance.now();
    for (const idx of checkIndices) {
      const expected = entries[idx];
      const key = expected.username.slice(0, 2);
      const raw = await readFile(path.join(tmpDir, `${key}.json`), 'utf8');
      const parsed = JSON.parse(raw) as RegistryShardMap;
      const actual = resolveEntryFromShard(parsed, expected.username);
      assert.deepEqual(actual, expected, `Lookup mismatch for ${expected.username}`);
      const perms = getStatusPermissions(actual!.status);
      if (expected.status === 'active') assert.equal(perms.canSave, true);
      if (expected.status === 'overdue') assert.equal(perms.blurPhoto, true);
      if (expected.status === 'suspended') assert.equal(perms.publicVisible, false);
      if (expected.status === 'reset') assert.equal(perms.requiresReset, true);
    }
    const lookupMs = performance.now() - tLookup;

    console.log(
      `[STRESS 1/2] 100,000 pharmacies -> ${shardKeys.length} shards (limit 20,000) | ` +
        `total ${(totalBytes / (1024 * 1024)).toFixed(2)} MB | ` +
        `avg ${(totalBytes / shardKeys.length / 1024).toFixed(2)} KB | ` +
        `max ${(maxBytes / 1024).toFixed(2)} KB (limit 25,600 KB) | ` +
        `build ${buildMs.toFixed(0)}ms | 1,004 disk lookups ${lookupMs.toFixed(0)}ms`,
    );
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// 2. Stress test: Apps Script Code.gs event-driven debounce under 1,000 edits
// ---------------------------------------------------------------------------
async function stressTestAppsScriptDebounce(): Promise<void> {
  const code = await readFile(path.resolve('registry/Code.gs'), 'utf8');

  const propStore = new Map<string, string>([['GITHUB_TOKEN', 'ghp_test_token_123']]);
  let nextTriggerId = 1;
  const activeTriggers: Array<{ id: number; handler: string; kind: string; afterMs?: number }> = [];
  const githubDispatches: Array<{ url: string; payload: string }> = [];
  const deletedSheetIds: string[] = [];
  const sentEmails: Array<{ to: string; subject: string; body: string }> = [];
  let remainingEmailQuota = 100;
  const rows: string[][] = [['username', 'sheetId', 'createdAt', 'status', 'ownerHash', 'ownerEmail']];

  const mockSpreadsheet = {
    getName: () => 'Registry',
    setName: () => {},
    getLastRow: () => rows.length,
    getMaxRows: () => 1000,
    getDataRange: () => ({ getValues: () => rows.map((r) => r.slice()) }),
    appendRow: (r: string[]) => rows.push(r.map(String)),
    deleteRow: (rowIdx: number) => rows.splice(rowIdx - 1, 1),
    getRange: (row: number, col: number, numRows = 1, numCols = 1) => ({
      getValue: () => rows[row - 1]?.[col - 1] ?? '',
      setValue: (v: string) => {
        if (!rows[row - 1]) rows[row - 1] = ['', '', '', ''];
        rows[row - 1][col - 1] = String(v);
      },
      setValues: (vals: string[][]) => {
        for (let r = 0; r < numRows; r++) {
          if (!rows[row - 1 + r]) rows[row - 1 + r] = ['', '', '', ''];
          for (let c = 0; c < numCols; c++) {
            rows[row - 1 + r][col - 1 + c] = String(vals[r][c]);
          }
        }
      },
      getValues: () => rows.slice(row - 1, row - 1 + numRows).map((r) => r.slice(col - 1, col - 1 + numCols)),
      setDataValidation: () => {},
    }),
  };

  const sandbox = {
    console,
    Date,
    JSON,
    Math,
    String,
    Boolean,
    encodeURIComponent,
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k: string) => propStore.get(k) ?? null,
        setProperty: (k: string, v: string) => propStore.set(k, String(v)),
        deleteProperty: (k: string) => propStore.delete(k),
      }),
    },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => true,
        waitLock: () => {},
        releaseLock: () => {},
      }),
    },
    ScriptApp: {
      getProjectTriggers: () =>
        activeTriggers.map((t) => ({
          id: t.id,
          getHandlerFunction: () => t.handler,
        })),
      deleteTrigger: (t: { id: number }) => {
        const idx = activeTriggers.findIndex((x) => x.id === t.id);
        if (idx >= 0) activeTriggers.splice(idx, 1);
      },
      newTrigger: (handler: string) => ({
        forSpreadsheet: () => ({
          onEdit: () => ({
            create: () => activeTriggers.push({ id: nextTriggerId++, handler, kind: 'onEdit' }),
          }),
        }),
        timeBased: () => ({
          after: (ms: number) => ({
            create: () => activeTriggers.push({ id: nextTriggerId++, handler, kind: 'time', afterMs: ms }),
          }),
        }),
      }),
    },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({
        getSheetByName: () => mockSpreadsheet,
        getSheets: () => [mockSpreadsheet],
      }),
      newDataValidation: () => ({
        requireValueInList: () => ({
          setAllowInvalid: () => ({ build: () => ({}) }),
        }),
      }),
    },
    UrlFetchApp: {
      fetch: (url: string, opts?: { method?: string; headers?: Record<string, string>; payload?: string }) => {
        if (url.includes('openidconnect.googleapis.com/v1/userinfo')) {
          const auth = opts?.headers?.Authorization ?? '';
          if (auth === 'Bearer token-owner-a') {
            return {
              getResponseCode: () => 200,
              getContentText: () => JSON.stringify({ sub: 'google-sub-owner-a', email: 'owner-a@example.com' }),
            };
          }
          if (auth === 'Bearer token-owner-b') {
            return {
              getResponseCode: () => 200,
              getContentText: () => JSON.stringify({ sub: 'google-sub-owner-b', email: 'owner-b@example.com' }),
            };
          }
          return {
            getResponseCode: () => 200,
            getContentText: () => JSON.stringify({ sub: 'google-sub-default', email: '' }),
          };
        }
        if (url.includes('googleapis.com/drive/v3/files/')) {
          const targetId = decodeURIComponent(url.split('/files/')[1].split('?')[0]);
          if (opts?.method === 'delete') {
            deletedSheetIds.push(targetId);
            return { getResponseCode: () => 204, getContentText: () => '' };
          }
          const valid = url.includes('VALID_SHEET_ID_');
          return {
            getResponseCode: () => (valid ? 200 : 403),
            getContentText: () =>
              JSON.stringify({
                id: valid ? targetId : 'bad',
                name: 'UPFSDA_Pharmacy_Portal',
                trashed: false,
                capabilities: { canEdit: valid },
              }),
          };
        }
        if (url.includes('api.github.com/repos/') && url.endsWith('/dispatches')) {
          githubDispatches.push({ url, payload: opts?.payload ?? '' });
          return { getResponseCode: () => 204, getContentText: () => '' };
        }
        throw new Error(`Unexpected fetch URL in mock: ${url}`);
      },
    },
    MailApp: {
      getRemainingDailyQuota: () => remainingEmailQuota,
      sendEmail: (msg: { to: string; subject: string; body: string }) => {
        if (remainingEmailQuota <= 0) throw new Error('Quota exceeded');
        remainingEmailQuota -= 1;
        sentEmails.push(msg);
      },
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF_8' },
      computeDigest: (_alg: string, input: string) =>
        Array.from(crypto.createHash('sha256').update(input, 'utf8').digest(), (b) => (b > 127 ? b - 256 : b)),
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (txt: string) => ({
        setMimeType: () => txt,
      }),
    },
  };

  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);

  const fn = sandbox as unknown as {
    setupTriggers: () => void;
    doPost: (e: { postData: { contents: string } }) => string;
    onRegistryEdit: (e: {
      range: {
        getSheet: () => { getName: () => string; getRange: typeof mockSpreadsheet.getRange };
        getRow?: () => number;
        getLastRow: () => number;
        getNumRows?: () => number;
        getColumn: () => number;
      };
    }) => void;
    runRegistrySync: () => boolean;
  };

  // Install onEdit trigger and verify 0 idle triggers for sync
  fn.setupTriggers();
  assert.equal(activeTriggers.filter((t) => t.handler === 'onRegistryEdit').length, 1);
  assert.equal(activeTriggers.filter((t) => t.handler === 'runRegistrySync').length, 0);

  // Invalid/spoofed POSTs must NOT schedule syncs or dispatch builds
  for (let i = 0; i < 20; i++) {
    const out = JSON.parse(
      fn.doPost({
        postData: {
          contents: JSON.stringify({ username: `spoof-${i}`, sheetId: 'BAD_SHEET_ID_123456', accessToken: 'fake' }),
        },
      }),
    );
    assert.equal(out.ok, false);
  }
  assert.equal(activeTriggers.filter((t) => t.handler === 'runRegistrySync').length, 0);
  assert.equal(githubDispatches.length, 0);

  // Header row edit or col > 4 edit must NOT schedule syncs
  fn.onRegistryEdit({ range: { getSheet: () => mockSpreadsheet, getRow: () => 1, getLastRow: () => 1, getNumRows: () => 1, getColumn: () => 1 } });
  fn.onRegistryEdit({ range: { getSheet: () => mockSpreadsheet, getRow: () => 2, getLastRow: () => 2, getNumRows: () => 1, getColumn: () => 5 } });
  assert.equal(activeTriggers.filter((t) => t.handler === 'runRegistrySync').length, 0);

  // Burst 1: 500 valid registrations + 500 admin status edits in the same minute
  for (let i = 0; i < 500; i++) {
    const out = JSON.parse(
      fn.doPost({
        postData: {
          contents: JSON.stringify({
            username: `shop-${i}`,
            sheetId: `VALID_SHEET_ID_${String(i).padStart(5, '0')}`,
            accessToken: 'real-token',
          }),
        },
      }),
    );
    assert.equal(out.ok, true);
  }
  for (let i = 0; i < 500; i++) {
    fn.onRegistryEdit({
      range: { getSheet: () => mockSpreadsheet, getRow: () => i + 2, getLastRow: () => i + 2, getNumRows: () => 1, getColumn: () => 4 },
    });
  }

  // Must have created EXACTLY 1 one-shot sync trigger and 0 premature dispatches
  assert.equal(activeTriggers.filter((t) => t.handler === 'runRegistrySync').length, 1);
  assert.equal(activeTriggers.find((t) => t.handler === 'runRegistrySync')?.afterMs, 60_000);
  assert.equal(githubDispatches.length, 0);

  // Timer fires -> 1 dispatch, 0 leftover one-shot triggers
  const ok1 = fn.runRegistrySync();
  assert.equal(ok1, true);
  assert.equal(githubDispatches.length, 1);
  assert.equal(activeTriggers.filter((t) => t.handler === 'runRegistrySync').length, 0);

  // Burst 2: 500 more edits after first sync -> schedules cleanly again (1 trigger -> 1 dispatch)
  for (let i = 0; i < 500; i++) {
    fn.onRegistryEdit({
      range: { getSheet: () => mockSpreadsheet, getRow: () => 2, getLastRow: () => 2, getNumRows: () => 1, getColumn: () => 4 },
    });
  }
  assert.equal(activeTriggers.filter((t) => t.handler === 'runRegistrySync').length, 1);
  const ok2 = fn.runRegistrySync();
  assert.equal(ok2, true);
  assert.equal(githubDispatches.length, 2);
  assert.equal(activeTriggers.filter((t) => t.handler === 'runRegistrySync').length, 0);

  // Reclaim flow: owner A claims name -> admin marks overdue -> owner B cannot hijack -> owner A reclaims with new Sheet & preserves overdue
  const emailsBefore = sentEmails.length;
  const regA = JSON.parse(
    fn.doPost({
      postData: {
        contents: JSON.stringify({
          username: 'reclaim-meds',
          sheetId: 'VALID_SHEET_ID_OLD_A',
          accessToken: 'token-owner-a',
        }),
      },
    }),
  );
  assert.equal(regA.ok, true);
  assert.equal(sentEmails.length, emailsBefore + 1);
  assert.equal(sentEmails[sentEmails.length - 1].to, 'owner-a@example.com');
  const reclaimRow = rows.find((r) => r[0] === 'reclaim-meds')!;
  const reclaimRowIndex = rows.findIndex((r) => r[0] === 'reclaim-meds') + 1;
  assert.match(reclaimRow[4], /^[a-f0-9]{64}$/);
  assert.equal(reclaimRow[4].includes('google-sub'), false);
  assert.equal(reclaimRow[5], 'owner-a@example.com');
  // Admin sets status to overdue via edit trigger -> triggers status email
  reclaimRow[3] = 'overdue';
  fn.onRegistryEdit({
    range: {
      getSheet: () => mockSpreadsheet,
      getRow: () => reclaimRowIndex,
      getLastRow: () => reclaimRowIndex,
      getNumRows: () => 1,
      getColumn: () => 4,
    },
  });
  assert.equal(sentEmails.length, emailsBefore + 2);
  assert.match(sentEmails[sentEmails.length - 1].body, /OVERDUE/);
  assert.match(sentEmails[sentEmails.length - 1].body, /English:/);
  assert.match(sentEmails[sentEmails.length - 1].body, /हिन्दी:/);

  // Zero email quota must NOT break registration
  remainingEmailQuota = 0;
  const regNoQuota = JSON.parse(
    fn.doPost({
      postData: {
        contents: JSON.stringify({
          username: 'quota-meds',
          sheetId: 'VALID_SHEET_ID_QUOTA',
          accessToken: 'token-owner-a',
        }),
      },
    }),
  );
  assert.equal(regNoQuota.ok, true);
  assert.equal(sentEmails.length, emailsBefore + 2);
  remainingEmailQuota = 100;

  // Owner B tries to hijack -> MUST FAIL
  const hijackB = JSON.parse(
    fn.doPost({
      postData: {
        contents: JSON.stringify({
          username: 'reclaim-meds',
          sheetId: 'VALID_SHEET_ID_NEW_B',
          accessToken: 'token-owner-b',
        }),
      },
    }),
  );
  assert.equal(hijackB.ok, false);
  assert.equal(reclaimRow[1], 'VALID_SHEET_ID_OLD_A');

  // Owner A reclaims with new Sheet -> MUST SUCCEED and preserve admin status 'overdue'
  const reclaimA = JSON.parse(
    fn.doPost({
      postData: {
        contents: JSON.stringify({
          username: 'reclaim-meds',
          sheetId: 'VALID_SHEET_ID_NEW_A',
          accessToken: 'token-owner-a',
        }),
      },
    }),
  );
  assert.equal(reclaimA.ok, true);
  assert.equal(reclaimA.reclaimed, true);
  assert.equal(reclaimA.status, 'overdue');
  assert.equal(reclaimRow[1], 'VALID_SHEET_ID_NEW_A');
  assert.equal(reclaimRow[3], 'overdue');

  // Legacy row without ownerHash cannot be hijacked by owner B
  rows.push(['legacy-shop', 'VALID_SHEET_ID_LEGACY', '2026-12-01T00:00:00.000Z', 'active', '', '']);
  const hijackLegacy = JSON.parse(
    fn.doPost({
      postData: {
        contents: JSON.stringify({
          username: 'legacy-shop',
          sheetId: 'VALID_SHEET_ID_NEW_B',
          accessToken: 'token-owner-b',
        }),
      },
    }),
  );
  assert.equal(hijackLegacy.ok, false);

  // Delist flow: spoofed fails, suspended listing blocked, valid owner delists & frees username
  const spoofDelist = JSON.parse(
    fn.doPost({
      postData: {
        contents: JSON.stringify({ action: 'delist', sheetId: 'BAD_SHEET_ID_123456', accessToken: 'fake' }),
      },
    }),
  );
  assert.equal(spoofDelist.ok, false);

  reclaimRow[3] = 'suspended';
  const suspendedDelist = JSON.parse(
    fn.doPost({
      postData: {
        contents: JSON.stringify({ action: 'delist', sheetId: 'VALID_SHEET_ID_NEW_A', accessToken: 'token-owner-a' }),
      },
    }),
  );
  assert.equal(suspendedDelist.ok, false);
  assert.ok(rows.some((r) => r[0] === 'reclaim-meds'));

  reclaimRow[3] = 'active';
  const delistEmailsBefore = sentEmails.length;
  const okDelist = JSON.parse(
    fn.doPost({
      postData: {
        contents: JSON.stringify({ action: 'delist', sheetId: 'VALID_SHEET_ID_NEW_A', accessToken: 'token-owner-a' }),
      },
    }),
  );
  assert.equal(okDelist.ok, true);
  assert.equal(okDelist.delisted, true);
  assert.equal(okDelist.status, 'delisted');
  assert.equal(okDelist.sheetDeleted, true);
  assert.equal(okDelist.username, 'reclaim-meds');
  assert.ok(deletedSheetIds.includes('VALID_SHEET_ID_NEW_A'));
  const delistedRow = rows.find((r) => r[0] === 'reclaim-meds');
  assert.ok(delistedRow, 'Registry row must be retained with status=delisted');
  assert.equal(delistedRow[1], '', 'Delisted row sheetId must be cleared');
  assert.equal(delistedRow[3], 'delisted', 'Delisted row status must be delisted');
  assert.match(delistedRow[4], /^[a-f0-9]{64}$/, 'ownerHash must remain for audit/reclaim');
  assert.equal(sentEmails.length, delistEmailsBefore + 1);
  assert.match(sentEmails[sentEmails.length - 1].body, /English:/);
  assert.match(sentEmails[sentEmails.length - 1].body, /हिन्दी:/);
  assert.equal(sentEmails[sentEmails.length - 1].body.includes('remains safely in your Drive'), false);

  // Other owner still cannot hijack delisted username; original owner can reclaim and become active again
  const hijackDelisted = JSON.parse(
    fn.doPost({
      postData: {
        contents: JSON.stringify({
          username: 'reclaim-meds',
          sheetId: 'VALID_SHEET_ID_HIJACK',
          accessToken: 'token-owner-b',
        }),
      },
    }),
  );
  assert.equal(hijackDelisted.ok, false);

  const reclaimAfterDelist = JSON.parse(
    fn.doPost({
      postData: {
        contents: JSON.stringify({
          username: 'reclaim-meds',
          sheetId: 'VALID_SHEET_ID_REBORN_A',
          accessToken: 'token-owner-a',
        }),
      },
    }),
  );
  assert.equal(reclaimAfterDelist.ok, true);
  assert.equal(reclaimAfterDelist.reclaimed, true);
  assert.equal(reclaimAfterDelist.status, 'active');
  assert.equal(delistedRow[1], 'VALID_SHEET_ID_REBORN_A');
  assert.equal(delistedRow[3], 'active');

  console.log(
    `[STRESS 2/2] Apps Script debounce, reclaim & delist: 20 spoofed POSTs -> 0 triggers | ` +
      `1,000 valid edits -> 1 trigger -> 1 dispatch | ` +
      `500 follow-up edits -> 1 trigger -> 1 dispatch | ` +
      `ownerHash anti-hijack + reclaim + delist (suspended blocked) PASS`,
  );
}

await stressTestShards();
await stressTestAppsScriptDebounce();
console.log('ALL STRESS TESTS PASSED');
