import { hashComplianceId } from '../src/compliance.ts';
import {
  buildTelegramShareUrl,
  buildTelegramVerifyUrl,
  buildWhatsAppShareUrl,
  buildWhatsAppVerifyUrl,
  DEFAULT_VERIFY_TTL_MS,
  extractVerifyCode,
  normalizeIndianMobile,
  normalizeTelegramBotUsername,
  verifyTelegramContactPayload,
  type TelegramContactLike,
} from '../src/pharmacistVerify.ts';
import {
  getHmacShardKey,
  getRegistryShardKey,
  isValidUsername,
  normalizeStatus,
  normalizeUsername,
  resolveEntryFromShard,
  type DedupKind,
  type HmacShardMap,
  type PendingChangeRow,
  type PharmacyStatus,
  type RegistryShardMap,
} from '../src/registry.ts';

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
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_BOT_USERNAME?: string;
  TELEGRAM_WEBHOOK_SECRET?: string;
  ALLOWED_ORIGIN?: string;
  REGISTRY_CDN_URL?: string;
  TEMP_SHEET_WEBHOOK_URL?: string;
  TEMP_SHEET_SECRET?: string;
  GITHUB_TOKEN?: string;
  GITHUB_REPO?: string;
  GITHUB_SYNC_WORKFLOW?: string;
  EXPORT_TOKEN?: string;
}

