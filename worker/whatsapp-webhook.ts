import {
  buildWhatsAppShareUrl,
  buildWhatsAppVerifyUrl,
  DEFAULT_VERIFY_TTL_MS,
  extractVerifyCode,
  normalizeIndianMobile,
} from '../src/pharmacistVerify.ts';

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(): Promise<T | null>;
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
}

const STATELESS_CODE_REGEX = /^VERIFY-([0-9A-Z]{4,12})-([0-9A-F]{10})$/;
const VERIFIED_RETENTION_MS = 24 * 60 * 60 * 1000; // keep verified status 24h for UI confirmation

function corsHeaders(env: WebhookEnv): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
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

export async function handleWebhookRequest(
  request: Request,
  env: WebhookEnv,
  nowMs = Date.now(),
  fetchReply: typeof sendOptionalReply = sendOptionalReply,
): Promise<Response> {
  const url = new URL(request.url);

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
    console.log('[webhook] post received', { hasSig: Boolean(sigHeader), bodyLen: rawBody.length });
    if (env.META_APP_SECRET) {
      const validSig = await verifyMetaSignature(rawBody, sigHeader, env.META_APP_SECRET);
      if (!validSig) {
        console.log('[webhook] invalid Meta signature');
        return new Response('Invalid signature', { status: 401 });
      }
    }

    let payload: MetaWebhookPayload;
    try {
      payload = JSON.parse(rawBody) as MetaWebhookPayload;
    } catch {
      console.log('[webhook] invalid JSON body');
      return new Response('Bad Request', { status: 400 });
    }

    const messages =
      payload.entry?.flatMap((e) => e.changes ?? []).flatMap((c) => c.value?.messages ?? []) ?? [];
    console.log('[webhook] parsed messages', { count: messages.length });

    for (const msg of messages) {
      if (msg.type !== 'text' || !msg.from || !msg.text?.body) {
        console.log('[webhook] skipped non-text or incomplete message', { type: msg.type });
        continue;
      }
      const extracted = extractVerifyCode(msg.text.body);
      if (!extracted) {
        console.log('[webhook] no verify code found in text');
        continue;
      }
      const check = await verifyStatelessCodeForPhone(env.HMAC_SECRET, extracted, msg.from, nowMs);
      console.log('[webhook] verify check', { ok: check.ok, reason: check.ok ? 'ok' : check.reason });
      if (check.ok) {
        // Atomic replay-safe insert (PRIMARY KEY on code). Propagate DB errors (500) so Meta retries.
        await env.VERIFY_DB.prepare(
          'INSERT OR IGNORE INTO verified_codes (code, verified_at, expires_at, message_id) VALUES (?, ?, ?, ?)',
        )
          .bind(check.code, nowMs, nowMs + VERIFIED_RETENTION_MS, msg.id ?? null)
          .run();
        console.log('[webhook] stored verified code');

        // Opportunistic cleanup of expired rows (~1% of verified inserts)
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

  return json({ ok: false, error: 'Not found' }, 404, env);
}

export default {
  fetch(request: Request, env: WebhookEnv): Promise<Response> {
    return handleWebhookRequest(request, env);
  },
};
