import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  buildWhatsAppShareUrl,
  buildWhatsAppVerifyUrl,
  extractVerifyCode,
  generateVerifyCode,
  normalizeIndianMobile,
  verifyInboundWhatsAppMatch,
  type VerificationRecord,
} from '../src/pharmacistVerify.ts';
import { handleWebhookRequest, type KVStore, type WebhookEnv } from '../worker/whatsapp-webhook.ts';

function createMockKV(): KVStore {
  const store = new Map<string, string>();
  return {
    async get(key) {
      return store.get(key) ?? null;
    },
    async put(key, value) {
      store.set(key, value);
    },
  };
}

function signBody(body: string, secret: string): string {
  const hmac = crypto.createHmac('sha256', secret).update(body).digest('hex');
  return `sha256=${hmac}`;
}

// 1. Mobile normalization
assert.equal(normalizeIndianMobile('9876543210'), '919876543210');
assert.equal(normalizeIndianMobile('+91 98765-43210'), '919876543210');
assert.equal(normalizeIndianMobile('09876543210'), '919876543210');
assert.equal(normalizeIndianMobile('919876543210'), '919876543210');
assert.equal(normalizeIndianMobile('1234567890'), null); // invalid prefix
assert.equal(normalizeIndianMobile('98765'), null); // too short

// 2. Code generation & extraction
const generated = generateVerifyCode();
assert.match(generated, /^VERIFY-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
assert.equal(extractVerifyCode(`hello ${generated.toLowerCase()} thanks`), generated);
assert.equal(extractVerifyCode('no code here'), null);

// 3. URL builders
const verifyUrl = buildWhatsAppVerifyUrl('919111122222', generated);
assert.equal(verifyUrl, `https://wa.me/919111122222?text=${encodeURIComponent(generated)}`);
const shareUrl = buildWhatsAppShareUrl('9876543210', 'Shivam Medical', verifyUrl);
assert.ok(shareUrl.startsWith('https://wa.me/919876543210?text='));
assert.ok(shareUrl.includes(encodeURIComponent(verifyUrl)));

// 4. Pure match validation edge cases
const baseTime = 1_700_000_000_000;
const pendingRecord: VerificationRecord = {
  code: 'VERIFY-AB23CD',
  phone: '919876543210',
  pharmacyName: 'Shivam Medical',
  status: 'pending',
  createdAt: baseTime,
  expiresAt: baseTime + 60_000,
};

// Wrong sender (owner sending from own phone)
const wrongPhone = verifyInboundWhatsAppMatch(pendingRecord, '919000011111', 'VERIFY-AB23CD', baseTime + 1000);
assert.equal(wrongPhone.ok, false);
assert.equal(wrongPhone.reason, 'phone_mismatch');

// Wrong code
const wrongCode = verifyInboundWhatsAppMatch(pendingRecord, '919876543210', 'VERIFY-ZZZZZZ', baseTime + 1000);
assert.equal(wrongCode.ok, false);
assert.equal(wrongCode.reason, 'code_mismatch');

// Expired
const expired = verifyInboundWhatsAppMatch(pendingRecord, '919876543210', 'VERIFY-AB23CD', baseTime + 61_000);
assert.equal(expired.ok, false);
assert.equal(expired.reason, 'expired');

// Exact match succeeds
const okMatch = verifyInboundWhatsAppMatch(pendingRecord, '919876543210', 'verify-ab23cd', baseTime + 5000);
assert.equal(okMatch.ok, true);
assert.equal(okMatch.record.status, 'verified');
assert.equal(okMatch.record.verifiedAt, baseTime + 5000);

// Replay rejected
const replay = verifyInboundWhatsAppMatch(okMatch.record, '919876543210', 'VERIFY-AB23CD', baseTime + 6000);
assert.equal(replay.ok, false);
assert.equal(replay.reason, 'already_verified');

// 5. Full Cloudflare Worker handler end-to-end
const kv = createMockKV();
const replies: Array<{ to: string; body: string }> = [];
const mockSendReply = async (_env: WebhookEnv, to: string, body: string) => {
  replies.push({ to, body });
  return true;
};
const env: WebhookEnv = {
  VERIFY_KV: kv,
  META_VERIFY_TOKEN: 'secret-token-123',
  WA_BUSINESS_NUMBER: '919111122222',
  META_APP_SECRET: 'app-secret-xyz',
  ALLOWED_ORIGIN: 'https://pharmasoft.pages.dev',
};

// GET /webhook challenge pass & fail
const goodChallenge = await handleWebhookRequest(
  new Request('https://example.com/webhook?hub.mode=subscribe&hub.verify_token=secret-token-123&hub.challenge=CHAL99'),
  env,
  baseTime,
  mockSendReply,
);
assert.equal(goodChallenge.status, 200);
assert.equal(await goodChallenge.text(), 'CHAL99');

const badChallenge = await handleWebhookRequest(
  new Request('https://example.com/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=CHAL99'),
  env,
  baseTime,
  mockSendReply,
);
assert.equal(badChallenge.status, 403);

// POST /api/verify/start
const startRes = await handleWebhookRequest(
  new Request('https://example.com/api/verify/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pharmacistPhone: '9876543210', pharmacyName: 'Shivam Medical' }),
  }),
  env,
  baseTime,
  mockSendReply,
);
assert.equal(startRes.status, 200);
const startData = (await startRes.json()) as { ok: boolean; code: string; waVerifyUrl: string; waShareUrl: string };
assert.equal(startData.ok, true);
assert.match(startData.code, /^VERIFY-[A-Z0-9]{6}$/);
assert.ok(startData.waVerifyUrl.includes('919111122222'));