export interface HandlerDeps {
  fetchFn?: typeof fetch;
  sendTelegramReply?: (
    env: WebhookEnv,
    chatId: string | number,
    text: string,
    replyMarkup?: Record<string, unknown>,
  ) => Promise<boolean>;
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

async function computeDedupHmac(secret: string, kind: DedupKind, rawValue: string): Promise<string> {
  const normalized = String(rawValue ?? '').trim().toLowerCase();
  if (!normalized) return '';
  const domain = kind === 'o' ? 'owner' : kind === 'l' ? 'license' : kind === 'p' ? 'pharmacist' : 'phone';
  return hmacSha256Hex(secret, `${domain}:${normalized}`);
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
  hmacSecret: string,
  fetchFn: typeof fetch,
): Promise<{ ownerHmac: string; email: string }> {
  try {
    const res = await fetchFn('https://openidconnect.googleapis.com/v1/userinfo', {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return { ownerHmac: '', email: '' };
    const data = (await res.json()) as { sub?: string; email?: string };
    const email = String(data.email ?? '').trim().toLowerCase();
    const idSeed = String(data.sub ?? email).trim();
    const ownerHmac = idSeed && hmacSecret ? await computeDedupHmac(hmacSecret, 'o', idSeed) : '';
    return { ownerHmac, email };
  } catch {
    return { ownerHmac: '', email: '' };
  }
}

async function verifySheetOwnership(
  sheetId: string,
  accessToken: string,
  fetchFn: typeof fetch,
): Promise<boolean> {
  try {
    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(sheetId)}?fields=id,name,trashed,capabilities(canEdit)`;
    const res = await fetchFn(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { id?: string; name?: string; trashed?: boolean; capabilities?: { canEdit?: boolean } };
    return Boolean(
      data.id === sheetId &&
      (!data.name || data.name === 'UPFSDA_Pharmacy_Portal') &&
      !data.trashed &&
      data.capabilities?.canEdit,
    );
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

async function dispatchRegistrySyncWorkflow(env: WebhookEnv, fetchFn: typeof fetch): Promise<boolean> {
  if (!env.GITHUB_TOKEN) return false;
  const repo = (env.GITHUB_REPO || 'pharmasoftpages/portal').trim();
  const workflow = (env.GITHUB_SYNC_WORKFLOW || 'sync-registry.yml').trim();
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

async function notifyTempSheet(
  env: WebhookEnv,
  payload: Record<string, unknown>,
  fetchFn: typeof fetch,
): Promise<boolean> {
  if (!env.TEMP_SHEET_WEBHOOK_URL) return false;
  try {
    const res = await fetchFn(env.TEMP_SHEET_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        ...payload,
        secret: env.TEMP_SHEET_SECRET ?? '',
      }),
    });
    return res.ok;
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

async function sendTelegramMessage(
  env: WebhookEnv,
  chatId: string | number,
  text: string,
  replyMarkup?: Record<string, unknown>,
): Promise<boolean> {
  if (!env.TELEGRAM_BOT_TOKEN) return false;
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(env.TELEGRAM_BOT_TOKEN)}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
        }),
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}

interface TelegramUpdatePayload {
  message?: {
    message_id?: number;
    from?: { id?: number };
    chat?: { id?: number | string };
    text?: string;
    contact?: TelegramContactLike;
  };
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

interface PendingChangeDbRow {
  id: number;
  action: 'add' | 'delist';
  username: string;
  sheet_id: string;
  status: string;
  owner_hmac: string;
  license_hmac: string;
  pharmacist_hmac: string;
  phone_hmac: string;
  created_at: string;
}

function mapPendingRow(row: PendingChangeDbRow): PendingChangeRow {
  return {
    id: row.id,
    action: row.action === 'delist' ? 'delist' : 'add',
    username: normalizeUsername(row.username),
    sheetId: row.sheet_id,
    status: normalizeStatus(row.status),
    ownerHmac: row.owner_hmac,
    licenseHmac: row.license_hmac,
    pharmacistHmac: row.pharmacist_hmac,
    phoneHmac: row.phone_hmac,
    createdAt: row.created_at,
  };
}

function verifyExportAuth(request: Request, env: WebhookEnv): boolean {
  if (!env.EXPORT_TOKEN) return false;
  const provided = request.headers.get('X-Export-Token') ?? '';
  return constantTimeEqual(provided, env.EXPORT_TOKEN);
}

async function fetchStaticJson<T>(url: string, fetchFn: typeof fetch): Promise<T | null> {
  const res = await fetchFn(url);
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Static shard fetch failed (HTTP ${res.status}): ${url}`);
  }
  const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
  if (!contentType.includes('application/json')) {
    // Cloudflare Pages SPA HTML fallback indicates an unpopulated shard prefix
    return null;
  }
  return (await res.json()) as T;
}

async function fetchStaticDirectoryEntry(
  env: WebhookEnv,
  username: string,
  fetchFn: typeof fetch,
): Promise<{ username: string; sheetId: string; status: PharmacyStatus } | null> {
  const base = (env.REGISTRY_CDN_URL ?? '').trim().replace(/\/+$/, '');
  if (!base) return null;
  const shardKey = getRegistryShardKey(username);
  const shard = await fetchStaticJson<RegistryShardMap>(`${base}/r/${encodeURIComponent(shardKey)}.json`, fetchFn);
  return resolveEntryFromShard(shard, username);
}

async function fetchStaticHmacEntry(
  env: WebhookEnv,
  hmacHex: string,
  fetchFn: typeof fetch,
): Promise<{ u: string; k: DedupKind } | null> {
  const base = (env.REGISTRY_CDN_URL ?? '').trim().replace(/\/+$/, '');
  if (!base || !hmacHex) return null;
  const shardKey = getHmacShardKey(hmacHex);
  const shard = await fetchStaticJson<HmacShardMap>(`${base}/h/${encodeURIComponent(shardKey)}.json`, fetchFn);
  if (!shard || typeof shard !== 'object') return null;
  const hit = Object.prototype.hasOwnProperty.call(shard, hmacHex) ? shard[hmacHex] : undefined;
  return hit && hit.u ? hit : null;
}

async function fetchPendingChanges(env: WebhookEnv): Promise<PendingChangeRow[]> {
  const rows = await env.VERIFY_DB.prepare(
    `SELECT id, action, username, sheet_id, status, owner_hmac, license_hmac, pharmacist_hmac, phone_hmac, created_at
     FROM pending_changes
     ORDER BY id ASC`,
  ).all<PendingChangeDbRow>();
  return (rows.results ?? []).map(mapPendingRow);
}

async function cleanupExpiredVerificationRows(env: WebhookEnv, nowMs: number): Promise<void> {
  await env.VERIFY_DB.prepare('DELETE FROM verified_codes WHERE expires_at < ?')
    .bind(nowMs)
    .run()
    .catch(() => {});
  await env.VERIFY_DB.prepare('DELETE FROM telegram_pending WHERE expires_at < ?')
    .bind(nowMs)
    .run()
    .catch(() => {});
}

export async function handleScheduledSync(
  env: WebhookEnv,
  nowMs = Date.now(),
  fetchFn: typeof fetch = fetch,
): Promise<{ dispatched: boolean; pendingCount: number }> {
  await cleanupExpiredVerificationRows(env, nowMs);
  const row = await env.VERIFY_DB.prepare('SELECT COUNT(*) as c FROM pending_changes').first<{ c: number }>();
  const pendingCount = Number(row?.c ?? 0);
  if (pendingCount <= 0) {
    return { dispatched: false, pendingCount: 0 };
  }
  const dispatched = await dispatchRegistrySyncWorkflow(env, fetchFn);
  return { dispatched, pendingCount };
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
    const tgBot = normalizeTelegramBotUsername(env.TELEGRAM_BOT_USERNAME ?? '');
    const tgVerifyUrl = tgBot ? buildTelegramVerifyUrl(tgBot, code) : undefined;
    const tgShareUrl = tgVerifyUrl ? buildTelegramShareUrl(pharmacyName, tgVerifyUrl) : undefined;
    return json(
      { ok: true, code, waVerifyUrl, waShareUrl, ...(tgVerifyUrl ? { tgVerifyUrl, tgShareUrl } : {}), expiresAt },
      200,
      env,
    );
  }

