import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import vm from 'node:vm';
import {
  getHmacShardKey,
  getRegistryShardKey,
  type HmacShardMap,
  type PendingChangeRow,
  type RegistryShardMap,
} from '../src/registry.ts';
import { mergePendingIntoShards, type ShardBundle } from '../scripts/sync-registry.ts';
import {
  generateStatelessCode,
  handleScheduledSync,
  handleWebhookRequest,
  type D1DatabaseLike,
  type WebhookEnv,
} from '../worker/whatsapp-webhook.ts';

function makeSqliteD1(db: DatabaseSync): D1DatabaseLike {
  return {
    prepare(query: string) {
      let args: unknown[] = [];
      const stmt = {
        bind(...values: unknown[]) {
          args = values;
          return stmt;
        },
        async first<T = Record<string, unknown>>() {
          const row = db.prepare(query).get(...(args as any[])) as T | undefined;
          return row ?? null;
        },
        async all<T = Record<string, unknown>>() {
          const results = db.prepare(query).all(...(args as any[])) as T[];
          return { results };
        },
        async run() {
          db.prepare(query).run(...(args as any[]));
          return { success: true };
        },
      };
      return stmt;
    },
  };
}

function sha256Hex(raw: string): string {
  return crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
}

async function runTests() {
  const db = new DatabaseSync(':memory:');
  const schema = await readFile(new URL('../worker/schema.sql', import.meta.url), 'utf8');
  db.exec(schema);

  const cdnBase = 'https://registry-cdn.test';
  const tempWebhookUrl = 'https://script.google.com/temp-mock';
  const bundle: ShardBundle = {
    rShards: new Map<string, RegistryShardMap>(),
    hShards: new Map<string, HmacShardMap>(),
  };
  const tempEvents: Array<Record<string, unknown>> = [];
  const githubDispatches: Array<{ url: string; body: string }> = [];

  const env: WebhookEnv = {
    VERIFY_DB: makeSqliteD1(db),
    META_VERIFY_TOKEN: 'meta-token',
    WA_BUSINESS_NUMBER: '916307184510',
    HMAC_SECRET: 'test-hmac-secret-12345',
    EXPORT_TOKEN: 'test-export-secret',
    ALLOWED_ORIGIN: 'https://pharmasoft.pages.dev',
    REGISTRY_CDN_URL: cdnBase,
    TEMP_SHEET_WEBHOOK_URL: tempWebhookUrl,
    TEMP_SHEET_SECRET: 'temp-secret-xyz',
    GITHUB_TOKEN: 'gh-tok-test',
    GITHUB_REPO: 'pharmasoftpages/portal',
    GITHUB_SYNC_WORKFLOW: 'sync-registry.yml',
  };

  const tokenMap: Record<string, { sub: string; email: string; sheets: string[] }> = {
    'tok-alice': { sub: 'alice-sub', email: 'alice@example.com', sheets: ['sheet_alice_12345678901234'] },
    'tok-bob': { sub: 'bob-sub', email: 'bob@example.com', sheets: ['sheet_bob_1234567890123456'] },
    'tok-alice-2': { sub: 'alice-sub', email: 'alice@example.com', sheets: ['sheet_alice2_1234567890123'] },
    'tok-carol': { sub: 'carol-sub', email: 'carol@example.com', sheets: ['sheet_carol_12345678901234'] },
    'tok-dave': { sub: 'dave-sub', email: 'dave@example.com', sheets: ['sheet_dave_123456789012345'] },
  };

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const auth = (init?.headers as Record<string, string> | undefined)?.Authorization ?? '';
    const tok = auth.replace(/^Bearer\s+/i, '').trim();
    const user = tokenMap[tok];

    if (url.startsWith(`${cdnBase}/r/`)) {
      const key = decodeURIComponent(url.slice(`${cdnBase}/r/`.length, -5));
      const shard = bundle.rShards.get(key);
      if (!shard) return new Response('Not found', { status: 404 });
      return new Response(JSON.stringify(shard), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (url.startsWith(`${cdnBase}/h/`)) {
      const key = decodeURIComponent(url.slice(`${cdnBase}/h/`.length, -5));
      const shard = bundle.hShards.get(key);
      if (!shard) return new Response('Not found', { status: 404 });
      return new Response(JSON.stringify(shard), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (url === tempWebhookUrl) {
      tempEvents.push(JSON.parse(String(init?.body ?? '{}')));
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (url.includes('api.github.com/repos/') && url.endsWith('/dispatches')) {
      githubDispatches.push({ url, body: String(init?.body ?? '') });
      return new Response(null, { status: 204 });
    }
    if (url.includes('openidconnect.googleapis.com/v1/userinfo')) {
      if (!user) return new Response('Unauthorized', { status: 401 });
      return new Response(JSON.stringify({ sub: user.sub, email: user.email }), { status: 200 });
    }
    if (url.includes('www.googleapis.com/drive/v3/files/')) {
      const m = url.match(/\/files\/([^?]+)/);
      const id = m ? decodeURIComponent(m[1]) : '';
      if (init?.method === 'DELETE') {
        return new Response(null, { status: user?.sheets.includes(id) ? 204 : 403 });
      }
      if (!user || !user.sheets.includes(id)) return new Response('Forbidden', { status: 403 });
      return new Response(JSON.stringify({ id, trashed: false, capabilities: { canEdit: true } }), { status: 200 });
    }
    return new Response(`Unexpected URL: ${url}`, { status: 500 });
  };

  const call = (reqPath: string, init: RequestInit = {}, nowMs = 1_800_000_000_000) =>
    handleWebhookRequest(
      new Request(`https://worker.test${reqPath}`, init),
      env,
      nowMs,
      async () => true,
      { fetchFn: mockFetch },
    );

  const now = 1_800_000_000_000;

  // 1. Hourly cron on empty buffer does NOT dispatch GitHub Actions, and cleans expired OTPs
  db.prepare('INSERT INTO verified_codes (code, verified_at, expires_at) VALUES (?, ?, ?)').run('VERIFY-OLD-0000000000', now - 99999, now - 10);
  db.prepare('INSERT INTO telegram_pending (chat_id, code, expires_at) VALUES (?, ?, ?)').run('999', 'VERIFY-OLD-0000000000', now - 10);
  {
    const sched = await handleScheduledSync(env, now, mockFetch);
    assert.deepEqual(sched, { dispatched: false, pendingCount: 0 });
    assert.equal(githubDispatches.length, 0, 'Empty buffer must never trigger GitHub Actions');
    assert.equal((db.prepare('SELECT COUNT(*) as c FROM verified_codes').get() as any).c, 0);
    assert.equal((db.prepare('SELECT COUNT(*) as c FROM telegram_pending').get() as any).c, 0);
  }

  // 2. Unauthenticated /api/registry/me -> 401
  assert.equal((await call('/api/registry/me')).status, 401);

  // 3. WhatsApp webhook verifies Alice's code and stores KEYED HMAC (not raw SHA-256)
  const aliceCode = await generateStatelessCode(env.HMAC_SECRET, '919876543210', now);
  {
    const res = await call(
      '/webhook',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entry: [{ changes: [{ value: { messages: [{ id: 'm1', from: '919876543210', type: 'text', text: { body: aliceCode.code } }] } }] }],
        }),
      },
      now + 1000,
    );
    assert.equal(res.status, 200);
    const row = db.prepare('SELECT phone_hash FROM verified_codes WHERE code = ?').get(aliceCode.code) as any;
    assert.match(row?.phone_hash ?? '', /^[a-f0-9]{64}$/);
    assert.notEqual(row.phone_hash, sha256Hex('919876543210'), 'Phone digest must be keyed HMAC, never raw SHA-256');
  }

  // 4. Spoofed verifyCode is rejected (403)
  const fakeCode = await generateStatelessCode(env.HMAC_SECRET, '919111111111', now);
  {
    const res = await call('/api/registry/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'spoof-shop',
        sheetId: 'sheet_alice_12345678901234',
        accessToken: 'tok-alice',
        licenseHash: 'lic_a',
        pharmacistRegHash: 'ph_a',
        verifyCode: fakeCode.code,
      }),
    });
    assert.equal(res.status, 403);
  }

  // 5. Alice registers -> written to pending_changes + TempIndex sheet; NO immediate GitHub dispatch
  {
    const res = await call('/api/registry/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'alice-medical',
        sheetId: 'sheet_alice_12345678901234',
        accessToken: 'tok-alice',
        licenseHash: 'lic_alice',
        pharmacistRegHash: 'ph_alice',
        phoneHash: 'should_be_overridden',
        verifyCode: aliceCode.code,
      }),
    });
    assert.equal(res.status, 200);
    assert.equal(((await res.json()) as any).username, 'alice-medical');
    assert.equal(githubDispatches.length, 0, 'Registration must buffer instead of triggering immediate build');
    assert.equal(tempEvents.length, 1);
    assert.equal(tempEvents[0].action, 'temp_append');
    assert.equal(tempEvents[0].username, 'alice-medical');
    assert.equal(tempEvents[0].secret, 'temp-secret-xyz');
  }

  // 6. /api/registry/me finds Alice inside pending_changes
  {
    const res = await call('/api/registry/me?sheetId=sheet_alice_12345678901234', {
      headers: { Authorization: 'Bearer tok-alice' },
    });
    assert.equal(res.status, 200);
    assert.equal(((await res.json()) as any).entry?.username, 'alice-medical');
  }

  // 7. Collisions against pending_changes (slug, same owner, 1/2/3 fields)
  {
    const slugDup = await call('/api/registry/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'alice-medical',
        sheetId: 'sheet_bob_1234567890123456',
        accessToken: 'tok-bob',
        licenseHash: 'lic_bob',
        pharmacistRegHash: 'ph_bob',
        phoneHash: 'phone_bob',
      }),
    });
    assert.equal(slugDup.status, 409);

    const ownerDup = await call('/api/registry/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'alice-second',
        sheetId: 'sheet_alice2_1234567890123',
        accessToken: 'tok-alice-2',
        licenseHash: 'lic_alice2',
        pharmacistRegHash: 'ph_alice2',
        phoneHash: 'phone_alice2',
      }),
    });
    assert.equal(ownerDup.status, 409);
    assert.match(((await ownerDup.json()) as any).error, /already has an active pharmacy listing \(alice-medical\)/);

    const threeDup = await call('/api/registry/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'bob-medical',
        sheetId: 'sheet_bob_1234567890123456',
        accessToken: 'tok-bob',
        licenseHash: 'lic_alice',
        pharmacistRegHash: 'ph_alice',
        verifyCode: aliceCode.code,
      }),
    });
    assert.equal(threeDup.status, 409);
    assert.deepEqual(((await threeDup.json()) as any).collisionFields, [
      'drug license number',
      'pharmacist registration number',
      'verified mobile number',
    ]);
  }

  // 8. Hourly cron NOW dispatches sync-registry.yml (buffer non-empty)
  {
    const sched = await handleScheduledSync(env, now + 3_600_000, mockFetch);
    assert.deepEqual(sched, { dispatched: true, pendingCount: 1 });
    assert.equal(githubDispatches.length, 1);
    assert.ok(githubDispatches[0].url.includes('sync-registry.yml'));
  }

  // 9. GET /api/registry/pending requires EXPORT_TOKEN and never includes ownerEmail
  assert.equal((await call('/api/registry/pending')).status, 403);
  const pendRes = await call('/api/registry/pending', { headers: { 'X-Export-Token': 'test-export-secret' } });
  assert.equal(pendRes.status, 200);
  const pendBody = (await pendRes.json()) as { lastId: number; changes: PendingChangeRow[] };
  assert.equal(pendBody.changes.length, 1);
  assert.equal((pendBody.changes[0] as any).ownerEmail, undefined);
  assert.equal((pendBody.changes[0] as any).owner_email, undefined);
  const aliceLastId = pendBody.lastId;

  // 10. Simulate Carol signing up MID-DEPLOY (id > aliceLastId), then merge + ACK Alice only
  {
    const carolRes = await call('/api/registry/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'carol-pharma',
        sheetId: 'sheet_carol_12345678901234',
        accessToken: 'tok-carol',
        licenseHash: 'lic_carol',
        pharmacistRegHash: 'ph_carol',
        phoneHash: 'phone_carol',
      }),
    });
    assert.equal(carolRes.status, 200);
  }

  const merge1 = mergePendingIntoShards(bundle, pendBody.changes);
  assert.equal(merge1.lastId, aliceLastId);
  assert.equal(merge1.appliedAdds, 1);
  assert.ok(bundle.rShards.get(getRegistryShardKey('alice-medical'))?.['alice-medical']);
  assert.ok(bundle.hShards.get(getHmacShardKey(pendBody.changes[0].ownerHmac))?.[pendBody.changes[0].ownerHmac]);

  // ACK Alice's lastId -> deletes Alice only, sends temp_clear, PRESERVES Carol!
  assert.equal((await call('/api/registry/ack', { method: 'POST', body: JSON.stringify({ lastId: aliceLastId }) })).status, 403);
  const ackRes = await call('/api/registry/ack', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Export-Token': 'test-export-secret' },
    body: JSON.stringify({ lastId: aliceLastId }),
  });
  assert.equal(ackRes.status, 200);
  const remaining = db.prepare('SELECT username FROM pending_changes ORDER BY id ASC').all() as Array<{ username: string }>;
  assert.deepEqual(remaining.map((r) => r.username), ['carol-pharma']);
  assert.equal(tempEvents[tempEvents.length - 1].action, 'temp_clear');
  assert.equal(tempEvents[tempEvents.length - 1].maxChangeId, aliceLastId);

  // 11. After Alice is flushed out of D1, /api/registry/me and collisions STILL work from static shards!
  {
    const meRes = await call('/api/registry/me?sheetId=sheet_alice_12345678901234', {
      headers: { Authorization: 'Bearer tok-alice' },
    });
    assert.equal(meRes.status, 200);
    assert.equal(((await meRes.json()) as any).entry?.username, 'alice-medical');

    const dupFromStatic = await call('/api/registry/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'bob-medical',
        sheetId: 'sheet_bob_1234567890123456',
        accessToken: 'tok-bob',
        licenseHash: 'lic_alice',
        pharmacistRegHash: 'ph_alice',
        verifyCode: aliceCode.code,
      }),
    });
    assert.equal(dupFromStatic.status, 409);
    assert.deepEqual(((await dupFromStatic.json()) as any).collisionFields, [
      'drug license number',
      'pharmacist registration number',
      'verified mobile number',
    ]);
  }

  // 12. Delist Alice (resolved from static shards) -> sync removes r/ + ALL h/ entries -> Bob reclaims slug
  {
    const delRes = await call('/api/registry/delist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheetId: 'sheet_alice_12345678901234', accessToken: 'tok-alice' }),
    });
    assert.equal(delRes.status, 200);
    const pend2 = (await (
      await call('/api/registry/pending', { headers: { 'X-Export-Token': 'test-export-secret' } })
    ).json()) as { lastId: number; changes: PendingChangeRow[] };
    const merge2 = mergePendingIntoShards(bundle, pend2.changes);
    assert.equal(merge2.appliedDelists, 1);
    assert.equal(bundle.rShards.get(getRegistryShardKey('alice-medical'))?.['alice-medical'], undefined);
    // Ensure zero orphaned HMAC entries for alice-medical remain in any h/ shard
    for (const hMap of bundle.hShards.values()) {
      for (const entry of Object.values(hMap)) {
        assert.notEqual(entry.u, 'alice-medical');
      }
    }
    await call('/api/registry/ack', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Export-Token': 'test-export-secret' },
      body: JSON.stringify({ lastId: pend2.lastId }),
    });
    assert.equal((db.prepare('SELECT COUNT(*) as c FROM pending_changes').get() as any).c, 0);

    const bobClaim = await call('/api/registry/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'alice-medical',
        sheetId: 'sheet_bob_1234567890123456',
        accessToken: 'tok-bob',
        licenseHash: 'lic_alice',
        pharmacistRegHash: 'ph_alice',
        phoneHash: 'phone_bob_new',
      }),
    });
    assert.equal(bobClaim.status, 200);
  }

  // 13. Dispute inserts with keyed license_hmac (not raw)
  {
    const dispRes = await call('/api/registry/dispute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reason: 'Using my license',
        username: 'alice-medical',
        licenseNumber: 'UP-LKO-1234',
        reporterContact: 'bob@example.com',
        note: 'Test dispute',
      }),
    });
    assert.equal(dispRes.status, 200);
    const dispRow = db.prepare("SELECT license_hmac FROM disputes WHERE type = 'user_report' LIMIT 1").get() as any;
    assert.match(dispRow.license_hmac, /^[a-f0-9]{64}$/);
    assert.notEqual(dispRow.license_hmac, sha256Hex('UP-LKO-1234'));
  }

  // 13b. Static CDN 5xx fails closed (503) instead of bypassing dedup
  {
    const errRes = await handleWebhookRequest(
      new Request('https://worker.test/api/registry/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'outage-shop',
          sheetId: 'sheet_bob_1234567890123456',
          accessToken: 'tok-bob',
          licenseHash: 'lic_x',
          pharmacistRegHash: 'ph_x',
          phoneHash: 'phone_x',
        }),
      }),
      env,
      now,
      async () => true,
      {
        fetchFn: async (input, init) => {
          const u = String(input);
          if (u.startsWith(`${cdnBase}/r/`)) return new Response('Down', { status: 503 });
          return mockFetch(input, init);
        },
      },
    );
    assert.equal(errRes.status, 503, 'Static CDN 5xx must fail closed with 503');
  }

  // 13c. Dispute license_hmac matches registration license_hmac (normalized SHA-256 -> HMAC)
  {
    const { hashComplianceId } = await import('../src/compliance.ts');
    const regLicHash = await hashComplianceId('UP-LKO-9999');
    const daveReg = await call('/api/registry/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'norm-check-shop',
        sheetId: 'sheet_dave_123456789012345',
        accessToken: 'tok-dave',
        licenseHash: regLicHash,
        pharmacistRegHash: 'ph_norm',
        phoneHash: 'phone_norm',
      }),
    });
    assert.equal(daveReg.status, 200);
    const regRow = db.prepare("SELECT license_hmac FROM pending_changes WHERE username = 'norm-check-shop' LIMIT 1").get() as any;
    await call('/api/registry/dispute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reason: 'Normalized match test',
        username: 'norm-check-shop',
        licenseNumber: ' up-lko / 9999 ',
        reporterContact: 'x@example.com',
      }),
    });
    const dRow = db.prepare("SELECT license_hmac FROM disputes WHERE reason = 'Normalized match test' LIMIT 1").get() as any;
    assert.equal(dRow.license_hmac, regRow.license_hmac, 'Dispute license_hmac must match register license_hmac');
  }

  // 13d. Reassignment safety in mergePendingIntoShards: oldUser delisted after newUser claims same HMAC keeps newUser intact
  {
    const reassignBundle: ShardBundle = { rShards: new Map(), hShards: new Map() };
    const sharedHmac = 'aa'.repeat(32);
    mergePendingIntoShards(reassignBundle, [
      { id: 1, action: 'add', username: 'old-u', sheetId: 'S1', status: 'active', ownerHmac: sharedHmac, licenseHmac: '', pharmacistHmac: '', phoneHmac: '', createdAt: '' },
      { id: 2, action: 'add', username: 'new-u', sheetId: 'S2', status: 'active', ownerHmac: sharedHmac, licenseHmac: '', pharmacistHmac: '', phoneHmac: '', createdAt: '' },
      { id: 3, action: 'delist', username: 'old-u', sheetId: '', status: 'delisted', ownerHmac: '', licenseHmac: '', pharmacistHmac: '', phoneHmac: '', createdAt: '' },
    ]);
    assert.equal(reassignBundle.hShards.get('aa')?.[sharedHmac]?.u, 'new-u');
  }

  // 13e. Re-registering already-static sheetId under a different slug returns existing username (idempotent)
  {
    const bobReclaimBundle = bundle;
    const pendBob = (await (
      await call('/api/registry/pending', { headers: { 'X-Export-Token': 'test-export-secret' } })
    ).json()) as { lastId: number; changes: PendingChangeRow[] };
    mergePendingIntoShards(bobReclaimBundle, pendBob.changes);
    await call('/api/registry/ack', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Export-Token': 'test-export-secret' },
      body: JSON.stringify({ lastId: pendBob.lastId }),
    });
    const idemRes = await call('/api/registry/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'bob-different-slug',
        sheetId: 'sheet_bob_1234567890123456',
        accessToken: 'tok-bob',
        licenseHash: 'lic_x',
        pharmacistRegHash: 'ph_x',
        phoneHash: 'phone_x',
      }),
    });
    assert.equal(idemRes.status, 200);
    assert.equal(((await idemRes.json()) as any).username, 'alice-medical');
  }

  // 14. Verify TempIndex handlers in registry/Code.gs (auth + append + batch clear preserving newer rows)
  {
    const sheets = new Map<string, any[][]>();
    const makeSheet = (name: string) => {
      if (!sheets.has(name)) sheets.set(name, []);
      const rows = () => sheets.get(name)!;
      return {
        getName: () => name,
        getLastRow: () => rows().length,
        appendRow: (r: any[]) => rows().push([...r]),
        clearContents: () => {
          sheets.set(name, []);
        },
        getDataRange: () => ({
          getValues: () => rows().map((r) => [...r]),
        }),
        getRange: (r: number, c: number, nr = 1, nc = 1) => ({
          getValue: () => rows()[r - 1]?.[c - 1] ?? '',
          setValue: (v: any) => {
            if (!rows()[r - 1]) rows()[r - 1] = [];
            rows()[r - 1][c - 1] = v;
          },
          setValues: (vals: any[][]) => {
            for (let i = 0; i < nr; i++) {
              if (!rows()[r - 1 + i]) rows()[r - 1 + i] = [];
              for (let j = 0; j < nc; j++) rows()[r - 1 + i][c - 1 + j] = vals[i][j];
            }
          },
        }),
      };
    };
    const sandbox: any = {
      SpreadsheetApp: {
        getActiveSpreadsheet: () => ({
          getSheetByName: (n: string) => (sheets.has(n) ? makeSheet(n) : null),
          insertSheet: (n: string) => makeSheet(n),
          getSheets: () => [makeSheet('Registry')],
        }),
      },
      PropertiesService: {
        getScriptProperties: () => ({
          getProperty: (k: string) => (k === 'TEMP_SHEET_SECRET' ? 'temp-secret-xyz' : ''),
          setProperty: () => {},
          deleteProperty: () => {},
        }),
      },
      LockService: {
        getScriptLock: () => ({ tryLock: () => true, waitLock: () => {}, releaseLock: () => {} }),
      },
      ContentService: {
        MimeType: { JSON: 'application/json' },
        createTextOutput: (txt: string) => ({ setMimeType: () => txt }),
      },
    };
    const code = await readFile(path.resolve(process.cwd(), 'registry/Code.gs'), 'utf8');
    vm.createContext(sandbox);
    vm.runInContext(code, sandbox);

    const postGas = (body: Record<string, unknown>) =>
      JSON.parse(sandbox.doPost({ postData: { contents: JSON.stringify(body) } }));

    assert.equal(postGas({ action: 'temp_append', secret: 'wrong', username: 'x' }).ok, false);
    assert.equal(
      postGas({ action: 'temp_append', secret: 'temp-secret-xyz', username: 'alice-medical', sheetId: 'S1', status: 'active', changeId: 10 }).ok,
      true,
    );
    assert.equal(
      postGas({ action: 'temp_append', secret: 'temp-secret-xyz', username: 'carol-pharma', sheetId: 'S2', status: 'active', changeId: 11 }).ok,
      true,
    );
    const clr = postGas({ action: 'temp_clear', secret: 'temp-secret-xyz', maxChangeId: 10 });
    assert.equal(clr.ok, true);
    assert.equal(clr.cleared, 1);
    assert.equal(clr.remaining, 1);
    assert.equal(sheets.get('TempIndex')![1][0], 'carol-pharma');
  }

  console.log('ALL REGISTRY WORKER + BUFFER + TEMP SHEET TESTS PASSED (14/14)');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
