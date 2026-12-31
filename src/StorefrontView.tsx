import { For, lazy, Match, Show, Suspense, Switch } from 'solid-js';
import './styles/storefront-shared.css';
import { type Lang } from './i18n';
import { maskValue, type StatusPermissions } from './registry';
import { CounterIllustration, EmptyShelfArt, MedicalCrossCrest } from './StorefrontArt';
import { getTemplateById, getTemplateCssVars, titleCaseText } from './templates';
import { classifyStockStatus, type StorefrontViewMode } from './templates/shared';
import { buildGoogleMapsUrl, formatFullAddress, type PharmacyInfo, type StockItem } from './types';

const ApothecaryReader = lazy(() => import('./templates/ApothecaryReader').then((m) => ({ default: m.ApothecaryReader })));
const BentoTrust = lazy(() => import('./templates/BentoTrust').then((m) => ({ default: m.BentoTrust })));
const BoldMono = lazy(() => import('./templates/BoldMono').then((m) => ({ default: m.BoldMono })));
const BotanicalCard = lazy(() => import('./templates/BotanicalCard').then((m) => ({ default: m.BotanicalCard })));
const ClinicalLedger = lazy(() => import('./templates/ClinicalLedger').then((m) => ({ default: m.ClinicalLedger })));
const CompactDense = lazy(() => import('./templates/CompactDense').then((m) => ({ default: m.CompactDense })));
const CounterKiosk = lazy(() => import('./templates/CounterKiosk').then((m) => ({ default: m.CounterKiosk })));
const EspressoHerb = lazy(() => import('./templates/EspressoHerb').then((m) => ({ default: m.EspressoHerb })));
const GlassFloat = lazy(() => import('./templates/GlassFloat').then((m) => ({ default: m.GlassFloat })));
const HospitalWard = lazy(() => import('./templates/HospitalWard').then((m) => ({ default: m.HospitalWard })));
const MagazineCover = lazy(() => import('./templates/MagazineCover').then((m) => ({ default: m.MagazineCover })));
const MarketShelf = lazy(() => import('./templates/MarketShelf').then((m) => ({ default: m.MarketShelf })));
const MedlyCare = lazy(() => import('./templates/MedlyCare').then((m) => ({ default: m.MedlyCare })));
const MetroLine = lazy(() => import('./templates/MetroLine').then((m) => ({ default: m.MetroLine })));
const NightShift = lazy(() => import('./templates/NightShift').then((m) => ({ default: m.NightShift })));
const ObsidianGold = lazy(() => import('./templates/ObsidianGold').then((m) => ({ default: m.ObsidianGold })));
const OceanDeck = lazy(() => import('./templates/OceanDeck').then((m) => ({ default: m.OceanDeck })));
const PulseTimeline = lazy(() => import('./templates/PulseTimeline').then((m) => ({ default: m.PulseTimeline })));
const SidebarIndex = lazy(() => import('./templates/SidebarIndex').then((m) => ({ default: m.SidebarIndex })));
const SplitDrawer = lazy(() => import('./templates/SplitDrawer').then((m) => ({ default: m.SplitDrawer })));
const SunriseCare = lazy(() => import('./templates/SunriseCare').then((m) => ({ default: m.SunriseCare })));
const TicketStub = lazy(() => import('./templates/TicketStub').then((m) => ({ default: m.TicketStub })));
const TileGrid = lazy(() => import('./templates/TileGrid').then((m) => ({ default: m.TileGrid })));
const WarmDirectory = lazy(() => import('./templates/WarmDirectory').then((m) => ({ default: m.WarmDirectory })));

interface Props {
  info: PharmacyInfo;
  stock: StockItem[];
  filteredStock: StockItem[];
  search: string;
  onSearch: (val: string) => void;
  perms: StatusPermissions;
  slug: string;
  lang: Lang;
  labels: {
    unverified: string;
    defaultPharmacy: string;
    pharmacySuffix: (t: 'Hospital' | 'Retail') => string;
    getDirections: string;
    drugLicense: string;
    pharmacist: string;
    licensee: string;
    licenseValidUpto: string;
    openingHours: string;
    updated: string;
    stockTitle: string;
    searchPlaceholder: string;
    emptyCatalog: string;
    colMedicine: string;
    colPtr: string;
    colPrice: string;
    colAvailability: string;
    noResults: string;
  };
  formatDate: (iso: string) => string;
  mapEmbedUrl: string;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onToggleLang?: () => void;
  onOpenPolicy?: (doc: 'privacy' | 'terms') => void;
  onDispute?: () => void;
  view?: StorefrontViewMode;
  onNavigate?: (view: StorefrontViewMode) => void;
}