  // Step 3: Check D1 for verified status on demand (no phone number stored or returned)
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
        const phoneHmac = await computeDedupHmac(env.HMAC_SECRET, 'm', check.phone);
        await env.VERIFY_DB.prepare(
          'INSERT OR IGNORE INTO verified_codes (code, verified_at, expires_at, message_id, phone_hash) VALUES (?, ?, ?, ?, ?)',
        )
          .bind(check.code, nowMs, nowMs + VERIFIED_RETENTION_MS, msg.id ?? null, phoneHmac)
          .run();

        await env.VERIFY_DB.prepare('DELETE FROM verified_codes WHERE expires_at < ?')
          .bind(nowMs)
          .run()
          .catch(() => {});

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

  // Step 4b: Telegram Bot API webhook ($0 unlimited inbound + outbound replies)
  if (url.pathname === '/telegram/webhook' && request.method === 'POST') {
    if (!env.HMAC_SECRET) {
      return new Response('Server misconfigured', { status: 500 });
    }
    if (env.TELEGRAM_WEBHOOK_SECRET) {
      const provided = request.headers.get('X-Telegram-Bot-Api-Secret-Token') ?? '';
      if (!constantTimeEqual(provided, env.TELEGRAM_WEBHOOK_SECRET)) {
        return new Response('Unauthorized', { status: 401 });
      }
    }

    let update: TelegramUpdatePayload;
    try {
      update = (await request.json()) as TelegramUpdatePayload;
    } catch {
      return new Response('Bad Request', { status: 400 });
    }

    const msg = update.message;
    const chatId = msg?.chat?.id;
    if (chatId === undefined || chatId === null) {
      return new Response('OK', { status: 200 });
    }
    const chatKey = String(chatId);
    const replyTg = deps.sendTelegramReply ?? sendTelegramMessage;

    // Case A: User tapped deep-link -> /start VERIFY-<exp>-<sig>
    if (typeof msg?.text === 'string' && msg.text.trim().startsWith('/start')) {
      const extracted = extractVerifyCode(msg.text);
      const parsed = extracted ? parseStatelessCode(extracted) : null;
      if (!parsed) {
        await replyTg(
          env,
          chatId,
          'Please open the verification link provided by the pharmacy owner to start verification.',
        );
        return new Response('OK', { status: 200 });
      }
      if (nowMs > parsed.expiresAt) {
        await replyTg(
          env,
          chatId,
          'This verification code has expired. Please ask the pharmacy owner for a new link.',
        );
        return new Response('OK', { status: 200 });
      }
      await env.VERIFY_DB.prepare(
        'INSERT OR REPLACE INTO telegram_pending (chat_id, code, expires_at) VALUES (?, ?, ?)',
      )
        .bind(chatKey, parsed.code, parsed.expiresAt)
        .run();

      await replyTg(
        env,
        chatId,
        `Tap "Share my phone number" below to verify code ${parsed.code}.`,
        {
          keyboard: [[{ text: 'Share my phone number', request_contact: true }]],
          resize_keyboard: true,
          one_time_keyboard: true,
        },
      );
      return new Response('OK', { status: 200 });
    }

    // Case B: User tapped "Share my phone number" -> msg.contact
    if (msg?.contact) {
      const contactCheck = verifyTelegramContactPayload(msg.contact, msg.from?.id);
      if (!contactCheck.ok) {
        await replyTg(env, chatId, contactCheck.message, { remove_keyboard: true });
        return new Response('OK', { status: 200 });
      }

      const pending = await env.VERIFY_DB.prepare(
        'SELECT code, expires_at FROM telegram_pending WHERE chat_id = ? LIMIT 1',
      )
        .bind(chatKey)
        .first<{ code: string; expires_at: number }>();

      if (!pending) {
        await replyTg(
          env,
          chatId,
          'No pending verification code found. Please open the link from the pharmacy owner again.',
          { remove_keyboard: true },
        );
        return new Response('OK', { status: 200 });
      }

      const check = await verifyStatelessCodeForPhone(env.HMAC_SECRET, pending.code, contactCheck.phone, nowMs);
      if (check.ok) {
        const phoneHmac = await computeDedupHmac(env.HMAC_SECRET, 'm', check.phone);
        await env.VERIFY_DB.prepare(
          'INSERT OR IGNORE INTO verified_codes (code, verified_at, expires_at, message_id, phone_hash) VALUES (?, ?, ?, ?, ?)',
        )
          .bind(check.code, nowMs, nowMs + VERIFIED_RETENTION_MS, `tg:${msg.message_id ?? ''}`, phoneHmac)
          .run();
        await env.VERIFY_DB.prepare('DELETE FROM telegram_pending WHERE chat_id = ?')
          .bind(chatKey)
          .run()
          .catch(() => {});
        await cleanupExpiredVerificationRows(env, nowMs);
        await replyTg(
          env,
          chatId,
          'Verified. You can close Telegram and return to the pharmacy portal.',
          { remove_keyboard: true },
        );
      } else if (check.reason === 'signature_mismatch') {
        await replyTg(
          env,
          chatId,
          'This verification link must be sent from the registered pharmacist mobile number.',
          { remove_keyboard: true },
        );
      } else {
        await env.VERIFY_DB.prepare('DELETE FROM telegram_pending WHERE chat_id = ?')
          .bind(chatKey)
          .run()
          .catch(() => {});
        await replyTg(
          env,
          chatId,
          'This verification code has expired. Please ask the pharmacy owner for a new link.',
          { remove_keyboard: true },
        );
      }
      return new Response('OK', { status: 200 });
    }

    return new Response('OK', { status: 200 });
  }