// GET /api/verify/status -> pending (and no phone leak)
const statusPendingRes = await handleWebhookRequest(
  new Request(`https://example.com/api/verify/status?code=${encodeURIComponent(startData.code)}`),
  env,
  baseTime + 1000,
  mockSendReply,
);
const statusPending = (await statusPendingRes.json()) as Record<string, unknown>;
assert.equal(statusPending.status, 'pending');
assert.equal('phone' in statusPending, false);

// POST /webhook with invalid signature -> 401
const webhookPayloadWrongPhone = JSON.stringify({
  entry: [
    {
      changes: [
        {
          value: {
            messages: [{ from: '919000011111', type: 'text', text: { body: startData.code } }],
          },
        },
      ],
    },
  ],
});
const badSigRes = await handleWebhookRequest(
  new Request('https://example.com/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Hub-Signature-256': 'sha256=deadbeef' },
    body: webhookPayloadWrongPhone,
  }),
  env,
  baseTime + 2000,
  mockSendReply,
);
assert.equal(badSigRes.status, 401);

// POST /webhook from wrong phone -> stays pending, sends mismatch notice
const wrongSenderRes = await handleWebhookRequest(
  new Request('https://example.com/webhook', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Hub-Signature-256': signBody(webhookPayloadWrongPhone, env.META_APP_SECRET!),
    },
    body: webhookPayloadWrongPhone,
  }),
  env,
  baseTime + 2000,
  mockSendReply,
);
assert.equal(wrongSenderRes.status, 200);
assert.equal(replies.length, 1);
assert.equal(replies[0].to, '919000011111');
assert.ok(replies[0].body.includes('registered pharmacist'));

// POST /webhook from matching pharmacist phone -> verified!
const webhookPayloadGood = JSON.stringify({
  entry: [
    {
      changes: [
        {
          value: {
            messages: [{ from: '919876543210', type: 'text', text: { body: startData.code } }],
          },
        },
      ],
    },
  ],
});
const goodSenderRes = await handleWebhookRequest(
  new Request('https://example.com/webhook', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Hub-Signature-256': signBody(webhookPayloadGood, env.META_APP_SECRET!),
    },
    body: webhookPayloadGood,
  }),
  env,
  baseTime + 3000,
  mockSendReply,
);
assert.equal(goodSenderRes.status, 200);
assert.equal(replies.length, 2);
assert.equal(replies[1].to, '919876543210');
assert.ok(replies[1].body.includes('Verified'));

// GET /api/verify/status -> verified (still no phone leak)
const statusVerifiedRes = await handleWebhookRequest(
  new Request(`https://example.com/api/verify/status?code=${encodeURIComponent(startData.code)}`),
  env,
  baseTime + 4000,
  mockSendReply,
);
const statusVerified = (await statusVerifiedRes.json()) as Record<string, unknown>;
assert.equal(statusVerified.status, 'verified');
assert.equal(statusVerified.verifiedAt, baseTime + 3000);
assert.equal('phone' in statusVerified, false);

console.log('All reverse-WhatsApp verification tests passed.');
