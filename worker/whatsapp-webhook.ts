import {
  buildWhatsAppShareUrl,
  buildWhatsAppVerifyUrl,
  DEFAULT_VERIFY_TTL_MS,
  extractVerifyCode,
  normalizeIndianMobile,
} from '../src/pharmacistVerify.ts';
import { isValidUsername, normalizeStatus, normalizeUsername } from '../src/registry.ts';

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  run(): Promise<{ success?: boolean }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

export interface WebhookEnv {
  VERIFY_DB: D1DatabaseLike;
  META_VERIFY_TOKEN: string;
  WA_BUSINESS_NUMBER: string;
  HMAC_SECRET: string;
  META_APP_SECRET?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  ALLOWED_ORIGIN?: string;
  GITHUB_TOKEN?: string;
  GITHUB_REPO?: string;
  GITHUB_WORKFLOW?: string;
  EXPORT_TOKEN?: string;
}

export interface HandlerDeps {
  fetchFn?: typeof fetch;
}

const STATELESS_CODE_REGEX = /^VERIFY-([0-9A-Z]{4,12})-([0-9A-F]{10})$/;
const VERIFIED_RETENTION_MS = 24 * 60 * 60 * 1000; // keep verified status 24h for UI confirmation
const SHEET_ID_REGEX = /^[a-zA-Z0-9_-]{20,80}$/;

function corsHeaders(env: WebhookEnv): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Export-Token',
  };
}

function json(data: unknown, status: number, env: WebhookEnv): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(env) },
  });
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function sha256Hex(message: string): Promise<string> {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(message));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function verifyMetaSignature(rawBody: string, header: string | null, secret: string): Promise<boolean> {
  if (!header || !header.startsWith('sha256=')) return false;
  const expectedHex = header.slice('sha256='.length).trim().toLowerCase();
  const actualHex = await hmacSha256Hex(secret, rawBody);
  return constantTimeEqual(actualHex, expectedHex);
}

export async function generateStatelessCode(
  secret: string,
  phone: string,
  nowMs: number,
  ttlMs = DEFAULT_VERIFY_TTL_MS,
): Promise<{ code: string; expiresAt: number }> {
  const expSeconds = Math.floor((nowMs + ttlMs) / 1000);
  const expBase36 = expSeconds.toString(36).toUpperCase();
  const sig = (await hmacSha256Hex(secret, `${phone}:${expBase36}`)).slice(0, 10).toUpperCase();
  return {
    code: `VERIFY-${expBase36}-${sig}`,
    expiresAt: expSeconds * 1000,
  };
}

export function parseStatelessCode(code: string): { code: string; expBase36: string; sig: string; expiresAt: number } | null {
  const upper = String(code ?? '').trim().toUpperCase();
  const match = upper.match(STATELESS_CODE_REGEX);
  if (!match) return null;
  const [, expBase36, sig] = match;
  const expSeconds = parseInt(expBase36, 36);
  if (!Number.isFinite(expSeconds) || expSeconds <= 0) return null;
  return { code: upper, expBase36, sig, expiresAt: expSeconds * 1000 };
}

export async function verifyStatelessCodeForPhone(
  secret: string,
  code: string,
  senderPhoneRaw: string,
  nowMs: number,
): Promise<
  | { ok: true; code: string; phone: string; expiresAt: number }
  | { ok: false; reason: 'invalid_format' | 'expired' | 'invalid_phone' | 'signature_mismatch' }
> {
  const parsed = parseStatelessCode(code);
  if (!parsed) return { ok: false, reason: 'invalid_format' };
  if (nowMs > parsed.expiresAt) return { ok: false, reason: 'expired' };
  const phone = normalizeIndianMobile(senderPhoneRaw);
  if (!phone) return { ok: false, reason: 'invalid_phone' };
  const expectedSig = (await hmacSha256Hex(secret, `${phone}:${parsed.expBase36}`)).slice(0, 10).toUpperCase();
  if (!constantTimeEqual(parsed.sig, expectedSig)) {
    return { ok: false, reason: 'signature_mismatch' };
  }
  return { ok: true, code: parsed.code, phone, expiresAt: parsed.expiresAt };
}