  // ==================== 1-HOUR D1 BUFFER REGISTRY ROUTES ====================
  // Long-term directory (`r/*.json`) and keyed HMAC digests (`h/*.json`) live on Pages.
  // D1 `pending_changes` only holds events since the last ACKed conditional sync.

  // Lookup current signed-in owner's listing from pending buffer + static HMAC/directory shards.
  if (url.pathname === '/api/registry/me' && request.method === 'GET') {
    if (!env.HMAC_SECRET) {
      return json({ ok: false, error: 'Verification secret not configured.' }, 500, env);
    }
    const token = readBearerToken(request);
    if (!token) {
      return json({ ok: false, error: 'Sign in with Google to check your listing.' }, 401, env);
    }
    const caller = await getCallerIdentity(token, env.HMAC_SECRET, fetchFn);
    if (!caller.ownerHmac) {
      return json({ ok: false, error: 'Invalid or expired Google session.' }, 401, env);
    }
    const requestedSheetId = (url.searchParams.get('sheetId') ?? '').trim();
    const pending = await fetchPendingChanges(env);

    let activeFromPending: { username: string; sheetId: string; status: PharmacyStatus } | null = null;
    const delistedUsernames = new Set<string>();
    for (const ch of pending) {
      if (ch.action === 'delist') {
        delistedUsernames.add(ch.username);
        if (activeFromPending && activeFromPending.username === ch.username) {
          activeFromPending = null;
        }
        continue;
      }
      delistedUsernames.delete(ch.username);
      if (ch.ownerHmac === caller.ownerHmac || (requestedSheetId && ch.sheetId === requestedSheetId)) {
        activeFromPending = { username: ch.username, sheetId: ch.sheetId, status: ch.status };
      }
    }
    if (activeFromPending) {
      return json(
        { ok: true, entry: { ...activeFromPending, verificationState: 'unverified' } },
        200,
        env,
      );
    }

    const ownerStatic = await fetchStaticHmacEntry(env, caller.ownerHmac, fetchFn).catch(() => null);
    if (ownerStatic && !delistedUsernames.has(ownerStatic.u)) {
      const dirEntry = await fetchStaticDirectoryEntry(env, ownerStatic.u, fetchFn);
      if (dirEntry && dirEntry.status !== 'delisted') {
        return json(
          { ok: true, entry: { ...dirEntry, verificationState: 'unverified' } },
          200,
          env,
        );
      }
    }

    return json({ ok: true, entry: null }, 200, env);
  }

