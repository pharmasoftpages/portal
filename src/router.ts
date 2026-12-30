export type OwnerRouteName = 'profile' | 'stock' | 'qr' | 'templates' | 'template-preview';

export interface OwnerRouteState {
  route: OwnerRouteName;
  step?: number;
  tier?: 'all' | 'free' | 'paid';
  tpl?: string;
  device?: 'desktop' | 'mobile';
  q?: string;
}

const VALID_ROUTES: readonly OwnerRouteName[] = ['profile', 'stock', 'qr', 'templates', 'template-preview'];

export function parseOwnerHash(rawHash?: string): OwnerRouteState | null {
  const hash = (rawHash ?? (typeof window !== 'undefined' ? window.location.hash : ''))
    .replace(/^#/, '')
    .trim();
  if (!hash) return null;

  const qIdx = hash.indexOf('?');
  const rawName = (qIdx >= 0 ? hash.slice(0, qIdx) : hash).toLowerCase();
  const name = (rawName === 'designs' ? 'templates' : rawName) as OwnerRouteName;
  if (!VALID_ROUTES.includes(name)) return null;

  const params = new URLSearchParams(qIdx >= 0 ? hash.slice(qIdx + 1) : '');
  const state: OwnerRouteState = { route: name };

  const stepRaw = Number(params.get('step'));
  if (Number.isInteger(stepRaw) && stepRaw >= 1 && stepRaw <= 4) {
    state.step = stepRaw;
  }

  const tierRaw = params.get('tier');
  if (tierRaw === 'all' || tierRaw === 'free' || tierRaw === 'paid') {
    state.tier = tierRaw;
  }

  const tplRaw = params.get('tpl')?.trim().toLowerCase();
  if (tplRaw) {
    state.tpl = tplRaw;
  }

  const deviceRaw = params.get('device');
  if (deviceRaw === 'desktop' || deviceRaw === 'mobile') {
    state.device = deviceRaw;
  }

  const qRaw = params.get('q');
  if (qRaw !== null && qRaw.length > 0) {
    state.q = qRaw;
  }

  return state;
}

export function buildOwnerHash(state: OwnerRouteState): string {
  const params = new URLSearchParams();
  if (state.route === 'profile' && state.step && state.step >= 1 && state.step <= 4) {
    params.set('step', String(state.step));
  }
  if (state.route === 'templates' && state.tier && state.tier !== 'all') {
    params.set('tier', state.tier);
  }
  if (state.route === 'template-preview') {
    if (state.tpl) params.set('tpl', state.tpl);
    if (state.device && state.device !== 'desktop') params.set('device', state.device);
    if (state.q) params.set('q', state.q);
  }
  if (state.route === 'stock' && state.q) {
    params.set('q', state.q);
  }
  const qs = params.toString();
  return `#${state.route}${qs ? `?${qs}` : ''}`;
}

export function syncOwnerHash(state: OwnerRouteState, mode: 'push' | 'replace' = 'replace'): void {
  if (typeof window === 'undefined') return;
  const target = buildOwnerHash(state);
  if (window.location.hash === target) return;
  const url = `${window.location.pathname}${window.location.search}${target}`;
  if (mode === 'push') {
    window.history.pushState({}, '', url);
  } else {
    window.history.replaceState({}, '', url);
  }
}
