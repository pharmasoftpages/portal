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