  // Register a pharmacy slug in the 1-hour D1 buffer + TempIndex sheet (no immediate rebuild).
  if (url.pathname === '/api/registry/register' && request.method === 'POST') {
    if (!env.HMAC_SECRET) {
      return json({ ok: false, error: 'Verification secret not configured.' }, 500, env);
    }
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
      getCallerIdentity(accessToken, env.HMAC_SECRET, fetchFn),
      verifySheetOwnership(sheetId, accessToken, fetchFn),
    ]);
    if (!caller.ownerHmac) {
      return json({ ok: false, error: 'Please sign in with Google again before claiming a link.' }, 401, env);
    }
    if (!ownsSheet) {
      return json({ ok: false, error: 'Unauthorized: you can only manage a link for your own pharmacy sheet.' }, 403, env);
    }

    const [licenseHmac, pharmacistHmac] = await Promise.all([
      computeDedupHmac(env.HMAC_SECRET, 'l', String(body.licenseHash ?? '')),
      computeDedupHmac(env.HMAC_SECRET, 'p', String(body.pharmacistRegHash ?? '')),
    ]);
    let phoneHmac = await computeDedupHmac(env.HMAC_SECRET, 'm', String(body.phoneHash ?? ''));
    const verifyCode = extractVerifyCode(body.verifyCode ?? '');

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
        phoneHmac = vRow.phone_hash.toLowerCase();
      }
    }

    let pending: PendingChangeRow[];
    let staticSlug: { username: string; sheetId: string; status: PharmacyStatus } | null;
    let staticOwner: { u: string; k: DedupKind } | null;
    let staticLic: { u: string; k: DedupKind } | null;
    let staticPharm: { u: string; k: DedupKind } | null;
    let staticPhone: { u: string; k: DedupKind } | null;
    try {
      [pending, staticSlug, staticOwner, staticLic, staticPharm, staticPhone] = await Promise.all([
        fetchPendingChanges(env),
        fetchStaticDirectoryEntry(env, username, fetchFn),
        fetchStaticHmacEntry(env, caller.ownerHmac, fetchFn),
        licenseHmac ? fetchStaticHmacEntry(env, licenseHmac, fetchFn) : Promise.resolve(null),
        pharmacistHmac ? fetchStaticHmacEntry(env, pharmacistHmac, fetchFn) : Promise.resolve(null),
        phoneHmac ? fetchStaticHmacEntry(env, phoneHmac, fetchFn) : Promise.resolve(null),
      ]);
    } catch {
      // Fail closed on static CDN outages/5xx so dedup can never be silently bypassed
      return json({ ok: false, error: 'Registry is temporarily unavailable. Please try again in a minute.' }, 503, env);
    }

    const activeByUser = new Map<string, { sheetId: string; ownerHmac: string; licenseHmac: string; pharmacistHmac: string; phoneHmac: string; status: PharmacyStatus }>();
    if (staticSlug && staticSlug.status !== 'delisted') {
      activeByUser.set(username, {
        sheetId: staticSlug.sheetId,
        ownerHmac: staticOwner?.u === username ? caller.ownerHmac : '',
        licenseHmac: staticLic?.u === username ? licenseHmac : '',
        pharmacistHmac: staticPharm?.u === username ? pharmacistHmac : '',
        phoneHmac: staticPhone?.u === username ? phoneHmac : '',
        status: staticSlug.status,
      });
    }
    const ensureEntry = (u: string) => {
      let e = activeByUser.get(u);
      if (!e) {
        e = { sheetId: '', ownerHmac: '', licenseHmac: '', pharmacistHmac: '', phoneHmac: '', status: 'active' };
        activeByUser.set(u, e);
      }
      return e;
    };
    if (staticOwner) {
      const ownerEntry = ensureEntry(staticOwner.u);
      ownerEntry.ownerHmac = caller.ownerHmac;
      if (!ownerEntry.sheetId && staticOwner.u !== username) {
        const ownerDir = await fetchStaticDirectoryEntry(env, staticOwner.u, fetchFn).catch(() => null);
        if (ownerDir && ownerDir.status !== 'delisted') {
          ownerEntry.sheetId = ownerDir.sheetId;
          ownerEntry.status = ownerDir.status;
        }
      }
    }
    if (staticLic) ensureEntry(staticLic.u).licenseHmac = licenseHmac;
    if (staticPharm) ensureEntry(staticPharm.u).pharmacistHmac = pharmacistHmac;
    if (staticPhone) ensureEntry(staticPhone.u).phoneHmac = phoneHmac;

    for (const ch of pending) {
      if (ch.action === 'delist') {
        activeByUser.delete(ch.username);
        continue;
      }
      activeByUser.set(ch.username, {
        sheetId: ch.sheetId,
        ownerHmac: ch.ownerHmac,
        licenseHmac: ch.licenseHmac,
        pharmacistHmac: ch.pharmacistHmac,
        phoneHmac: ch.phoneHmac,
        status: ch.status,
      });
    }

    for (const [u, info] of activeByUser.entries()) {
      if (info.sheetId === sheetId) {
        if (info.ownerHmac && info.ownerHmac !== caller.ownerHmac) {
          return json({ ok: false, error: 'Unauthorized: you can only manage a link for your own pharmacy sheet.' }, 403, env);
        }
        return json({ ok: true, username: u, verificationState: 'unverified' }, 200, env);
      }
    }

    const slugHit = activeByUser.get(username);
    if (slugHit && slugHit.sheetId !== sheetId) {
      return json({ ok: false, error: 'That name is already taken. Try another one.' }, 409, env);
    }

    for (const [u, info] of activeByUser.entries()) {
      if (info.ownerHmac && info.ownerHmac === caller.ownerHmac && info.sheetId !== sheetId) {
        return json(
          {
            ok: false,
            error: `This Google account already has an active pharmacy listing (${u}). Contact support to update or remove it.`,
          },
          409,
          env,
        );
      }
    }

    let licHitUser = '';
    let pharmHitUser = '';
    let phoneHitUser = '';
    for (const [u, info] of activeByUser.entries()) {
      if (info.sheetId === sheetId) continue;
      if (licenseHmac && info.licenseHmac === licenseHmac && !licHitUser) licHitUser = u;
      if (pharmacistHmac && info.pharmacistHmac === pharmacistHmac && !pharmHitUser) pharmHitUser = u;
      if (phoneHmac && info.phoneHmac === phoneHmac && !phoneHitUser) phoneHitUser = u;
    }

    if (licHitUser || pharmHitUser || phoneHitUser) {
      const collisionFields: string[] = [];
      if (licHitUser) collisionFields.push('drug license number');
      if (pharmHitUser) collisionFields.push('pharmacist registration number');
      if (phoneHitUser) collisionFields.push('verified mobile number');
      const errMsg = formatCollisionError(collisionFields);
      const nowIso = new Date(nowMs).toISOString();

      await env.VERIFY_DB.prepare(
        `INSERT INTO disputes (created_at, type, reason, username, sheet_id, license_hmac, reporter_contact, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
        .bind(
          nowIso,
          'duplicate_collision',
          `Duplicate ${collisionFields.join(', ')}`,
          licHitUser || pharmHitUser || phoneHitUser,
          sheetId,
          licHitUser ? licenseHmac : pharmHitUser ? pharmacistHmac : phoneHmac,
          caller.email,
          `Blocked duplicate claim on new sheetId ${sheetId}`,
        )
        .run()
        .catch(() => {});

      return json({ ok: false, duplicateCollision: true, collisionFields, error: errMsg }, 409, env);
    }

    const nowIso = new Date(nowMs).toISOString();
    const inserted = await env.VERIFY_DB.prepare(
      `INSERT INTO pending_changes
         (action, username, sheet_id, status, owner_hmac, license_hmac, pharmacist_hmac, phone_hmac, created_at)
       VALUES ('add', ?, ?, 'active', ?, ?, ?, ?, ?)
       RETURNING id`,
    )
      .bind(username, sheetId, caller.ownerHmac, licenseHmac, pharmacistHmac, phoneHmac, nowIso)
      .first<{ id: number }>();

    await notifyTempSheet(
      env,
      {
        action: 'temp_append',
        username,
        sheetId,
        status: 'active',
        createdAt: nowIso,
        changeId: inserted?.id ?? 0,
      },
      fetchFn,
    );

    return json({ ok: true, username, verificationState: 'unverified' }, 200, env);
  }

  // Delist an active listing owned by the caller (buffered for next conditional sync)
  if (url.pathname === '/api/registry/delist' && request.method === 'POST') {
    if (!env.HMAC_SECRET) {
      return json({ ok: false, error: 'Verification secret not configured.' }, 500, env);
    }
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
      getCallerIdentity(accessToken, env.HMAC_SECRET, fetchFn),
      verifySheetOwnership(sheetId, accessToken, fetchFn),
    ]);
    if (!caller.ownerHmac || !ownsSheet) {
      return json({ ok: false, error: 'Unauthorized: you can only manage a link for your own pharmacy sheet.' }, 403, env);
    }

    const pending = await fetchPendingChanges(env);
    let targetUsername = '';
    let targetStatus: PharmacyStatus = 'active';
    const delistedSet = new Set<string>();
    for (const ch of pending) {
      if (ch.action === 'delist') {
        delistedSet.add(ch.username);
        if (ch.username === targetUsername) targetUsername = '';
        continue;
      }
      delistedSet.delete(ch.username);
      if (ch.sheetId === sheetId && ch.ownerHmac === caller.ownerHmac) {
        targetUsername = ch.username;
        targetStatus = ch.status;
      }
    }

    if (!targetUsername) {
      const ownerStatic = await fetchStaticHmacEntry(env, caller.ownerHmac, fetchFn).catch(() => null);
      if (ownerStatic && !delistedSet.has(ownerStatic.u)) {
        const dirEntry = await fetchStaticDirectoryEntry(env, ownerStatic.u, fetchFn);
        if (dirEntry && dirEntry.status !== 'delisted') {
          targetUsername = dirEntry.username;
          targetStatus = dirEntry.status;
        }
      }
    }

    if (!targetUsername) {
      return json({ ok: false, error: 'No active listing found for this pharmacy.' }, 404, env);
    }
    if (targetStatus === 'suspended') {
      return json({ ok: false, error: 'This listing is suspended by the administrator and cannot be self-delisted.' }, 403, env);
    }

    const nowIso = new Date(nowMs).toISOString();
    const inserted = await env.VERIFY_DB.prepare(
      `INSERT INTO pending_changes
         (action, username, sheet_id, status, owner_hmac, license_hmac, pharmacist_hmac, phone_hmac, created_at)
       VALUES ('delist', ?, ?, 'delisted', ?, '', '', '', ?)
       RETURNING id`,
    )
      .bind(targetUsername, sheetId, caller.ownerHmac, nowIso)
      .first<{ id: number }>();

    await notifyTempSheet(
      env,
      {
        action: 'temp_append',
        username: targetUsername,
        sheetId: '',
        status: 'delisted',
        createdAt: nowIso,
        changeId: inserted?.id ?? 0,
      },
      fetchFn,
    );

    const sheetDeleted = await deleteOwnerSheet(sheetId, accessToken, fetchFn);
    return json({ ok: true, username: targetUsername, sheetDeleted }, 200, env);
  }

  // Submit a dispute report directly into D1
  if (url.pathname === '/api/registry/dispute' && request.method === 'POST') {
    if (!env.HMAC_SECRET) {
      return json({ ok: false, error: 'Verification secret not configured.' }, 500, env);
    }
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
    const normalizedLicHash = body.licenseNumber ? await hashComplianceId(body.licenseNumber) : '';
    const licenseHmac = normalizedLicHash
      ? await computeDedupHmac(env.HMAC_SECRET, 'l', normalizedLicHash)
      : '';
    const nowIso = new Date(nowMs).toISOString();
    await env.VERIFY_DB.prepare(
      `INSERT INTO disputes (created_at, type, reason, username, sheet_id, license_hmac, reporter_contact, note)
       VALUES (?, 'user_report', ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        nowIso,
        String(body.reason ?? 'Other').trim().slice(0, 120),
        normalizeUsername(body.username ?? ''),
        String(body.sheetId ?? '').trim().slice(0, 100),
        licenseHmac,
        reporterContact,
        String(body.note ?? '').trim().slice(0, 1000),
      )
      .run();
    return json({ ok: true }, 200, env);
  }

  // Fetch un-synced pending_changes for scripts/sync-registry.ts (requires EXPORT_TOKEN)
  if (url.pathname === '/api/registry/pending' && request.method === 'GET') {
    if (!verifyExportAuth(request, env)) {
      return json({ ok: false, error: 'Forbidden' }, 403, env);
    }
    const changes = await fetchPendingChanges(env);
    const lastId = changes.length > 0 ? changes[changes.length - 1].id : 0;
    return json({ ok: true, lastId, count: changes.length, changes }, 200, env);
  }

  // Acknowledge successful Git push + Pages deploy: deletes ONLY id <= lastId (1 SQL call)
  // and batch-clears matching rows from the TempIndex GAS Sheet.
  if (url.pathname === '/api/registry/ack' && request.method === 'POST') {
    if (!verifyExportAuth(request, env)) {
      return json({ ok: false, error: 'Forbidden' }, 403, env);
    }
    let body: { lastId?: number } = {};
    try {
      body = (await request.json()) as { lastId?: number };
    } catch {
      return json({ ok: false, error: 'Invalid JSON body.' }, 400, env);
    }
    const lastId = Number(body.lastId ?? 0);
    if (!Number.isInteger(lastId) || lastId <= 0) {
      return json({ ok: false, error: 'Invalid lastId.' }, 400, env);
    }
    await env.VERIFY_DB.prepare('DELETE FROM pending_changes WHERE id <= ?').bind(lastId).run();
    await notifyTempSheet(env, { action: 'temp_clear', maxChangeId: lastId }, fetchFn);
    return json({ ok: true, ackedUpTo: lastId }, 200, env);
  }

  return json({ ok: false, error: 'Not found' }, 404, env);
}

export default {
  fetch(request: Request, env: WebhookEnv): Promise<Response> {
    return handleWebhookRequest(request, env);
  },
  scheduled(_controller: { scheduledTime?: number }, env: WebhookEnv, ctx?: { waitUntil?: (p: Promise<unknown>) => void }): void {
    const work = handleScheduledSync(env);
    if (ctx?.waitUntil) ctx.waitUntil(work);
  },
};
