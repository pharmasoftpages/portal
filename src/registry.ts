import { isAuthExpiredError } from './authSession.ts';
import { stripGvizJsonp } from './utils.ts';

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
export const REGISTRY_SHEET_ID = (env.VITE_REGISTRY_SHEET_ID ?? '').trim();
export const TEMP_REGISTRY_SHEET_ID = (env.VITE_TEMP_REGISTRY_SHEET_ID ?? '').trim();
export const REGISTRY_WEBAPP_URL = (env.VITE_REGISTRY_WEBAPP_URL ?? '').trim();
export const REGISTRY_API_URL = (env.VITE_WA_WEBHOOK_URL ?? '').trim().replace(/\/+$/, '');
export const REGISTRY_CDN_URL = (env.VITE_REGISTRY_CDN_URL ?? '').trim().replace(/\/+$/, '');
export const STATIC_REGISTRY_ENABLED = (env.VITE_STATIC_REGISTRY ?? '').trim() === '1';
export const CONTACT_WHATSAPP = (env.VITE_CONTACT_WHATSAPP ?? '').trim() || '916307184510';
export const CONTACT_EMAIL = (env.VITE_CONTACT_EMAIL ?? '').trim() || 'pharmasoftpages@gmail.com';
export const REGISTRY_TAB = 'Registry';
export const TEMP_REGISTRY_TAB = 'TempIndex';

export type PharmacyStatus = 'active' | 'overdue' | 'suspended' | 'reset' | 'delisted';
export type VerificationState = 'unverified' | 'verified';
export type DedupKind = 'o' | 'l' | 'p' | 'm';

export interface HmacShardEntry {
  u: string;
  k: DedupKind;
}

export type HmacShardMap = Record<string, HmacShardEntry>;

export interface PendingChangeRow {
  id: number;
  action: 'add' | 'delist';
  username: string;
  sheetId: string;
  status: PharmacyStatus;
  ownerHmac: string;
  licenseHmac: string;
  pharmacistHmac: string;
  phoneHmac: string;
  createdAt: string;
}

export interface RegistryEntry {
  username: string;
  sheetId: string;
  status: PharmacyStatus;
  verificationState?: VerificationState;
}

export interface RegistryShardEntry {
  s: string;
  st?: PharmacyStatus;
}

export type RegistryShardMap = Record<string, RegistryShardEntry>;

export interface StatusPermissions {
  publicVisible: boolean;
  blurPhoto: boolean;
  maskSensitiveFields: boolean;
  canSave: boolean;
  requiresReset: boolean;
  publicMessage: string;
  ownerMessage: string;
}

export function normalizeStatus(raw: string | undefined | null): PharmacyStatus {
  const val = String(raw ?? '').trim().toLowerCase();
  if (val === 'delisted') return 'delisted';
  if (val === 'reset') return 'reset';
  if (val === 'overdue' || val === 'due' || val === 'pending') return 'overdue';
  if (val === 'suspended' || val === 'blocked' || val === 'inactive' || val === 'paused') return 'suspended';
  return 'active';
}

export function getStatusPermissions(status: PharmacyStatus): StatusPermissions {
  switch (status) {
    case 'overdue':
      return {
        publicVisible: true,
        blurPhoto: true,
        maskSensitiveFields: true,
        canSave: false,
        requiresReset: false,
        publicMessage: 'Subscription renewal pending — some details on this listing are hidden until renewed.',
        ownerMessage: 'Subscription renewal is overdue. Save & Publish is paused and some public details are hidden.',
      };
    case 'suspended':
      return {
        publicVisible: false,
        blurPhoto: true,
        maskSensitiveFields: true,
        canSave: false,
        requiresReset: false,
        publicMessage: 'This pharmacy listing is temporarily suspended.',
        ownerMessage: 'Your listing is currently suspended. Updates are disabled until reactivated.',
      };
    case 'delisted':
      return {
        publicVisible: false,
        blurPhoto: true,
        maskSensitiveFields: true,
        canSave: false,
        requiresReset: false,
        publicMessage: 'This pharmacy listing has been delisted.',
        ownerMessage: 'This listing has been delisted.',
      };
    case 'reset':
      return {
        publicVisible: false,
        blurPhoto: true,
        maskSensitiveFields: true,
        canSave: false,
        requiresReset: true,
        publicMessage: 'This pharmacy listing has been removed or reset.',
        ownerMessage: 'Your listing was reset by the administrator. You can set up a fresh pharmacy page below.',
      };
    case 'active':
    default:
      return {
        publicVisible: true,
        blurPhoto: false,
        maskSensitiveFields: false,
        canSave: true,
        requiresReset: false,
        publicMessage: '',
        ownerMessage: '',
      };
  }
}