function IconPhone() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function IconPin() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function IconSearch() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function IconClock() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

export function StorefrontView(props: Props) {
  const hi = () => props.lang === 'hi';
  const tpl = () => getTemplateById(props.info.template_id);
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const pharmacist = () => titleCaseText(props.info.pharmacist_name);
  const address = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };
  const phone = () => props.info.store_phone.trim();
  const mapsUrl = () => buildGoogleMapsUrl(props.info);
  const canShowActions = () => !props.perms.maskSensitiveFields && (Boolean(phone()) || Boolean(mapsUrl()));
  const slugUrl = () => `pharmasoft.pages.dev/${props.slug}`;

  const metaItems = () => {
    const items: { label: string; value: string }[] = [];
    if (props.info.license_number.trim()) {
      const lic = props.perms.maskSensitiveFields
        ? maskValue(props.info.license_number)
        : props.info.license_number;
      const suffix = !props.perms.maskSensitiveFields && props.info.license_form_type.trim()
        ? ` · ${props.info.license_form_type}`
        : '';
      items.push({ label: props.labels.drugLicense, value: `${lic}${suffix}` });
    }
    if (pharmacist() || props.info.pharmacist_reg_no.trim()) {
      const reg = props.info.pharmacist_reg_no.trim()
        ? props.perms.maskSensitiveFields
          ? maskValue(props.info.pharmacist_reg_no)
          : props.info.pharmacist_reg_no
        : '';
      const sep = pharmacist() && reg ? ' · ' : '';
      items.push({ label: props.labels.pharmacist, value: `${pharmacist()}${sep}${reg}` });
    }
    if (props.info.licensee_name.trim()) {
      items.push({
        label: props.labels.licensee,
        value: props.perms.maskSensitiveFields
          ? maskValue(props.info.licensee_name)
          : titleCaseText(props.info.licensee_name),
      });
    }
    if (!props.perms.maskSensitiveFields && props.info.license_valid_upto.trim()) {
      items.push({
        label: props.labels.licenseValidUpto,
        value: props.formatDate(props.info.license_valid_upto),
      });
    }
    if (props.info.store_hours.trim()) {
      items.push({ label: props.labels.openingHours, value: props.info.store_hours });
    }
    if (props.info.last_updated.trim()) {
      items.push({ label: props.labels.updated, value: props.formatDate(props.info.last_updated) });
    }
    return items;
  };

  const ActionButtons = (btnProps: { variant?: 'hero' | 'surface' }) => (
    <Show when={canShowActions()}>
      <div class="sf-actions">
        <Show when={phone()}>
          <a
            class={`sf-btn ${btnProps.variant === 'hero' ? 'sf-btn-white' : 'sf-btn-primary'}`}
            href={`tel:${phone().replace(/\s+/g, '')}`}
          >
            <IconPhone />
            <span>{phone()}</span>
          </a>
        </Show>
        <Show when={mapsUrl()}>
          <a
            class={`sf-btn ${btnProps.variant === 'hero' ? 'sf-btn-ghost' : 'sf-btn-outline'}`}
            href={mapsUrl()}
            target="_blank"
            rel="noopener noreferrer"
          >
            <IconPin />
            <span>{props.labels.getDirections}</span>
          </a>
        </Show>
      </div>
    </Show>
  );

  const MetaGrid = () => (
    <div class="sf-meta-grid">
      <For each={metaItems()}>
        {(item) => (
          <div class="sf-meta-card">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>
        )}
      </For>
    </div>
  );

  const MapCard = () => (
    <Show when={props.mapEmbedUrl}>
      <div class="sf-map-card">
        <iframe
          src={props.mapEmbedUrl}
          title={name()}
          loading="lazy"
          referrerpolicy="no-referrer-when-downgrade"
        />
        <Show when={mapsUrl()}>
          <a class="sf-map-cta" href={mapsUrl()} target="_blank" rel="noopener noreferrer">
            <IconPin />
            <span>{props.labels.getDirections}</span>
          </a>
        </Show>
      </div>
    </Show>
  );

  const PharmacistPortrait = (pProps: { compact?: boolean }) => (
    <Show when={props.info.pharmacist_photo_url}>
      <div class={`sf-pharmacist ${pProps.compact ? 'sf-pharmacist-row' : ''}`}>
        <img
          class={props.perms.blurPhoto ? 'blurred' : ''}
          src={props.info.pharmacist_photo_url}
          alt={pharmacist() || props.labels.pharmacist}
        />
        <div>
          <span class="sf-pharm-role">{props.labels.pharmacist}</span>
          <strong>{pharmacist() || '—'}</strong>
          <Show when={props.info.pharmacist_reg_no.trim()}>
            <small>
              {props.perms.maskSensitiveFields
                ? maskValue(props.info.pharmacist_reg_no)
                : props.info.pharmacist_reg_no}
            </small>
          </Show>
        </div>
      </div>
    </Show>
  );

  const StockSection = (sProps: { heading?: string }) => (
    <section id="sf-stock" class="sf-stock">
      <div class="sf-stock-head">
        <div>
          <h3>
            {sProps.heading || props.labels.stockTitle}
            <Show when={props.stock.length > 0}>
              <span class="sf-count-pill">{props.stock.length}</span>
            </Show>
          </h3>
          <Show when={props.info.last_updated.trim()}>
            <p class="sf-stock-sub">
              {props.labels.updated}: {props.formatDate(props.info.last_updated)}
            </p>
          </Show>
        </div>
        <div class="sf-search-wrap">
          <IconSearch />
          <input
            type="search"
            class="sf-search"
            placeholder={props.labels.searchPlaceholder}
            value={props.search}
            onInput={(e) => props.onSearch(e.currentTarget.value)}
          />
        </div>
      </div>

      <Show
        when={props.stock.length > 0}
        fallback={
          <div class="sf-empty">
            <EmptyShelfArt />
            <strong>{props.labels.emptyCatalog}</strong>
            <span>
              {hi()
                ? 'उपलब्धता जानने के लिए ऊपर दिए नंबर पर कॉल करें।'
                : 'Call the pharmacy directly using the number above to check availability.'}
            </span>
          </div>
        }
      >
        <div class="sf-table-scroll">
          <table class="sf-table">
            <thead>
              <tr>
                <th>{props.labels.colMedicine}</th>
                <Show when={props.info.pharmacy_type === 'Hospital'}>
                  <th class="num">{props.labels.colPtr}</th>
                </Show>
                <th class="num">{props.labels.colPrice}</th>
                <th class="num">{props.labels.colAvailability}</th>
              </tr>
            </thead>
            <tbody>
              <For each={props.filteredStock}>
                {(item) => {
                  const isOut = () => classifyStockStatus(item.stock_status) === 'out';
                  return (
                    <tr>
                      <td>
                        <strong>{item.brand_name}</strong>
                        <Show when={item.generic_name.trim() || item.manufacturer_name.trim()}>
                          <small>
                            {item.generic_name}
                            <Show when={item.generic_name.trim() && item.manufacturer_name.trim()}>
                              {' '}·{' '}
                            </Show>
                            {item.manufacturer_name}
                          </small>
                        </Show>
                      </td>
                      <Show when={props.info.pharmacy_type === 'Hospital'}>
                        <td class="num sf-mono">₹{item.ptr.toFixed(2)}</td>
                      </Show>
                      <td class="num sf-mono">₹{item.ptc.toFixed(2)}</td>
                      <td class="num">
                        <span class={`sf-status ${isOut() ? 'out' : ''}`}>{item.stock_status}</span>
                      </td>
                    </tr>
                  );
                }}
              </For>
            </tbody>
          </table>
        </div>
        <Show when={props.filteredStock.length === 0}>
          <div class="sf-empty sf-empty-sm">
            <strong>{props.labels.noResults}</strong>
          </div>
        </Show>
      </Show>
    </section>
  );

  const currentView = (): StorefrontViewMode => props.view ?? 'home';
  const handleNavigate = (v: StorefrontViewMode) => {
    props.onNavigate?.(v);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  };

  const sharedTemplateProps = () => ({
    info: props.info,
    stock: props.stock,
    search: props.search,
    onSearch: props.onSearch,
    perms: props.perms,
    slug: props.slug,
    lang: props.lang,
    labels: props.labels,
    formatDate: props.formatDate,
    mapEmbedUrl: props.mapEmbedUrl,
    view: currentView(),
    onNavigate: handleNavigate,
  });

  return (
    <>
    <Suspense fallback={<div style="min-height: 40vh;" aria-busy="true" />}>
    <Switch
      fallback={
      <>
      <div
        class={`sf-shell sf-layout-${tpl().style}`}
        style={getTemplateCssVars(tpl())}
      >
        {/* 1. BANNER LAYOUT — Illustrated storefront banner + nav strip + split map + table */}
        <Show when={tpl().style === 'banner'}>
          <div class="sf-banner-hero">
            <div class="sf-banner-top">
              <span class="pill pill-unverified">{props.labels.unverified}</span>
              <span class="sf-slug">{slugUrl()}</span>
            </div>
            <div class="sf-banner-grid">
              <div class="sf-banner-copy">
                <div class="sf-kicker">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</div>
                <h2>{name()}</h2>
                <Show when={address()}>
                  <p class="sf-addr">{address()}</p>
                </Show>
                <Show when={props.info.store_hours.trim()}>
                  <div class="sf-hours-pill">
                    <IconClock />
                    <span>{props.info.store_hours}</span>
                  </div>
                </Show>
                <ActionButtons variant="hero" />
              </div>
              <div class="sf-banner-art">
                <CounterIllustration primary={tpl().colors.primary} soft={tpl().colors.accentSoft} />
              </div>
            </div>
          </div>

          <div class="sf-subnav">
            <button type="button" class="sf-nav-link" onClick={() => document.getElementById('sf-details')?.scrollIntoView({ behavior: 'smooth' })}>{hi() ? 'स्टोर विवरण' : 'Store Details'}</button>
            <button type="button" class="sf-nav-link" onClick={() => document.getElementById('sf-stock')?.scrollIntoView({ behavior: 'smooth' })}>{hi() ? 'दवा स्टॉक' : 'Medicine Stock'}</button>
            <Show when={mapsUrl()}>
              <a href={mapsUrl()} target="_blank" rel="noopener noreferrer">
                {hi() ? 'मैप लोकेशन' : 'Directions'}
              </a>
            </Show>
          </div>

          <div id="sf-details" class={`sf-body-split ${props.mapEmbedUrl ? 'has-map' : ''}`}>
            <div class="sf-details-col">
              <PharmacistPortrait compact />
              <MetaGrid />
            </div>
            <MapCard />
          </div>

          <StockSection />
        </Show>

        {/* 2. SPLIT LAYOUT — Clean surface identity left + bold colored right map/portrait panel */}
        <Show when={tpl().style === 'split'}>
          <div class="sf-split-hero">
            <div class="sf-split-left">
              <div class="sf-banner-top">
                <span class="pill pill-unverified">{props.labels.unverified}</span>
                <span class="sf-kicker sf-kicker-accent">
                  {props.labels.pharmacySuffix(props.info.pharmacy_type)}
                </span>
              </div>
              <h2>{name()}</h2>
              <Show when={address()}>
                <p class="sf-addr sf-addr-dark">{address()}</p>
              </Show>
              <ActionButtons variant="surface" />
              <div class="sf-split-inline-pharm">
                <PharmacistPortrait compact />
              </div>
            </div>
            <div class="sf-split-right">
              <Show
                when={props.mapEmbedUrl}
                fallback={
                  <div class="sf-split-art-wrap">
                    <CounterIllustration primary={tpl().colors.primary} soft={tpl().colors.accentSoft} />
                    <span class="sf-slug">{slugUrl()}</span>
                  </div>
                }
              >
                <MapCard />
              </Show>
            </div>
          </div>

          <div id="sf-details" class="sf-padded">
            <MetaGrid />
          </div>

          <StockSection />
        </Show>

        {/* 3. COMPACT LAYOUT — Lookup-first! Search & stock immediately on top */}
        <Show when={tpl().style === 'compact'}>
          <div class="sf-compact-bar">
            <div class="sf-compact-id">
              <MedicalCrossCrest size={36} />
              <div>
                <h2>{name()}</h2>
                <span class="sf-compact-sub">
                  {props.labels.pharmacySuffix(props.info.pharmacy_type)}
                  <Show when={props.info.store_hours.trim()}>
                    {' '}· {props.info.store_hours}
                  </Show>
                </span>
              </div>
            </div>
            <ActionButtons variant="hero" />
          </div>

          <StockSection heading={hi() ? 'क्या आपकी दवा उपलब्ध है?' : 'Is your medicine in stock?'} />

          <div id="sf-details" class={`sf-body-split sf-compact-foot ${props.mapEmbedUrl ? 'has-map' : ''}`}>
            <div class="sf-details-col">
              <div class="sf-compact-top-meta">
                <span class="pill pill-unverified">{props.labels.unverified}</span>
                <span class="sf-slug sf-slug-muted">{slugUrl()}</span>
              </div>
              <PharmacistPortrait compact />
              <MetaGrid />
            </div>
            <MapCard />
          </div>
        </Show>

        {/* 4. EDITORIAL LAYOUT — Centered heritage apothecary crest + serif title */}
        <Show when={tpl().style === 'editorial'}>
          <div class="sf-editorial-hero">
            <div class="sf-editorial-crest">
              <MedicalCrossCrest size={52} />
            </div>
            <span class="sf-kicker">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
            <h2>{name()}</h2>
            <Show when={address()}>
              <p class="sf-addr">{address()}</p>
            </Show>
            <div class="sf-editorial-badges">
              <span class="pill pill-unverified">{props.labels.unverified}</span>
              <Show when={props.info.store_hours.trim()}>
                <span class="sf-hours-pill">
                  <IconClock />
                  <span>{props.info.store_hours}</span>
                </span>
              </Show>
            </div>
            <div class="sf-center-actions">
              <ActionButtons variant="hero" />
            </div>
          </div>

          <div id="sf-details" class="sf-editorial-body">
            <div class="sf-editorial-pharm">
              <PharmacistPortrait />
            </div>
            <div class="sf-editorial-meta">
              <MetaGrid />
              <MapCard />
            </div>
          </div>

          <StockSection />
        </Show>

        {/* 5. MODERN LAYOUT — Deep hero + floating overlapping search card */}
        <Show when={tpl().style === 'modern'}>
          <div class="sf-modern-hero">
            <div class="sf-banner-top">
              <span class="pill pill-unverified">{props.labels.unverified}</span>
              <span class="sf-slug">{slugUrl()}</span>
            </div>
            <div class="sf-modern-hero-row">
              <div>
                <span class="sf-kicker">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
                <h2>{name()}</h2>
                <Show when={address()}>
                  <p class="sf-addr">{address()}</p>
                </Show>
                <ActionButtons variant="hero" />
              </div>
              <div class="sf-modern-art">
                <CounterIllustration primary={tpl().colors.primary} soft={tpl().colors.accentSoft} />
              </div>
            </div>
          </div>

          <div class="sf-modern-float">
            <div class="sf-modern-float-head">
              <strong>
                {hi() ? 'क्या आपकी दवा उपलब्ध है?' : 'Search medicines & prices'}
              </strong>
              <Show when={props.stock.length > 0}>
                <span class="sf-count-pill">{props.stock.length}</span>
              </Show>
            </div>
            <div class="sf-search-wrap sf-search-lg">
              <IconSearch />
              <input
                type="search"
                class="sf-search"
                placeholder={props.labels.searchPlaceholder}
                value={props.search}
                onInput={(e) => props.onSearch(e.currentTarget.value)}
              />
            </div>
          </div>

          <div id="sf-details" class={`sf-body-split ${props.mapEmbedUrl ? 'has-map' : ''}`}>
            <div class="sf-details-col">
              <PharmacistPortrait compact />
              <MetaGrid />
            </div>
            <MapCard />
          </div>

          <StockSection />
        </Show>
      </div>

      {/* Sticky Mobile Bottom Action Bar */}
      <Show when={canShowActions()}>
        <nav class="pub-mobile-bar no-print" aria-label={hi() ? 'त्वरित कार्य' : 'Quick actions'}>
          <button type="button" class="pub-mobile-act" onClick={() => document.getElementById('sf-stock')?.scrollIntoView({ behavior: 'smooth' })}>
            <IconSearch />
            <span>{hi() ? 'स्टॉक' : 'Stock'}</span>
          </button>
          <Show when={mapsUrl()}>
            <a href={mapsUrl()} target="_blank" rel="noopener noreferrer" class="pub-mobile-act">
              <IconPin />
              <span>{hi() ? 'रास्ता' : 'Directions'}</span>
            </a>
          </Show>
          <Show when={phone()}>
            <a href={`tel:${phone().replace(/\s+/g, '')}`} class="pub-mobile-act primary">
              <IconPhone />
              <span>{hi() ? 'कॉल' : 'Call'}</span>
            </a>
          </Show>
        </nav>
      </Show>
    </>
      }
    >
      <Match when={tpl().id === 'emerald-counter'}>
        <CounterKiosk {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'sage-botanical'}>
        <BentoTrust {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'clinical-blue'}>
        <ClinicalLedger {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'slate-minimal'}>
        <ApothecaryReader {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'aqua-care'}>
        <PulseTimeline {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'warm-ivory'}>
        <WarmDirectory {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'indigo-trust'}>
        <SidebarIndex {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'forest-clean'}>
        <MarketShelf {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'amber-ticket'}>
        <TicketStub {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'cobalt-rail'}>
        <SplitDrawer {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'midnight-duty'}>
        <NightShift {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'crimson-metro'}>
        <MetroLine {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'olive-herb'}>
        <BotanicalCard {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'graphite-grid'}>
        <CompactDense {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'saffron-care'}>
        <SunriseCare {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'aurora-glass'}>
        <GlassFloat {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'pearl-ward'}>
        <HospitalWard {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'plum-editorial'}>
        <MagazineCover {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'ocean-deck'}>
        <OceanDeck {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'carbon-mono'}>
        <BoldMono {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'obsidian-gold'}>
        <ObsidianGold {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'tile-grid'}>
        <TileGrid {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'medly-care'}>
        <MedlyCare {...sharedTemplateProps()} />
      </Match>
      <Match when={tpl().id === 'espresso-herb'}>
        <EspressoHerb {...sharedTemplateProps()} />
      </Match>
    </Switch>
    </Suspense>

    <Show when={currentView() !== 'stock'}>
    <footer class="sf-micro-footer no-print">
      <div class="sf-micro-links">
        <button type="button" onClick={() => props.onOpenPolicy?.('privacy')}>
          {hi() ? 'गोपनीयता' : 'Privacy'}
        </button>
        <button type="button" onClick={() => props.onOpenPolicy?.('terms')}>
          {hi() ? 'शर्तें' : 'Terms'}
        </button>
        <button type="button" onClick={() => props.onDispute?.()}>
          {hi() ? 'आपत्ति दर्ज करें' : 'Report / Dispute'}
        </button>
        <Show when={props.onToggleLang}>
          <button
            type="button"
            class="sf-micro-chip-btn"
            aria-label={hi() ? 'Switch to English' : 'हिन्दी में बदलें'}
            onClick={() => props.onToggleLang?.()}
          >
            {hi() ? 'EN' : 'हिं'}
          </button>
        </Show>
        <Show when={props.onToggleTheme}>
          <button
            type="button"
            class="sf-micro-theme-btn"
            aria-label={
              props.theme === 'dark'
                ? hi()
                  ? 'लाइट मोड में बदलें'
                  : 'Switch to light mode'
                : hi()
                  ? 'डार्क मोड में बदलें'
                  : 'Switch to dark mode'
            }
            title={
              props.theme === 'dark'
                ? hi()
                  ? 'लाइट मोड में बदलें'
                  : 'Switch to light mode'
                : hi()
                  ? 'डार्क मोड में बदलें'
                  : 'Switch to dark mode'
            }
            onClick={() => props.onToggleTheme?.()}
          >
            <Show
              when={props.theme === 'dark'}
              fallback={
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              }
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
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
        </Show>
      </div>
      <p class="sf-micro-copy">
        © 2026 pharmasoft.pages ·{' '}
        {hi()
          ? 'जानकारी संबंधित फ़ार्मेसी द्वारा प्रदान की गई है'
          : 'Data provided by respective pharmacy'}
      </p>
    </footer>
    </Show>
    </>
  );
}
