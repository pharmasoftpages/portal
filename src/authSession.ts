import type { OwnerRouteName, OwnerRouteState } from './router';

export const SESSION_STORAGE_KEY = 'upfsda_auth_session_v1';
export const RETURN_ROUTE_STORAGE_KEY = 'upfsda_return_route_v1';
export const SESSION_EXPIRY_BUFFER_MS = 60_000;

export interface AuthSession {
  accessToken: string;
  expiresAt: number;
}

export type AuthSessionReadResult =
  | { status: 'valid'; session: AuthSession }
  | { status: 'expired' }
  | { status: 'none' };

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const VALID_RETURN_ROUTES = new Set<OwnerRouteName>([
  'profile',
  'stock',
  'qr',
  'qr-templates',
  'page',
  'designs-marketplace',
]);

function getSessionStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) return storage;
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(token: string, expiresAt: number, storage?: StorageLike | null): void {
  const store = getSessionStorage(storage);
  if (!store) return;
  try {
    store.setItem(SESSION_STORAGE_KEY, JSON.stringify({ accessToken: token, expiresAt }));
  } catch {
    // ignore
  }
}

export function readAuthSessionStatus(
  storage?: StorageLike | null,
  now = Date.now(),
): AuthSessionReadResult {
  const store = getSessionStorage(storage);
  if (!store) return { status: 'none' };
  try {
    const raw = store.getItem(SESSION_STORAGE_KEY);
    if (!raw) return { status: 'none' };
    const parsed = JSON.parse(raw) as { accessToken?: unknown; expiresAt?: unknown } | null;
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof parsed.accessToken === 'string' &&
      parsed.accessToken &&
      typeof parsed.expiresAt === 'number' &&
      Number.isFinite(parsed.expiresAt)
    ) {
      if (parsed.expiresAt > now + SESSION_EXPIRY_BUFFER_MS) {
        return {
          status: 'valid',
          session: { accessToken: parsed.accessToken, expiresAt: parsed.expiresAt },
        };
      }
      store.removeItem(SESSION_STORAGE_KEY);
      return { status: 'expired' };
    }
    store.removeItem(SESSION_STORAGE_KEY);
    return { status: 'none' };
  } catch {
    try {
      store.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
    return { status: 'none' };
  }
}

export function clearAuthSession(storage?: StorageLike | null): void {
  const store = getSessionStorage(storage);
  if (!store) return;
  try {
    store.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function sanitizeReturnRoute(route: OwnerRouteState | null | undefined): OwnerRouteState | null {
  if (!route || !VALID_RETURN_ROUTES.has(route.route)) return null;
  const clean: OwnerRouteState = { route: route.route };
  if (
    route.route === 'profile' &&
    typeof route.step === 'number' &&
    Number.isInteger(route.step) &&
    route.step >= 1 &&
    route.step <= 4
  ) {
    clean.step = route.step;
  }
  if (
    route.route === 'designs-marketplace' &&
    (route.tier === 'all' || route.tier === 'free' || route.tier === 'paid')
  ) {
    clean.tier = route.tier;
  }
  return clean;
}

export function saveReturnRoute(
  route: OwnerRouteState | null | undefined,
  storage?: StorageLike | null,
): void {
  const clean = sanitizeReturnRoute(route);
  if (!clean) return;
  const store = getSessionStorage(storage);
  if (!store) return;
  try {
    store.setItem(RETURN_ROUTE_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore
  }
}

export function peekReturnRoute(storage?: StorageLike | null): OwnerRouteState | null {
  const store = getSessionStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(RETURN_ROUTE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OwnerRouteState;
    return sanitizeReturnRoute(parsed);
  } catch {
    return null;
  }
}

export function consumeReturnRoute(storage?: StorageLike | null): OwnerRouteState | null {
  const route = peekReturnRoute(storage);
  clearReturnRoute(storage);
  return route;
}

export function clearReturnRoute(storage?: StorageLike | null): void {
  const store = getSessionStorage(storage);
  if (!store) return;
  try {
    store.removeItem(RETURN_ROUTE_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function isAuthExpiredError(err: unknown): boolean {
  const obj = err as { status?: number; unauthorized?: boolean } | null;
  if (obj?.status === 401 || obj?.unauthorized === true) return true;
  const msg = (err instanceof Error ? err.message : '').toLowerCase();
  return (
    msg.includes('http 401') ||
    msg.includes('invalid authentication credentials') ||
    msg.includes('unauthenticated') ||
    msg.includes('invalid or expired google access token') ||
    msg.includes('invalid or expired google session') ||
    msg.includes('oauth token expired')
  );
}
