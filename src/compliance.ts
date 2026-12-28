export type VerificationState = 'unverified' | 'verified';

/**
 * Normalizes a drug license or pharmacist registration number for uniqueness checks
 * (uppercase, strips spaces, slashes, hyphens, and punctuation).
 */
export function normalizeComplianceId(raw: string): string {
  return String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .trim();
}

/**
 * Computes a lowercase hex SHA-256 hash using Web Crypto (works in browser & Node 18+).
 * Returns empty string if input normalizes to empty.
 */
export async function hashComplianceId(raw: string): Promise<string> {
  const normalized = normalizeComplianceId(raw);
  if (!normalized) return '';
  const data = new TextEncoder().encode(normalized);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Generates a deterministic, non-vanity public slug for Unverified listings
 * so they go live immediately without squatting desirable store names.
 */
export function buildAutoSlug(sheetId: string): string {
  const clean = String(sheetId ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 10);
  if (!clean || clean.length < 4) return 'p-listing';
  return `p-${clean}`;
}

export interface DocumentCheckInput {
  ocrText: string;
  licenseNumber?: string;
  pharmacistRegNo?: string;
  pharmacyName?: string;
}

export interface DocumentCheckResult {
  matched: boolean;
  checks: {
    licenseFound: boolean | null;
    pharmacistRegFound: boolean | null;
    pharmacyNameFound: boolean | null;
  };
  extractedTokens: {
    licenseLike: string[];
    formTypes: string[];
  };
}

/**
 * Checks whether typed license/registration details actually appear in OCR text.
 * NOTE: On the frontend this is a UX helper only (catches typos/blurry uploads).
 * Authoritative checks must run server-side against private stored documents.
 */
export function checkDocumentTextConsistency(input: DocumentCheckInput): DocumentCheckResult {
  const raw = String(input.ocrText ?? '');
  const compact = normalizeComplianceId(raw);
  const upperWords = raw.toUpperCase();

  const checkId = (value: string | undefined): boolean | null => {
    const target = normalizeComplianceId(value ?? '');
    if (!target) return null;
    if (compact.includes(target)) return true;
    // Allow minor OCR O/0 or I/1 confusion on long IDs
    const fuzzy = (s: string) => s.replace(/O/g, '0').replace(/[IL]/g, '1');
    return fuzzy(compact).includes(fuzzy(target));
  };

  const checkName = (value: string | undefined): boolean | null => {
    const tokens = String(value ?? '')
      .toUpperCase()
      .split(/[^A-Z0-9]+/)
      .filter((t) => t.length >= 3);
    if (tokens.length === 0) return null;
    const hitCount = tokens.filter((t) => upperWords.includes(t)).length;
    return hitCount >= Math.ceil(tokens.length * 0.6);
  };

  const licenseFound = checkId(input.licenseNumber);
  const pharmacistRegFound = checkId(input.pharmacistRegNo);
  const pharmacyNameFound = checkName(input.pharmacyName);

  const requiredChecks = [licenseFound, pharmacistRegFound, pharmacyNameFound].filter(
    (v): v is boolean => v !== null,
  );
  const matched = requiredChecks.length > 0 && requiredChecks.every(Boolean);

  const formTypes: string[] = [];
  if (/FORM[\s\-]*20\b/i.test(raw)) formTypes.push('Form 20');
  if (/FORM[\s\-]*21\b/i.test(raw)) formTypes.push('Form 21');

  const licenseLike = Array.from(
    new Set(
      (raw.match(/\b(?:UP|DL|MH|KA|TN|RJ|GJ|HR|PB|UK|REG)[A-Z0-9\/\-]{4,}\b/gi) ?? []).map((s) =>
        s.toUpperCase(),
      ),
    ),
  );

  return {
    matched,
    checks: {
      licenseFound,
      pharmacistRegFound,
      pharmacyNameFound,
    },
    extractedTokens: {
      licenseLike,
      formTypes,
    },
  };
}

export function buildContactLinks(whatsapp: string, email: string, subject?: string) {
  const digits = String(whatsapp ?? '').replace(/\D+/g, '');
  const waNumber = digits.length === 10 ? `91${digits}` : digits;
  const waText = subject ? `?text=${encodeURIComponent(subject)}` : '';
  const whatsappUrl = waNumber ? `https://wa.me/${waNumber}${waText}` : '';
  const mailParams = subject ? `?subject=${encodeURIComponent(subject)}` : '';
  const emailUrl = email.trim() ? `mailto:${email.trim()}${mailParams}` : '';
  return {
    whatsappDisplay: waNumber ? `+${waNumber}` : '',
    whatsappUrl,
    emailDisplay: email.trim(),
    emailUrl,
  };
}