export function normalizeUsername(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export const RESERVED_SLUGS = new Set([
  'profile',
  'stock',
  'qr',
  'qr-templates',
  'page',
  'website',
  'designs',
  'designs-marketplace',
  'templates',
  'template-preview',
  'privacy',
  'terms',
  'dispute',
  'delist',
  'assets',
  'api',
]);

export function isValidUsername(username: string): boolean {
  if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(username)) return false;
  return !RESERVED_SLUGS.has(username);
}

export function maskValue(raw: string): string {
  const s = raw.trim();
  if (!s) return '—';
  if (s.length <= 4) return '••••';
  return `${s.slice(0, 2)}${'•'.repeat(Math.min(8, s.length - 4))}${s.slice(-2)}`;
}

export function getAppBasePath(pathname?: string): string {
  const p = pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  if (p === '/upfsda-pharmacy-portal' || p.startsWith('/upfsda-pharmacy-portal/')) {
    return '/upfsda-pharmacy-portal/';
  }
  return '/';
}

export function extractUsernameFromPath(pathname: string, basePath?: string): string | null {
  const base = basePath ?? getAppBasePath(pathname);
  const normalizedPath = pathname.endsWith('/') ? pathname : `${pathname}/`;
  if (!normalizedPath.startsWith(base)) return null;
  const rest = pathname.slice(base.length).replace(/^\/+|\/+$/g, '');
  if (!rest || rest.includes('/') || rest.endsWith('.html') || rest.startsWith('assets')) return null;
  const clean = normalizeUsername(rest);
  return isValidUsername(clean) ? clean : null;
}

export function getRegistryShardKey(username: string): string {
  const clean = normalizeUsername(username);
  if (!clean) return '__';
  return clean.slice(0, 2).padEnd(2, '_');
}

export function getHmacShardKey(hmacHex: string): string {
  const clean = String(hmacHex ?? '').toLowerCase().trim().replace(/[^a-f0-9]/g, '');
  if (!clean) return '00';
  return clean.slice(0, 2).padEnd(2, '0');
}

export function parseTempRegistryEntriesFromGviz(payload: Record<string, unknown>): RegistryEntry[] {
  const table = payload.table as { rows?: { c?: ({ v?: string | number | null } | null)[] }[] } | undefined;
  const seen = new Map<string, RegistryEntry>();
  for (const row of table?.rows ?? []) {
    const u = normalizeUsername(String(row.c?.[0]?.v ?? ''));
    const id = String(row.c?.[1]?.v ?? '').trim();
    const status = normalizeStatus(String(row.c?.[2]?.v ?? 'active'));
    if (!isValidUsername(u)) continue;
    if (u === 'username' && id.toLowerCase() === 'sheetid') continue;
    if (!id && status !== 'delisted') continue;
    seen.set(u, { username: u, sheetId: id, status });
  }
  return Array.from(seen.values());
}

