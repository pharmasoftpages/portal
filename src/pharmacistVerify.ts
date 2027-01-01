export type VerifyStatus = 'pending' | 'verified' | 'expired' | 'not_found';

export interface VerificationRecord {
  code: string;
  phone: string; // normalized 91XXXXXXXXXX
  pharmacyName: string;
  status: 'pending' | 'verified';
  createdAt: number;
  expiresAt: number;
  verifiedAt?: number;
}

export type VerifyMatchResult =
  | { ok: true; record: VerificationRecord }
  | { ok: false; reason: 'not_found' | 'already_verified' | 'expired' | 'code_mismatch' | 'phone_mismatch'; message: string };

export const DEFAULT_VERIFY_TTL_MS = 15 * 60 * 1000; // 15 minutes
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_REGEX = /\b(VERIFY-(?:[0-9A-Z]{4,12}-[0-9A-F]{10}|[A-Z0-9]{6}))\b/i;

/**
 * Normalizes an Indian mobile number to WhatsApp E.164 digits without '+' (91XXXXXXXXXX).
 * Returns null if the input is not a valid 10-digit Indian mobile number starting with 6-9.
 */
export function normalizeIndianMobile(raw: string): string | null {
  const digits = String(raw ?? '').replace(/\D+/g, '');
  let local = '';
  if (digits.length === 10) {
    local = digits;
  } else if (digits.length === 11 && digits.startsWith('0')) {
    local = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith('91')) {
    local = digits.slice(2);
  } else {
    return null;
  }
  if (!/^[6-9]\d{9}$/.test(local)) return null;
  return `91${local}`;
}

export function generateVerifyCode(): string {
  const bytes = new Uint8Array(6);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = '';
  for (const b of bytes) {
    suffix += CODE_ALPHABET[b % CODE_ALPHABET.length];
  }
  return `VERIFY-${suffix}`;
}

export function extractVerifyCode(text: string): string | null {
  const match = String(text ?? '').match(CODE_REGEX);
  return match ? match[1].toUpperCase() : null;
}

export function buildWhatsAppVerifyUrl(businessNumber: string, code: string): string {
  const normalized = normalizeIndianMobile(businessNumber) ?? businessNumber.replace(/\D+/g, '');
  return `https://wa.me/${normalized}?text=${encodeURIComponent(code.trim().toUpperCase())}`;
}

export function normalizeTelegramBotUsername(raw: string): string {
  return String(raw ?? '').trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9_]/g, '');
}

export function buildTelegramVerifyUrl(botUsername: string, code: string): string {
  const cleanBot = normalizeTelegramBotUsername(botUsername);
  if (!cleanBot) return '';
  return `https://t.me/${cleanBot}?start=${encodeURIComponent(code.trim().toUpperCase())}`;
}

export function buildTelegramShareUrl(pharmacyName: string, verifyUrl: string): string {
  const shop = pharmacyName.trim() || 'our pharmacy';
  const msg = `Please confirm you are the appointed pharmacist for ${shop} on the UPFSDA portal by opening this Telegram bot link, tapping Start, and sharing your phone number.`;
  return `https://t.me/share/url?url=${encodeURIComponent(verifyUrl)}&text=${encodeURIComponent(msg)}`;
}

export interface TelegramContactLike {
  phone_number?: string;
  user_id?: number;
}

export type TelegramContactValidation =
  | { ok: true; phone: string }
  | { ok: false; reason: 'missing_contact' | 'spoofed_contact' | 'invalid_phone'; message: string };

/**
 * Validates a Telegram contact card against the message sender's user ID.
 * Rejects forwarded contacts (where contact.user_id is missing or !== msg.from.id).
 */