function formatCollisionError(collisionFields: string[]): string {
  const fieldSummary =
    collisionFields.length === 1
      ? collisionFields[0]
      : collisionFields.length === 2
        ? `${collisionFields[0]} and ${collisionFields[1]}`
        : `${collisionFields.slice(0, -1).join(', ')}, and ${collisionFields[collisionFields.length - 1]}`;
  return (
    `${collisionFields.length === 1 ? 'This' : 'These'} ${fieldSummary} ` +
    `${collisionFields.length === 1 ? 'is' : 'are'} already registered with another active listing. ` +
    `Please use ${collisionFields.length === 1 ? 'a different one' : 'different values'}, ` +
    'or file a dispute and contact support if this is your pharmacy.'
  );
}

async function getCallerIdentity(
  accessToken: string,
  fetchFn: typeof fetch,
): Promise<{ ownerHash: string; email: string }> {
  try {
    const res = await fetchFn('https://openidconnect.googleapis.com/v1/userinfo', {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return { ownerHash: '', email: '' };
    const data = (await res.json()) as { sub?: string; email?: string };
    const email = String(data.email ?? '').trim().toLowerCase();
    const idSeed = String(data.sub ?? email).trim();
    const ownerHash = idSeed ? await sha256Hex(idSeed) : '';
    return { ownerHash, email };
  } catch {
    return { ownerHash: '', email: '' };
  }
}

async function verifySheetOwnership(
  sheetId: string,
  accessToken: string,
  fetchFn: typeof fetch,
): Promise<boolean> {
  try {
    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(sheetId)}?fields=id,trashed,capabilities(canEdit)`;
    const res = await fetchFn(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { trashed?: boolean; capabilities?: { canEdit?: boolean } };
    return Boolean(!data.trashed && data.capabilities?.canEdit);
  } catch {
    return false;
  }
}

async function deleteOwnerSheet(
  sheetId: string,
  accessToken: string,
  fetchFn: typeof fetch,
): Promise<boolean> {
  try {
    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(sheetId)}`;
    const res = await fetchFn(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return res.status === 204 || res.status === 200 || res.status === 404;
  } catch {
    return false;
  }
}

async function dispatchGitHubBuild(env: WebhookEnv, fetchFn: typeof fetch): Promise<boolean> {
  if (!env.GITHUB_TOKEN) return false;
  const repo = (env.GITHUB_REPO || 'pharmasoftpages/portal').trim();
  const workflow = (env.GITHUB_WORKFLOW || 'deploy.yml').trim();
  try {
    const res = await fetchFn(
      `https://api.github.com/repos/${repo}/actions/workflows/${encodeURIComponent(workflow)}/dispatches`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.GITHUB_TOKEN}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'User-Agent': 'pharmasoft-registry-worker',
        },
        body: JSON.stringify({ ref: 'main' }),
      },
    );
    return res.status === 204 || res.ok;
  } catch {
    return false;
  }
}

async function sendOptionalReply(env: WebhookEnv, to: string, body: string): Promise<boolean> {
  if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) return false;
  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(env.WHATSAPP_PHONE_NUMBER_ID)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'text',
          text: { body },
        }),
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}

interface MetaWebhookPayload {
  entry?: Array<{
    changes?: Array<{
      value?: {
        messages?: Array<{
          id?: string;
          from?: string;
          type?: string;
          text?: { body?: string };
        }>;
      };
    }>;
  }>;
}

interface ListingRow {
  username: string;
  sheet_id: string;
  owner_hash: string;
  owner_email: string;
  license_hash: string;
  pharmacist_reg_hash: string;
  phone_hash: string;
  status: string;
  verification_state: string;
}

function readBearerToken(request: Request, bodyToken?: string): string {
  const auth = request.headers.get('Authorization') ?? '';
  if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  return String(bodyToken ?? '').trim();
}