export function resolveEntryFromShard(
  shard: RegistryShardMap | null | undefined,
  username: string,
): RegistryEntry | null {
  const clean = normalizeUsername(username);
  if (!clean || !shard || typeof shard !== 'object') return null;
  const raw = Object.prototype.hasOwnProperty.call(shard, clean) ? shard[clean] : undefined;
  if (!raw || typeof raw.s !== 'string' || !raw.s.trim()) return null;
  return {
    username: clean,
    sheetId: raw.s.trim(),
    status: normalizeStatus(raw.st ?? 'active'),
  };
}

export function parseRegistryEntriesFromGviz(payload: Record<string, unknown>): RegistryEntry[] {
  const table = payload.table as { rows?: { c?: ({ v?: string | number | null } | null)[] }[] } | undefined;
  const seen = new Map<string, RegistryEntry>();
  for (const row of table?.rows ?? []) {
    const rawUser = String(row.c?.[0]?.v ?? '');
    const u = normalizeUsername(rawUser);
    const id = String(row.c?.[1]?.v ?? '').trim();
    const status = normalizeStatus(String(row.c?.[3]?.v ?? 'active'));
    if (!isValidUsername(u) || !id) continue;
    // Skip accidental header row if present in gviz payload
    if (u === 'username' && id.toLowerCase() === 'sheetid') continue;
    seen.set(u, { username: u, sheetId: id, status });
  }
  return Array.from(seen.values());
}

export function buildRegistryShards(entries: RegistryEntry[]): Record<string, RegistryShardMap> {
  const shards: Record<string, RegistryShardMap> = {};
  for (const entry of entries) {
    const u = normalizeUsername(entry.username);
    const id = entry.sheetId.trim();
    const status = normalizeStatus(entry.status);
    if (!isValidUsername(u) || !id || status === 'delisted') continue;
    const key = getRegistryShardKey(u);
    if (!shards[key]) shards[key] = {};
    const record: RegistryShardEntry = status === 'active' ? { s: id } : { s: id, st: status };
    shards[key][u] = record;
  }
  return shards;
}

