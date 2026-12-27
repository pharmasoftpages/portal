import {
  buildWhatsAppShareUrl,
  buildWhatsAppVerifyUrl,
  DEFAULT_VERIFY_TTL_MS,
  extractVerifyCode,
  generateVerifyCode,
  normalizeIndianMobile,
  verifyInboundWhatsAppMatch,
  type VerificationRecord,
} from '../src/pharmacistVerify.ts';

export interface KVStore {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void>;
}

export interface WebhookEnv {
  VERIFY_KV: KVStore;
  META_VERIFY_TOKEN: string;
  WA_BUSINESS_NUMBER: string;
  META_APP_SECRET?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  ALLOWED_ORIGIN?: string;
}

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

async function verifyMetaSignature(rawBody: string, header: string | null, secret: string): Promise<boolean> {
  if (!header || !header.startsWith('sha256=')) return false;
  const expectedHex = header.slice('sha256='.length).trim().toLowerCase();
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(rawBody));
  const actualHex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  if (actualHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHex.length; i++) {
    diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return diff === 0;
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

  // Step 2: Owner requests a new verification code & wa.me link
  if (url.pathname === '/api/verify/start' && request.method === 'POST') {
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
    const code = generateVerifyCode();
    const record: VerificationRecord = {
      code,
      phone,
      pharmacyName,
      status: 'pending',
      createdAt: nowMs,
      expiresAt: nowMs + DEFAULT_VERIFY_TTL_MS,
    };
    await env.VERIFY_KV.put(`code:${code}`, JSON.stringify(record), {
      expirationTtl: Math.ceil(DEFAULT_VERIFY_TTL_MS / 1000) + 300,
    });
    const waVerifyUrl = buildWhatsAppVerifyUrl(env.WA_BUSINESS_NUMBER, code);
    const waShareUrl = buildWhatsAppShareUrl(phone, pharmacyName, waVerifyUrl);
    return json(
      { ok: true, code, waVerifyUrl, waShareUrl, expiresAt: record.expiresAt },
      200,
      env,
    );
  }

  // Step 3: Frontend polls status without exposing the pharmacist's phone number
  if (url.pathname === '/api/verify/status' && request.method === 'GET') {
    const code = extractVerifyCode(url.searchParams.get('code') ?? '');
    if (!code) {
      return json({ status: 'not_found' }, 200, env);
    }
    const raw = await env.VERIFY_KV.get(`code:${code}`);
    if (!raw) {
      return json({ status: 'not_found' }, 200, env);
    }
    const record = JSON.parse(raw) as VerificationRecord;
    if (record.status === 'verified') {
      return json({ status: 'verified', verifiedAt: record.verifiedAt }, 200, env);
    }
    if (nowMs > record.expiresAt) {
      return json({ status: 'expired' }, 200, env);
    }
    return json({ status: 'pending' }, 200, env);
  }

  // Step 4: Meta forwards inbound WhatsApp messages here ($0 inbound)
  if (url.pathname === '/webhook' && request.method === 'POST') {
    const rawBody = await request.text();
    if (env.META_APP_SECRET) {
      const validSig = await verifyMetaSignature(
        rawBody,
        request.headers.get('X-Hub-Signature-256'),
        env.META_APP_SECRET,
      );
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
      const code = extractVerifyCode(msg.text.body);
      if (!code) continue;
      const raw = await env.VERIFY_KV.get(`code:${code}`);
      const record = raw ? (JSON.parse(raw) as VerificationRecord) : null;
      const result = verifyInboundWhatsAppMatch(record, msg.from, msg.text.body, nowMs);
      if (result.ok) {
        await env.VERIFY_KV.put(`code:${code}`, JSON.stringify(result.record), {
          expirationTtl: 86400, // keep verified status for 24h so UI can confirm
        });
        await fetchReply(
          env,
          result.record.phone,
          `Verified for ${result.record.pharmacyName || 'pharmacy'}. You can close WhatsApp now.`,
        );
      } else if (result.reason === 'phone_mismatch') {
        await fetchReply(
          env,
          msg.from,
          'This verification link must be sent from the registered pharmacist mobile number.',
        );
      }
    }

    // Always return 200 quickly so Meta does not retry-storm the webhook
    return new Response('EVENT_RECEIVED', { status: 200 });
  }

  return json({ ok: false, error: 'Not found' }, 404, env);
}

export default {
  fetch(request: Request, env: WebhookEnv): Promise<Response> {
    return handleWebhookRequest(request, env);
  },
};