export function verifyTelegramContactPayload(
  contact: TelegramContactLike | null | undefined,
  senderUserId: number | undefined,
): TelegramContactValidation {
  if (!contact || !contact.phone_number) {
    return { ok: false, reason: 'missing_contact', message: 'No phone number was shared.' };
  }
  if (typeof senderUserId !== 'number' || typeof contact.user_id !== 'number' || contact.user_id !== senderUserId) {
    return {
      ok: false,
      reason: 'spoofed_contact',
      message: 'Please tap the "Share my phone number" button to share your own Telegram number.',
    };
  }
  const phone = normalizeIndianMobile(contact.phone_number);
  if (!phone) {
    return {
      ok: false,
      reason: 'invalid_phone',
      message: 'Only valid 10-digit Indian mobile numbers (+91) can be verified.',
    };
  }
  return { ok: true, phone };
}

export function buildWhatsAppShareUrl(
  pharmacistMobile: string,
  pharmacyName: string,
  verifyUrl: string,
): string {
  const normalized = normalizeIndianMobile(pharmacistMobile);
  const target = normalized ? `https://wa.me/${normalized}` : 'https://wa.me/';
  const shop = pharmacyName.trim() || 'our pharmacy';
  const msg = `Please confirm you are the appointed pharmacist for ${shop} on the UPFSDA portal by tapping this link and pressing Send on WhatsApp:\n${verifyUrl}`;
  return `${target}?text=${encodeURIComponent(msg)}`;
}

export function verifyInboundWhatsAppMatch(
  record: VerificationRecord | null | undefined,
  fromPhoneRaw: string,
  messageText: string,
  nowMs = Date.now(),
): VerifyMatchResult {
  if (!record) {
    return { ok: false, reason: 'not_found', message: 'Verification code not found.' };
  }
  if (record.status === 'verified') {
    return { ok: false, reason: 'already_verified', message: 'This code was already verified.' };
  }
  if (nowMs > record.expiresAt) {
    return { ok: false, reason: 'expired', message: 'This verification code has expired.' };
  }
  const extracted = extractVerifyCode(messageText);
  if (!extracted || extracted !== record.code.toUpperCase()) {
    return { ok: false, reason: 'code_mismatch', message: 'Message does not contain the matching verification code.' };
  }
  const sender = normalizeIndianMobile(fromPhoneRaw) ?? String(fromPhoneRaw ?? '').replace(/\D+/g, '');
  if (!sender || sender !== record.phone) {
    return {
      ok: false,
      reason: 'phone_mismatch',
      message: 'Sender phone number does not match the registered pharmacist mobile number.',
    };
  }
  return {
    ok: true,
    record: {
      ...record,
      status: 'verified',
      verifiedAt: nowMs,
    },
  };
}

export interface StartVerificationResponse {
  ok: true;
  code: string;
  waVerifyUrl: string;
  waShareUrl: string;
  tgVerifyUrl?: string;
  tgShareUrl?: string;
  expiresAt: number;
}

export async function startRemoteVerification(
  webhookBaseUrl: string,
  payload: { pharmacistPhone: string; pharmacyName: string },
): Promise<StartVerificationResponse> {
  const base = webhookBaseUrl.replace(/\/+$/, '');
  const res = await fetch(`${base}/api/verify/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as Partial<StartVerificationResponse> & { error?: string };
  if (!res.ok || !data.ok || !data.code || !data.waVerifyUrl) {
    throw new Error(data.error || `Failed to start verification (HTTP ${res.status})`);
  }
  return data as StartVerificationResponse;
}

export async function checkRemoteVerificationStatus(
  webhookBaseUrl: string,
  code: string,
): Promise<{ status: VerifyStatus; verifiedAt?: number }> {
  const base = webhookBaseUrl.replace(/\/+$/, '');
  const res = await fetch(`${base}/api/verify/status?code=${encodeURIComponent(code)}`);
  if (!res.ok) {
    throw new Error(`Status check failed (HTTP ${res.status})`);
  }
  return (await res.json()) as { status: VerifyStatus; verifiedAt?: number };
}