export async function lookupRegistryByUsername(
  username: string,
  registrySheetId = REGISTRY_SHEET_ID,
  options?: {
    staticRegistry?: boolean;
    basePath?: string;
    registryCdnUrl?: string;
    tempRegistrySheetId?: string;
    fetchFn?: typeof fetch;
  },
): Promise<RegistryEntry | null> {
  const clean = normalizeUsername(username);
  if (!clean) return null;

  const useStatic = options?.staticRegistry ?? STATIC_REGISTRY_ENABLED;
  const basePath = options?.basePath ?? getAppBasePath();
  const normalizedBase = basePath.endsWith('/') ? basePath : `${basePath}/`;
  const cdnUrl = (options?.registryCdnUrl ?? REGISTRY_CDN_URL).trim().replace(/\/+$/, '');
  const shardBase = cdnUrl ? `${cdnUrl}/` : normalizedBase;
  const tempSheetId = (options?.tempRegistrySheetId ?? TEMP_REGISTRY_SHEET_ID).trim();
  const doFetch = options?.fetchFn ?? fetch;

  // Step 1: Read sharded static JSON from Cloudflare Pages (unlimited reads, 0 Worker/D1 hits).
  try {
    const shardKey = getRegistryShardKey(clean);
    const shardRes = await doFetch(`${shardBase}r/${encodeURIComponent(shardKey)}.json`);
    const contentType = (shardRes.headers.get('content-type') ?? '').toLowerCase();
    if (shardRes.ok && contentType.includes('application/json')) {
      const shardData = (await shardRes.json()) as RegistryShardMap;
      const staticHit = resolveEntryFromShard(shardData, clean);
      if (staticHit) return staticHit;
    }
  } catch {
    // Continue to TempIndex check if configured; never call the Worker on public misses.
  }

  // Step 2: Only on static miss, check the temporary GAS TempIndex sheet (<1h old signups).
  // Bots hitting unknown slugs never touch the Worker's 100k/day quota.
  if (tempSheetId) {
    try {
      const tempUrl =
        `https://docs.google.com/spreadsheets/d/${encodeURIComponent(tempSheetId)}/gviz/tq` +
        `?tqx=out:json&sheet=${encodeURIComponent(TEMP_REGISTRY_TAB)}`;
      const tempRes = await doFetch(tempUrl);
      if (tempRes.ok) {
        const tempText = await tempRes.text();
        const tempEntries = parseTempRegistryEntriesFromGviz(stripGvizJsonp(tempText));
        const match = tempEntries.find((e) => e.username === clean) ?? null;
        if (match) return match.status === 'delisted' ? null : match;
      }
    } catch {
      return null;
    }
  }

  if (useStatic) {
    return null;
  }

  if (!registrySheetId) return null;

  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(registrySheetId)}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(REGISTRY_TAB)}`;
  const res = await doFetch(url);
  if (res.status === 429) {
    throw new Error('This page is temporarily busy. Please try again in a few seconds.');
  }
  if (!res.ok) {
    throw new Error('Unable to look up this pharmacy right now.');
  }
  const text = await res.text();
  const payload = stripGvizJsonp(text);
  const entries = parseRegistryEntriesFromGviz(payload);
  return entries.find((e) => e.username === clean) ?? null;
}

export async function lookupRegistryBySheetId(
  sheetId: string,
  registrySheetId = REGISTRY_SHEET_ID,
  accessToken = '',
  apiUrl = REGISTRY_API_URL,
): Promise<RegistryEntry | null> {
  const cleanId = sheetId.trim();
  if (!cleanId) return null;

  if (apiUrl && accessToken) {
    let res: Response | null = null;
    try {
      res = await fetch(`${apiUrl}/api/registry/me?sheetId=${encodeURIComponent(cleanId)}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
    } catch {
      // fall through to gviz fallback below
    }
    if (res) {
      if (res.status === 401) {
        const err = new Error('Invalid or expired Google access token') as Error & { status?: number };
        err.status = 401;
        throw err;
      }
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        unauthorized?: boolean;
        entry?: { username?: string; sheetId?: string; status?: string } | null;
      } | null;
      if (data?.unauthorized === true || (data?.error && isAuthExpiredError(new Error(data.error)))) {
        const err = new Error(data?.error || 'Invalid or expired Google access token') as Error & { status?: number; unauthorized?: boolean };
        err.status = 401;
        err.unauthorized = true;
        throw err;
      }
      if (res.ok && data?.ok) {
        if (!data.entry?.username || !data.entry?.sheetId) return null;
        return {
          username: normalizeUsername(data.entry.username),
          sheetId: data.entry.sheetId.trim(),
          status: normalizeStatus(data.entry.status ?? 'active'),
        };
      }
    }
  }

  if (!registrySheetId) return null;
  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(registrySheetId)}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(REGISTRY_TAB)}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const text = await res.text();
  const payload = stripGvizJsonp(text);
  const table = payload.table as { rows?: { c?: ({ v?: string | number | null } | null)[] }[] } | undefined;
  for (const row of table?.rows ?? []) {
    const u = String(row.c?.[0]?.v ?? '').toLowerCase().trim();
    const id = String(row.c?.[1]?.v ?? '').trim();
    const status = normalizeStatus(String(row.c?.[3]?.v ?? 'active'));
    if (id === cleanId && u) {
      return { username: u, sheetId: id, status };
    }
  }
  return null;
}

export async function registerUsername(
  username: string,
  sheetId: string,
  accessToken: string,
  webAppUrl = REGISTRY_WEBAPP_URL,
  compliance?: { licenseHash?: string; pharmacistRegHash?: string; phoneHash?: string; verifyCode?: string },
  apiUrl = REGISTRY_API_URL,
): Promise<
  | { ok: true; username: string; verificationState?: VerificationState }
  | { ok: false; message: string; duplicateCollision?: boolean; unauthorized?: boolean; status?: number }