export async function handleWebhookRequest(
  request: Request,
  env: WebhookEnv,
  nowMs = Date.now(),
  fetchReply: typeof sendOptionalReply = sendOptionalReply,
  deps: HandlerDeps = {},
): Promise<Response> {
  const url = new URL(request.url);
  const fetchFn = deps.fetchFn ?? fetch;

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(env) });
  }

  // Step 1 (one-time Meta setup): Webhook URL verification challenge
  if (url.pathname === '/webhook' && request.method === 'GET') {
    const mode = url.searchParams.get('hub.mode');
    const token = url.searchParams.get('hub.verify_token');
    const challenge = url.searchParams.get('hub.challenge');
    if (mode === 'subscribe' && token && token === env.META_VERIFY_TOKEN && challenge) {
      return new Response(challenge, { status: 200, headers: { 'Content-Type': 'text/plain' } });
    }
    return new Response('Forbidden', { status: 403 });
  }

  // Step 2: Stateless HMAC code generation — 0 D1 writes, 0 D1 reads!
  if (url.pathname === '/api/verify/start' && request.method === 'POST') {
    if (!env.HMAC_SECRET) {
      return json({ ok: false, error: 'Verification secret not configured.' }, 500, env);
    }
    let body: { pharmacistPhone?: string; pharmacyName?: string } = {};
    try {
      body = (await request.json()) as { pharmacistPhone?: string; pharmacyName?: string };
    } catch {
      return json({ ok: false, error: 'Invalid JSON body.' }, 400, env);
    }
    const phone = normalizeIndianMobile(body.pharmacistPhone ?? '');
    if (!phone) {
      return json({ ok: false, error: 'Enter a valid 10-digit Indian mobile number.' }, 400, env);
    }
    const pharmacyName = String(body.pharmacyName ?? '').trim().slice(0, 100);
    const { code, expiresAt } = await generateStatelessCode(env.HMAC_SECRET, phone, nowMs);
    const waVerifyUrl = buildWhatsAppVerifyUrl(env.WA_BUSINESS_NUMBER, code);
    const waShareUrl = buildWhatsAppShareUrl(phone, pharmacyName, waVerifyUrl);
    return json({ ok: true, code, waVerifyUrl, waShareUrl, expiresAt }, 200, env);
  }

  // Step 3: Poll D1 for verified status (no phone number stored or returned)
  if (url.pathname === '/api/verify/status' && request.method === 'GET') {
    const extracted = extractVerifyCode(url.searchParams.get('code') ?? '');
    const parsed = extracted ? parseStatelessCode(extracted) : null;
    if (!parsed) {
      return json({ status: 'not_found' }, 200, env);
    }
    const row = await env.VERIFY_DB.prepare('SELECT verified_at FROM verified_codes WHERE code = ?')
      .bind(parsed.code)
      .first<{ verified_at: number }>();
    if (row && typeof row.verified_at === 'number') {
      return json({ status: 'verified', verifiedAt: row.verified_at }, 200, env);
    }
    if (nowMs > parsed.expiresAt) {
      return json({ status: 'expired' }, 200, env);
    }
    return json({ status: 'pending' }, 200, env);
  }

  // Step 4: Meta forwards inbound WhatsApp messages here ($0 inbound)
  if (url.pathname === '/webhook' && request.method === 'POST') {
    if (!env.HMAC_SECRET) {
      console.log('[webhook] missing HMAC_SECRET');
      return new Response('Server misconfigured', { status: 500 });
    }
    const rawBody = await request.text();
    const sigHeader = request.headers.get('X-Hub-Signature-256');
    if (env.META_APP_SECRET) {
      const validSig = await verifyMetaSignature(rawBody, sigHeader, env.META_APP_SECRET);
      if (!validSig) {
        return new Response('Invalid signature', { status: 401 });
      }
    }

    let payload: MetaWebhookPayload;
    try {
      payload = JSON.parse(rawBody) as MetaWebhookPayload;
    } catch {
      return new Response('Bad Request', { status: 400 });
    }

    const messages =
      payload.entry?.flatMap((e) => e.changes ?? []).flatMap((c) => c.value?.messages ?? []) ?? [];

    for (const msg of messages) {
      if (msg.type !== 'text' || !msg.from || !msg.text?.body) continue;
      const extracted = extractVerifyCode(msg.text.body);
      if (!extracted) continue;
      const check = await verifyStatelessCodeForPhone(env.HMAC_SECRET, extracted, msg.from, nowMs);
      if (check.ok) {
        const phoneHash = await sha256Hex(check.phone);
        await env.VERIFY_DB.prepare(
          'INSERT OR IGNORE INTO verified_codes (code, verified_at, expires_at, message_id, phone_hash) VALUES (?, ?, ?, ?, ?)',
        )
          .bind(check.code, nowMs, nowMs + VERIFIED_RETENTION_MS, msg.id ?? null, phoneHash)
          .run();

        if (nowMs % 100 === 0) {
          await env.VERIFY_DB.prepare('DELETE FROM verified_codes WHERE expires_at < ?')
            .bind(nowMs)
            .run()
            .catch(() => {});
        }

        await fetchReply(
          env,
          check.phone,
          'Verified. You can close WhatsApp and return to the pharmacy portal.',
        );
      } else if (check.reason === 'signature_mismatch') {
        await fetchReply(
          env,
          msg.from,
          'This verification link must be sent from the registered pharmacist mobile number.',
        );
      }
    }

    return new Response('EVENT_RECEIVED', { status: 200 });
  }

  // ==================== D1 REGISTRY ROUTES ====================

  // Lookup current signed-in owner's listing (replaces public gviz full-sheet scan)
  if (url.pathname === '/api/registry/me' && request.method === 'GET') {
    const token = readBearerToken(request);
    if (!token) {
      return json({ ok: false, error: 'Sign in with Google to check your listing.' }, 401, env);
    }
    const caller = await getCallerIdentity(token, fetchFn);
    if (!caller.ownerHash) {
      return json({ ok: false, error: 'Invalid or expired Google session.' }, 401, env);
    }
    const sheetId = (url.searchParams.get('sheetId') ?? '').trim();
    const row = sheetId
      ? await env.VERIFY_DB.prepare(
          'SELECT username, sheet_id, status, verification_state FROM listings WHERE status != ? AND (sheet_id = ? OR owner_hash = ?) LIMIT 1',
        )
          .bind('delisted', sheetId, caller.ownerHash)
          .first<{ username: string; sheet_id: string; status: string; verification_state: string }>()
      : await env.VERIFY_DB.prepare(
          'SELECT username, sheet_id, status, verification_state FROM listings WHERE status != ? AND owner_hash = ? LIMIT 1',
        )
          .bind('delisted', caller.ownerHash)
          .first<{ username: string; sheet_id: string; status: string; verification_state: string }>();
    if (!row) {
      return json({ ok: true, entry: null }, 200, env);
    }
    return json(
      {
        ok: true,
        entry: {
          username: row.username,
          sheetId: row.sheet_id,
          status: normalizeStatus(row.status),
          verificationState: row.verification_state === 'verified' ? 'verified' : 'unverified',
        },
      },
      200,
      env,
    );
  }

  // Register a new pharmacy listing atomically in D1
  if (url.pathname === '/api/registry/register' && request.method === 'POST') {
    let body: {
      username?: string;
      sheetId?: string;
      accessToken?: string;
      licenseHash?: string;
      pharmacistRegHash?: string;
      phoneHash?: string;
      verifyCode?: string;
    } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return json({ ok: false, error: 'Invalid JSON body.' }, 400, env);
    }

    const username = normalizeUsername(body.username ?? '');
    if (!isValidUsername(username)) {
      return json({ ok: false, error: 'Use 3–40 letters, numbers, or hyphens (for example: sharma-medical).' }, 400, env);
    }
    const sheetId = String(body.sheetId ?? '').trim();
    if (!SHEET_ID_REGEX.test(sheetId)) {
      return json({ ok: false, error: 'Invalid sheet identifier.' }, 400, env);
    }
    const accessToken = readBearerToken(request, body.accessToken);
    if (!accessToken) {
      return json({ ok: false, error: 'Sign in with Google to manage your pharmacy link.' }, 401, env);
    }

    const [caller, ownsSheet] = await Promise.all([
      getCallerIdentity(accessToken, fetchFn),
      verifySheetOwnership(sheetId, accessToken, fetchFn),
    ]);
    if (!caller.ownerHash) {
      return json({ ok: false, error: 'Please sign in with Google again before claiming a link.' }, 401, env);
    }
    if (!ownsSheet) {
      return json({ ok: false, error: 'Unauthorized: you can only manage a link for your own pharmacy sheet.' }, 403, env);
    }

    const licenseHash = String(body.licenseHash ?? '').trim().toLowerCase();
    const pharmacistRegHash = String(body.pharmacistRegHash ?? '').trim().toLowerCase();
    let phoneHash = String(body.phoneHash ?? '').trim().toLowerCase();
    const verifyCode = extractVerifyCode(body.verifyCode ?? '');

    // Check if caller already owns this exact sheetId
    const existingBySheet = await env.VERIFY_DB.prepare(
      'SELECT username, sheet_id, owner_hash, status, verification_state FROM listings WHERE sheet_id = ? LIMIT 1',
    )
      .bind(sheetId)
      .first<ListingRow>();

    if (existingBySheet && existingBySheet.status !== 'delisted') {
      if (existingBySheet.owner_hash !== caller.ownerHash) {
        return json({ ok: false, error: 'Unauthorized: you can only manage a link for your own pharmacy sheet.' }, 403, env);
      }
      return json(
        {
          ok: true,
          username: existingBySheet.username,
          verificationState: existingBySheet.verification_state === 'verified' ? 'verified' : 'unverified',
        },
        200,
        env,
      );
    }

    // Server-side WhatsApp verification check when verifyCode is provided (unspoofable!)
    if (verifyCode) {
      const parsed = parseStatelessCode(verifyCode);
      if (!parsed) {
        return json({ ok: false, error: 'Invalid verification code. Please verify your mobile number again.' }, 400, env);
      }
      const vRow = await env.VERIFY_DB.prepare(
        'SELECT verified_at, phone_hash FROM verified_codes WHERE code = ? LIMIT 1',
      )
        .bind(parsed.code)
        .first<{ verified_at: number; phone_hash: string | null }>();
      if (!vRow) {
        return json({ ok: false, error: 'Pharmacist mobile verification is required before publishing.' }, 403, env);
      }
      if (vRow.phone_hash) {
        phoneHash = vRow.phone_hash.toLowerCase();
      }
    }

    // Check slug availability
    const existingBySlug = await env.VERIFY_DB.prepare(
      'SELECT username, sheet_id, owner_hash, status FROM listings WHERE username = ? LIMIT 1',
    )
      .bind(username)
      .first<{ username: string; sheet_id: string; owner_hash: string; status: string }>();
    if (existingBySlug && existingBySlug.status !== 'delisted' && existingBySlug.sheet_id !== sheetId) {
      return json({ ok: false, error: 'That name is already taken. Try another one.' }, 409, env);
    }

    // Check 1 active listing per Google account
    const existingByOwner = await env.VERIFY_DB.prepare(
      'SELECT username, sheet_id FROM listings WHERE status != ? AND owner_hash = ? LIMIT 1',
    )
      .bind('delisted', caller.ownerHash)
      .first<{ username: string; sheet_id: string }>();
    if (existingByOwner && existingByOwner.sheet_id !== sheetId) {
      return json(
        {
          ok: false,
          error: `This Google account already has an active pharmacy listing (${existingByOwner.username}). Contact support to update or remove it.`,
        },
        409,
        env,
      );
    }

    // Check exact field collisions (drug license, pharmacist reg, verified mobile)
    const collisions = await env.VERIFY_DB.prepare(
      `SELECT username, sheet_id, license_hash, pharmacist_reg_hash, phone_hash
       FROM listings
       WHERE status != 'delisted'
         AND (
           (? != '' AND license_hash = ?) OR
           (? != '' AND pharmacist_reg_hash = ?) OR
           (? != '' AND phone_hash = ?)
         )`,
    )
      .bind(licenseHash, licenseHash, pharmacistRegHash, pharmacistRegHash, phoneHash, phoneHash)
      .all<ListingRow>();

    const licCollision = Boolean(licenseHash && collisions.results?.some((r) => r.license_hash === licenseHash));
    const pharmCollision = Boolean(
      pharmacistRegHash && collisions.results?.some((r) => r.pharmacist_reg_hash === pharmacistRegHash),
    );
    const phoneCollision = Boolean(phoneHash && collisions.results?.some((r) => r.phone_hash === phoneHash));

    if (licCollision || pharmCollision || phoneCollision) {
      const collisionFields: string[] = [];
      if (licCollision) collisionFields.push('drug license number');
      if (pharmCollision) collisionFields.push('pharmacist registration number');
      if (phoneCollision) collisionFields.push('verified mobile number');
      const firstHit = collisions.results?.[0];
      const errMsg = formatCollisionError(collisionFields);
      const nowIso = new Date(nowMs).toISOString();

      await env.VERIFY_DB.prepare(
        `INSERT INTO disputes (created_at, type, reason, username, sheet_id, license_hash, reporter_contact, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
        .bind(
          nowIso,
          'duplicate_collision',
          `Duplicate ${collisionFields.join(', ')}`,
          firstHit?.username ?? username,
          firstHit?.sheet_id ?? sheetId,
          licCollision ? licenseHash : pharmCollision ? pharmacistRegHash : phoneHash,
          caller.email,
          `Blocked duplicate claim on new sheetId ${sheetId}`,
        )
        .run()
        .catch(() => {});

      return json({ ok: false, duplicateCollision: true, collisionFields, error: errMsg }, 409, env);
    }

    const nowIso = new Date(nowMs).toISOString();
    try {
      if (existingBySlug && existingBySlug.status === 'delisted') {
        await env.VERIFY_DB.prepare(
          `UPDATE listings
           SET sheet_id = ?, owner_hash = ?, owner_email = ?, license_hash = ?, pharmacist_reg_hash = ?, phone_hash = ?,
               status = 'active', verification_state = 'unverified', updated_at = ?
           WHERE username = ?`,
        )
          .bind(sheetId, caller.ownerHash, caller.email, licenseHash, pharmacistRegHash, phoneHash, nowIso, username)
          .run();
      } else {
        await env.VERIFY_DB.prepare(
          `INSERT INTO listings
             (username, sheet_id, owner_hash, owner_email, license_hash, pharmacist_reg_hash, phone_hash, status, verification_state, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 'unverified', ?, ?)`,
        )
          .bind(username, sheetId, caller.ownerHash, caller.email, licenseHash, pharmacistRegHash, phoneHash, nowIso, nowIso)
          .run();
      }
    } catch {
      return json({ ok: false, error: 'Registration is temporarily busy. Please try again in a moment.' }, 409, env);
    }

    await dispatchGitHubBuild(env, fetchFn);
    return json({ ok: true, username, verificationState: 'unverified' }, 200, env);
  }

  // Delist an active listing owned by the caller
  if (url.pathname === '/api/registry/delist' && request.method === 'POST') {
    let body: { sheetId?: string; accessToken?: string } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return json({ ok: false, error: 'Invalid JSON body.' }, 400, env);
    }
    const sheetId = String(body.sheetId ?? '').trim();
    const accessToken = readBearerToken(request, body.accessToken);
    if (!accessToken) {
      return json({ ok: false, error: 'Please sign in with Google again before delisting.' }, 401, env);
    }
    const [caller, ownsSheet] = await Promise.all([
      getCallerIdentity(accessToken, fetchFn),
      verifySheetOwnership(sheetId, accessToken, fetchFn),
    ]);
    if (!caller.ownerHash || !ownsSheet) {
      return json({ ok: false, error: 'Unauthorized: you can only manage a link for your own pharmacy sheet.' }, 403, env);
    }

    const row = await env.VERIFY_DB.prepare(
      'SELECT username, owner_hash, status FROM listings WHERE sheet_id = ? LIMIT 1',
    )
      .bind(sheetId)
      .first<{ username: string; owner_hash: string; status: string }>();
    if (!row || row.status === 'delisted') {
      return json({ ok: false, error: 'No active listing found for this pharmacy.' }, 404, env);
    }
    if (row.owner_hash !== caller.ownerHash) {
      return json({ ok: false, error: 'Unauthorized: you can only manage a link for your own pharmacy sheet.' }, 403, env);
    }
    if (row.status === 'suspended') {
      return json({ ok: false, error: 'This listing is suspended by the administrator and cannot be self-delisted.' }, 403, env);
    }

    const nowIso = new Date(nowMs).toISOString();
    await env.VERIFY_DB.prepare('UPDATE listings SET status = ?, updated_at = ? WHERE username = ?')
      .bind('delisted', nowIso, row.username)
      .run();
    const sheetDeleted = await deleteOwnerSheet(sheetId, accessToken, fetchFn);
    await dispatchGitHubBuild(env, fetchFn);
    return json({ ok: true, username: row.username, sheetDeleted }, 200, env);
  }

  // Submit a dispute directly into D1
  if (url.pathname === '/api/registry/dispute' && request.method === 'POST') {
    let body: {
      reason?: string;
      username?: string;
      sheetId?: string;
      licenseNumber?: string;
      reporterContact?: string;
      note?: string;
    } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return json({ ok: false, error: 'Invalid JSON body.' }, 400, env);
    }
    const reporterContact = String(body.reporterContact ?? '').trim().slice(0, 160);
    if (!reporterContact) {
      return json({ ok: false, error: 'Please provide your phone number or email so we can contact you.' }, 400, env);
    }
    const licenseHash = body.licenseNumber ? await sha256Hex(String(body.licenseNumber).trim().toUpperCase()) : '';
    const nowIso = new Date(nowMs).toISOString();
    await env.VERIFY_DB.prepare(
      `INSERT INTO disputes (created_at, type, reason, username, sheet_id, license_hash, reporter_contact, note)
       VALUES (?, 'user_report', ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        nowIso,
        String(body.reason ?? 'Other').trim().slice(0, 120),
        normalizeUsername(body.username ?? ''),
        String(body.sheetId ?? '').trim().slice(0, 100),
        licenseHash,
        reporterContact,
        String(body.note ?? '').trim().slice(0, 1000),
      )
      .run();
    return json({ ok: true }, 200, env);
  }

  // Export non-PII public listing index for static CDN shard builder (scripts/export-registry.ts)
  if (url.pathname === '/api/registry/export' && request.method === 'GET') {
    if (env.EXPORT_TOKEN) {
      const provided = request.headers.get('X-Export-Token') ?? '';
      if (!constantTimeEqual(provided, env.EXPORT_TOKEN)) {
        return json({ ok: false, error: 'Forbidden' }, 403, env);
      }
    }
    const rows = await env.VERIFY_DB.prepare(
      `SELECT username, sheet_id, status FROM listings WHERE status != 'delisted' ORDER BY username ASC`,
    ).all<{ username: string; sheet_id: string; status: string }>();
    const entries = (rows.results ?? []).map((r) => ({
      username: r.username,
      sheetId: r.sheet_id,
      status: normalizeStatus(r.status),
    }));
    return json({ ok: true, count: entries.length, entries }, 200, env);
  }

  return json({ ok: false, error: 'Not found' }, 404, env);
}

export default {
  fetch(request: Request, env: WebhookEnv): Promise<Response> {
    return handleWebhookRequest(request, env);
  },
};
