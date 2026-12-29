import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import {
  generateStatelessCode,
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

async function runTests() {
  const db = new DatabaseSync(':memory:');
  const schema = await readFile(new URL('../worker/schema.sql', import.meta.url), 'utf8');
  db.exec(schema);

  const env: WebhookEnv = {
    VERIFY_DB: makeSqliteD1(db),
    META_VERIFY_TOKEN: 'meta-token',
    WA_BUSINESS_NUMBER: '916307184510',
    HMAC_SECRET: 'test-hmac-secret-12345',
    EXPORT_TOKEN: 'test-export-secret',
    ALLOWED_ORIGIN: 'https://pharmasoft.pages.dev',
  };

  const tokenMap: Record<string, { sub: string; email: string; sheets: string[] }> = {
    'tok-alice': { sub: 'alice-sub', email: 'alice@example.com', sheets: ['sheet_alice_12345678901234'] },
    'tok-bob': { sub: 'bob-sub', email: 'bob@example.com', sheets: ['sheet_bob_1234567890123456'] },
    'tok-alice-2': { sub: 'alice-sub', email: 'alice@example.com', sheets: ['sheet_alice2_1234567890123'] },
  };

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const auth = (init?.headers as Record<string, string> | undefined)?.Authorization ?? '';
    const tok = auth.replace(/^Bearer\s+/i, '').trim();
    const user = tokenMap[tok];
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
    return new Response('Unexpected URL', { status: 500 });
  };

  const call = (path: string, init: RequestInit = {}, nowMs = 1_800_000_000_000) =>
    handleWebhookRequest(
      new Request(`https://worker.test${path}`, init),
      env,
      nowMs,
      async () => true,
      { fetchFn: mockFetch },
    );

  // 1. Unauthenticated /api/registry/me -> 401
  {
    const res = await call('/api/registry/me');
    assert.equal(res.status, 401);
  }

  // 2. WhatsApp webhook verifies Alice's code and records phone_hash
  const now = 1_800_000_000_000;
  const aliceCode = await generateStatelessCode(env.HMAC_SECRET, '919876543210', now);
  {
    const res = await call(
      '/webhook',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entry: [{
            changes: [{
              value: {
                messages: [{ id: 'm1', from: '919876543210', type: 'text', text: { body: aliceCode.code } }],
              },
            }],
          }],
        }),
      },
      now + 1000,
    );
    assert.equal(res.status, 200);
    const row = db.prepare('SELECT phone_hash FROM verified_codes WHERE code = ?').get(aliceCode.code) as any;
    assert.ok(row?.phone_hash && row.phone_hash.length === 64, 'phone_hash must be stored as SHA-256 hex');
  }

  // 3. Spoofed / unverified verifyCode is rejected (403)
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

  // 4. Valid registration for Alice -> 200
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
        phoneHash: 'should_be_overridden_by_server_phone_hash',
        verifyCode: aliceCode.code,
      }),
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as any;
    assert.equal(body.ok, true);
    assert.equal(body.username, 'alice-medical');
  }

  // 5. /api/registry/me returns Alice's listing
  {
    const res = await call('/api/registry/me?sheetId=sheet_alice_12345678901234', {
      headers: { Authorization: 'Bearer tok-alice' },
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as any;
    assert.equal(body.entry?.username, 'alice-medical');
  }

  // 6. Duplicate slug by Bob -> 409
  {
    const res = await call('/api/registry/register', {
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
    assert.equal(res.status, 409);
    const body = (await res.json()) as any;
    assert.equal(body.error, 'That name is already taken. Try another one.');
  }

  // 7. Second active listing from same Google account (Alice) -> 409
  {
    const res = await call('/api/registry/register', {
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
    assert.equal(res.status, 409);
    const body = (await res.json()) as any;
    assert.match(body.error, /already has an active pharmacy listing \(alice-medical\)/);
  }

  // 8. 1-field collision (drug license) -> exact formatted message
  {
    const res = await call('/api/registry/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'bob-medical',
        sheetId: 'sheet_bob_1234567890123456',
        accessToken: 'tok-bob',
        licenseHash: 'lic_alice',
        pharmacistRegHash: 'ph_bob',
        phoneHash: 'phone_bob',
      }),
    });
    assert.equal(res.status, 409);
    const body = (await res.json()) as any;
    assert.equal(body.duplicateCollision, true);
    assert.deepEqual(body.collisionFields, ['drug license number']);
    assert.match(body.error, /^This drug license number is already registered with another active listing\./);
  }

  // 9. 2-field collision (drug license + verified mobile) -> exact formatted message
  {
    const res = await call('/api/registry/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'bob-medical',
        sheetId: 'sheet_bob_1234567890123456',
        accessToken: 'tok-bob',
        licenseHash: 'lic_alice',
        pharmacistRegHash: 'ph_bob',
        verifyCode: aliceCode.code,
      }),
    });
    assert.equal(res.status, 409);
    const body = (await res.json()) as any;
    assert.deepEqual(body.collisionFields, ['drug license number', 'verified mobile number']);
    assert.match(body.error, /^These drug license number and verified mobile number are already registered/);
  }

  // 10. 3-field collision -> Oxford comma formatting
  {
    const res = await call('/api/registry/register', {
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
    assert.equal(res.status, 409);
    const body = (await res.json()) as any;
    assert.deepEqual(body.collisionFields, [
      'drug license number',
      'pharmacist registration number',
      'verified mobile number',
    ]);
    assert.match(
      body.error,
      /^These drug license number, pharmacist registration number, and verified mobile number are already registered/,
    );
  }

  // 11. Export requires EXPORT_TOKEN and returns non-PII fields only
  {
    const bad = await call('/api/registry/export');
    assert.equal(bad.status, 403);
    const ok = await call('/api/registry/export', { headers: { 'X-Export-Token': 'test-export-secret' } });
    assert.equal(ok.status, 200);
    const body = (await ok.json()) as any;
    assert.equal(body.count, 1);
    assert.deepEqual(body.entries[0], {
      username: 'alice-medical',
      sheetId: 'sheet_alice_12345678901234',
      status: 'active',
    });
    assert.equal(body.entries[0].owner_email, undefined);
  }

  // 12. Dispute inserts cleanly into D1
  {
    const res = await call('/api/registry/dispute', {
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
    assert.equal(res.status, 200);
    const cnt = db.prepare('SELECT COUNT(*) as c FROM disputes').get() as { c: number };
    assert.ok(cnt.c >= 2, 'Expected duplicate collision logs + user_report in disputes table');
  }

  // 13. Delist marks delisted, removes from export, frees slug for Bob
  {
    const res = await call('/api/registry/delist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheetId: 'sheet_alice_12345678901234', accessToken: 'tok-alice' }),
    });
    assert.equal(res.status, 200);
    const exp = await call('/api/registry/export', { headers: { 'X-Export-Token': 'test-export-secret' } });
    const expBody = (await exp.json()) as any;
    assert.equal(expBody.count, 0);

    const bobRes = await call('/api/registry/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'alice-medical',
        sheetId: 'sheet_bob_1234567890123456',
        accessToken: 'tok-bob',
        licenseHash: 'lic_alice',
        pharmacistRegHash: 'ph_alice',
        phoneHash: 'phone_alice_reclaimed',
      }),
    });
    assert.equal(bobRes.status, 200);
  }

  console.log('ALL REGISTRY WORKER TESTS PASSED (13/13)');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
