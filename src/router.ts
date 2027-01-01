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

const VALID_VIEWS: readonly StorefrontViewMode[] = ['home', 'stock', 'license'];

function getAppBase(): string {
  if (typeof window === 'undefined') return '/';
  return window.location.pathname.startsWith('/upfsda-pharmacy-portal/')
    ? '/upfsda-pharmacy-portal/'
    : '/';
}

function parseParamsIntoState(route: OwnerRouteName, params: URLSearchParams): OwnerRouteState {
  const state: OwnerRouteState = { route };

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

function mapLegacyRouteName(rawName: string): OwnerRouteName | null {
  switch (rawName) {
    case 'profile':
    case 'stock':
    case 'qr':
    case 'page':
    case 'template-preview':
      return rawName;
    case 'qr-templates':
    case 'qr/templates':
      return 'qr-templates';
    case 'website':
      return 'page';
    case 'designs':
    case 'templates':
    case 'designs-marketplace':
    case 'page/website-designs-marketplace':
      return 'designs-marketplace';
    default:
      return null;
  }
}

export function parseOwnerHash(rawHash?: string): OwnerRouteState | null {
  const hash = (rawHash ?? (typeof window !== 'undefined' ? window.location.hash : ''))
    .replace(/^#/, '')
    .trim();
  if (hash) {
    const withoutFrag = hash.split('#')[0];
    const qIdx = withoutFrag.indexOf('?');
    const rawName = (qIdx >= 0 ? withoutFrag.slice(0, qIdx) : withoutFrag)
      .toLowerCase()
      .replace(/^\/+|\/+$/g, '');
    const mapped = mapLegacyRouteName(rawName);
    if (mapped) {
      const params = new URLSearchParams(qIdx >= 0 ? withoutFrag.slice(qIdx + 1) : '');
      return parseParamsIntoState(mapped, params);
    }
    if (rawHash !== undefined) return null;
  }

  if (typeof window === 'undefined' || rawHash !== undefined) return null;
  const base = getAppBase();
  const pathname = window.location.pathname;
  const rel = pathname.startsWith(base)
    ? pathname.slice(base.length).replace(/^\/+|\/+$/g, '').toLowerCase()
    : pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!rel) return null;

  const mapped = mapLegacyRouteName(rel);
  if (!mapped) return null;

  const params = new URLSearchParams(window.location.search);
  return parseParamsIntoState(mapped, params);
}

export function buildOwnerPath(state: OwnerRouteState): string {
  const base = getAppBase();
  const params = new URLSearchParams();
  let slug = '';

  switch (state.route) {
    case 'profile':
      slug = 'profile';
      if (state.step && state.step > 1 && state.step <= 4) params.set('step', String(state.step));
      break;
    case 'stock':
      slug = 'stock';
      if (state.q) params.set('q', state.q);
      break;
    case 'qr':
      slug = 'qr';
      break;
    case 'qr-templates':
      slug = 'qr/templates';
      break;
    case 'page':
      slug = 'page';
      break;
    case 'designs-marketplace':
      slug = 'page/website-designs-marketplace';
      if (state.tier && state.tier !== 'all') params.set('tier', state.tier);
      break;
    case 'template-preview':
      slug = 'template-preview';
      if (state.tpl) params.set('tpl', state.tpl);
      if (state.device && state.device !== 'desktop') params.set('device', state.device);
      if (state.view && state.view !== 'home') params.set('view', state.view);
      if (state.q) params.set('q', state.q);
      break;
  }

  const qs = params.toString();
  return `${base}${slug}${qs ? `?${qs}` : ''}`;
}

export function buildOwnerHash(state: OwnerRouteState): string {
  return buildOwnerPath(state);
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
  const target = buildOwnerPath(state);
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (current === target) return;
  if (mode === 'push') {
    window.history.pushState({}, '', target);
  } else {
    window.history.replaceState({}, '', target);
  }
}
