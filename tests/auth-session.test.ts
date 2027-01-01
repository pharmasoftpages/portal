import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {
  clearAuthSession,
  clearReturnRoute,
  consumeReturnRoute,
  isAuthExpiredError,
  readAuthSessionStatus,
  RETURN_ROUTE_STORAGE_KEY,
  saveAuthSession,
  saveReturnRoute,
  SESSION_EXPIRY_BUFFER_MS,
  SESSION_STORAGE_KEY,
} from '../src/authSession.ts';
import { checkPublicSharingStatus, findPortalSpreadsheet, loadPortalDataAuthenticated } from '../src/googleApi.ts';
import { delistListing, extractUsernameFromPath, isValidUsername, lookupRegistryBySheetId, registerUsername, submitDispute } from '../src/registry.ts';
import { parseOwnerHash } from '../src/router.ts';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

let passed = 0;
function test(name: string, fn: () => void | Promise<void>) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      passed += 1;
    })
    .catch((err) => {
      console.error(`FAIL: ${name}`);
      throw err;
    });
}

await test('readAuthSessionStatus returns none when empty', () => {
  const store = createMemoryStorage();
  assert.deepEqual(readAuthSessionStatus(store, 1000), { status: 'none' });
});

await test('saveAuthSession + readAuthSessionStatus returns valid session before buffer window', () => {
  const store = createMemoryStorage();
  const now = 1_000_000;
  saveAuthSession('tok-123', now + SESSION_EXPIRY_BUFFER_MS + 10_000, store);
  assert.deepEqual(readAuthSessionStatus(store, now), {
    status: 'valid',
    session: { accessToken: 'tok-123', expiresAt: now + SESSION_EXPIRY_BUFFER_MS + 10_000 },
  });
});

await test('readAuthSessionStatus returns expired and removes token inside buffer window or past expiry', () => {
  const store = createMemoryStorage();
  const now = 1_000_000;
  saveAuthSession('tok-old', now + SESSION_EXPIRY_BUFFER_MS, store);
  assert.deepEqual(readAuthSessionStatus(store, now), { status: 'expired' });
  assert.equal(store.getItem(SESSION_STORAGE_KEY), null);

  saveAuthSession('tok-past', now - 5_000, store);
  assert.deepEqual(readAuthSessionStatus(store, now), { status: 'expired' });
  assert.equal(store.getItem(SESSION_STORAGE_KEY), null);
});

await test('readAuthSessionStatus handles corrupt JSON and invalid shape safely', () => {
  const store = createMemoryStorage();
  store.setItem(SESSION_STORAGE_KEY, '{not-json');
  assert.deepEqual(readAuthSessionStatus(store, 1000), { status: 'none' });
  assert.equal(store.getItem(SESSION_STORAGE_KEY), null);

  store.setItem(SESSION_STORAGE_KEY, JSON.stringify({ accessToken: '', expiresAt: 999999 }));
  assert.deepEqual(readAuthSessionStatus(store, 1000), { status: 'none' });
  assert.equal(store.getItem(SESSION_STORAGE_KEY), null);

  store.setItem(SESSION_STORAGE_KEY, 'null');
  assert.deepEqual(readAuthSessionStatus(store, 1000), { status: 'none' });
  assert.equal(store.getItem(SESSION_STORAGE_KEY), null);
});

await test('clearAuthSession clears stored token', () => {
  const store = createMemoryStorage();
  saveAuthSession('tok-123', 9_999_999, store);
  clearAuthSession(store);
  assert.equal(store.getItem(SESSION_STORAGE_KEY), null);
});

await test('return route persists stock/profile/marketplace and consumes once', () => {
  const store = createMemoryStorage();
  saveReturnRoute({ route: 'stock', q: 'para' }, store);
  assert.deepEqual(consumeReturnRoute(store), { route: 'stock' });
  assert.equal(consumeReturnRoute(store), null);

  saveReturnRoute({ route: 'profile', step: 3 }, store);
  assert.deepEqual(consumeReturnRoute(store), { route: 'profile', step: 3 });

  saveReturnRoute({ route: 'designs-marketplace', tier: 'free' }, store);
  assert.deepEqual(consumeReturnRoute(store), { route: 'designs-marketplace', tier: 'free' });
});

await test('return route rejects template-preview, invalid step, and clears cleanly', () => {
  const store = createMemoryStorage();
  saveReturnRoute({ route: 'template-preview', tpl: 'forest-clean' }, store);
  assert.equal(store.getItem(RETURN_ROUTE_STORAGE_KEY), null);

  saveReturnRoute({ route: 'profile', step: 99 }, store);
  assert.deepEqual(consumeReturnRoute(store), { route: 'profile' });

  saveReturnRoute({ route: 'stock' }, store);
  clearReturnRoute(store);
  assert.equal(store.getItem(RETURN_ROUTE_STORAGE_KEY), null);
});

