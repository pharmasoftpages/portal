import { createEffect, createMemo, createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import Papa from 'papaparse';
import QRCode from 'qrcode';
import {
  createPortalSpreadsheet,
  findPortalSpreadsheet,
  loadPortalDataAuthenticated,
  requestGoogleAccessToken,
  savePortalData,
  setPublicReaderPermission,
} from './googleApi';
import { detectHeaderRow, parseSpreadsheetFile, runBillImageOcr } from './importers';
import { compressPhotoToDataUrl } from './photo';
import {
  clearLocalDraft,
  loadLocalDraft,
  saveLocalDraft,
  shouldRestoreDraft,
} from './draft';
import { buildAutoSlug, buildContactLinks, checkDocumentTextConsistency, hashComplianceId, type DocumentCheckResult } from './compliance';
import { ContactFooter } from './ContactFooter';
import { DelistPage } from './DelistPage';
import { buildDisputeHash, DisputePage, parseDisputeHash, type DisputeTarget } from './DisputePage';
import { LandingPage } from './LandingPage';
import { buildPolicyHash, parsePolicyHash, PolicyPage, type PolicyType } from './PolicyPage';
import {
  clearAuthSession,
  clearReturnRoute,
  isAuthExpiredError,
  peekReturnRoute,
  readAuthSessionStatus,
  saveAuthSession,
  saveReturnRoute,
} from './authSession';
import {
  parseOwnerHash,
  parsePublicStorefrontHash,
  syncOwnerHash,
  syncPublicStorefrontHash,
  type OwnerRouteState,
  type StorefrontViewMode,
} from './router';
import { StorefrontView } from './StorefrontView';
import { PageOverviewTab } from './PageOverviewTab';
import { DEFAULT_QR_TEMPLATE_ID, renderA4PosterDataUrl } from './qrPoster';
import { QrTemplatePicker } from './QrTemplatePicker';
import { classifyStockStatus } from './templates/shared';
import { TemplatePicker } from './TemplatePicker';
import { TemplatePreviewPage } from './TemplatePreviewPage';
import { DEFAULT_TEMPLATE_ID, type StoreTemplate } from './templates';
import { getAppCopy, getInitialLang, localizeServerMessage, saveLang, type Lang } from './i18n';
import { MapPicker } from './MapPicker';
import { PharmacistVerifyCard, type PharmacistVerifyState } from './PharmacistVerifyCard';
import { checkRemoteVerificationStatus } from './pharmacistVerify';
import {
  buildPublicPharmacyUrl,
  checkStaticRegistryLive,
  CONTACT_EMAIL,
  CONTACT_WHATSAPP,
  delistListing,
  extractUsernameFromPath,
  getAppBasePath,
  getStatusPermissions,
  isValidUsername,
  lookupRegistryBySheetId,
  lookupRegistryByUsername,
  maskValue,
  normalizeUsername,
  registerUsername,
  REGISTRY_SHEET_ID,
  REGISTRY_WEBAPP_URL,
  type PharmacyStatus,
} from './registry';
import { fetchPublicSheetData } from './sheets';
import {
  buildGoogleMapsUrl,
  formatFullAddress,
  STOCK_COLUMNS,
  UP_DISTRICTS,
  type PharmacyInfo,
  type StockColumnKey,
  type StockItem,
} from './types';
import { autoMapHeaders, mapCsvRows } from './utils';

type OwnerTab = 'profile' | 'stock' | 'qr' | 'qr-templates' | 'page' | 'designs-marketplace';

const MAPPING_STORAGE_KEY = 'upfsda_csv_mapping_v1';
const THEME_STORAGE_KEY = 'upfsda_theme';
const QR_TEMPLATE_STORAGE_KEY = 'upfsda_qr_template_v1';
const USERNAME_STORAGE_KEY = 'upfsda_username_v1';
const GOOGLE_CLIENT_ID = ((import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? '').trim();

function getSavedTheme(): 'light' | 'dark' | null {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return null;
}

function getSystemTheme(): 'light' | 'dark' {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getInitialTheme(): 'light' | 'dark' {
  return getSavedTheme() ?? getSystemTheme();
}

const EMPTY_PHARMACY: PharmacyInfo = {
  pharmacy_name: '',
  pharmacy_type: 'Hospital',
  license_number: '',
  license_form_type: 'Form 20 & 21',
  license_valid_upto: '',
  licensee_name: '',
  store_phone: '',
  store_hours: '',
  premises_address: '',
  landmark: '',
  city: '',
  district: '',
  state: 'Uttar Pradesh',
  pincode: '',
  latitude: '',
  longitude: '',
  pharmacist_name: '',
  pharmacist_reg_no: '',
  pharmacist_valid_upto: '',
  pharmacist_photo_url: '',
  form_doc_checked: '',
  form_doc_note: '',
  csv_column_map: '',
  template_id: '',
  last_updated: '',
};

function buildMapEmbedUrl(data: PharmacyInfo): string {
  const lat = parseFloat(data.latitude ?? '');
  const lng = parseFloat(data.longitude ?? '');
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return '';
  }
  return `https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1s${lat.toFixed(6)},${lng.toFixed(6)}!6i16`;
}

function formatDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function readOwnerTabFromUrl(): OwnerTab {
  const parsed = parseOwnerHash();
  if (!parsed) return 'profile';
  return parsed.route === 'template-preview' ? 'designs-marketplace' : parsed.route;
}

function isOwnerTabHash(): boolean {
  const parsed = parseOwnerHash();
  return parsed !== null && parsed.route !== 'template-preview';
}

function toUserErrorMessage(err: unknown, fallback: string): string {
  const status = (err as { status?: number } | null)?.status;
  const raw = err instanceof Error ? err.message : '';
  const lower = raw.toLowerCase();
  if (isAuthExpiredError(err)) {
    return 'Your session expired. Please sign in again to continue — your draft is saved on this device.';
  }
  if (lower.includes('public link sharing') || lower.includes('domainpolicy') || lower.includes('cannotshare')) {
    return 'Your organization account restricts public sharing. Please sign in with a personal Gmail account.';
  }
  if (status === 403 || lower.includes('http 403')) {
    return 'Permission was denied. Please sign out and sign in again, then allow access when prompted.';
  }
  if (status === 404 || lower.includes('http 404')) {
    return 'Your saved listing could not be found. Please sign out and sign in again.';
  }
  if (status === 429 || lower.includes('http 429') || (typeof status === 'number' && status >= 500)) {
    return 'The service is busy right now. Please try again in a moment.';
  }
  if (
    !raw ||
    lower.includes('google api') ||
    lower.includes('oauth') ||
    lower.includes('developers.google.com') ||
    lower.includes('access token')
  ) {
    return fallback;
  }
  return raw;
}

export default function App() {
  const initialRoute = parseOwnerHash();
  const [mode, setMode] = createSignal<'public' | 'owner'>('owner');
  const [showDashboard, setShowDashboard] = createSignal(initialRoute !== null);
  const [ownerTab, setOwnerTab] = createSignal<OwnerTab>(readOwnerTabFromUrl());
  const [showTemplatePreview, setShowTemplatePreview] = createSignal(
    initialRoute?.route === 'template-preview',
  );
  const [templateTier, setTemplateTier] = createSignal<'all' | 'free' | 'paid'>(
    initialRoute?.tier ?? 'all',
  );
  const [previewTplId, setPreviewTplId] = createSignal<string>(
    initialRoute?.tpl ?? DEFAULT_TEMPLATE_ID,
  );
  const [previewDevice, setPreviewDevice] = createSignal<'desktop' | 'mobile'>(
    initialRoute?.device ?? 'desktop',
  );
  const [previewSearch, setPreviewSearch] = createSignal<string>(initialRoute?.q ?? '');
  const [previewView, setPreviewView] = createSignal<StorefrontViewMode>(initialRoute?.view ?? 'home');
  const initialPublicRoute = parsePublicStorefrontHash();
  const [publicView, setPublicView] = createSignal<StorefrontViewMode>(initialPublicRoute.view);
  const [theme, setTheme] = createSignal<'light' | 'dark'>(getInitialTheme());
  const toggleTheme = () => {
    const next: 'light' | 'dark' = theme() === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };
  const [lang, setLang] = createSignal<Lang>(getInitialLang());
  const t = () => getAppCopy(lang());
  const toggleLang = () => {
    const next: Lang = lang() === 'en' ? 'hi' : 'en';
    setLang(next);
    saveLang(next);
  };

  function navigateLanding(historyMode: 'push' | 'replace' = 'push') {
    setMode('owner');
    setShowDashboard(false);
    setShowTemplatePreview(false);
    setShowDispute(false);
    setShowDelist(false);
    setActivePolicy(null);
    if (typeof window === 'undefined') return;
    const base = getAppBasePath();
    if (window.location.pathname !== base || window.location.search || window.location.hash) {
      if (historyMode === 'replace') {
        window.history.replaceState({}, '', base);
      } else {
        window.history.pushState({}, '', base);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function navigateOwnerTab(tab: OwnerTab, options?: { replace?: boolean }) {
    setOwnerTab(tab);
    setShowDashboard(true);
    setShowTemplatePreview(false);
    setShowDispute(false);
    setShowDelist(false);
    setActivePolicy(null);
    if (typeof window === 'undefined' || mode() !== 'owner') return;
    syncOwnerHash(
      {
        route: tab,
        step: tab === 'profile' ? profileStep() : undefined,
        tier: tab === 'designs-marketplace' ? templateTier() : undefined,
      },
      options?.replace ? 'replace' : 'push',
    );
  }

  function openTemplatePreview(tplId: string) {
    setPreviewTplId(tplId);
    setPreviewView('home');
    setShowTemplatePreview(true);
    setShowDashboard(true);
    setShowDispute(false);
    setShowDelist(false);
    setActivePolicy(null);
    syncOwnerHash(
      {
        route: 'template-preview',
        tpl: tplId,
        device: previewDevice(),
        q: previewSearch() || undefined,
      },
      'push',
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function changeTemplateTier(tier: 'all' | 'free' | 'paid') {
    setTemplateTier(tier);
    if (mode() === 'owner' && showDashboard() && !showTemplatePreview() && ownerTab() === 'designs-marketplace') {
      syncOwnerHash({ route: 'designs-marketplace', tier }, 'replace');
    }
  }

  function updatePreviewDevice(device: 'desktop' | 'mobile') {
    setPreviewDevice(device);
    if (showTemplatePreview()) {
      syncOwnerHash(
        {
          route: 'template-preview',
          tpl: previewTplId(),
          device,
          view: previewView(),
          q: previewSearch() || undefined,
        },
        'replace',
      );
    }
  }

  function updatePreviewSearch(q: string) {
    setPreviewSearch(q);
    if (showTemplatePreview()) {
      syncOwnerHash(
        {
          route: 'template-preview',
          tpl: previewTplId(),
          device: previewDevice(),
          view: previewView(),
          q: q || undefined,
        },
        'replace',
      );
    }
  }

  function updatePreviewView(view: StorefrontViewMode) {
    setPreviewView(view);
    if (showTemplatePreview()) {
      syncOwnerHash(
        {
          route: 'template-preview',
          tpl: previewTplId(),
          device: previewDevice(),
          view,
          q: previewSearch() || undefined,
        },
        'push',
      );
    }
    window.scrollTo({ top: 0 });
  }

  function updatePublicView(view: StorefrontViewMode) {
    setPublicView(view);
    if (mode() === 'public') {
      syncPublicStorefrontHash(view, view === 'stock' ? publicSearch() || undefined : undefined, 'push');
    }
    window.scrollTo({ top: 0 });
  }

  function stepPreviewTemplate(tpl: StoreTemplate) {
    setPreviewTplId(tpl.id);
    if (showTemplatePreview()) {
      syncOwnerHash(
        {
          route: 'template-preview',
          tpl: tpl.id,
          device: previewDevice(),
          view: previewView(),
          q: previewSearch() || undefined,
        },
        'replace',
      );
    }
  }

  // Auth & Sheet state
  const [accessToken, setAccessToken] = createSignal('');
  const [tokenExpiresAt, setTokenExpiresAt] = createSignal(0);
  const [sheetId, setSheetId] = createSignal('');
  const [isListingPublished, setIsListingPublished] = createSignal(false);
  const [dirty, setDirty] = createSignal(false);
  const [sharingWarning, setSharingWarning] = createSignal(false);

  // Optional custom username
  const [claimedUsername, setClaimedUsername] = createSignal(
    (() => {
      try {
        return localStorage.getItem(USERNAME_STORAGE_KEY) ?? '';
      } catch {
        return '';
      }
    })(),
  );
  const [ownerStatus, setOwnerStatus] = createSignal<PharmacyStatus>('active');
  const [lockedIdentity, setLockedIdentity] = createSignal<{ license_number: string; pharmacist_reg_no: string } | null>(null);
  const [lockedWarningField, setLockedWarningField] = createSignal<'license' | 'pharmacist' | 'link' | null>(null);
  const isIdentityLocked = createMemo(() => Boolean(claimedUsername()));
  const isLicenseLocked = createMemo(() => Boolean(claimedUsername() && lockedIdentity()?.license_number.trim()));
  const isPharmacistRegLocked = createMemo(() =>
    Boolean(claimedUsername() && lockedIdentity()?.pharmacist_reg_no.trim()),
  );
  const supportLinks = (subject: string) => buildContactLinks(CONTACT_WHATSAPP, CONTACT_EMAIL, subject);
  const LockIcon = () => (
    <svg
      class="locked-icon"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      role="img"
      aria-label="Locked"
    >
      <title>Locked — contact support to change</title>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
  const [usernameDraft, setUsernameDraft] = createSignal('');
  const [linkPublishState, setLinkPublishState] = createSignal<'idle' | 'publishing' | 'live' | 'timeout'>('idle');
  const [showDispute, setShowDispute] = createSignal(Boolean(parseDisputeHash(window.location.hash)));
  const [disputeTarget, setDisputeTarget] = createSignal<DisputeTarget>(
    parseDisputeHash(window.location.hash) ?? {},
  );
  const [showDelist, setShowDelist] = createSignal(false);
  const [activePolicy, setActivePolicy] = createSignal<PolicyType | null>(
    parsePolicyHash(window.location.hash),
  );

  function openPolicyPage(policy: PolicyType) {
    setActivePolicy(policy);
    setShowDispute(false);
    setShowDelist(false);
    const hash = buildPolicyHash(policy);
    if (window.location.hash !== hash) {
      window.history.pushState({ page: policy }, '', `${window.location.pathname}${window.location.search}${hash}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closePolicyPage() {
    setActivePolicy(null);
    if (parsePolicyHash(window.location.hash)) {
      window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openDisputePage(target: DisputeTarget) {
    setDisputeTarget(target);
    setShowDispute(true);
    setShowDelist(false);
    setActivePolicy(null);
    const hash = buildDisputeHash(target);
    if (window.location.hash !== hash) {
      window.history.pushState({ page: 'dispute' }, '', `${window.location.pathname}${window.location.search}${hash}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeDisputePage() {
    setShowDispute(false);
    if (parseDisputeHash(window.location.hash)) {
      window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}`);
    }
  }

  function openDelistPage() {
    setShowDelist(true);
    setShowDispute(false);
    setActivePolicy(null);
    if (window.location.hash !== '#delist') {
      window.history.pushState({ page: 'delist' }, '', `${window.location.pathname}${window.location.search}#delist`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeDelistPage() {
    setShowDelist(false);
    if (window.location.hash.replace(/^#/, '').toLowerCase() === 'delist') {
      window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}#qr`);
    }
  }
  let publishTimer: ReturnType<typeof setInterval> | undefined;
  let publishPollSeq = 0;

  function stopPublishPoll() {
    publishPollSeq += 1;
    if (publishTimer !== undefined) {
      clearInterval(publishTimer);
      publishTimer = undefined;
    }
  }

  onCleanup(stopPublishPoll);

  // Checks static r/*.json first, then TempIndex gviz on miss (0 Worker/D1 hits).
  function startPublishPoll(username: string, currentSheetId: string) {
    stopPublishPoll();
    const seq = publishPollSeq;
    setLinkPublishState('publishing');
    let attempts = 0;
    const maxAttempts = 24; // 24 * 10s = 4 minutes max

    const check = async () => {
      attempts += 1;
      const live = await checkStaticRegistryLive(username, currentSheetId);
      if (seq !== publishPollSeq) return;
      if (live) {
        stopPublishPoll();
        setLinkPublishState('live');
        setNotice(t().msg.linkLive(buildPublicPharmacyUrl({ username })));
        return;
      }
      if (attempts >= maxAttempts) {
        stopPublishPoll();
        setLinkPublishState('timeout');
      }
    };

    void check();
    publishTimer = setInterval(() => void check(), 10_000);
  }

  // Public storefront state
  const [publicLoading, setPublicLoading] = createSignal(false);
  const [publicError, setPublicError] = createSignal('');
  const [publicStatus, setPublicStatus] = createSignal<PharmacyStatus>('active');
  const [publicInfo, setPublicInfo] = createSignal<PharmacyInfo | null>(null);
  const [publicStock, setPublicStock] = createSignal<StockItem[]>([]);
  const [publicSearch, setPublicSearch] = createSignal('');
  const [publicFilter, setPublicFilter] = createSignal<'all' | 'in' | 'out'>('all');

  // Owner editor state
  const [info, setInfo] = createSignal<PharmacyInfo>({ ...EMPTY_PHARMACY });
  const [stock, setStock] = createSignal<StockItem[]>([]);
  const [busy, setBusy] = createSignal(false);
  const [saving, setSaving] = createSignal(false);
  const [savingDraft, setSavingDraft] = createSignal(false);
  const [draftReady, setDraftReady] = createSignal(false);
  const [draftSavedAt, setDraftSavedAt] = createSignal<number | null>(null);
  const [claimingLink, setClaimingLink] = createSignal(false);
  const [notice, setNotice] = createSignal('');
  const [errorMsg, setErrorMsg] = createSignal('');

  // Add item form
  const [newRow, setNewRow] = createSignal<StockItem>({
    manufacturer_name: '',
    brand_name: '',
    generic_name: '',
    ptr: 0,
    ptc: 0,
    stock_status: 'In Stock',
  });

  // File importer state
  const [csvHeaders, setCsvHeaders] = createSignal<string[]>([]);
  const [csvRows, setCsvRows] = createSignal<string[][]>([]);
  const [csvMapping, setCsvMapping] = createSignal<Record<StockColumnKey, number>>({
    manufacturer_name: -1,
    brand_name: -1,
    generic_name: -1,
    ptr: -1,
    ptc: -1,
    stock_status: -1,
  });
  const [ocrProgress, setOcrProgress] = createSignal<number | null>(null);
  const [ocrReviewItems, setOcrReviewItems] = createSignal<StockItem[]>([]);
  const [docOcrProgress, setDocOcrProgress] = createSignal<number | null>(null);
  const [docCheckResult, setDocCheckResult] = createSignal<DocumentCheckResult | null>(null);
  const [docCheckError, setDocCheckError] = createSignal('');
  const [profileStep, setProfileStep] = createSignal<1 | 2 | 3 | 4>(
    (initialRoute?.route === 'profile' && initialRoute.step ? initialRoute.step : 1) as 1 | 2 | 3 | 4,
  );

  // Dynamic QR poster
  const [qrDataUrl, setQrDataUrl] = createSignal('');
  const [qrPosterUrl, setQrPosterUrl] = createSignal('');
  const [qrTemplateId, setQrTemplateId] = createSignal<string>((() => {
    try {
      return localStorage.getItem(QR_TEMPLATE_STORAGE_KEY) || DEFAULT_QR_TEMPLATE_ID;
    } catch {
      return DEFAULT_QR_TEMPLATE_ID;
    }
  })());
  const [qrPosterLang, setQrPosterLang] = createSignal<Lang>(getInitialLang());
  const selectQrTemplate = (tplId: string) => {
    setQrTemplateId(tplId);
    try {
      localStorage.setItem(QR_TEMPLATE_STORAGE_KEY, tplId);
    } catch {
      // ignore
    }
    navigateOwnerTab('qr');
  };
  const isSignedIn = createMemo(() => Boolean(accessToken()) && Date.now() < tokenExpiresAt());
  const registryEnabled = Boolean(REGISTRY_SHEET_ID && REGISTRY_WEBAPP_URL);

  const publicPerms = createMemo(() => getStatusPermissions(publicStatus()));
  const ownerPerms = createMemo(() => getStatusPermissions(ownerStatus()));

  const shareUrl = createMemo(() => {
    const u = claimedUsername();
    if (!u) return '';
    return buildPublicPharmacyUrl({ username: u });
  });

  const filteredPublicStock = createMemo(() => {
    const q = publicSearch().trim().toLowerCase();
    const f = publicFilter();
    return publicStock().filter((item) => {
      const isOut = classifyStockStatus(item.stock_status) === 'out';
      if (f === 'in' && isOut) return false;
      if (f === 'out' && !isOut) return false;
      if (!q) return true;
      return (
        item.brand_name.toLowerCase().includes(q) ||
        item.generic_name.toLowerCase().includes(q) ||
        item.manufacturer_name.toLowerCase().includes(q) ||
        item.stock_status.toLowerCase().includes(q)
      );
    });
  });

  createEffect(() => {
    document.documentElement.setAttribute('data-theme', theme());
  });

  onMount(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const handleSystemThemeChange = (e: MediaQueryListEvent) => {
      if (!getSavedTheme()) {
        setTheme(e.matches ? 'dark' : 'light');
      }
    };
    mq.addEventListener?.('change', handleSystemThemeChange);
    onCleanup(() => mq.removeEventListener?.('change', handleSystemThemeChange));
  });

  createEffect(() => {
    const url = shareUrl();
    if (!url) {
      setQrDataUrl('');
      setQrPosterUrl('');
      return;
    }
    void QRCode.toDataURL(url, { width: 840, margin: 2, errorCorrectionLevel: 'M' }).then(setQrDataUrl);
  });

  createEffect(() => {
    const qr = qrDataUrl();
    const url = shareUrl();
    const posterLang = qrPosterLang();
    const tplId = qrTemplateId();
    const copy = getAppCopy(posterLang);
    const pharmacyName = info().pharmacy_name || copy.qr.defaultPharmacy;
    const scanPrompt = copy.qr.scanPrompt;
    if (!qr || !url) {
      setQrPosterUrl('');
      return;
    }
    let cancelled = false;
    void renderA4PosterDataUrl({
      pharmacyName,
      shareUrl: url,
      qrDataUrl: qr,
      scanPrompt,
      lang: posterLang,
      templateId: tplId,
    })
      .then((poster) => {
        if (!cancelled) setQrPosterUrl(poster);
      })
      .catch(() => {
        if (!cancelled) setQrPosterUrl('');
      });
    onCleanup(() => {
      cancelled = true;
    });
  });

  function handleAuthExpired(message?: string) {
    if (draftSaveTimer !== undefined) {
      clearTimeout(draftSaveTimer);
      draftSaveTimer = undefined;
    }
    if (mode() === 'owner' && (dirty() || (!isListingPublished() && verifyState() !== null))) {
      saveLocalDraft(localStorage, {
        info: info(),
        stock: stock(),
        profileStep: profileStep(),
        verifyState: verifyState(),
        sheetId: sheetId(),
        updatedAt: Date.now(),
      });
    }
    const currentRoute = parseOwnerHash();
    if (currentRoute && currentRoute.route !== 'template-preview') {
      saveReturnRoute(currentRoute);
    } else if (showDashboard() && !showTemplatePreview()) {
      saveReturnRoute({
        route: ownerTab(),
        step: ownerTab() === 'profile' ? profileStep() : undefined,
        tier: ownerTab() === 'designs-marketplace' ? templateTier() : undefined,
      });
    }
    stopPublishPoll();
    setDraftReady(false);
    clearAuthSession();
    setAccessToken('');
    setTokenExpiresAt(0);
    setBusy(false);
    setSaving(false);
    setSavingDraft(false);
    setClaimingLink(false);
    setShowDelist(false);
    if (mode() === 'owner' && !(currentRoute?.route === 'template-preview')) {
      navigateLanding('replace');
      setErrorMsg(message ?? t().msg.sessionExpired);
    }
  }

  // Proactively expire OAuth sessions in open tabs (timer + wake from sleep / tab focus)
  createEffect(() => {
    const token = accessToken();
    const expiresAt = tokenExpiresAt();
    if (!token || !expiresAt) return;
    const checkExpiry = () => {
      if (Date.now() >= expiresAt) {
        handleAuthExpired();
      }
    };
    const remaining = expiresAt - Date.now();
    if (remaining <= 0) {
      handleAuthExpired();
      return;
    }
    const timer = window.setTimeout(checkExpiry, Math.min(remaining, 2_147_483_647));
    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkExpiry();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', checkExpiry);
    onCleanup(() => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', checkExpiry);
    });
  });

  // Auto-dismiss success/info notices after 5 seconds so they never stick around forever
  createEffect(() => {
    const msg = notice();
    if (!msg) return;
    const timer = window.setTimeout(() => {
      if (notice() === msg) setNotice('');
    }, 5000);
    onCleanup(() => window.clearTimeout(timer));
  });

  // Auto-save unsaved edits locally so page reloads never wipe form entries
  let draftSaveTimer: ReturnType<typeof setTimeout> | undefined;
  createEffect(() => {
    if (!draftReady() || mode() !== 'owner' || !isSignedIn()) {
      if (draftSaveTimer !== undefined) {
        clearTimeout(draftSaveTimer);
        draftSaveTimer = undefined;
      }
      return;
    }
    const currentInfo = info();
    const currentStock = stock();
    const currentStep = profileStep();
    const currentVerify = verifyState();
    const currentSheetId = sheetId();
    const isDirty = dirty();
    const hasPendingVerify = !isListingPublished() && currentVerify !== null;
    if (!isDirty && !hasPendingVerify) {
      if (draftSaveTimer !== undefined) {
        clearTimeout(draftSaveTimer);
        draftSaveTimer = undefined;
      }
      return;
    }

    if (draftSaveTimer !== undefined) clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(() => {
      const now = Date.now();
      const res = saveLocalDraft(localStorage, {
        info: currentInfo,
        stock: currentStock,
        profileStep: currentStep,
        verifyState: currentVerify,
        sheetId: currentSheetId,
        updatedAt: now,
      });
      if (res.saved) setDraftSavedAt(now);
    }, 250);
  });
  onCleanup(() => {
    if (draftSaveTimer !== undefined) clearTimeout(draftSaveTimer);
  });

  function clearAlerts() {
    setNotice('');
    setErrorMsg('');
  }

  async function loadPublicById(id: string) {
    setPublicLoading(true);
    setPublicError('');
    try {
      const res = await fetchPublicSheetData(id);
      setPublicInfo(res.info);
      setPublicStock(res.stock);
    } catch {
      setPublicError('This pharmacy price list is temporarily unavailable. Please try again in a moment.');
      setPublicInfo(null);
      setPublicStock([]);
    } finally {
      setPublicLoading(false);
    }
  }

  async function loadPublicFromRoute(targetUser: string) {
    setMode('public');
    setPublicLoading(true);
    setPublicError('');
    try {
      const entry = await lookupRegistryByUsername(targetUser);
      if (!entry) {
        setPublicError('This pharmacy listing is unavailable or not active.');
        setPublicLoading(false);
        return;
      }
      const perms = getStatusPermissions(entry.status);
      setPublicStatus(entry.status);
      if (!perms.publicVisible) {
        setPublicError(perms.publicMessage);
        setPublicLoading(false);
        return;
      }
      await loadPublicById(entry.sheetId);
    } catch {
      setPublicError('This page is busy right now. Please refresh in a few seconds.');
      setPublicLoading(false);
    }
  }

  onMount(async () => {
    const syncFromHistory = () => {
      const policyFromHash = parsePolicyHash(window.location.hash);
      if (policyFromHash) {
        setActivePolicy(policyFromHash);
        setShowDispute(false);
        setShowDelist(false);
        return;
      }
      setActivePolicy(null);

      const disputeFromHash = parseDisputeHash(window.location.hash);
      if (disputeFromHash) {
        setDisputeTarget(disputeFromHash);
        setShowDispute(true);
        setShowDelist(false);
        return;
      }
      setShowDispute(false);

      if (window.location.hash.replace(/^#/, '').toLowerCase() === 'delist') {
        if (isSignedIn()) {
          setShowDelist(true);
        } else {
          setShowDelist(false);
          navigateLanding('replace');
          if (!errorMsg()) setErrorMsg(t().msg.signInRequired);
        }
        return;
      }
      setShowDelist(false);

      const parsedRoute = parseOwnerHash();
      const pathUser = extractUsernameFromPath(window.location.pathname);
      const rawQueryUser = parsedRoute ? null : new URLSearchParams(window.location.search).get('u');
      const queryUser = rawQueryUser ? normalizeUsername(rawQueryUser) : '';
      const validQueryUser = queryUser && !rawQueryUser?.includes('/') && isValidUsername(queryUser) ? queryUser : null;
      const targetUser = pathUser || validQueryUser;
      if (targetUser && REGISTRY_SHEET_ID) {
        const pubRoute = parsePublicStorefrontHash();
        setPublicView(pubRoute.view);
        if (pubRoute.q) setPublicSearch(pubRoute.q);
        void loadPublicFromRoute(targetUser);
        return;
      }
      setMode('owner');
      if (parsedRoute && parsedRoute.route === 'template-preview') {
        setShowDashboard(true);
        setShowTemplatePreview(true);
        if (parsedRoute.tpl) setPreviewTplId(parsedRoute.tpl);
        if (parsedRoute.device) setPreviewDevice(parsedRoute.device);
        setPreviewView(parsedRoute.view ?? 'home');
        setPreviewSearch(parsedRoute.q ?? '');
      } else if (parsedRoute && parsedRoute.route !== 'template-preview' && isSignedIn()) {
        setShowDashboard(true);
        setShowTemplatePreview(false);
        setOwnerTab(parsedRoute.route);
        if (parsedRoute.route === 'profile' && parsedRoute.step) {
          setProfileStep(parsedRoute.step as 1 | 2 | 3 | 4);
        }
        if (parsedRoute.route === 'designs-marketplace' && parsedRoute.tier) {
          setTemplateTier(parsedRoute.tier);
        }
      } else if (parsedRoute && parsedRoute.route !== 'template-preview') {
        saveReturnRoute(parsedRoute);
        navigateLanding('replace');
        if (!errorMsg()) setErrorMsg(t().msg.signInRequired);
      } else {
        setShowTemplatePreview(false);
        setShowDashboard(false);
      }
    };

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (mode() !== 'owner' || !dirty()) return;
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('popstate', syncFromHistory);
    window.addEventListener('hashchange', syncFromHistory);
    window.addEventListener('beforeunload', onBeforeUnload);
    onCleanup(() => {
      window.removeEventListener('popstate', syncFromHistory);
      window.removeEventListener('hashchange', syncFromHistory);
      window.removeEventListener('beforeunload', onBeforeUnload);
    });

    let redirectedRoute: string | null = null;
    let redirectedUser: string | null = null;
    try {
      redirectedRoute = sessionStorage.getItem('upfsda_redirect_route');
      if (redirectedRoute) sessionStorage.removeItem('upfsda_redirect_route');
      redirectedUser = sessionStorage.getItem('upfsda_redirect_user');
      if (redirectedUser) sessionStorage.removeItem('upfsda_redirect_user');
    } catch {
      // ignore
    }

    // Restore SPA owner/app routes redirected through 404.html before checking pharmacy slugs
    if (redirectedRoute) {
      redirectedUser = null;
      const cleanedRoute = redirectedRoute.trim().replace(/^\/+/, '');
      if (cleanedRoute && !cleanedRoute.includes('://') && parseOwnerHash(`#${cleanedRoute}`)) {
        window.history.replaceState({}, '', `${getAppBasePath()}${cleanedRoute}`);
      }
    } else if (redirectedUser) {
      const cleanedRoute = redirectedUser.trim().replace(/^\/+|\/+$/g, '');
      if (cleanedRoute && !cleanedRoute.includes('://') && parseOwnerHash(`#${cleanedRoute}`)) {
        window.history.replaceState({}, '', `${getAppBasePath()}${cleanedRoute}${window.location.search}${window.location.hash}`);
        redirectedUser = null;
      }
    }

    const restoredOwnerRoute = parseOwnerHash();
    const params = new URLSearchParams(window.location.search);
    const rawQueryUser = restoredOwnerRoute ? null : params.get('u');
    const cleanQueryUser = rawQueryUser ? normalizeUsername(rawQueryUser) : '';
    const validQueryUser = cleanQueryUser && !rawQueryUser?.includes('/') && isValidUsername(cleanQueryUser) ? cleanQueryUser : null;
    const cleanRedirectedUser = redirectedUser ? normalizeUsername(redirectedUser) : '';
    const validRedirectedUser =
      cleanRedirectedUser && !redirectedUser?.includes('/') && isValidUsername(cleanRedirectedUser)
        ? cleanRedirectedUser
        : null;
    const pathUser = extractUsernameFromPath(window.location.pathname);
    const targetUser = pathUser || validRedirectedUser || validQueryUser;

    if (targetUser && REGISTRY_SHEET_ID) {
      if (validRedirectedUser && !pathUser) {
        window.history.replaceState({}, '', `${getAppBasePath()}${encodeURIComponent(validRedirectedUser)}`);
      }
      await loadPublicFromRoute(targetUser);
      return;
    }

    // Dev/preview-only mock fixture mode (tree-shaken from production builds)
    if (import.meta.env.VITE_E2E_MOCK === '1') {
      const fx = await import('./devFixture');
      setAccessToken('mock-e2e-token');
      setTokenExpiresAt(Date.now() + 3600_000);
      setSheetId(fx.MOCK_SHEET_ID);
      setClaimedUsername(fx.MOCK_USERNAME);
      setLockedIdentity({
        license_number: fx.MOCK_PHARMACY_INFO.license_number,
        pharmacist_reg_no: fx.MOCK_PHARMACY_INFO.pharmacist_reg_no,
      });
      setLinkPublishState('live');
      setIsListingPublished(true);
      setInfo(fx.MOCK_PHARMACY_INFO);
      setStock(fx.MOCK_STOCK_ITEMS);
      setDirty(false);
      setDraftReady(false);
      const parsedRoute = parseOwnerHash();
      if (parsedRoute?.route === 'template-preview') {
        setShowDashboard(true);
        setShowTemplatePreview(true);
        if (parsedRoute.tpl) setPreviewTplId(parsedRoute.tpl);
        if (parsedRoute.device) setPreviewDevice(parsedRoute.device);
        setPreviewSearch(parsedRoute.q ?? '');
      } else if (parsedRoute) {
        setShowDashboard(true);
        setOwnerTab(parsedRoute.route);
        if (parsedRoute.route === 'profile' && parsedRoute.step) {
          setProfileStep(parsedRoute.step as 1 | 2 | 3 | 4);
        }
        if (parsedRoute.route === 'designs-marketplace' && parsedRoute.tier) {
          setTemplateTier(parsedRoute.tier);
        }
      }
      return;
    }

    // Restore valid owner session across page reloads (no re-login popup within token lifetime)
    const isDelistHash = window.location.hash.replace(/^#/, '').toLowerCase() === 'delist';
    const currentPreviewRoute = parseOwnerHash();
    if (currentPreviewRoute?.route === 'template-preview') {
      setShowDashboard(true);
      setShowTemplatePreview(true);
      if (currentPreviewRoute.tpl) setPreviewTplId(currentPreviewRoute.tpl);
      if (currentPreviewRoute.device) setPreviewDevice(currentPreviewRoute.device);
      setPreviewView(currentPreviewRoute.view ?? 'home');
      setPreviewSearch(currentPreviewRoute.q ?? '');
    }
    const sessionStatus = readAuthSessionStatus();
    if (sessionStatus.status === 'valid') {
      const savedSession = sessionStatus.session;
      setBusy(true);
      try {
        setAccessToken(savedSession.accessToken);
        setTokenExpiresAt(savedSession.expiresAt);
        await loadOwnerWorkspace(savedSession.accessToken, false, isOwnerTabHash());
        if (accessToken() === savedSession.accessToken && isDelistHash) {
          setShowDelist(true);
        }
      } catch (err) {
        if (accessToken() !== savedSession.accessToken) return;
        if (isAuthExpiredError(err)) {
          handleAuthExpired(t().msg.sessionExpired);
        } else {
          const currentRoute = parseOwnerHash();
          if (currentRoute && currentRoute.route !== 'template-preview') {
            saveReturnRoute(currentRoute);
            navigateLanding('replace');
          } else if (isDelistHash) {
            navigateLanding('replace');
          }
          setAccessToken('');
          setTokenExpiresAt(0);
          setShowDashboard(false);
          setBusy(false);
          setErrorMsg(
            toUserErrorMessage(
              err,
              lang() === 'hi'
                ? 'आपका फ़ार्मेसी डैशबोर्ड लोड नहीं हो सका। कृपया फिर से प्रयास करें।'
                : 'Could not load your pharmacy workspace. Please try again.',
            ),
          );
        }
      } finally {
        if (accessToken() === savedSession.accessToken) setBusy(false);
      }
    } else if (currentPreviewRoute?.route === 'template-preview') {
      // already hydrated above before session check
    } else if (isOwnerTabHash() || isDelistHash) {
      if (sessionStatus.status === 'expired') {
        handleAuthExpired(t().msg.sessionExpired);
      } else {
        const currentRoute = parseOwnerHash();
        if (currentRoute && currentRoute.route !== 'template-preview') {
          saveReturnRoute(currentRoute);
        }
        navigateLanding('replace');
        setErrorMsg(t().msg.signInRequired);
      }
    }
  });

  async function loadOwnerWorkspace(
    token: string,
    showWelcome = true,
    openDashboard = true,
    returnRoute: OwnerRouteState | null = null,
  ) {
    const isStaleSession = () => accessToken() !== token;
    setDraftReady(false);
    const localDraft = loadLocalDraft(localStorage, EMPTY_PHARMACY);
    const existing = await findPortalSpreadsheet(token);
    if (isStaleSession()) return;
    const parsedRoute = parseOwnerHash();
    const requestedRoute = parsedRoute ?? returnRoute;
    const requestedTab = requestedRoute && requestedRoute.route !== 'template-preview' ? requestedRoute.route : null;
    if (requestedRoute?.route === 'profile' && requestedRoute.step) {
      setProfileStep(requestedRoute.step as 1 | 2 | 3 | 4);
    }
    if (requestedRoute?.route === 'designs-marketplace' && requestedRoute.tier) {
      setTemplateTier(requestedRoute.tier);
    }
    if (existing) {
      setSheetId(existing.id);
      const data = await loadPortalDataAuthenticated(token, existing.id);
      if (isStaleSession()) return;
      const restore = shouldRestoreDraft(localDraft, existing.id, data.info.last_updated);
      if (restore && localDraft) {
        setInfo(localDraft.info);
        setStock(localDraft.stock);
        if (!(requestedRoute?.route === 'profile' && requestedRoute.step)) {
          setProfileStep(localDraft.profileStep);
        }
        setVerifyState(localDraft.verifyState);
        setDirty(true);
        setDraftSavedAt(localDraft.updatedAt || Date.now());
      } else {
        setInfo(data.info);
        setStock(data.stock);
        setDirty(false);
        setDraftSavedAt(null);
      }
      const entry = await lookupRegistryBySheetId(existing.id, undefined, token).catch((err) => {
        if (isAuthExpiredError(err)) throw err;
        return null;
      });
      if (isStaleSession()) return;
      if (entry) {
        setClaimedUsername(entry.username);
        setOwnerStatus(entry.status);
        setLockedIdentity({
          license_number: data.info.license_number,
          pharmacist_reg_no: data.info.pharmacist_reg_no,
        });
        try {
          localStorage.setItem(USERNAME_STORAGE_KEY, entry.username);
        } catch {
          // ignore
        }
        void checkStaticRegistryLive(entry.username, existing.id).then((live) => {
          if (isStaleSession()) return;
          if (live) {
            setLinkPublishState('live');
          } else {
            startPublishPoll(entry.username, existing.id);
          }
        });
      } else {
        stopPublishPoll();
        setLinkPublishState('idle');
        setClaimedUsername('');
        setOwnerStatus('active');
        setLockedIdentity(null);
        try {
          localStorage.removeItem(USERNAME_STORAGE_KEY);
        } catch {
          // ignore
        }
      }
      const isPublished = Boolean(entry);
      setIsListingPublished(isPublished);
      if (restore) {
        if (openDashboard && requestedRoute?.route !== 'template-preview') {
          navigateOwnerTab(requestedTab ?? 'profile', { replace: true });
        }
        setNotice(localDraft?.photoOmitted ? t().msg.draftRestoredPhoto : t().msg.draftRestored);
      } else if (isPublished) {
        if (openDashboard && requestedRoute?.route !== 'template-preview') {
          navigateOwnerTab(requestedTab ?? readOwnerTabFromUrl(), { replace: true });
        }
        if (showWelcome) setNotice(t().msg.welcomeBack);
      } else {
        if (openDashboard && requestedRoute?.route !== 'template-preview') {
          navigateOwnerTab(requestedTab ?? 'profile', { replace: true });
        } else if (!requestedRoute) {
          setOwnerTab('profile');
        }
        if (showWelcome) {
          setNotice(t().msg.fillToPublish);
        }
      }
    } else {
      stopPublishPoll();
      setLinkPublishState('idle');
      setSheetId('');
      setIsListingPublished(false);
      setClaimedUsername('');
      setOwnerStatus('active');
      setLockedIdentity(null);
      try {
        localStorage.removeItem(USERNAME_STORAGE_KEY);
      } catch {
        // ignore
      }
      const restore = shouldRestoreDraft(localDraft, '');
      if (restore && localDraft) {
        setInfo(localDraft.info);
        setStock(localDraft.stock);
        if (!(requestedRoute?.route === 'profile' && requestedRoute.step)) {
          setProfileStep(localDraft.profileStep);
        }
        setVerifyState(localDraft.verifyState);
        setDirty(true);
        setDraftSavedAt(localDraft.updatedAt || Date.now());
        if (openDashboard && requestedRoute?.route !== 'template-preview') {
          navigateOwnerTab(requestedTab ?? 'profile', { replace: true });
        }
        setNotice(localDraft.photoOmitted ? t().msg.draftRestoredPhoto : t().msg.draftRestored);
      } else {
        setInfo({ ...EMPTY_PHARMACY });
        setStock([]);
        setDirty(false);
        setDraftSavedAt(null);
        if (openDashboard && requestedRoute?.route !== 'template-preview') {
          navigateOwnerTab(requestedTab ?? 'profile', { replace: true });
        } else if (!requestedRoute) {
          setOwnerTab('profile');
        }
        if (showWelcome) {
          setNotice(t().msg.fillToPublish);
        }
      }
    }
    if (openDashboard && returnRoute) {
      clearReturnRoute();
    }
    setDraftReady(true);
  }

  async function handleSignIn() {
    clearAlerts();
    if (!GOOGLE_CLIENT_ID) {
      setErrorMsg('Sign-in is not configured for this deployment.');
      return;
    }
    setBusy(true);
    const returnRoute = peekReturnRoute();
    let requestedToken = '';
    try {
      const { accessToken: token, expiresAt } = await requestGoogleAccessToken(GOOGLE_CLIENT_ID, 'select_account');
      requestedToken = token;
      setAccessToken(token);
      setTokenExpiresAt(expiresAt);
      saveAuthSession(token, expiresAt);
      await loadOwnerWorkspace(token, true, true, returnRoute);
    } catch (err) {
      if (requestedToken && accessToken() !== requestedToken) {
        return;
      }
      if (isAuthExpiredError(err)) {
        handleAuthExpired();
        return;
      }
      clearAuthSession();
      setAccessToken('');
      setTokenExpiresAt(0);
      setShowDashboard(false);
      setBusy(false);
      const msg = err instanceof Error ? err.message : '';
      const lower = msg.toLowerCase();
      if (lower.includes('public link sharing') || lower.includes('domainpolicy') || lower.includes('cannotshare')) {
        setSharingWarning(true);
      }
      setErrorMsg(toUserErrorMessage(err, t().msg.signInErr));
    } finally {
      if (!requestedToken || accessToken() === requestedToken) {
        setBusy(false);
      }
    }
  }

  function handleSignOut() {
    if (draftSaveTimer !== undefined) {
      clearTimeout(draftSaveTimer);
      draftSaveTimer = undefined;
    }
    const token = accessToken();
    if (token && window.google?.accounts?.oauth2?.revoke) {
      window.google.accounts.oauth2.revoke(token, () => {});
    }
    stopPublishPoll();
    setDraftReady(false);
    setVerifyState(null);
    clearAuthSession();
    clearReturnRoute();
    setAccessToken('');
    setTokenExpiresAt(0);
    setSheetId('');
    setIsListingPublished(false);
    setLinkPublishState('idle');
    setClaimedUsername('');
    setOwnerStatus('active');
    setLockedIdentity(null);
    try {
      localStorage.removeItem(USERNAME_STORAGE_KEY);
    } catch {
      // ignore
    }
    setShowDashboard(false);
    setDirty(false);
    setSharingWarning(false);
    clearAlerts();
    navigateLanding('replace');
  }

  const [verifyState, setVerifyState] = createSignal<PharmacistVerifyState | null>(null);
  const waWebhookUrl = (
    ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_WA_WEBHOOK_URL ?? '')
  ).trim();
  const requiresMobileVerify = () => !isListingPublished() && Boolean(waWebhookUrl);
  const isMobileVerified = () => verifyState()?.status === 'verified';
  const hasRequiredPublishFields = () => {
    const cur = info();
    return Boolean(
      cur.pharmacy_name.trim() &&
        cur.license_number.trim() &&
        cur.premises_address.trim() &&
        /^\d{6}$/.test(cur.pincode.trim()) &&
        cur.pharmacist_reg_no.trim(),
    );
  };
  const isSavePublishDisabled = () =>
    busy() ||
    saving() ||
    !ownerPerms().canSave ||
    !hasRequiredPublishFields() ||
    (requiresMobileVerify() && !isMobileVerified()) ||
    (registryEnabled && !claimedUsername() && !isValidUsername(normalizeUsername(usernameDraft()))) ||
    (isListingPublished() && !dirty());

  async function handleSaveDraft() {
    clearAlerts();
    if (draftSaveTimer !== undefined) {
      clearTimeout(draftSaveTimer);
      draftSaveTimer = undefined;
    }
    const now = Date.now();
    const currentInfo = info();
    const currentStock = stock();
    const localRes = saveLocalDraft(localStorage, {
      info: currentInfo,
      stock: currentStock,
      profileStep: profileStep(),
      verifyState: verifyState(),
      sheetId: sheetId(),
      updatedAt: now,
    });
    if (localRes.saved) setDraftSavedAt(now);

    const token = accessToken();
    if (!token || !ownerPerms().canSave) {
      setNotice(
        localRes.photoOmitted
          ? 'Draft saved in this browser (photo skipped due to browser storage limit).'
          : 'Draft saved in this browser. Sign in and click Save & Publish when ready.',
      );
      return;
    }

    setBusy(true);
    setSavingDraft(true);
    const isStale = () => accessToken() !== token;
    try {
      const updatedInfo: PharmacyInfo = { ...currentInfo, last_updated: new Date(now).toISOString() };
      let activeSheetId = sheetId();
      if (!activeSheetId) {
        activeSheetId = await createPortalSpreadsheet(token, updatedInfo, currentStock);
        if (isStale()) return;
        setSheetId(activeSheetId);
      } else {
        await savePortalData(token, activeSheetId, updatedInfo, currentStock);
        if (isStale()) return;
      }
      setInfo(updatedInfo);
      saveLocalDraft(localStorage, {
        info: updatedInfo,
        stock: currentStock,
        profileStep: profileStep(),
        verifyState: verifyState(),
        sheetId: activeSheetId,
        updatedAt: now,
      });
      setDirty(false);
      setNotice(t().msg.draftSaved);
    } catch (err) {
      if (isStale()) return;
      if (isAuthExpiredError(err)) {
        handleAuthExpired();
        return;
      }
      setNotice(localRes.saved ? t().msg.draftSavedLocalOnly : t().msg.draftSaveFailed);
    } finally {
      if (!isStale()) {
        setSavingDraft(false);
        setBusy(false);
      }
    }
  }

  const ArrowLeft = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  );

  const ArrowRight = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );

  function validateProfileStep(step: 1 | 2 | 3): string {
    const cur = info();
    if (step === 1 && (!cur.pharmacy_name.trim() || !cur.license_number.trim())) {
      return t().wizard.errStep1;
    }
    if (step === 2 && (!cur.premises_address.trim() || !/^\d{6}$/.test(cur.pincode.trim()))) {
      return t().wizard.errStep2;
    }
    if (step === 3 && !cur.pharmacist_reg_no.trim()) {
      return t().wizard.errStep3;
    }
    return '';
  }

  function goToProfileStep(target: 1 | 2 | 3 | 4) {
    const current = profileStep();
    if (target > current) {
      for (let s = current; s < target; s += 1) {
        const err = validateProfileStep(s as 1 | 2 | 3);
        if (err) {
          setProfileStep(s as 1 | 2 | 3);
          setErrorMsg(err);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
      }
    }
    setErrorMsg('');
    setProfileStep(target);
  }

  async function handleSave() {
    clearAlerts();
    if (!ownerPerms().canSave) {
      setErrorMsg(ownerPerms().ownerMessage || 'Updates are currently disabled for this listing.');
      return;
    }
    const token = accessToken();
    if (!token) return;
    const isStale = () => accessToken() !== token;

    const currentInfo = info();
    if (csvHeaders().length > 0 || ocrReviewItems().length > 0) {
      navigateOwnerTab('stock');
      setErrorMsg(
        lang() === 'hi'
          ? 'आपकी अपलोड की गई फ़ाइल अभी इम्पोर्ट नहीं हुई है। पहले "स्टॉक" टैब में इम्पोर्ट या रद्द करें, फिर सहेजें और प्रकाशित करें।'
          : 'You have an un-imported spreadsheet or scanned bill staged. Please click Import or Cancel on the Stock tab before saving & publishing.',
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const isNew = !isListingPublished();
    if (isNew && (!currentInfo.pharmacy_name.trim() || !currentInfo.license_number.trim())) {
      navigateOwnerTab('profile');
      setProfileStep(1);
      setErrorMsg(t().wizard.errStep1);
      return;
    }
    if (isNew && (!currentInfo.premises_address.trim() || !/^\d{6}$/.test(currentInfo.pincode.trim()))) {
      navigateOwnerTab('profile');
      setProfileStep(2);
      setErrorMsg(t().wizard.errStep2);
      return;
    }
    if (isNew && !currentInfo.pharmacist_reg_no.trim()) {
      navigateOwnerTab('profile');
      setProfileStep(3);
      setErrorMsg(t().wizard.errStep3);
      return;
    }

    // Require pharmacist WhatsApp mobile verification before initial registration (non-matching Form 20/21 number is allowed)
    if (isNew && waWebhookUrl && verifyState()?.status !== 'verified') {
      const currentVerify = verifyState();
      if (currentVerify?.code) {
        try {
          const check = await checkRemoteVerificationStatus(waWebhookUrl, currentVerify.code);
          if (isStale()) return;
          const nextState: PharmacistVerifyState = {
            code: currentVerify.code,
            status: check.status,
            verifiedAt: check.verifiedAt,
          };
          setVerifyState(nextState);
          if (check.status !== 'verified') {
            navigateOwnerTab('profile');
            setProfileStep(4);
            setErrorMsg(t().msg.verifyWaitErr);
            return;
          }
        } catch {
          if (isStale()) return;
          navigateOwnerTab('profile');
          setProfileStep(4);
          setErrorMsg(t().msg.verifyCheckErr);
          return;
        }
      } else {
        navigateOwnerTab('profile');
        setProfileStep(4);
        setErrorMsg(t().msg.verifyStartErr);
        return;
      }
    }

    setBusy(true);
    setSaving(true);
    try {
      const locked = lockedIdentity();
      const updatedInfo: PharmacyInfo = {
        ...currentInfo,
        license_number: isLicenseLocked() && locked ? locked.license_number : currentInfo.license_number,
        pharmacist_reg_no:
          isPharmacistRegLocked() && locked ? locked.pharmacist_reg_no : currentInfo.pharmacist_reg_no,
        last_updated: new Date().toISOString(),
      };
      if (!sheetId()) {
        const createdId = await createPortalSpreadsheet(token, updatedInfo, stock());
        if (isStale()) return;
        setSheetId(createdId);
      } else {
        await savePortalData(token, sheetId(), updatedInfo, stock());
        if (isStale()) return;
      }
      setInfo(updatedInfo);

      // Claim & lock custom URL as part of initial publish
      let activeSheetId = sheetId();
      if (!activeSheetId) return;
      if (registryEnabled && !claimedUsername()) {
        const candidate = normalizeUsername(usernameDraft());
        if (!isValidUsername(candidate)) {
          navigateOwnerTab('profile');
          setProfileStep(4);
          setErrorMsg(t().msg.invalidSlug);
          return;
        }
        setClaimingLink(true);
        const [licenseHash, pharmacistRegHash, phoneHash] = await Promise.all([
          hashComplianceId(updatedInfo.license_number),
          hashComplianceId(updatedInfo.pharmacist_reg_no),
          hashComplianceId(verifyState()?.phone || ''),
        ]);
        if (isStale()) return;
        const claimResult = await registerUsername(
          candidate,
          activeSheetId,
          token,
          REGISTRY_WEBAPP_URL,
          { licenseHash, pharmacistRegHash, phoneHash, verifyCode: verifyState()?.code },
        );
        if (isStale()) return;
        setClaimingLink(false);
        if (!claimResult.ok) {
          if (claimResult.unauthorized) {
            handleAuthExpired();
            return;
          }
          setErrorMsg(claimResult.message);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        setClaimedUsername(claimResult.username);
        setLockedIdentity({
          license_number: updatedInfo.license_number,
          pharmacist_reg_no: updatedInfo.pharmacist_reg_no,
        });
        setUsernameDraft('');
        try {
          localStorage.setItem(USERNAME_STORAGE_KEY, claimResult.username);
        } catch {
          // ignore
        }
        setIsListingPublished(true);
        setDirty(false);
        clearLocalDraft(localStorage);
        setDraftSavedAt(null);
        navigateOwnerTab('qr');
        setNotice(t().msg.publishedClaimed);
        startPublishPoll(claimResult.username, activeSheetId);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setIsListingPublished(true);
      setDirty(false);
      clearLocalDraft(localStorage);
      setDraftSavedAt(null);
      navigateOwnerTab('qr');
      setNotice(isNew ? t().msg.publishedNewLive : t().msg.publishedLive);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (isStale()) return;
      if (isAuthExpiredError(err)) {
        handleAuthExpired();
        return;
      }
      setErrorMsg(toUserErrorMessage(err, t().msg.saveErr));
    } finally {
      if (!isStale()) {
        setSaving(false);
        setBusy(false);
      }
    }
  }

  async function handleResetAndSetupAgain() {
    clearAlerts();
    const token = accessToken();
    if (!token) return;
    const isStale = () => accessToken() !== token;
    setBusy(true);
    try {
      const initial: PharmacyInfo = { ...EMPTY_PHARMACY, last_updated: new Date().toISOString() };
      const newSheetId = await createPortalSpreadsheet(token, initial, []);
      if (isStale()) return;
      setSheetId(newSheetId);
      setIsListingPublished(false);
      setInfo(initial);
      setStock([]);
      setClaimedUsername('');
      setOwnerStatus('active');
      setVerifyState(null);
      setDirty(false);
      clearLocalDraft(localStorage);
      setDraftSavedAt(null);
      navigateOwnerTab('profile', { replace: true });
      try {
        localStorage.removeItem(USERNAME_STORAGE_KEY);
      } catch {
        // ignore
      }
      setNotice(t().msg.resetOk);
    } catch (err) {
      if (isStale()) return;
      if (isAuthExpiredError(err)) {
        handleAuthExpired();
        return;
      }
      setErrorMsg(toUserErrorMessage(err, t().msg.resetErr));
    } finally {
      if (!isStale()) setBusy(false);
    }
  }

  async function handleRetrySharing() {
    clearAlerts();
    const token = accessToken();
    const activeSheetId = sheetId();
    if (!token || !activeSheetId) return;
    const isStale = () => accessToken() !== token;
    setBusy(true);
    try {
      await setPublicReaderPermission(token, activeSheetId);
      if (isStale()) return;
      setSharingWarning(false);
      setNotice(t().msg.publicVisible);
    } catch (err) {
      if (isStale()) return;
      if (isAuthExpiredError(err)) {
        handleAuthExpired();
        return;
      }
      setErrorMsg(toUserErrorMessage(err, t().msg.publicBlocked));
    } finally {
      if (!isStale()) setBusy(false);
    }
  }

  async function handleClaimUsername(e: Event) {
    e.preventDefault();
    clearAlerts();
    if (claimedUsername()) {
      setLockedWarningField('link');
      setErrorMsg(
        'Your custom link is locked after setup to protect your QR poster. Please contact support via WhatsApp or Email to request a change.',
      );
      return;
    }
    const candidate = normalizeUsername(usernameDraft());
    if (!isValidUsername(candidate)) {
      setErrorMsg('Use 3–40 letters, numbers, or hyphens (for example: sharma-medical).');
      return;
    }
    const token = accessToken();
    const activeSheetId = sheetId();
    const isStale = () => accessToken() !== token;
    setBusy(true);
    setClaimingLink(true);
    const [licenseHash, pharmacistRegHash, phoneHash] = await Promise.all([
      hashComplianceId(info().license_number),
      hashComplianceId(info().pharmacist_reg_no),
      hashComplianceId(verifyState()?.phone || ''),
    ]);
    if (isStale()) return;
    const result = await registerUsername(
      candidate,
      activeSheetId,
      token,
      REGISTRY_WEBAPP_URL,
      { licenseHash, pharmacistRegHash, phoneHash, verifyCode: verifyState()?.code },
    );
    if (isStale()) return;
    setClaimingLink(false);
    setBusy(false);
    if (!result.ok) {
      if (result.unauthorized) {
        handleAuthExpired();
        return;
      }
      setErrorMsg(result.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setClaimedUsername(result.username);
    setLockedIdentity({
      license_number: info().license_number,
      pharmacist_reg_no: info().pharmacist_reg_no,
    });
    setUsernameDraft('');
    try {
      localStorage.setItem(USERNAME_STORAGE_KEY, result.username);
    } catch {
      // ignore
    }
    setNotice(t().msg.linkSaved);
    startPublishPoll(result.username, activeSheetId);
  }

  async function handleDelistConfirm() {
    clearAlerts();
    const current = claimedUsername();
    if (!current) return;
    const token = accessToken();
    const isStale = () => accessToken() !== token;
    setBusy(true);
    const result = await delistListing(sheetId(), token);
    if (isStale()) return;
    setBusy(false);
    if (!result.ok) {
      if (result.unauthorized) {
        handleAuthExpired();
        return;
      }
      setErrorMsg(result.message);
      return;
    }
    setShowDelist(false);
    stopPublishPoll();
    setLinkPublishState('idle');
    setClaimedUsername('');
    setOwnerStatus('active');
    setSheetId('');
    setIsListingPublished(false);
    setInfo({ ...EMPTY_PHARMACY });
    setStock([]);
    setVerifyState(null);
    setDirty(false);
    clearLocalDraft(localStorage);
    setDraftSavedAt(null);
    setSharingWarning(false);
    clearAuthSession();
    clearReturnRoute();
    setAccessToken('');
    setTokenExpiresAt(0);
    navigateLanding('replace');
    try {
      localStorage.removeItem(USERNAME_STORAGE_KEY);
    } catch {
      // ignore
    }
    setNotice(
      result.sheetDeleted === false
        ? 'Your listing has been marked as delisted. Please delete your Google Sheet manually from Drive if it still appears.'
        : 'Your listing has been marked as delisted and your Google Sheet has been deleted. Your public link will stop working within 1–2 minutes.',
    );
  }

  function updateInfo<K extends keyof PharmacyInfo>(key: K, value: PharmacyInfo[K]) {
    setInfo((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  }

  async function handlePhotoUpload(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    clearAlerts();
    try {
      const dataUrl = await compressPhotoToDataUrl(file);
      updateInfo('pharmacist_photo_url', dataUrl);
      setNotice(t().msg.photoUpdated);
    } catch {
      setErrorMsg(t().msg.photoErr);
    }
  }

  function addMedicineRow(e: Event) {
    e.preventDefault();
    const row = newRow();
    if (!row.brand_name.trim()) return;
    setStock((prev) => [{ ...row }, ...prev]);
    setDirty(true);
    setNewRow({
      manufacturer_name: '',
      brand_name: '',
      generic_name: '',
      ptr: 0,
      ptc: 0,
      stock_status: 'In Stock',
    });
  }

  function removeRow(index: number) {
    setStock((prev) => prev.filter((_, i) => i !== index));
    setDirty(true);
  }

  function applyHeadersAndRows(headers: string[], rows: string[][]) {
    const auto = autoMapHeaders(headers);
    try {
      const sheetMapRaw = info().csv_column_map?.trim();
      const raw = sheetMapRaw || localStorage.getItem(MAPPING_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        (Object.keys(auto) as StockColumnKey[]).forEach((field) => {
          if (auto[field] === -1 && parsed[field]) {
            const idx = headers.indexOf(parsed[field]);
            if (idx !== -1) auto[field] = idx;
          }
        });
      }
    } catch {
      // ignore
    }
    setCsvHeaders(headers);
    setCsvRows(rows);
    setCsvMapping(auto);
    setNotice(t().msg.foundRows(rows.length));
  }

  async function handleBillUpload(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    clearAlerts();
    setOcrReviewItems([]);

    const lower = file.name.toLowerCase();
    const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/.test(lower);
    const isSpreadsheet = /\.(xlsx|xls|ods|tsv)$/.test(lower);

    try {
      setBusy(true);
      if (isImage) {
        setOcrProgress(0);
        const { items } = await runBillImageOcr(file, (pct) => setOcrProgress(pct));
        setOcrProgress(null);
        setOcrReviewItems(items);
        if (!items.length) {
          setErrorMsg(t().msg.noClearLines);
        } else {
          setNotice(t().msg.scannedItems(items.length));
        }
      } else if (isSpreadsheet) {
        const parsed = await parseSpreadsheetFile(file);
        applyHeadersAndRows(parsed.headers, parsed.rows);
      } else {
        const text = await file.text();
        const result = Papa.parse<string[]>(text, { skipEmptyLines: true });
        if (result.data.length < 2) {
          setErrorMsg(t().msg.fileEmpty);
          return;
        }
        const cleaned = result.data.map((r) => r.map((c) => String(c ?? '').trim()));
        const headerIdx = detectHeaderRow(cleaned);
        applyHeadersAndRows(cleaned[headerIdx], cleaned.slice(headerIdx + 1));
      }
    } catch {
      setOcrProgress(null);
      setErrorMsg(t().msg.fileReadErr);
    } finally {
      setBusy(false);
      input.value = '';
    }
  }

  function applyCsvImport() {
    const mapping = csvMapping();
    const headers = csvHeaders();
    const imported = mapCsvRows(csvRows(), mapping);
    if (!imported.length) {
      setErrorMsg(t().msg.noValidRows);
      return;
    }
    try {
      const saved: Record<string, string> = {};
      (Object.keys(mapping) as StockColumnKey[]).forEach((k) => {
        if (mapping[k] >= 0 && headers[mapping[k]]) saved[k] = headers[mapping[k]];
      });
      const json = JSON.stringify(saved);
      updateInfo('csv_column_map', json);
      localStorage.setItem(MAPPING_STORAGE_KEY, json);
    } catch {
      // ignore
    }
    setStock((prev) => [...imported, ...prev]);
    setDirty(true);
    setCsvHeaders([]);
    setCsvRows([]);
    setNotice(t().msg.addedMedicines(imported.length));
  }

  async function handleFormDocUpload(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    setDocCheckError('');
    setDocCheckResult(null);
    if (!file.type.startsWith('image/')) {
      setDocCheckError('Please upload a clear photo or screenshot of Form 20 / 21 (JPG, PNG, or WebP).');
      input.value = '';
      return;
    }
    setDocOcrProgress(0);
    try {
      const { rawText } = await runBillImageOcr(file, (pct) => setDocOcrProgress(pct));
      const result = checkDocumentTextConsistency({
        ocrText: rawText,
        licenseNumber: info().license_number,
        pharmacistRegNo: info().pharmacist_reg_no,
        pharmacyName: info().pharmacy_name,
      });
      setDocCheckResult(result);
      const formsLabel = result.extractedTokens.formTypes.join(' & ') || 'Licence document';
      if (result.matched) {
        updateInfo('form_doc_checked', 'matched');
        updateInfo('form_doc_note', `${formsLabel} matched locally`);
      } else {
        updateInfo('form_doc_checked', 'partial');
        updateInfo('form_doc_note', `${formsLabel} scanned — review mismatched items`);
      }
    } catch {
      setDocCheckError('Could not read text from this image. Try a sharper, well-lit photo.');
    } finally {
      setDocOcrProgress(null);
      input.value = '';
    }
  }

  function mapAddressQuery(): string {
    return [info().premises_address, info().landmark, info().city, info().district, info().state, info().pincode]
      .map((s) => s.trim())
      .filter(Boolean)
      .join(', ');
  }

  function updateOcrItem<K extends keyof StockItem>(index: number, key: K, value: StockItem[K]) {
    setOcrReviewItems((prev) => prev.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  }

  function stageOcrItems() {
    const items = ocrReviewItems().filter((r) => r.brand_name.trim().length > 0);
    if (!items.length) return;
    setStock((prev) => [...items, ...prev]);
    setDirty(true);
    setOcrReviewItems([]);
    setNotice(t().msg.addedScanned(items.length));
  }

  createEffect(() => {
    const step = profileStep();
    if (
      typeof window !== 'undefined' &&
      mode() === 'owner' &&
      isSignedIn() &&
      showDashboard() &&
      !showTemplatePreview() &&
      ownerTab() === 'profile'
    ) {
      syncOwnerHash({ route: 'profile', step }, 'replace');
    }
  });

  async function handleSelectTemplate(tpl: StoreTemplate): Promise<boolean> {
    if (tpl.tier !== 'free') return false;
    const token = accessToken();
    const activeSheetId = sheetId();
    const isStale = () => accessToken() !== token;
    const wasDirty = dirty();
    const updatedInfo: PharmacyInfo = { ...info(), template_id: tpl.id };
    setInfo(updatedInfo);
    setDirty(true);
    setBusy(true);
    setErrorMsg('');
    try {
      if (token && activeSheetId) {
        await savePortalData(token, activeSheetId, updatedInfo, stock());
        if (isStale()) return false;
        if (!wasDirty) setDirty(false);
      }
      setNotice(
        lang() === 'hi'
          ? `टेम्पलेट "${tpl.nameHi}" लागू कर दिया गया।`
          : `Template "${tpl.name}" applied to your live website.`,
      );
      return true;
    } catch (err) {
      if (isStale()) return false;
      if (isAuthExpiredError(err)) {
        handleAuthExpired();
        return false;
      }
      setErrorMsg(toUserErrorMessage(err, 'Failed to save template.'));
      return false;
    } finally {
      if (!isStale()) setBusy(false);
    }
  }

  return (
    <Show
      when={!(mode() === 'owner' && (!isSignedIn() || !showDashboard()) && !showTemplatePreview() && !activePolicy() && !showDispute() && !showDelist())}
      fallback={
        <LandingPage
          busy={busy()}
          errorMsg={errorMsg()}
          notice={notice()}
          theme={theme()}
          lang={lang()}
          onToggleTheme={toggleTheme}
          onToggleLang={toggleLang}
          onOpenPolicy={openPolicyPage}
          onSignIn={() => {
            if (isSignedIn()) {
              navigateOwnerTab(isListingPublished() ? ownerTab() : 'profile');
            } else {
              void handleSignIn();
            }
          }}
        />
      }
    >
    <Show
      when={!(mode() === 'owner' && showTemplatePreview())}
      fallback={
        <TemplatePreviewPage
          lang={lang()}
          tplId={previewTplId()}
          search={previewSearch()}
          view={previewView()}
          onNavigateView={updatePreviewView}
          info={info()}
          stock={stock()}
          slug={claimedUsername() || 'your-pharmacy'}
          formatDate={formatDate}
          mapEmbedUrl={buildMapEmbedUrl(info())}
          labels={t().pub}
          onSearchChange={updatePreviewSearch}
          theme={theme()}
          onToggleTheme={toggleTheme}
          onToggleLang={toggleLang}
          onOpenPolicy={(doc) => {
            setShowTemplatePreview(false);
            openPolicyPage(doc);
          }}
          onDispute={() => {
            setShowTemplatePreview(false);
            openDisputePage({
              username: claimedUsername() || undefined,
              licenseNumber: info().license_number || undefined,
            });
          }}
        />
      }
    >
    <Show
      when={!(mode() === 'owner' && showDashboard() && !showTemplatePreview() && ownerTab() === 'designs-marketplace' && !activePolicy() && !showDispute() && !showDelist())}
      fallback={
        <div class="marketplace-shell">
          <header class="marketplace-topbar no-print">
            <div class="marketplace-topbar-left">
              <button type="button" class="btn" style={{ 'white-space': 'nowrap', 'flex-shrink': '0' }} onClick={() => navigateOwnerTab('page')}>
                {lang() === 'hi' ? '← वापस' : '← Back'}
              </button>
              <h1 class="marketplace-title">
                {lang() === 'hi' ? 'डिज़ाइन मार्केटप्लेस' : 'Designs Marketplace'}
              </h1>
            </div>
            <div class="marketplace-topbar-actions">
              <button type="button" class="btn lang-toggle" aria-label={t().header.langAria} onClick={toggleLang}>
                {t().header.langLabel}
              </button>
              <button
                type="button"
                class="btn theme-toggle theme-icon-btn"
                aria-label={theme() === 'dark' ? t().header.themeAriaLight : t().header.themeAriaDark}
                title={theme() === 'dark' ? t().header.themeAriaLight : t().header.themeAriaDark}
                onClick={toggleTheme}
              >
                <Show
                  when={theme() === 'dark'}
                  fallback={
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                    </svg>
                  }
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="4" />
                    <line x1="12" y1="2" x2="12" y2="4" />
                    <line x1="12" y1="20" x2="12" y2="22" />
                    <line x1="4.93" y1="4.93" x2="6.34" y2="6.34" />
                    <line x1="17.66" y1="17.66" x2="19.07" y2="19.07" />
                    <line x1="2" y1="12" x2="4" y2="12" />
                    <line x1="20" y1="12" x2="22" y2="12" />
                    <line x1="4.93" y1="19.07" x2="6.34" y2="17.66" />
                    <line x1="17.66" y1="6.34" x2="19.07" y2="4.93" />
                  </svg>
                </Show>
              </button>
            </div>
          </header>
          <main class="marketplace-main">
            <Show when={errorMsg()}>
              <div class="banner error no-print" role="alert">
                <span>{localizeServerMessage(errorMsg(), lang())}</span>
                <button
                  type="button"
                  class="banner-close"
                  aria-label={lang() === 'hi' ? 'बंद करें' : 'Dismiss'}
                  onClick={() => setErrorMsg('')}
                >
                  ×
                </button>
              </div>
            </Show>
            <TemplatePicker
              lang={lang()}
              selectedId={info().template_id || ''}
              pharmacyName={info().pharmacy_name}
              shareUrl={shareUrl()}
              busy={busy()}
              tier={templateTier()}
              onTierChange={changeTemplateTier}
              onSelectFree={(tpl) => {
                void handleSelectTemplate(tpl).then((ok) => {
                  if (ok) navigateOwnerTab('page');
                });
              }}
              onPreviewTemplate={(tpl) => openTemplatePreview(tpl.id)}
              onBack={() => navigateOwnerTab('page')}
              info={info()}
              stock={stock()}
              slug={claimedUsername() || 'your-pharmacy'}
              theme={theme()}
              formatDate={formatDate}
              mapEmbedUrl={buildMapEmbedUrl(info())}
              labels={t().pub}
            />
          </main>
        </div>
      }
    >
    <Show
      when={!(mode() === 'owner' && showDashboard() && !showTemplatePreview() && ownerTab() === 'qr-templates' && !activePolicy() && !showDispute() && !showDelist())}
      fallback={
        <div class="marketplace-shell">
          <header class="marketplace-topbar no-print">
            <div class="marketplace-topbar-left">
              <button type="button" class="btn" style={{ 'white-space': 'nowrap', 'flex-shrink': '0' }} onClick={() => navigateOwnerTab('qr')}>
                {lang() === 'hi' ? '← वापस' : '← Back'}
              </button>
              <h1 class="marketplace-title">
                {lang() === 'hi' ? 'QR पोस्टर टेम्पलेट' : 'QR Poster Templates'}
              </h1>
            </div>
            <div class="marketplace-topbar-actions">
              <button type="button" class="btn lang-toggle" aria-label={t().header.langAria} onClick={toggleLang}>
                {t().header.langLabel}
              </button>
              <button
                type="button"
                class="btn theme-toggle theme-icon-btn"
                aria-label={theme() === 'dark' ? t().header.themeAriaLight : t().header.themeAriaDark}
                title={theme() === 'dark' ? t().header.themeAriaLight : t().header.themeAriaDark}
                onClick={toggleTheme}
              >
                <Show
                  when={theme() === 'dark'}
                  fallback={
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                    </svg>
                  }
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="4" />
                    <line x1="12" y1="2" x2="12" y2="4" />
                    <line x1="12" y1="20" x2="12" y2="22" />
                    <line x1="4.93" y1="4.93" x2="6.34" y2="6.34" />
                    <line x1="17.66" y1="17.66" x2="19.07" y2="19.07" />
                    <line x1="2" y1="12" x2="4" y2="12" />
                    <line x1="20" y1="12" x2="22" y2="12" />
                    <line x1="4.93" y1="19.07" x2="6.34" y2="17.66" />
                    <line x1="17.66" y1="6.34" x2="19.07" y2="4.93" />
                  </svg>
                </Show>
              </button>
            </div>
          </header>
          <main class="marketplace-main">
            <QrTemplatePicker
              lang={lang()}
              posterLang={qrPosterLang()}
              selectedId={qrTemplateId()}
              pharmacyName={info().pharmacy_name}
              shareUrl={shareUrl()}
              qrDataUrl={qrDataUrl()}
              scanPrompt={getAppCopy(qrPosterLang()).qr.scanPrompt}
              onPosterLangChange={setQrPosterLang}
              onSelect={(tpl) => selectQrTemplate(tpl.id)}
              onBack={() => navigateOwnerTab('qr')}
            />
          </main>
        </div>
      }
    >
    <div class="app-shell">
    <div class={`app ${mode() === 'public' && !showDispute() && !showDelist() && !activePolicy() ? 'app-public-storefront' : ''}`}>
      <Show when={!(mode() === 'public' && !showDispute() && !showDelist() && !activePolicy())}>
      <header class="topbar no-print">
        <div
          class="brand"
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
          title={t().header.backHomeTitle}
          onClick={() => navigateLanding()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              navigateLanding();
            }
          }}
        >
          <div>
            <h1>
              {mode() === 'public' && publicInfo()?.pharmacy_name
                ? publicInfo()!.pharmacy_name
                : 'UPFSDA Pharmacy Directory'}
            </h1>
            <p>{t().header.subtitle}</p>
          </div>
        </div>

        <div class="header-actions">
          <Show when={mode() === 'owner' && isSignedIn()}>
            <nav class="tabs" aria-label={t().header.tabsAria}>
              <button
                class={`tab ${ownerTab() === 'profile' ? 'active' : ''}`}
                onClick={() => navigateOwnerTab('profile')}
              >
                {t().header.tabProfile}
              </button>
              <button
                class={`tab ${ownerTab() === 'stock' ? 'active' : ''}`}
                onClick={() => navigateOwnerTab('stock')}
              >
                {t().header.tabStock(stock().length)}
              </button>
              <button
                class={`tab ${ownerTab() === 'qr' || ownerTab() === 'qr-templates' ? 'active' : ''}`}
                onClick={() => navigateOwnerTab('qr')}
              >
                {t().header.tabQr}
              </button>
              <button
                class={`tab ${ownerTab() === 'page' || ownerTab() === 'designs-marketplace' ? 'active' : ''}`}
                onClick={() => navigateOwnerTab('page')}
              >
                {lang() === 'hi' ? 'वेबसाइट' : 'Page'}
              </button>
            </nav>
          </Show>
          <button
            type="button"
            class="btn lang-toggle"
            aria-label={t().header.langAria}
            onClick={toggleLang}
          >
            {t().header.langLabel}
          </button>
          <button
            type="button"
            class="btn theme-toggle theme-icon-btn"
            aria-label={theme() === 'dark' ? t().header.themeAriaLight : t().header.themeAriaDark}
            title={theme() === 'dark' ? t().header.themeAriaLight : t().header.themeAriaDark}
            onClick={toggleTheme}
          >
            <Show
              when={theme() === 'dark'}
              fallback={
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              }
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <line x1="12" y1="2" x2="12" y2="4" />
                <line x1="12" y1="20" x2="12" y2="22" />
                <line x1="4.93" y1="4.93" x2="6.34" y2="6.34" />
                <line x1="17.66" y1="17.66" x2="19.07" y2="19.07" />
                <line x1="2" y1="12" x2="4" y2="12" />
                <line x1="20" y1="12" x2="22" y2="12" />
                <line x1="4.93" y1="19.07" x2="6.34" y2="17.66" />
                <line x1="17.66" y1="6.34" x2="19.07" y2="4.93" />
              </svg>
            </Show>
          </button>
        </div>
      </header>
      </Show>

      {/* ==================== PUBLIC STOREFRONT ==================== */}
      <Show when={mode() === 'public' && !showDispute() && !showDelist() && !activePolicy()}>
        <Show when={publicLoading()}>
          <section class="card center-state">{t().pub.loading}</section>
        </Show>

        <Show when={!publicLoading() && publicError()}>
          <section class="card center-state">
            <p class="error-text">{localizeServerMessage(publicError(), lang())}</p>
          </section>
        </Show>

        <Show when={!publicLoading() && publicInfo()}>
          {(infoData) => (
            <>
              <Show when={publicPerms().publicMessage}>
                <div class="banner warn">{localizeServerMessage(publicPerms().publicMessage, lang())}</div>
              </Show>
              <StorefrontView
                info={infoData()}
                stock={publicStock()}
                filteredStock={filteredPublicStock()}
                search={publicSearch()}
                onSearch={(val) => {
                  setPublicSearch(val);
                  if (mode() === 'public' && publicView() === 'stock') {
                    syncPublicStorefrontHash('stock', val || undefined, 'replace');
                  }
                }}
                view={publicView()}
                onNavigate={updatePublicView}
                perms={publicPerms()}
                slug={extractUsernameFromPath(window.location.pathname) || ''}
                lang={lang()}
                labels={t().pub}
                formatDate={formatDate}
                mapEmbedUrl={publicPerms().maskSensitiveFields ? '' : buildMapEmbedUrl(infoData())}
                theme={theme()}
                onToggleTheme={toggleTheme}
                onToggleLang={toggleLang}
                onOpenPolicy={openPolicyPage}
                onDispute={() => {
                  const pathUser = extractUsernameFromPath(window.location.pathname) || undefined;
                  const querySheet = new URLSearchParams(window.location.search).get('id') || undefined;
                  openDisputePage({
                    username: pathUser,
                    sheetId: querySheet,
                    licenseNumber: infoData().license_number || undefined,
                  });
                }}
              />
            </>
          )}
        </Show>
      </Show>

      {/* ==================== OWNER PORTAL ==================== */}
      <Show when={mode() === 'owner' && isSignedIn() && showDashboard() && !showDispute() && !showDelist() && !activePolicy()}>
        <Show when={errorMsg()}>
          <div class="banner error no-print" role="alert">
            <span>{localizeServerMessage(errorMsg(), lang())}</span>
            <button
              type="button"
              class="banner-close"
              aria-label={lang() === 'hi' ? 'बंद करें' : 'Dismiss'}
              onClick={() => setErrorMsg('')}
            >
              ×
            </button>
          </div>
        </Show>
        <Show when={notice()}>
          <div class="banner ok no-print" role="status">
            <span>{localizeServerMessage(notice(), lang())}</span>
            <button
              type="button"
              class="banner-close"
              aria-label={lang() === 'hi' ? 'बंद करें' : 'Dismiss'}
              onClick={() => setNotice('')}
            >
              ×
            </button>
          </div>
        </Show>

        <Show when={!isSignedIn()}>
          <section class="hero card">
            <h2>{t().hero.title}</h2>
            <p class="muted">{t().hero.sub}</p>
            <button class="btn primary lg" disabled={busy()} onClick={() => void handleSignIn()}>
              {busy() ? t().hero.ctaBusy : t().hero.cta}
            </button>

            <div class="steps-grid">
              <div class="step">
                <span class="step-num">1</span>
                <strong>{t().hero.step1Title}</strong>
                <p class="muted">{t().hero.step1Desc}</p>
              </div>
              <div class="step">
                <span class="step-num">2</span>
                <strong>{t().hero.step2Title}</strong>
                <p class="muted">{t().hero.step2Desc}</p>
              </div>
              <div class="step">
                <span class="step-num">3</span>
                <strong>{t().hero.step3Title}</strong>
                <p class="muted">{t().hero.step3Desc}</p>
              </div>
            </div>
          </section>
        </Show>

        <Show when={isSignedIn()}>
          <Show when={ownerPerms().ownerMessage}>
            <div class="banner warn no-print">{localizeServerMessage(ownerPerms().ownerMessage, lang())}</div>
          </Show>
          <Show when={ownerPerms().requiresReset}>
            <section class="card center-state">
              <p class="muted" style={{ margin: '0 0 14px' }}>
                {t().actionBar.resetMsg}
              </p>
              <button class="btn primary" disabled={busy()} onClick={() => void handleResetAndSetupAgain()}>
                {busy() ? t().actionBar.creating : t().actionBar.setupAgain}
              </button>
            </section>
          </Show>
          <Show when={ownerTab() !== 'profile'}>
          <div class="action-bar no-print">
            <div class="muted">
              {info().pharmacy_name || t().actionBar.defaultPharmacy}
              <Show when={dirty()}> &bull; <strong>{t().actionBar.unsaved}</strong></Show>
              <Show when={dirty() && draftSavedAt() !== null}> &bull; {t().actionBar.draftSaved}</Show>
            </div>
            <div class="row-inline">
              <Show when={sharingWarning()}>
                <button class="btn" disabled={busy()} onClick={() => void handleRetrySharing()}>
                  {t().actionBar.enablePublicView}
                </button>
              </Show>
              <button
                type="button"
                class="btn"
                disabled={busy() || savingDraft() || !dirty()}
                onClick={() => void handleSaveDraft()}
              >
                {savingDraft() ? t().actionBar.saving : t().actionBar.saveDraft}
              </button>
              <button
                class="btn primary"
                disabled={isSavePublishDisabled()}
                title={
                  !hasRequiredPublishFields()
                    ? 'Complete all required fields before publishing'
                    : requiresMobileVerify() && !isMobileVerified()
                      ? t().actionBar.verifyTitle
                      : undefined
                }
                onClick={() => void handleSave()}
              >
                {saving() ? t().actionBar.publishing : t().actionBar.savePublish}
              </button>
              <button class="btn" onClick={handleSignOut}>{t().actionBar.signOut}</button>
            </div>
          </div>
          </Show>

          <Show when={ownerTab() === 'profile'}>
            <nav class="wizard-stepper no-print" aria-label={t().wizard.aria}>
              <For
                each={[
                  { n: 1 as const, label: t().wizard.step1 },
                  { n: 2 as const, label: t().wizard.step2 },
                  { n: 3 as const, label: t().wizard.step3 },
                  { n: 4 as const, label: t().wizard.step4 },
                ]}
              >
                {(step) => (
                  <button
                    type="button"
                    class={`wizard-step ${profileStep() === step.n ? 'active' : ''} ${profileStep() > step.n ? 'done' : ''}`}
                    onClick={() => goToProfileStep(step.n)}
                  >
                    <span class="wizard-step-num">
                      {profileStep() > step.n ? (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      ) : (
                        step.n
                      )}
                    </span>
                    <span>{step.label}</span>
                  </button>
                )}
              </For>
            </nav>

            <Show when={profileStep() === 1}>
              <section class="card">
                <h3 class="section-title">{t().profile.s1Title}</h3>
                <div class="form-grid">
                  <div class="field">
                    <label>{t().profile.pharmacyName}</label>
                    <input
                      type="text"
                      placeholder={t().profile.pharmacyNamePh}
                      value={info().pharmacy_name}
                      onInput={(e) => updateInfo('pharmacy_name', e.currentTarget.value)}
                    />
                  </div>
                  <div class="field">
                    <label>{t().profile.pharmacyType}</label>
                    <select
                      value={info().pharmacy_type}
                      onChange={(e) => updateInfo('pharmacy_type', e.currentTarget.value as 'Hospital' | 'Retail')}
                    >
                      <option value="Hospital">{t().profile.typeHospital}</option>
                      <option value="Retail">{t().profile.typeRetail}</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>
                      {t().profile.drugLicense}
                      <Show when={isLicenseLocked()}>
                        <LockIcon />
                      </Show>
                    </label>
                    <input
                      type="text"
                      placeholder="UP-LKO-2024-11982"
                      value={info().license_number}
                      readOnly={isLicenseLocked()}
                      class={isLicenseLocked() ? 'input-locked' : undefined}
                      onFocus={() => {
                        if (isLicenseLocked()) setLockedWarningField('license');
                      }}
                      onClick={() => {
                        if (isLicenseLocked()) setLockedWarningField('license');
                      }}
                      onInput={(e) => {
                        if (isLicenseLocked()) {
                          setLockedWarningField('license');
                          return;
                        }
                        updateInfo('license_number', e.currentTarget.value);
                      }}
                    />
                    <Show when={isLicenseLocked() && lockedWarningField() === 'license'}>
                      <div class="locked-note">
                        <span>{t().profile.lockedLicensePrefix}</span>
                        <span class="locked-note-actions">
                          <a
                            class="locked-icon-btn wa"
                            href={supportLinks(`License Change Request — ${claimedUsername()}`).whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="WhatsApp support"
                            title="WhatsApp"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                              <path d="M12.04 2a9.9 9.9 0 0 0-8.49 15.02L2 22l5.12-1.51A9.9 9.9 0 1 0 12.04 2Zm0 18.08a8.18 8.18 0 0 1-4.17-1.14l-.3-.18-3.04.9.9-2.96-.2-.31a8.18 8.18 0 1 1 6.81 3.69Zm4.49-6.13c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.17.25-.63.8-.78.96-.14.17-.29.19-.54.06-.24-.12-1.04-.38-1.98-1.22-.73-.65-1.22-1.46-1.37-1.7-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.54c.13.17 1.73 2.65 4.2 3.71.59.25 1.05.4 1.4.52.59.19 1.13.16 1.55.1.48-.07 1.46-.6 1.67-1.17.2-.58.2-1.07.14-1.17-.06-.1-.22-.16-.47-.29Z" />
                            </svg>
                          </a>
                          <a
                            class="locked-icon-btn mail"
                            href={supportLinks(`License Change Request — ${claimedUsername()}`).emailUrl}
                            aria-label="Email support"
                            title="Email"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                              <rect x="3" y="5" width="18" height="14" rx="2" />
                              <path d="m3 7 9 6 9-6" />
                            </svg>
                          </a>
                        </span>
                      </div>
                    </Show>
                  </div>
                  <div class="field">
                    <label>{t().profile.formType}</label>
                    <select
                      value={info().license_form_type || 'Form 20 & 21'}
                      onChange={(e) => updateInfo('license_form_type', e.currentTarget.value)}
                    >
                      <option value="Form 20 & 21">{t().profile.form2021}</option>
                      <option value="Form 20">{t().profile.form20}</option>
                      <option value="Form 21">{t().profile.form21}</option>
                      <option value="Form 20B & 21B">{t().profile.form20B21B}</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>{t().profile.licenseeName}</label>
                    <input
                      type="text"
                      placeholder={t().profile.licenseeNamePh}
                      value={info().licensee_name}
                      onInput={(e) => updateInfo('licensee_name', e.currentTarget.value)}
                    />
                  </div>
                  <div class="field">
                    <label>{t().profile.licenseValidUpto}</label>
                    <input
                      type="date"
                      value={info().license_valid_upto}
                      onInput={(e) => updateInfo('license_valid_upto', e.currentTarget.value)}
                    />
                  </div>
                  <div class="field full">
                    <label>{t().profile.formDocLabel}</label>
                    <div class="row-inline">
                      <input type="file" accept="image/*" disabled={docOcrProgress() !== null} onChange={handleFormDocUpload} />
                      <Show when={docOcrProgress() !== null}>
                        <span class="muted">{t().profile.checkingImg(docOcrProgress()!)}</span>
                      </Show>
                    </div>
                    <Show when={docCheckError()}>
                      <div class="banner error" style={{ 'margin-top': '10px' }}>{localizeServerMessage(docCheckError(), lang())}</div>
                    </Show>
                    <Show when={docCheckResult()}>
                      {(res) => (
                        <div class={`doc-check-panel ${res().matched ? 'ok' : 'warn'}`}>
                          <strong>
                            {res().matched ? t().profile.docMatched : t().profile.docMismatch}
                          </strong>
                          <ul class="doc-check-list">
                            <Show when={res().checks.licenseFound !== null}>
                              <li class={res().checks.licenseFound ? 'pass' : 'fail'}>
                                <Show
                                  when={res().checks.licenseFound}
                                  fallback={<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>}
                                >
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
                                </Show>{' '}
                                {t().profile.docCheckLicense}
                              </li>
                            </Show>
                            <Show when={res().checks.pharmacistRegFound !== null}>
                              <li class={res().checks.pharmacistRegFound ? 'pass' : 'fail'}>
                                <Show
                                  when={res().checks.pharmacistRegFound}
                                  fallback={<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>}
                                >
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
                                </Show>{' '}
                                {t().profile.docCheckReg}
                              </li>
                            </Show>
                            <Show when={res().checks.pharmacyNameFound !== null}>
                              <li class={res().checks.pharmacyNameFound ? 'pass' : 'fail'}>
                                <Show
                                  when={res().checks.pharmacyNameFound}
                                  fallback={<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>}
                                >
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
                                </Show>{' '}
                                {t().profile.docCheckName}
                              </li>
                            </Show>
                            <li class={res().extractedTokens.formTypes.length > 0 ? 'pass' : 'fail'}>
                              <Show
                                when={res().extractedTokens.formTypes.length > 0}
                                fallback={<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>}
                              >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
                              </Show>{' '}
                              {res().extractedTokens.formTypes.length > 0
                                ? t().profile.docDetected(res().extractedTokens.formTypes.join(', '))
                                : t().profile.docFormNotDetected}
                            </li>
                          </ul>
                        </div>
                      )}
                    </Show>
                    <Show when={!docCheckResult() && info().form_doc_note}>
                      <p class="muted" style={{ margin: '8px 0 0' }}>
                        {t().profile.lastCheck} <strong>{info().form_doc_note}</strong>
                      </p>
                    </Show>
                  </div>
                </div>
                <div class="wizard-nav">
                  <span class="muted">{t().wizard.stepOf(1)}</span>
                  <button type="button" class="btn primary" onClick={() => goToProfileStep(2)}>
                    <span>{t().wizard.next}</span>
                    <ArrowRight />
                  </button>
                </div>
              </section>
            </Show>

            <Show when={profileStep() === 2}>
              <section class="card">
                <h3 class="section-title">{t().profile.s2Title}</h3>
                <div class="form-grid">
                  <div class="field full">
                    <label>{t().profile.premisesAddress}</label>
                    <input
                      type="text"
                      placeholder={t().profile.premisesAddressPh}
                      value={info().premises_address}
                      onInput={(e) => updateInfo('premises_address', e.currentTarget.value)}
                    />
                  </div>
                  <div class="field">
                    <label>{t().profile.district}</label>
                    <input
                      type="text"
                      list="up-districts-list"
                      placeholder={t().profile.districtPh}
                      value={info().district}
                      onInput={(e) => updateInfo('district', e.currentTarget.value)}
                    />
                    <datalist id="up-districts-list">
                      <For each={UP_DISTRICTS}>{(d) => <option value={d} />}</For>
                    </datalist>
                  </div>
                  <div class="field">
                    <label>{t().profile.pincode}</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder={t().profile.pincodePh}
                      value={info().pincode}
                      onInput={(e) => updateInfo('pincode', e.currentTarget.value.replace(/\D/g, '').slice(0, 6))}
                    />
                  </div>
                  <div class="field full">
                    <label>{t().profile.openingHours}</label>
                    <input
                      type="text"
                      placeholder={t().profile.openingHoursPh}
                      value={info().store_hours}
                      onInput={(e) => updateInfo('store_hours', e.currentTarget.value)}
                    />
                  </div>
                  <div class="field full">
                    <label>{t().profile.mapPinLabel}</label>
                    <MapPicker
                      lang={lang()}
                      latitude={info().latitude}
                      longitude={info().longitude}
                      addressQuery={mapAddressQuery()}
                      onChange={(lat, lng) => {
                        updateInfo('latitude', lat);
                        updateInfo('longitude', lng);
                      }}
                    />
                  </div>
                </div>
                <div class="wizard-nav">
                  <button type="button" class="btn" onClick={() => setProfileStep(1)}>
                    <ArrowLeft />
                    <span>{t().wizard.back}</span>
                  </button>
                  <button type="button" class="btn primary" onClick={() => goToProfileStep(3)}>
                    <span>{t().wizard.next}</span>
                    <ArrowRight />
                  </button>
                </div>
              </section>
            </Show>

            <Show when={profileStep() === 3}>
              <section class="card">
                <h3 class="section-title">{t().profile.s3Title}</h3>
                <div class="form-grid">
                  <div class="field">
                    <label>{t().profile.pharmacistName}</label>
                    <input
                      type="text"
                      placeholder={t().profile.pharmacistNamePh}
                      value={info().pharmacist_name}
                      onInput={(e) => updateInfo('pharmacist_name', e.currentTarget.value)}
                    />
                  </div>
                  <div class="field">
                    <label>
                      {t().profile.pharmacistRegNo}
                      <Show when={isPharmacistRegLocked()}>
                        <LockIcon />
                      </Show>
                    </label>
                    <input
                      type="text"
                      placeholder="UPPC-45892"
                      value={info().pharmacist_reg_no}
                      readOnly={isPharmacistRegLocked()}
                      class={isPharmacistRegLocked() ? 'input-locked' : undefined}
                      onFocus={() => {
                        if (isPharmacistRegLocked()) setLockedWarningField('pharmacist');
                      }}
                      onClick={() => {
                        if (isPharmacistRegLocked()) setLockedWarningField('pharmacist');
                      }}
                      onInput={(e) => {
                        if (isPharmacistRegLocked()) {
                          setLockedWarningField('pharmacist');
                          return;
                        }
                        updateInfo('pharmacist_reg_no', e.currentTarget.value);
                      }}
                    />
                    <Show when={isPharmacistRegLocked() && lockedWarningField() === 'pharmacist'}>
                      <div class="locked-note">
                        <span>{t().profile.lockedPharmacistPrefix}</span>
                        <span class="locked-note-actions">
                          <a
                            class="locked-icon-btn wa"
                            href={supportLinks(`Pharmacist Registration Change — ${claimedUsername()}`).whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="WhatsApp support"
                            title="WhatsApp"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                              <path d="M12.04 2a9.9 9.9 0 0 0-8.49 15.02L2 22l5.12-1.51A9.9 9.9 0 1 0 12.04 2Zm0 18.08a8.18 8.18 0 0 1-4.17-1.14l-.3-.18-3.04.9.9-2.96-.2-.31a8.18 8.18 0 1 1 6.81 3.69Zm4.49-6.13c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.17.25-.63.8-.78.96-.14.17-.29.19-.54.06-.24-.12-1.04-.38-1.98-1.22-.73-.65-1.22-1.46-1.37-1.7-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.54c.13.17 1.73 2.65 4.2 3.71.59.25 1.05.4 1.4.52.59.19 1.13.16 1.55.1.48-.07 1.46-.6 1.67-1.17.2-.58.2-1.07.14-1.17-.06-.1-.22-.16-.47-.29Z" />
                            </svg>
                          </a>
                          <a
                            class="locked-icon-btn mail"
                            href={supportLinks(`Pharmacist Registration Change — ${claimedUsername()}`).emailUrl}
                            aria-label="Email support"
                            title="Email"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                              <rect x="3" y="5" width="18" height="14" rx="2" />
                              <path d="m3 7 9 6 9-6" />
                            </svg>
                          </a>
                        </span>
                      </div>
                    </Show>
                  </div>
                  <div class="field">
                    <label>{t().profile.publicPhone}</label>
                    <input
                      type="tel"
                      placeholder={t().profile.publicPhonePh}
                      value={info().store_phone}
                      onInput={(e) => updateInfo('store_phone', e.currentTarget.value)}
                    />
                  </div>
                  <div class="field">
                    <label>{t().profile.passportPhoto}</label>
                    <div class="row-inline">
                      <input type="file" accept="image/*" onChange={handlePhotoUpload} />
                      <Show when={info().pharmacist_photo_url}>
                        <img class="thumb" src={info().pharmacist_photo_url} alt="Pharmacist" />
                        <button type="button" class="btn" onClick={() => updateInfo('pharmacist_photo_url', '')}>
                          {t().profile.remove}
                        </button>
                      </Show>
                    </div>
                  </div>
                </div>
                <div class="wizard-nav">
                  <button type="button" class="btn" onClick={() => setProfileStep(2)}>
                    <ArrowLeft />
                    <span>{t().wizard.back}</span>
                  </button>
                  <button type="button" class="btn primary" onClick={() => goToProfileStep(4)}>
                    <span>{t().wizard.next}</span>
                    <ArrowRight />
                  </button>
                </div>
              </section>
            </Show>

            <Show when={profileStep() === 4}>
              <PharmacistVerifyCard
                lang={lang()}
                pharmacyName={info().pharmacy_name}
                onStateChange={(s) => setVerifyState(s)}
                externalStatus={verifyState()}
              />
              <Show when={registryEnabled && !claimedUsername()}>
                <section class="card" style={{ 'margin-top': '16px' }}>
                  <h3 class="section-title">{t().qr.linkTitle}</h3>
                  <p class="muted" style={{ margin: '0 0 10px' }}>
                    {t().qr.chooseDesc}
                  </p>
                  <div class="field" style={{ margin: '0' }}>
                    <label>pharmasoft.pages.dev/{normalizeUsername(usernameDraft()) || 'your-pharmacy'}</label>
                    <input
                      type="text"
                      placeholder={t().qr.slugPh}
                      value={usernameDraft()}
                      onInput={(e) => setUsernameDraft(e.currentTarget.value)}
                    />
                  </div>
                </section>
              </Show>
              <section class="card">
                <div class="wizard-nav" style={{ 'margin-top': 0, 'padding-top': 0, 'border-top': 'none' }}>
                  <button type="button" class="btn" onClick={() => setProfileStep(3)}>
                    <ArrowLeft />
                    <span>{t().wizard.back}</span>
                  </button>
                  <div class="row-inline">
                    <Show when={requiresMobileVerify() && !isMobileVerified()}>
                      <span class="muted">{t().wizard.unlockHint}</span>
                    </Show>
                    <button
                      type="button"
                      class="btn"
                      disabled={busy() || savingDraft() || !dirty()}
                      onClick={() => void handleSaveDraft()}
                    >
                      {savingDraft() ? t().actionBar.saving : t().actionBar.saveDraft}
                    </button>
                    <button
                      type="button"
                      class="btn primary lg"
                      disabled={isSavePublishDisabled()}
                      onClick={() => void handleSave()}
                    >
                      {saving() ? t().actionBar.publishing : t().actionBar.savePublish}
                    </button>
                  </div>
                </div>
              </section>
            </Show>
          </Show>

          <Show when={ownerTab() === 'stock'}>
            <section class="card">
              <h3 class="section-title">{t().stock.importTitle}</h3>
              <p class="muted" style={{ margin: '0 0 12px' }}>
                {t().stock.importSub}
              </p>
              <input
                type="file"
                accept=".csv,.tsv,.xlsx,.xls,.ods,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,image/*"
                disabled={busy()}
                onChange={(e) => void handleBillUpload(e)}
              />

              <Show when={ocrProgress() !== null}>
                <div class="banner warn" style={{ 'margin-top': '12px' }}>
                  {t().stock.readingBill(ocrProgress()!)}
                </div>
              </Show>

              <Show when={ocrReviewItems().length > 0}>
                <div class="banner warn" style={{ 'margin-top': '12px' }}>
                  {t().stock.ocrWarn}
                </div>
                <div class="table-wrap" style={{ 'margin-bottom': '12px' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>{t().stock.colMedicine}</th>
                        <th>{t().stock.colSalt}</th>
                        <th>{t().stock.colManufacturer}</th>
                        <th>{t().stock.colPtr}</th>
                        <th>{t().stock.colPrice}</th>
                        <th>{t().stock.colStock}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <For each={ocrReviewItems()}>
                        {(item, i) => (
                          <tr>
                            <td>
                              <input
                                type="text"
                                value={item.brand_name}
                                onInput={(e) => updateOcrItem(i(), 'brand_name', e.currentTarget.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                value={item.generic_name}
                                onInput={(e) => updateOcrItem(i(), 'generic_name', e.currentTarget.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                value={item.manufacturer_name}
                                onInput={(e) => updateOcrItem(i(), 'manufacturer_name', e.currentTarget.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.01"
                                class="narrow"
                                value={item.ptr}
                                onInput={(e) => updateOcrItem(i(), 'ptr', parseFloat(e.currentTarget.value) || 0)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.01"
                                class="narrow"
                                value={item.ptc}
                                onInput={(e) => updateOcrItem(i(), 'ptc', parseFloat(e.currentTarget.value) || 0)}
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                class="med"
                                value={item.stock_status}
                                onInput={(e) => updateOcrItem(i(), 'stock_status', e.currentTarget.value)}
                              />
                            </td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </table>
                </div>
                <div class="row-inline">
                  <button type="button" class="btn primary" onClick={stageOcrItems}>
                    {t().stock.addItems(ocrReviewItems().length)}
                  </button>
                  <button type="button" class="btn" onClick={() => setOcrReviewItems([])}>{t().stock.cancel}</button>
                </div>
              </Show>

              <Show when={csvHeaders().length > 0}>
                <div class="form-grid" style={{ margin: '14px 0' }}>
                  <For each={STOCK_COLUMNS}>
                    {(col) => (
                      <div class="field">
                        <label>{col.label}</label>
                        <select
                          value={csvMapping()[col.key]}
                          onChange={(e) =>
                            setCsvMapping((prev) => ({
                              ...prev,
                              [col.key]: Number(e.currentTarget.value),
                            }))
                          }
                        >
                          <option value={-1}>{t().stock.skip}</option>
                          <For each={csvHeaders()}>
                            {(h, i) => <option value={i()}>{h}</option>}
                          </For>
                        </select>
                      </div>
                    )}
                  </For>
                </div>
                <div class="row-inline">
                  <button type="button" class="btn primary" onClick={applyCsvImport}>
                    {t().stock.importMedicines(csvRows().length)}
                  </button>
                  <button
                    type="button"
                    class="btn"
                    onClick={() => {
                      setCsvHeaders([]);
                      setCsvRows([]);
                    }}
                  >
                    {t().stock.cancel}
                  </button>
                </div>
              </Show>
            </section>

            <section class="card">
              <h3 class="section-title">{t().stock.medicinesTitle(stock().length)}</h3>
              <form class="form-grid" style={{ 'margin-bottom': '16px' }} onSubmit={addMedicineRow}>
                <div class="field">
                  <label>{t().stock.brandName}</label>
                  <input
                    type="text"
                    required
                    value={newRow().brand_name}
                    onInput={(e) => setNewRow((r) => ({ ...r, brand_name: e.currentTarget.value }))}
                  />
                </div>
                <div class="field">
                  <label>{t().stock.saltGeneric}</label>
                  <input
                    type="text"
                    value={newRow().generic_name}
                    onInput={(e) => setNewRow((r) => ({ ...r, generic_name: e.currentTarget.value }))}
                  />
                </div>
                <div class="field">
                  <label>{t().stock.manufacturer}</label>
                  <input
                    type="text"
                    value={newRow().manufacturer_name}
                    onInput={(e) => setNewRow((r) => ({ ...r, manufacturer_name: e.currentTarget.value }))}
                  />
                </div>
                <div class="field">
                  <label>{t().stock.ptr}</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newRow().ptr}
                    onInput={(e) => setNewRow((r) => ({ ...r, ptr: parseFloat(e.currentTarget.value) || 0 }))}
                  />
                </div>
                <div class="field">
                  <label>{t().stock.ptc}</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newRow().ptc}
                    onInput={(e) => setNewRow((r) => ({ ...r, ptc: parseFloat(e.currentTarget.value) || 0 }))}
                  />
                </div>
                <div class="field">
                  <label>{t().stock.stockStatus}</label>
                  <input
                    type="text"
                    value={newRow().stock_status}
                    onInput={(e) => setNewRow((r) => ({ ...r, stock_status: e.currentTarget.value }))}
                  />
                </div>
                <div class="full">
                  <button type="submit" class="btn">{t().stock.addMedicine}</button>
                </div>
              </form>

              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>{t().stock.colMedicine}</th>
                      <th>{t().stock.colSalt}</th>
                      <th>{t().stock.colManufacturer}</th>
                      <th class="num">{t().stock.colPtr}</th>
                      <th class="num">{t().stock.colPrice}</th>
                      <th>{t().stock.colStock}</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    <For each={stock()}>
                      {(item, i) => (
                        <tr>
                          <td><strong>{item.brand_name}</strong></td>
                          <td>{item.generic_name}</td>
                          <td>{item.manufacturer_name}</td>
                          <td class="num">₹{item.ptr.toFixed(2)}</td>
                          <td class="num">₹{item.ptc.toFixed(2)}</td>
                          <td>{item.stock_status}</td>
                          <td class="num">
                            <button type="button" class="btn danger" onClick={() => removeRow(i())}>
                              {t().stock.remove}
                            </button>
                          </td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
                <Show when={stock().length === 0}>
                  <p class="muted center-state">{t().stock.empty}</p>
                </Show>
              </div>
            </section>
          </Show>

          <Show when={ownerTab() === 'qr'}>
            <Show when={registryEnabled}>
              <section class="card no-print">
                <h3 class="section-title">{t().qr.linkTitle}</h3>
                <Show
                  when={!isIdentityLocked()}
                  fallback={
                    <>
                      <div class="locked-link-box">
                        <div class="locked-link-row">
                          <LockIcon />
                          <strong>{shareUrl()}</strong>
                        </div>
                        <p class="muted" style={{ margin: '8px 0 0' }}>
                          {t().qr.lockedDesc}
                        </p>
                      </div>
                    </>
                  }
                >
                  <p class="muted" style={{ margin: '0 0 10px' }}>
                    {t().qr.chooseDesc} ({t().qr.autoFallback} <code>{buildAutoSlug(sheetId())}</code>).
                  </p>
                  <form class="row-inline" onSubmit={(e) => void handleClaimUsername(e)}>
                    <input
                      type="text"
                      style={{ flex: '1 1 240px' }}
                      placeholder={t().qr.slugPh}
                      value={usernameDraft()}
                      onInput={(e) => setUsernameDraft(e.currentTarget.value)}
                    />
                    <button class="btn primary" type="submit" disabled={busy()}>
                      {claimingLink() ? t().qr.claiming : t().qr.claimLink}
                    </button>
                  </form>
                </Show>
                <Show when={claimingLink()}>
                  <div class="progress-track" aria-label={t().qr.claiming}>
                    <div class="progress-bar" />
                  </div>
                </Show>
                <Show when={linkPublishState() === 'publishing'}>
                  <p class="muted" style={{ margin: '10px 0 0', 'font-size': '13px' }}>
                    {t().qr.publishing}
                  </p>
                </Show>
                <Show when={linkPublishState() === 'live'}>
                  <p style={{ margin: '10px 0 0', 'font-size': '13px', color: 'var(--success, #15803d)', 'font-weight': 600 }}>
                    {t().qr.live}
                  </p>
                </Show>
                <Show when={linkPublishState() === 'timeout'}>
                  <p class="muted" style={{ margin: '10px 0 0', 'font-size': '13px' }}>
                    {t().qr.timeout}
                  </p>
                </Show>
              </section>
            </Show>

            <Show when={shareUrl() && (linkPublishState() === 'publishing' || linkPublishState() === 'timeout')}>
              <section class="card center-state publish-wait-card" aria-live="polite">
                <Show
                  when={linkPublishState() === 'publishing'}
                  fallback={
                    <>
                      <h3 class="section-title" style={{ margin: 0 }}>{t().qr.settingUpTitle}</h3>
                      <p class="muted" style={{ margin: '6px 0 14px' }}>{t().qr.timeout}</p>
                      <button
                        type="button"
                        class="btn primary"
                        onClick={() => startPublishPoll(claimedUsername(), sheetId())}
                      >
                        {t().qr.checkAgain}
                      </button>
                    </>
                  }
                >
                  <div class="publish-spinner" aria-hidden="true" />
                  <h3 class="section-title" style={{ margin: '14px 0 6px' }}>{t().qr.settingUpTitle}</h3>
                  <p class="muted" style={{ margin: 0 }}>{t().qr.settingUpSub}</p>
                </Show>
              </section>
            </Show>

            <Show when={shareUrl() && linkPublishState() !== 'publishing' && linkPublishState() !== 'timeout'}>
              <section class="card">
                <div class="qr-toolbar no-print">
                  <div class="tpl-filters" role="group" aria-label={lang() === 'hi' ? 'पोस्टर भाषा' : 'Poster language'}>
                    <button
                      type="button"
                      class={qrPosterLang() === 'en' ? 'tpl-filter active' : 'tpl-filter'}
                      onClick={() => setQrPosterLang('en')}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      class={qrPosterLang() === 'hi' ? 'tpl-filter active' : 'tpl-filter'}
                      onClick={() => setQrPosterLang('hi')}
                    >
                      हिन्दी
                    </button>
                  </div>

                  <button
                    type="button"
                    class="btn primary"
                    onClick={() => navigateOwnerTab('qr-templates')}
                  >
                    {lang() === 'hi' ? 'QR टेम्पलेट बदलें (20 मुफ़्त)' : 'Browse QR Templates (20 Free)'}
                  </button>
                </div>

                <div class="poster-a4-wrap">
                  <Show when={qrPosterUrl()}>
                    <img
                      class="poster-a4-preview"
                      src={qrPosterUrl()}
                      alt={`${info().pharmacy_name || t().qr.defaultPharmacy} — ${t().qr.qrAlt}`}
                    />
                  </Show>
                </div>

                <div class="row-inline no-print" style={{ 'justify-content': 'center', 'margin-top': '18px' }}>
                  <Show when={qrPosterUrl()}>
                    <a class="btn primary" href={qrPosterUrl()} download="pharmacy-a4-poster.png">
                      {t().qr.downloadA4}
                    </a>
                  </Show>
                  <Show when={qrDataUrl()}>
                    <a class="btn" href={qrDataUrl()} download="pharmacy-qr-only.png">
                      {t().qr.downloadQrOnly}
                    </a>
                  </Show>
                  <button type="button" class="btn" onClick={() => window.print()}>
                    {t().qr.printPoster}
                  </button>
                  <button
                    type="button"
                    class="btn"
                    onClick={() => {
                      void navigator.clipboard?.writeText(shareUrl());
                      setNotice(t().qr.copiedNotice);
                    }}
                  >
                    {t().qr.copyLink}
                  </button>
                  <a class="btn" href={shareUrl()} target="_blank" rel="noreferrer">
                    {t().qr.openLive}
                  </a>
                </div>
              </section>
            </Show>

            <Show when={!shareUrl()}>
              <section class="card center-state">
                <p class="muted" style={{ margin: 0 }}>
                  {t().qr.emptyPrompt}
                </p>
              </section>
            </Show>
          </Show>
          <Show when={ownerTab() === 'qr-templates'}>
            <QrTemplatePicker
              lang={lang()}
              posterLang={qrPosterLang()}
              selectedId={qrTemplateId()}
              pharmacyName={info().pharmacy_name}
              shareUrl={shareUrl()}
              qrDataUrl={qrDataUrl()}
              scanPrompt={getAppCopy(qrPosterLang()).qr.scanPrompt}
              onPosterLangChange={setQrPosterLang}
              onSelect={(tpl) => selectQrTemplate(tpl.id)}
              onBack={() => navigateOwnerTab('qr')}
            />
          </Show>
          <Show when={ownerTab() === 'page'}>
            <PageOverviewTab
              lang={lang()}
              info={info()}
              stock={stock()}
              slug={claimedUsername() || 'your-pharmacy'}
              shareUrl={shareUrl()}
              isLive={isListingPublished() && linkPublishState() !== 'publishing' && linkPublishState() !== 'timeout'}
              theme={theme()}
              formatDate={formatDate}
              mapEmbedUrl={buildMapEmbedUrl(info())}
              labels={t().pub}
              onBrowseDesigns={() => navigateOwnerTab('designs-marketplace')}
              onFullPreview={(tplId) => openTemplatePreview(tplId)}
            />
          </Show>
          <Show when={ownerTab() === 'designs-marketplace'}>
            <TemplatePicker
              lang={lang()}
              selectedId={info().template_id || ''}
              pharmacyName={info().pharmacy_name}
              shareUrl={shareUrl()}
              busy={busy()}
              tier={templateTier()}
              onTierChange={changeTemplateTier}
              onSelectFree={(tpl) => {
                void handleSelectTemplate(tpl).then((ok) => {
                  if (ok) navigateOwnerTab('page');
                });
              }}
              onPreviewTemplate={(tpl) => openTemplatePreview(tpl.id)}
              onBack={() => navigateOwnerTab('page')}
            />
          </Show>
          <section class="card support-card no-print">
            <div>
              <strong>{t().support.title}</strong>
              <p class="muted" style={{ margin: '4px 0 0' }}>
                {t().support.desc}
              </p>
            </div>
            <div class="locked-note-actions">
              <a
                class="locked-icon-btn support-icon-btn wa"
                href={supportLinks(`Support Request — ${info().pharmacy_name || claimedUsername() || 'Pharmacy Portal'}`).whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t().support.waBtn}
                title={t().support.waBtn}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12.04 2a9.9 9.9 0 0 0-8.49 15.02L2 22l5.12-1.51A9.9 9.9 0 1 0 12.04 2Zm0 18.08a8.18 8.18 0 0 1-4.17-1.14l-.3-.18-3.04.9.9-2.96-.2-.31a8.18 8.18 0 1 1 6.81 3.69Zm4.49-6.13c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.17.25-.63.8-.78.96-.14.17-.29.19-.54.06-.24-.12-1.04-.38-1.98-1.22-.73-.65-1.22-1.46-1.37-1.7-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.54c.13.17 1.73 2.65 4.2 3.71.59.25 1.05.4 1.4.52.59.19 1.13.16 1.55.1.48-.07 1.46-.6 1.67-1.17.2-.58.2-1.07.14-1.17-.06-.1-.22-.16-.47-.29Z" />
                </svg>
              </a>
              <a
                class="locked-icon-btn support-icon-btn mail"
                href={supportLinks(`Support Request — ${info().pharmacy_name || claimedUsername() || 'Pharmacy Portal'}`).emailUrl}
                aria-label={t().support.emailBtn}
                title={t().support.emailBtn}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
              </a>
            </div>
          </section>
          </Show>
      </Show>
      <Show when={showDispute()}>
        <DisputePage
          lang={lang()}
          username={disputeTarget().username}
          sheetId={disputeTarget().sheetId}
          defaultLicenseNumber={disputeTarget().licenseNumber}
          onBack={closeDisputePage}
        />
      </Show>
      <Show when={showDelist()}>
        <DelistPage
          lang={lang()}
          username={claimedUsername()}
          busy={busy()}
          error={errorMsg()}
          onConfirm={handleDelistConfirm}
          onCancel={closeDelistPage}
        />
      </Show>
      <Show when={activePolicy()}>
        {(policy) => (
          <PolicyPage
            policy={policy()}
            lang={lang()}
            onBack={closePolicyPage}
            onSwitchPolicy={openPolicyPage}
          />
        )}
      </Show>

    </div>

      <Show when={!(mode() === 'public' && !showDispute() && !showDelist() && !activePolicy())}>
        <ContactFooter
          lang={lang()}
          subject={
            mode() === 'public'
              ? `UPFSDA Listing: ${publicInfo()?.pharmacy_name || ''}`
              : `Support Request — ${info().pharmacy_name || claimedUsername() || 'Pharmacy Portal'}`
          }
          onHome={navigateLanding}
          onOpenPolicy={openPolicyPage}
          rightSlot={
            mode() === 'public' || !isSignedIn()
              ? () => (
                  <button
                    type="button"
                    class="lp-footer-btn"
                    onClick={() => {
                      if (isSignedIn()) {
                        window.history.pushState({}, '', getAppBasePath());
                        setMode('owner');
                        setActivePolicy(null);
                        setShowDispute(false);
                        setShowDelist(false);
                        navigateOwnerTab(isListingPublished() ? ownerTab() : 'profile');
                      } else {
                        void handleSignIn();
                      }
                    }}
                  >
                    {t().pub.ownerSignIn}
                  </button>
                )
              : undefined
          }
        />
      </Show>
    </div>
    </Show>
    </Show>
    </Show>
    </Show>
  );
}
