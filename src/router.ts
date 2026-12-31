export type OwnerRouteName =
  | 'profile'
  | 'stock'
  | 'qr'
  | 'qr-templates'
  | 'page'
  | 'designs-marketplace'
  | 'template-preview';
export type StorefrontViewMode = 'home' | 'stock' | 'license';

export interface OwnerRouteState {
  route: OwnerRouteName;
  step?: number;
  tier?: 'all' | 'free' | 'paid';
  tpl?: string;
  device?: 'desktop' | 'mobile';
  view?: StorefrontViewMode;
  q?: string;
}

const VALID_ROUTES: readonly OwnerRouteName[] = [
  'profile',
  'stock',
  'qr',
  'qr-templates',
  'page',
  'designs-marketplace',
  'template-preview',
];
const VALID_VIEWS: readonly StorefrontViewMode[] = ['home', 'stock', 'license'];

export function parseOwnerHash(rawHash?: string): OwnerRouteState | null {
  const hash = (rawHash ?? (typeof window !== 'undefined' ? window.location.hash : ''))
    .replace(/^#/, '')
    .trim();
  if (!hash) return null;

  const qIdx = hash.indexOf('?');
  const rawName = (qIdx >= 0 ? hash.slice(0, qIdx) : hash).toLowerCase();
  const mappedName =
    rawName === 'designs' || rawName === 'templates'
      ? 'designs-marketplace'
      : rawName === 'website'
        ? 'page'
        : rawName;
  const name = mappedName as OwnerRouteName;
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

  const viewRaw = params.get('view')?.trim().toLowerCase() as StorefrontViewMode | undefined;
  if (viewRaw && VALID_VIEWS.includes(viewRaw)) {
    state.view = viewRaw;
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
  if (state.route === 'designs-marketplace' && state.tier && state.tier !== 'all') {
    params.set('tier', state.tier);
  }
  if (state.route === 'template-preview') {
    if (state.tpl) params.set('tpl', state.tpl);
    if (state.device && state.device !== 'desktop') params.set('device', state.device);
    if (state.view && state.view !== 'home') params.set('view', state.view);
    if (state.q) params.set('q', state.q);
  }
  if (state.route === 'stock' && state.q) {
    params.set('q', state.q);
  }
  const qs = params.toString();
  return `#${state.route}${qs ? `?${qs}` : ''}`;
}

export function parsePublicStorefrontHash(rawHash?: string): { view: StorefrontViewMode; q: string } {
  const hash = (rawHash ?? (typeof window !== 'undefined' ? window.location.hash : ''))
    .replace(/^#/, '')
    .trim();
  if (!hash) return { view: 'home', q: '' };
  const qIdx = hash.indexOf('?');
  const name = (qIdx >= 0 ? hash.slice(0, qIdx) : hash).toLowerCase();
  const params = new URLSearchParams(qIdx >= 0 ? hash.slice(qIdx + 1) : '');
  const q = params.get('q') ?? '';
  if (name === 'stock') return { view: 'stock', q };
  if (name === 'license' || name === 'details') return { view: 'license', q: '' };
  return { view: 'home', q };
}

export function syncPublicStorefrontHash(
  view: StorefrontViewMode,
  q?: string,
  mode: 'push' | 'replace' = 'push',
): void {
  if (typeof window === 'undefined') return;
  let target = '';
  if (view === 'stock') {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    const qs = params.toString();
    target = `#stock${qs ? `?${qs}` : ''}`;
  } else if (view === 'license') {
    target = '#license';
  }
  if (window.location.hash === target) return;
  const url = `${window.location.pathname}${window.location.search}${target}`;
  if (mode === 'push') {
    window.history.pushState({}, '', url);
  } else {
    window.history.replaceState({}, '', url);
  }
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