> {
  const clean = normalizeUsername(username);
  if (!isValidUsername(clean)) {
    return { ok: false, message: 'Use 3–40 letters, numbers, or hyphens (e.g. sharma-medical).' };
  }
  if (!accessToken) {
    return {
      ok: false,
      unauthorized: true,
      status: 401,
      message: 'Please sign in with Google again before claiming a link.',
    };
  }
  const targetUrl = apiUrl ? `${apiUrl}/api/registry/register` : webAppUrl;
  if (!targetUrl) {
    return { ok: false, message: 'Custom web addresses are not enabled yet.' };
  }

  try {
    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: apiUrl
        ? { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` }
        : { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        username: clean,
        sheetId,
        accessToken,
        licenseHash: compliance?.licenseHash ?? '',
        pharmacistRegHash: compliance?.pharmacistRegHash ?? '',
        phoneHash: compliance?.phoneHash ?? '',
        verifyCode: compliance?.verifyCode ?? '',
      }),
    });
    if (res.status === 429) {
      return { ok: false, status: 429, message: 'Registration is busy right now. Please try again in a minute.' };
    }
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
      unauthorized?: boolean;
      username?: string;
      duplicateCollision?: boolean;
      verificationState?: VerificationState;
    } | null;
    const unauthorized =
      res.status === 401 || data?.unauthorized === true || isAuthExpiredError(new Error(data?.error || ''));
    if (unauthorized) {
      return {
        ok: false,
        unauthorized: true,
        status: res.status === 401 ? 401 : res.status,
        message: data?.error || 'Your session expired. Please sign in again.',
      };
    }
    if (!data?.ok) {
      return {
        ok: false,
        status: res.status,
        duplicateCollision: Boolean(data?.duplicateCollision),
        message: data?.error || 'Could not claim this name. Please try again shortly.',
      };
    }
    return {
      ok: true,
      username: data.username || clean,
      verificationState: data.verificationState,
    };
  } catch {
    return { ok: false, message: 'Registration is temporarily busy. Please try again later.' };
  }
}

export async function submitDispute(
  payload: {
    reason: string;
    username?: string;
    sheetId?: string;
    licenseNumber?: string;
    reporterContact: string;
    note?: string;
  },
  webAppUrl = REGISTRY_WEBAPP_URL,
  apiUrl = REGISTRY_API_URL,
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!payload.reporterContact.trim()) {
    return { ok: false, message: 'Enter your phone number or email.' };
  }
  const targetUrl = apiUrl ? `${apiUrl}/api/registry/dispute` : webAppUrl;
  if (!targetUrl) {
    return { ok: false, message: 'Use our WhatsApp or email below to submit a dispute.' };
  }
  try {
    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: apiUrl
        ? { 'Content-Type': 'application/json' }
        : { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(apiUrl ? payload : { action: 'dispute', ...payload }),
    });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!data?.ok) {
      return { ok: false, message: data?.error || 'Could not submit dispute right now.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, message: 'Could not reach the portal right now. Please contact us directly.' };
  }
}

export async function delistListing(
  sheetId: string,
  accessToken: string,
  webAppUrl = REGISTRY_WEBAPP_URL,
  apiUrl = REGISTRY_API_URL,
): Promise<
  | { ok: true; username: string; sheetDeleted?: boolean }
  | { ok: false; message: string; unauthorized?: boolean; status?: number }
> {
  if (!accessToken) {
    return {
      ok: false,
      unauthorized: true,
      status: 401,
      message: 'Please sign in with Google again before delisting.',
    };
  }
  const targetUrl = apiUrl ? `${apiUrl}/api/registry/delist` : webAppUrl;
  if (!targetUrl) {
    return { ok: false, message: 'Custom web addresses are not enabled yet.' };
  }
  try {
    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: apiUrl
        ? { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` }
        : { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(apiUrl ? { sheetId, accessToken } : { action: 'delist', sheetId, accessToken }),
    });
    if (res.status === 429) {
      return { ok: false, status: 429, message: 'Service is busy right now. Please try again in a minute.' };
    }
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
      unauthorized?: boolean;
      username?: string;
      sheetDeleted?: boolean;
    } | null;
    const unauthorized =
      res.status === 401 || data?.unauthorized === true || isAuthExpiredError(new Error(data?.error || ''));
    if (unauthorized) {
      return {
        ok: false,
        unauthorized: true,
        status: res.status === 401 ? 401 : res.status,
        message: data?.error || 'Your session expired. Please sign in again.',
      };
    }
    if (!data?.ok) {
      return {
        ok: false,
        status: res.status,
        message: data?.error || 'Could not delist your listing right now.',
      };
    }
    return { ok: true, username: data.username ?? '', sheetDeleted: data.sheetDeleted };
  } catch {
    return { ok: false, message: 'Could not delist your listing right now. Please try again later.' };
  }
}