await test('isAuthExpiredError matches 401/unauthorized/expired token only', () => {
  assert.equal(isAuthExpiredError({ status: 401 }), true);
  assert.equal(isAuthExpiredError({ unauthorized: true }), true);
  assert.equal(isAuthExpiredError(new Error('Google API HTTP 401: Request had invalid authentication credentials.')), true);
  assert.equal(isAuthExpiredError(new Error('Invalid or expired Google access token')), true);
  assert.equal(isAuthExpiredError(new Error('Invalid or expired Google session')), true);
  assert.equal(isAuthExpiredError(Object.assign(new Error('forbidden'), { status: 403 })), false);
  assert.equal(isAuthExpiredError(Object.assign(new Error('server error'), { status: 500 })), false);
  assert.equal(isAuthExpiredError(new Error('Failed to fetch')), false);
});

await test('registerUsername surfaces unauthorized=true on missing token and HTTP 401 (including non-JSON)', async () => {
  const noTok = await registerUsername('sharma-med', 'sheet-1', '', '', undefined, 'https://example.invalid');
  assert.equal(noTok.ok, false);
  if (!noTok.ok) {
    assert.equal(noTok.unauthorized, true);
    assert.equal(noTok.status, 401);
  }

  const origFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response('Unauthorized', { status: 401, headers: { 'Content-Type': 'text/plain' } })) as typeof fetch;
  try {
    const res = await registerUsername('sharma-med', 'sheet-1', 'stale-tok', '', undefined, 'https://example.invalid');
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.equal(res.unauthorized, true);
      assert.equal(res.status, 401);
      assert.equal(isAuthExpiredError(res), true);
    }
  } finally {
    globalThis.fetch = origFetch;
  }
});

await test('delistListing surfaces unauthorized=true on missing token and HTTP 401 JSON', async () => {
  const noTok = await delistListing('sheet-1', '', '', 'https://example.invalid');
  assert.equal(noTok.ok, false);
  if (!noTok.ok) {
    assert.equal(noTok.unauthorized, true);
    assert.equal(noTok.status, 401);
  }

  const origFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ ok: false, error: 'Invalid or expired Google access token' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;
  try {
    const res = await delistListing('sheet-1', 'stale-tok', '', 'https://example.invalid');
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.equal(res.unauthorized, true);
      assert.equal(res.status, 401);
      assert.equal(isAuthExpiredError(res), true);
    }
  } finally {
    globalThis.fetch = origFetch;
  }
});

