import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  buildTelegramShareUrl,
  buildTelegramVerifyUrl,
  buildWhatsAppShareUrl,
  buildWhatsAppVerifyUrl,
  extractVerifyCode,
  generateVerifyCode,
  normalizeIndianMobile,
  normalizeTelegramBotUsername,
  verifyInboundWhatsAppMatch,
  verifyTelegramContactPayload,
  type VerificationRecord,
} from '../src/pharmacistVerify.ts';
import {
  generateStatelessCode,
  handleWebhookRequest,
  parseStatelessCode,
  verifyStatelessCodeForPhone,
  type D1DatabaseLike,
  type D1PreparedStatementLike,
  type WebhookEnv,
} from '../worker/whatsapp-webhook.ts';

function createMockD1(): {
  db: D1DatabaseLike;
  rows: Map<string, { verified_at: number; expires_at: number; message_id: string | null }>;
  tgPending: Map<string, { code: string; expires_at: number }>;
  writeCount: () => number;
} {
  const rows = new Map<string, { verified_at: number; expires_at: number; message_id: string | null }>();
  const tgPending = new Map<string, { code: string; expires_at: number }>();
  let writes = 0;

  const db: D1DatabaseLike = {
    prepare(query: string): D1PreparedStatementLike {
      let args: unknown[] = [];
      const stmt: D1PreparedStatementLike = {
        bind(...values: unknown[]) {
          args = values;
          return stmt;
        },
        async first<T = Record<string, unknown>>() {
          if (query.startsWith('SELECT verified_at FROM verified_codes')) {
            const row = rows.get(String(args[0]));
            return row ? ({ verified_at: row.verified_at } as T) : null;
          }
          if (query.startsWith('SELECT code, expires_at FROM telegram_pending')) {
            const row = tgPending.get(String(args[0]));
            return row ? ({ code: row.code, expires_at: row.expires_at } as T) : null;
          }
          return null;
        },
        async all<T = Record<string, unknown>>() {
          return { results: [] as T[] };
        },
        async run() {
          if (query.startsWith('INSERT OR IGNORE INTO verified_codes')) {
            const [code, verified_at, expires_at, message_id] = args as [string, number, number, string | null];
            if (!rows.has(code)) {
              rows.set(code, { verified_at, expires_at, message_id });
              writes += 1;
            }
            return { success: true };
          }
          if (query.startsWith('INSERT OR REPLACE INTO telegram_pending')) {
            const [chat_id, code, expires_at] = args as [string, string, number];
            tgPending.set(chat_id, { code, expires_at });
            return { success: true };
          }
          if (query.startsWith('DELETE FROM telegram_pending')) {
            tgPending.delete(String(args[0]));
            return { success: true };
          }
          if (query.startsWith('DELETE FROM verified_codes')) {
            const cutoff = Number(args[0]);
            for (const [k, v] of rows.entries()) {
              if (v.expires_at < cutoff) rows.delete(k);
            }
            return { success: true };
          }
          return { success: true };
        },
      };
      return stmt;
    },
  };
  return { db, rows, tgPending, writeCount: () => writes };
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
assert.equal(normalizeIndianMobile('1234567890'), null);
assert.equal(normalizeIndianMobile('98765'), null);

// 2. Legacy code generation & extraction
const generated = generateVerifyCode();
assert.match(generated, /^VERIFY-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
assert.equal(extractVerifyCode(`hello ${generated.toLowerCase()} thanks`), generated);
assert.equal(extractVerifyCode('no code here'), null);

// 3. Stateless HMAC code helpers
const baseTime = 1_700_000_000_000;
const hmacSecret = 'test-hmac-secret-32-chars-minimum!';
const stateless = await generateStatelessCode(hmacSecret, '919876543210', baseTime);
assert.match(stateless.code, /^VERIFY-[0-9A-Z]{4,12}-[0-9A-F]{10}$/);
assert.equal(extractVerifyCode(`hi ${stateless.code.toLowerCase()}!`), stateless.code);
assert.ok(parseStatelessCode(stateless.code));
assert.equal(parseStatelessCode('VERIFY-BAD'), null);

// Valid phone passes HMAC check
const hmacOk = await verifyStatelessCodeForPhone(hmacSecret, stateless.code, '919876543210', baseTime + 1000);
assert.equal(hmacOk.ok, true);

// Wrong phone fails HMAC check
const hmacWrongPhone = await verifyStatelessCodeForPhone(hmacSecret, stateless.code, '919000011111', baseTime + 1000);
assert.equal(hmacWrongPhone.ok, false);
assert.equal(hmacWrongPhone.reason, 'signature_mismatch');

// Tampered signature fails
const tampered = stateless.code.slice(0, -1) + (stateless.code.endsWith('0') ? '1' : '0');
const hmacTampered = await verifyStatelessCodeForPhone(hmacSecret, tampered, '919876543210', baseTime + 1000);
assert.equal(hmacTampered.ok, false);
assert.equal(hmacTampered.reason, 'signature_mismatch');

// Expired code fails
const hmacExpired = await verifyStatelessCodeForPhone(hmacSecret, stateless.code, '919876543210', stateless.expiresAt + 1000);
assert.equal(hmacExpired.ok, false);
assert.equal(hmacExpired.reason, 'expired');

// 4. URL builders
const verifyUrl = buildWhatsAppVerifyUrl('919111122222', stateless.code);
assert.equal(verifyUrl, `https://wa.me/919111122222?text=${encodeURIComponent(stateless.code)}`);
const shareUrl = buildWhatsAppShareUrl('9876543210', 'Shivam Medical', verifyUrl);
assert.ok(shareUrl.startsWith('https://wa.me/919876543210?text='));
assert.ok(shareUrl.includes(encodeURIComponent(verifyUrl)));

// 5. Pure legacy match helper edge cases
const pendingRecord: VerificationRecord = {
  code: 'VERIFY-AB23CD',
  phone: '919876543210',
  pharmacyName: 'Shivam Medical',
  status: 'pending',
  createdAt: baseTime,
  expiresAt: baseTime + 60_000,
};
assert.equal(verifyInboundWhatsAppMatch(pendingRecord, '919000011111', 'VERIFY-AB23CD', baseTime + 1000).ok, false);
assert.equal(verifyInboundWhatsAppMatch(pendingRecord, '919876543210', 'VERIFY-ZZZZZZ', baseTime + 1000).ok, false);
assert.equal(verifyInboundWhatsAppMatch(pendingRecord, '919876543210', 'VERIFY-AB23CD', baseTime + 61_000).ok, false);
const okMatch = verifyInboundWhatsAppMatch(pendingRecord, '919876543210', 'verify-ab23cd', baseTime + 5000);
assert.equal(okMatch.ok, true);
assert.equal(verifyInboundWhatsAppMatch(okMatch.record, '919876543210', 'VERIFY-AB23CD', baseTime + 6000).ok, false);

// 6. Full Cloudflare Worker handler end-to-end (Stateless HMAC + D1)
const mockD1 = createMockD1();
const replies: Array<{ to: string; body: string }> = [];
const mockSendReply = async (_env: WebhookEnv, to: string, body: string) => {
  replies.push({ to, body });
  return true;
};
const env: WebhookEnv = {
  VERIFY_DB: mockD1.db,
  META_VERIFY_TOKEN: 'secret-token-123',
  WA_BUSINESS_NUMBER: '919111122222',
  HMAC_SECRET: hmacSecret,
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

// POST /api/verify/start -> MUST perform 0 D1 writes!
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
assert.equal(mockD1.writeCount(), 0, 'start must perform 0 D1 writes');
const startData = (await startRes.json()) as { ok: boolean; code: string; waVerifyUrl: string; expiresAt: number };
assert.equal(startData.ok, true);
assert.match(startData.code, /^VERIFY-[0-9A-Z]{4,12}-[0-9A-F]{10}$/);
assert.ok(startData.waVerifyUrl.includes('919111122222'));

// GET /api/verify/status -> pending (no phone leak)
const statusPendingRes = await handleWebhookRequest(
  new Request(`https://example.com/api/verify/status?code=${encodeURIComponent(startData.code)}`),
  env,
  baseTime + 1000,
  mockSendReply,
);
const statusPending = (await statusPendingRes.json()) as Record<string, unknown>;
assert.equal(statusPending.status, 'pending');
assert.equal('phone' in statusPending, false);

// GET /api/verify/status -> expired after TTL
const statusExpiredRes = await handleWebhookRequest(
  new Request(`https://example.com/api/verify/status?code=${encodeURIComponent(startData.code)}`),
  env,
  startData.expiresAt + 5000,
  mockSendReply,
);
assert.equal(((await statusExpiredRes.json()) as { status: string }).status, 'expired');

// GET /api/verify/status -> malformed code returns not_found
const statusBadRes = await handleWebhookRequest(
  new Request('https://example.com/api/verify/status?code=INVALID'),
  env,
  baseTime + 1000,
  mockSendReply,
);
assert.equal(((await statusBadRes.json()) as { status: string }).status, 'not_found');

// POST /webhook with invalid Meta signature -> 401
const webhookPayloadWrongPhone = JSON.stringify({
  entry: [
    {
      changes: [
        {
          value: {
            messages: [{ id: 'wamid.wrong', from: '919000011111', type: 'text', text: { body: startData.code } }],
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
assert.equal(mockD1.writeCount(), 0);

// POST /webhook from wrong phone -> 0 D1 writes, mismatch reply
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
assert.equal(mockD1.writeCount(), 0);
assert.equal(replies.length, 1);
assert.equal(replies[0].to, '919000011111');
assert.ok(replies[0].body.includes('registered pharmacist'));

// POST /webhook from matching pharmacist phone -> exactly 1 D1 write, verified!
const webhookPayloadGood = JSON.stringify({
  entry: [
    {
      changes: [
        {
          value: {
            messages: [{ id: 'wamid.good1', from: '919876543210', type: 'text', text: { body: startData.code } }],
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
assert.equal(mockD1.writeCount(), 1, 'valid webhook must write exactly 1 D1 row');
assert.equal(replies.length, 2);
assert.equal(replies[1].to, '919876543210');
assert.ok(replies[1].body.includes('Verified'));

// Replay of same code -> still 1 row (INSERT OR IGNORE keeps original verified_at)
await handleWebhookRequest(
  new Request('https://example.com/webhook', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Hub-Signature-256': signBody(webhookPayloadGood, env.META_APP_SECRET!),
    },
    body: webhookPayloadGood,
  }),
  env,
  baseTime + 4000,
  mockSendReply,
);
assert.equal(mockD1.writeCount(), 1, 'replay must not create duplicate row');

// GET /api/verify/status -> verified (original timestamp preserved, no phone leak)
const statusVerifiedRes = await handleWebhookRequest(
  new Request(`https://example.com/api/verify/status?code=${encodeURIComponent(startData.code)}`),
  env,
  baseTime + 5000,
  mockSendReply,
);
const statusVerified = (await statusVerifiedRes.json()) as Record<string, unknown>;
assert.equal(statusVerified.status, 'verified');
assert.equal(statusVerified.verifiedAt, baseTime + 3000);
assert.equal('phone' in statusVerified, false);

console.log('All stateless HMAC + D1 reverse-WhatsApp verification tests passed.');

// 7. Telegram unit helpers + anti-spoofing validation
assert.equal(normalizeTelegramBotUsername('@MyPharmBot'), 'MyPharmBot');
assert.equal(
  buildTelegramVerifyUrl('@MyPharmBot', stateless.code),
  `https://t.me/MyPharmBot?start=${encodeURIComponent(stateless.code)}`,
);
const tgShare = buildTelegramShareUrl('Shivam Medical', 'https://t.me/MyPharmBot?start=VERIFY-123');
assert.ok(tgShare.startsWith('https://t.me/share/url?url='));
assert.equal(verifyTelegramContactPayload(null, 123).ok, false);
assert.equal(verifyTelegramContactPayload({ phone_number: '+919876543210' }, 123).ok, false); // missing user_id
assert.equal(verifyTelegramContactPayload({ phone_number: '+919876543210', user_id: 999 }, 123).ok, false); // spoofed
const tgContactOk = verifyTelegramContactPayload({ phone_number: '+919876543210', user_id: 123 }, 123);
assert.equal(tgContactOk.ok, true);
if (tgContactOk.ok) assert.equal(tgContactOk.phone, '919876543210');

// 8. Full Telegram webhook flow inside same Worker
const tgD1 = createMockD1();
const tgReplies: Array<{ chatId: string | number; text: string; replyMarkup?: Record<string, unknown> }> = [];
const mockSendTg = async (
  _env: WebhookEnv,
  chatId: string | number,
  text: string,
  replyMarkup?: Record<string, unknown>,
) => {
  tgReplies.push({ chatId, text, replyMarkup });
  return true;
};
const tgEnv: WebhookEnv = {
  ...env,
  VERIFY_DB: tgD1.db,
  TELEGRAM_BOT_USERNAME: '@PharmasoftVerifyBot',
  TELEGRAM_WEBHOOK_SECRET: 'tg-secret-xyz',
};

// /api/verify/start returns both WhatsApp and Telegram URLs
const tgStartRes = await handleWebhookRequest(
  new Request('https://example.com/api/verify/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pharmacistPhone: '9876543210', pharmacyName: 'Shivam Medical' }),
  }),
  tgEnv,
  baseTime,
  mockSendReply,
  { sendTelegramReply: mockSendTg },
);
const tgStartData = (await tgStartRes.json()) as {
  ok: boolean;
  code: string;
  waVerifyUrl: string;
  tgVerifyUrl?: string;
  tgShareUrl?: string;
};
assert.equal(tgStartData.ok, true);
assert.equal(tgStartData.tgVerifyUrl, `https://t.me/PharmasoftVerifyBot?start=${encodeURIComponent(tgStartData.code)}`);
assert.ok(tgStartData.tgShareUrl?.startsWith('https://t.me/share/url?url='));

// Wrong Telegram secret -> 401
const badTgSecretRes = await handleWebhookRequest(
  new Request('https://example.com/telegram/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': 'wrong' },
    body: JSON.stringify({ message: { chat: { id: 55 }, from: { id: 55 }, text: `/start ${tgStartData.code}` } }),
  }),
  tgEnv,
  baseTime + 1000,
  mockSendReply,
  { sendTelegramReply: mockSendTg },
);
assert.equal(badTgSecretRes.status, 401);

// Valid /start <CODE> -> stores telegram_pending + sends request_contact keyboard
const tgStartCmdRes = await handleWebhookRequest(
  new Request('https://example.com/telegram/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': 'tg-secret-xyz' },
    body: JSON.stringify({ message: { message_id: 1, chat: { id: 55 }, from: { id: 55 }, text: `/start ${tgStartData.code}` } }),
  }),
  tgEnv,
  baseTime + 1000,
  mockSendReply,
  { sendTelegramReply: mockSendTg },
);
assert.equal(tgStartCmdRes.status, 200);
assert.equal(tgD1.tgPending.get('55')?.code, tgStartData.code);
assert.ok(tgReplies[0].replyMarkup && 'keyboard' in tgReplies[0].replyMarkup);

// Spoofed forwarded contact -> rejected, 0 verified_codes writes
await handleWebhookRequest(
  new Request('https://example.com/telegram/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': 'tg-secret-xyz' },
    body: JSON.stringify({
      message: {
        message_id: 2,
        chat: { id: 55 },
        from: { id: 55 },
        contact: { phone_number: '+919876543210', user_id: 999 },
      },
    }),
  }),
  tgEnv,
  baseTime + 1500,
  mockSendReply,
  { sendTelegramReply: mockSendTg },
);
assert.equal(tgD1.writeCount(), 0);
assert.ok(tgReplies[1].text.includes('Share my phone number'));

// Wrong phone number -> rejected, 0 verified_codes writes
await handleWebhookRequest(
  new Request('https://example.com/telegram/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': 'tg-secret-xyz' },
    body: JSON.stringify({
      message: {
        message_id: 3,
        chat: { id: 55 },
        from: { id: 55 },
        contact: { phone_number: '+919000011111', user_id: 55 },
      },
    }),
  }),
  tgEnv,
  baseTime + 2000,
  mockSendReply,
  { sendTelegramReply: mockSendTg },
);
assert.equal(tgD1.writeCount(), 0);
assert.ok(tgReplies[2].text.includes('registered pharmacist'));

// Matching phone & matching user_id -> 1 verified_codes write, pending cleared, status verified!
await handleWebhookRequest(
  new Request('https://example.com/telegram/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': 'tg-secret-xyz' },
    body: JSON.stringify({
      message: {
        message_id: 4,
        chat: { id: 55 },
        from: { id: 55 },
        contact: { phone_number: '+919876543210', user_id: 55 },
      },
    }),
  }),
  tgEnv,
  baseTime + 3000,
  mockSendReply,
  { sendTelegramReply: mockSendTg },
);
assert.equal(tgD1.writeCount(), 1);
assert.equal(tgD1.tgPending.has('55'), false);
assert.ok(tgReplies[3].text.includes('Verified'));

const tgStatusRes = await handleWebhookRequest(
  new Request(`https://example.com/api/verify/status?code=${encodeURIComponent(tgStartData.code)}`),
  tgEnv,
  baseTime + 4000,
  mockSendReply,
  { sendTelegramReply: mockSendTg },
);
const tgStatus = (await tgStatusRes.json()) as Record<string, unknown>;
assert.equal(tgStatus.status, 'verified');
assert.equal('phone' in tgStatus, false);

console.log('All Telegram verification tests passed.');