export function buildPublicPharmacyUrl(options: { username?: string; origin?: string; basePath?: string }): string {
  const cleanUser = normalizeUsername(options.username ?? '');
  if (!cleanUser) return '';
  const origin = options.origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  const basePath = options.basePath ?? getAppBasePath();
  const normalizedBase = basePath.endsWith('/') ? basePath : `${basePath}/`;
  return `${origin}${normalizedBase}${encodeURIComponent(cleanUser)}`;
}

export async function checkStaticRegistryLive(
  username: string,
  expectedSheetId: string,
  options?: {
    basePath?: string;
    registryCdnUrl?: string;
    tempRegistrySheetId?: string;
    fetchFn?: typeof fetch;
  },
): Promise<boolean> {
  const clean = normalizeUsername(username);
  const cleanId = expectedSheetId.trim();
  if (!clean || !cleanId) return false;
  const basePath = options?.basePath ?? getAppBasePath();
  const normalizedBase = basePath.endsWith('/') ? basePath : `${basePath}/`;
  const cdnUrl = (options?.registryCdnUrl ?? REGISTRY_CDN_URL).trim().replace(/\/+$/, '');
  const shardBase = cdnUrl ? `${cdnUrl}/` : normalizedBase;
  const tempSheetId = (options?.tempRegistrySheetId ?? TEMP_REGISTRY_SHEET_ID).trim();
  const doFetch = options?.fetchFn ?? fetch;

  // Step 1: Check static r/*.json shard on Cloudflare Pages (0 Worker/D1 hits).
  try {
    const shardKey = getRegistryShardKey(clean);
    const res = await doFetch(`${shardBase}r/${encodeURIComponent(shardKey)}.json?t=${Date.now()}`, {
      cache: 'no-store',
    });
    const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
    if (res.ok && contentType.includes('application/json')) {
      const shardData = (await res.json()) as RegistryShardMap;
      const entry = resolveEntryFromShard(shardData, clean);
      if (entry && entry.sheetId === cleanId) return true;
    }
  } catch {
    // Fall through to TempIndex check below.
  }

  // Step 2: On static miss/mismatch, check TempIndex gviz (<1h old signups, 0 Worker/D1 hits).
  if (!tempSheetId) return false;
  try {
    const tempUrl =
      `https://docs.google.com/spreadsheets/d/${encodeURIComponent(tempSheetId)}/gviz/tq` +
      `?tqx=out:json&sheet=${encodeURIComponent(TEMP_REGISTRY_TAB)}&t=${Date.now()}`;
    const tempRes = await doFetch(tempUrl, { cache: 'no-store' });
    if (!tempRes.ok) return false;
    const tempEntries = parseTempRegistryEntriesFromGviz(stripGvizJsonp(await tempRes.text()));
    const match = tempEntries.find((e) => e.username === clean) ?? null;
    return Boolean(match && match.status !== 'delisted' && match.sheetId === cleanId);
  } catch {
    return false;
  }
}