await test('lookupRegistryBySheetId throws 401/expired-session and handles JSON null safely', async () => {
  const origFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = (async () => {
    calls += 1;
    return new Response(JSON.stringify({ ok: false, error: 'Invalid or expired Google access token' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;
  try {
    await assert.rejects(
      () => lookupRegistryBySheetId('sheet-1', 'registry-sheet-1', 'stale-tok', 'https://example.invalid'),
      (err: unknown) => isAuthExpiredError(err),
    );
    assert.equal(calls, 1);

    globalThis.fetch = (async () => {
      calls += 1;
      return new Response(JSON.stringify({ ok: false, error: 'Invalid or expired Google session' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;
    await assert.rejects(
      () => lookupRegistryBySheetId('sheet-1', 'registry-sheet-1', 'stale-tok', 'https://example.invalid'),
      (err: unknown) => isAuthExpiredError(err),
    );
    assert.equal(calls, 2);

    globalThis.fetch = (async () => {
      calls += 1;
      return new Response(JSON.stringify({ ok: false, unauthorized: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;
    await assert.rejects(
      () => lookupRegistryBySheetId('sheet-1', 'registry-sheet-1', 'stale-tok', 'https://example.invalid'),
      (err: unknown) => isAuthExpiredError(err),
    );
    assert.equal(calls, 3);

    globalThis.fetch = (async () => {
      calls += 1;
      return new Response('null', {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;
    const nullRes = await lookupRegistryBySheetId('sheet-1', '', 'tok-ok', 'https://example.invalid');
    assert.equal(nullRes, null);
    assert.equal(calls, 4);
  } finally {
    globalThis.fetch = origFetch;
  }
});

await test('googleApi and registry helpers handle JSON null and HTTP 200 unauthorized=true safely', async () => {
  const origFetch = globalThis.fetch;
  try {
    globalThis.fetch = (async () =>
      new Response('null', { status: 200, headers: { 'Content-Type': 'application/json' } })) as typeof fetch;

    assert.equal(await findPortalSpreadsheet('tok'), null);
    assert.equal(await checkPublicSharingStatus('tok', 'sheet-1'), false);
    const loaded = await loadPortalDataAuthenticated('tok', 'sheet-1');
    assert.deepEqual(loaded.stock, []);

    const regNull = await registerUsername('sharma-med', 'sheet-1', 'tok', '', undefined, 'https://example.invalid');
    assert.equal(regNull.ok, false);
    const delNull = await delistListing('sheet-1', 'tok', '', 'https://example.invalid');
    assert.equal(delNull.ok, false);
    const dispNull = await submitDispute(
      { reason: 'duplicate', reporterContact: '9999999999' },
      '',
      'https://example.invalid',
    );
    assert.equal(dispNull.ok, false);

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ ok: false, unauthorized: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;
    const regUnauth = await registerUsername('sharma-med', 'sheet-1', 'tok', '', undefined, 'https://example.invalid');
    assert.equal(regUnauth.ok, false);
    if (!regUnauth.ok) assert.equal(regUnauth.unauthorized, true);
    const delUnauth = await delistListing('sheet-1', 'tok', '', 'https://example.invalid');
    assert.equal(delUnauth.ok, false);
    if (!delUnauth.ok) assert.equal(delUnauth.unauthorized, true);
  } finally {
    globalThis.fetch = origFetch;
  }
});

await test('public/404.html routes owner paths to upfsda_redirect_route and only real slugs to upfsda_redirect_user', () => {
  const html = fs.readFileSync(new URL('../public/404.html', import.meta.url), 'utf8');
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, '404.html script missing');

  const run404 = (pathname: string, search = '', hash = '') => {
    const store = new Map<string, string>();
    let replaced = '';
    vm.runInNewContext(scriptMatch[1], {
      window: {
        location: {
          pathname,
          search,
          hash,
          replace: (url: string) => {
            replaced = url;
          },
        },
      },
      sessionStorage: {
        setItem: (k: string, v: string) => store.set(k, v),
      },
    });
    return { replaced, store: Object.fromEntries(store.entries()) };
  };

  for (const ownerPath of [
    '/stock',
    '/profile',
    '/qr',
    '/qr/templates',
    '/qr-templates',
    '/page',
    '/designs-marketplace',
    '/page/website-designs-marketplace',
    '/template-preview',
  ]) {
    const r = run404(ownerPath, '?tpl=medly-care');
    assert.equal(r.replaced, '/', `expected / for ${ownerPath}`);
    assert.equal(r.store.upfsda_redirect_user, undefined, `${ownerPath} must not set upfsda_redirect_user`);
    assert.equal(r.store.upfsda_redirect_route, `${ownerPath.slice(1)}?tpl=medly-care`);
  }

  assert.equal(isValidUsername('qr-templates'), false);
  assert.equal(isValidUsername('designs-marketplace'), false);
  assert.equal(extractUsernameFromPath('/qr-templates'), null);
  assert.equal(extractUsernameFromPath('/designs-marketplace'), null);
  assert.deepEqual(parseOwnerHash('#stock#section'), { route: 'stock' });
  assert.deepEqual(parseOwnerHash('#stock?q=foo#section'), { route: 'stock', q: 'foo' });
  assert.deepEqual(parseOwnerHash('#template-preview?tpl=medly-care#top'), {
    route: 'template-preview',
    tpl: 'medly-care',
  });

  assert.equal(run404('/privacy').replaced, '/#privacy');
  assert.equal(run404('/terms').replaced, '/#terms');
  assert.equal(run404('/dispute', '?u=abc').replaced, '/#dispute?u=abc');
  assert.equal(run404('/delist').replaced, '/#delist');

  const slug = run404('/sharma-medical');
  assert.equal(slug.replaced, '/');
  assert.equal(slug.store.upfsda_redirect_user, 'sharma-medical');
  assert.equal(slug.store.upfsda_redirect_route, undefined);

  const multiSeg = run404('/stock/extra');
  assert.equal(multiSeg.replaced, '/');
  assert.equal(multiSeg.store.upfsda_redirect_user, undefined);
  assert.equal(multiSeg.store.upfsda_redirect_route, undefined);

  const proto = run404('/toString');
  assert.equal(proto.replaced, '/');
  assert.equal(proto.store.upfsda_redirect_route, undefined);
});

console.log(`ALL AUTH SESSION TESTS PASSED (${passed}/${passed})`);
