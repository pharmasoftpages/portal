import '../styles/templates/counter-kiosk.css';
import { createMemo, createSignal, For, Show } from 'solid-js';
import { type Lang } from '../i18n';
import { maskValue, type StatusPermissions } from '../registry';
import { EmptyShelfArt } from '../StorefrontArt';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress, type PharmacyInfo, type StockItem } from '../types';

interface Props {
  info: PharmacyInfo;
  stock: StockItem[];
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
}

type StatusFilter = 'all' | 'in' | 'low' | 'out';

function classifyStatus(status: string): Exclude<StatusFilter, 'all'> {
  const s = status.toLowerCase();
  if (s.includes('out')) return 'out';
  if (s.includes('low')) return 'low';
  return 'in';
}

function IconSearch() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function IconClose() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function IconPhone() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function IconPin() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function IconShield() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function CounterKiosk(props: Props) {
  const [statusFilter, setStatusFilter] = createSignal<StatusFilter>('all');
  const [selectedItem, setSelectedItem] = createSignal<StockItem | null>(null);
  const [showLicenceSheet, setShowLicenceSheet] = createSignal(false);

  const hi = () => props.lang === 'hi';
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const pharmacist = () => titleCaseText(props.info.pharmacist_name);
  const address = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };
  const phone = () => props.info.store_phone.trim();
  const mapsUrl = () => buildGoogleMapsUrl(props.info);
  const isHospital = () => props.info.pharmacy_type === 'Hospital';

  const counts = createMemo(() => {
    let inCount = 0;
    let lowCount = 0;
    let outCount = 0;
    for (const item of props.stock) {
      const c = classifyStatus(item.stock_status);
      if (c === 'in') inCount++;
      else if (c === 'low') lowCount++;
      else outCount++;
    }
    return { all: props.stock.length, in: inCount, low: lowCount, out: outCount };
  });

  const visibleStock = createMemo(() => {
    const q = props.search.trim().toLowerCase();
    const f = statusFilter();
    return props.stock.filter((item) => {
      if (f !== 'all' && classifyStatus(item.stock_status) !== f) return false;
      if (!q) return true;
      return (
        item.brand_name.toLowerCase().includes(q) ||
        item.generic_name.toLowerCase().includes(q) ||
        item.manufacturer_name.toLowerCase().includes(q)
      );
    });
  });

  const licenceFields = () => {
    const rows: { label: string; value: string }[] = [];
    if (props.info.license_number.trim()) {
      const lic = props.perms.maskSensitiveFields
        ? maskValue(props.info.license_number)
        : props.info.license_number;
      const ft = !props.perms.maskSensitiveFields && props.info.license_form_type.trim()
        ? ` · ${props.info.license_form_type}`
        : '';
      rows.push({ label: props.labels.drugLicense, value: `${lic}${ft}` });
    }
    if (pharmacist() || props.info.pharmacist_reg_no.trim()) {
      const reg = props.info.pharmacist_reg_no.trim()
        ? props.perms.maskSensitiveFields
          ? maskValue(props.info.pharmacist_reg_no)
          : props.info.pharmacist_reg_no
        : '';
      rows.push({
        label: props.labels.pharmacist,
        value: `${pharmacist()}${pharmacist() && reg ? ' · ' : ''}${reg}`,
      });
    }
    if (props.info.licensee_name.trim()) {
      rows.push({
        label: props.labels.licensee,
        value: props.perms.maskSensitiveFields
          ? maskValue(props.info.licensee_name)
          : titleCaseText(props.info.licensee_name),
      });
    }
    if (!props.perms.maskSensitiveFields && props.info.license_valid_upto.trim()) {
      rows.push({
        label: props.labels.licenseValidUpto,
        value: props.formatDate(props.info.license_valid_upto),
      });
    }
    if (!props.perms.maskSensitiveFields && props.info.pharmacist_valid_upto.trim()) {
      rows.push({
        label: hi() ? 'फ़ार्मासिस्ट वैधता' : 'Pharmacist Valid Upto',
        value: props.formatDate(props.info.pharmacist_valid_upto),
      });
    }
    if (props.info.store_hours.trim()) {
      rows.push({ label: props.labels.openingHours, value: props.info.store_hours });
    }
    if (props.info.last_updated.trim()) {
      rows.push({ label: props.labels.updated, value: props.formatDate(props.info.last_updated) });
    }
    return rows;
  };

  const LicencePanel = () => (
    <div class="ck-licence-panel">
      <div class="ck-lic-head">
        <span class="pill pill-unverified">{props.labels.unverified}</span>
        <span class="ck-slug">pharmasoft.pages.dev/{props.slug}</span>
      </div>

      <Show when={props.info.pharmacist_photo_url}>
        <div class="ck-pharm-card">
          <img
            class={props.perms.blurPhoto ? 'blurred' : ''}
            src={props.info.pharmacist_photo_url}
            alt={pharmacist() || props.labels.pharmacist}
          />
          <div>
            <span class="ck-label">{props.labels.pharmacist}</span>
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

      <div class="ck-meta-list">
        <For each={licenceFields()}>
          {(row) => (
            <div class="ck-meta-row">
              <span>{row.label}</span>
              <strong>{row.value}</strong>
            </div>
          )}
        </For>
      </div>

      <Show when={address()}>
        <div class="ck-addr-box">
          <span>{hi() ? 'पता' : 'ADDRESS'}</span>
          <strong>{address()}</strong>
        </div>
      </Show>

      <Show when={props.mapEmbedUrl}>
        <div class="ck-map-wrap">
          <iframe
            src={props.mapEmbedUrl}
            title={name()}
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
          />
        </div>
      </Show>

      <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
        <div class="ck-panel-actions">
          <Show when={phone()}>
            <a class="ck-btn ck-btn-primary" href={`tel:${phone().replace(/\s+/g, '')}`}>
              <IconPhone />
              <span>{phone()}</span>
            </a>
          </Show>
          <Show when={mapsUrl()}>
            <a class="ck-btn ck-btn-outline" href={mapsUrl()} target="_blank" rel="noopener noreferrer">
              <IconPin />
              <span>{props.labels.getDirections}</span>
            </a>
          </Show>
        </div>
      </Show>
    </div>
  );

  return (
    <div class="ck-root">
      {/* Compact mobile-first store header */}
      <header class="ck-hero">
        <div class="ck-hero-top">
          <Show when={props.info.pharmacist_photo_url}>
            <img
              class={`ck-avatar ${props.perms.blurPhoto ? 'blurred' : ''}`}
              src={props.info.pharmacist_photo_url}
              alt={pharmacist() || props.labels.pharmacist}
            />
          </Show>
          <div class="ck-hero-id">
            <div class="ck-type-row">
              <span class="ck-type">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
              <span class="pill pill-unverified">{props.labels.unverified}</span>
            </div>
            <h2>{name()}</h2>
            <Show when={props.info.store_hours.trim()}>
              <div class="ck-hours">
                <span class="ck-dot" aria-hidden="true" />
                <span>{props.info.store_hours}</span>
              </div>
            </Show>
          </div>
        </div>

        <Show when={address()}>
          <p class="ck-hero-addr">{address()}</p>
        </Show>

        <div class="ck-quick-row">
          <Show when={!props.perms.maskSensitiveFields && phone()}>
            <a class="ck-pill-cta primary" href={`tel:${phone().replace(/\s+/g, '')}`}>
              <IconPhone />
              <span>{hi() ? 'कॉल करें' : 'Call Store'}</span>
            </a>
          </Show>
          <Show when={!props.perms.maskSensitiveFields && mapsUrl()}>
            <a class="ck-pill-cta" href={mapsUrl()} target="_blank" rel="noopener noreferrer">
              <IconPin />
              <span>{props.labels.getDirections}</span>
            </a>
          </Show>
          <button
            type="button"
            class="ck-pill-cta ck-only-mobile"
            onClick={() => setShowLicenceSheet(true)}
          >
            <IconShield />
            <span>{hi() ? 'लाइसेंस' : 'Licence'}</span>
          </button>
        </div>
      </header>

      {/* Main 2-column desktop layout / single-column mobile kiosk */}
      <div class="ck-layout">
        <main id="ck-stock" class="ck-main">
          {/* Sticky frosted search + horizontal snap-scroll filter chips */}
          <div class="ck-sticky-bar">
            <div class="ck-search-box">
              <IconSearch />
              <input
                type="search"
                class="ck-search-input"
                placeholder={props.labels.searchPlaceholder}
                value={props.search}
                onInput={(e) => props.onSearch(e.currentTarget.value)}
              />
              <Show when={props.search}>
                <button
                  type="button"
                  class="ck-search-clear"
                  aria-label={hi() ? 'खोज साफ़ करें' : 'Clear search'}
                  onClick={() => props.onSearch('')}
                >
                  <IconClose />
                </button>
              </Show>
            </div>

            <div class="ck-chips-scroller" role="tablist" aria-label={hi() ? 'स्टॉक फ़िल्टर' : 'Stock filter'}>
              <button
                type="button"
                role="tab"
                aria-selected={statusFilter() === 'all'}
                class={statusFilter() === 'all' ? 'ck-chip active' : 'ck-chip'}
                onClick={() => setStatusFilter('all')}
              >
                {hi() ? 'सभी' : 'All'} ({counts().all})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={statusFilter() === 'in'}
                class={statusFilter() === 'in' ? 'ck-chip active' : 'ck-chip'}
                onClick={() => setStatusFilter('in')}
              >
                {hi() ? 'उपलब्ध' : 'In Stock'} ({counts().in})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={statusFilter() === 'low'}
                class={statusFilter() === 'low' ? 'ck-chip active' : 'ck-chip'}
                onClick={() => setStatusFilter('low')}
              >
                {hi() ? 'कम स्टॉक' : 'Low'} ({counts().low})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={statusFilter() === 'out'}
                class={statusFilter() === 'out' ? 'ck-chip active' : 'ck-chip'}
                onClick={() => setStatusFilter('out')}
              >
                {hi() ? 'उपलब्ध नहीं' : 'Out'} ({counts().out})
              </button>
            </div>
          </div>

          <Show
            when={props.stock.length > 0}
            fallback={
              <div class="ck-empty">
                <EmptyShelfArt />
                <strong>{props.labels.emptyCatalog}</strong>
                <span>
                  {hi()
                    ? 'दवा की उपलब्धता जानने के लिए ऊपर दिए बटन से कॉल करें।'
                    : 'Tap Call Store above to confirm medicine availability directly.'}
                </span>
              </div>
            }
          >
            {/* Mobile-first stacked card list (zero sideways scroll!) */}
            <div class="ck-card-list">
              <For each={visibleStock()}>
                {(item) => {
                  const statusKind = () => classifyStatus(item.stock_status);
                  return (
                    <button
                      type="button"
                      class="ck-med-card"
                      onClick={() => setSelectedItem(item)}
                    >
                      <div class="ck-med-main">
                        <strong>{item.brand_name}</strong>
                        <Show when={item.generic_name.trim()}>
                          <span class="ck-med-salt">{item.generic_name}</span>
                        </Show>
                        <Show when={item.manufacturer_name.trim()}>
                          <small class="ck-med-mfg">{item.manufacturer_name}</small>
                        </Show>
                      </div>
                      <div class="ck-med-side">
                        <span class="ck-med-price">₹{item.ptc.toFixed(2)}</span>
                        <Show when={isHospital()}>
                          <span class="ck-med-ptr">PTR ₹{item.ptr.toFixed(2)}</span>
                        </Show>
                        <span class={`ck-badge ${statusKind()}`}>{item.stock_status}</span>
                      </div>
                    </button>
                  );
                }}
              </For>
            </div>

            <Show when={visibleStock().length === 0}>
              <div class="ck-empty ck-empty-compact">
                <strong>{props.labels.noResults}</strong>
              </div>
            </Show>
          </Show>
        </main>

        {/* Desktop sticky compliance & map sidebar */}
        <aside class="ck-sidebar">
          <LicencePanel />
        </aside>
      </div>

      {/* Thumb-zone fixed mobile bottom dock */}
      <nav class="ck-dock no-print" aria-label={hi() ? 'त्वरित नेविगेशन' : 'Quick navigation'}>
        <button
          type="button"
          class="ck-dock-btn"
          onClick={() => {
            document.getElementById('ck-stock')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            window.setTimeout(() => {
              document.querySelector<HTMLInputElement>('.ck-search-input')?.focus({ preventScroll: true });
            }, 180);
          }}
        >
          <IconSearch />
          <span>{hi() ? 'स्टॉक' : 'Stock'}</span>
        </button>
        <button
          type="button"
          class="ck-dock-btn"
          onClick={() => setShowLicenceSheet(true)}
        >
          <IconShield />
          <span>{hi() ? 'लाइसेंस' : 'Licence'}</span>
        </button>
        <Show when={!props.perms.maskSensitiveFields && mapsUrl()}>
          <a href={mapsUrl()} target="_blank" rel="noopener noreferrer" class="ck-dock-btn">
            <IconPin />
            <span>{hi() ? 'मैप' : 'Map'}</span>
          </a>
        </Show>
        <Show when={!props.perms.maskSensitiveFields && phone()}>
          <a href={`tel:${phone().replace(/\s+/g, '')}`} class="ck-dock-btn primary">
            <IconPhone />
            <span>{hi() ? 'कॉल' : 'Call'}</span>
          </a>
        </Show>
      </nav>

      {/* Mobile slide-up Medicine Detail Sheet */}
      <Show when={selectedItem()}>
        {(item) => (
          <div class="ck-sheet-backdrop" onClick={() => setSelectedItem(null)}>
            <div
              class="ck-sheet"
              role="dialog"
              aria-modal="true"
              aria-label={item().brand_name}
              onClick={(e) => e.stopPropagation()}
            >
              <div class="ck-sheet-handle" aria-hidden="true" />
              <div class="ck-sheet-head">
                <div>
                  <h3>{item().brand_name}</h3>
                  <Show when={item().generic_name.trim()}>
                    <p>{item().generic_name}</p>
                  </Show>
                </div>
                <button
                  type="button"
                  class="ck-sheet-close"
                  aria-label={hi() ? 'बंद करें' : 'Close'}
                  onClick={() => setSelectedItem(null)}
                >
                  <IconClose />
                </button>
              </div>

              <div class="ck-sheet-grid">
                <div>
                  <span>{props.labels.colPrice}</span>
                  <strong>₹{item().ptc.toFixed(2)}</strong>
                </div>
                <Show when={isHospital()}>
                  <div>
                    <span>{props.labels.colPtr}</span>
                    <strong>₹{item().ptr.toFixed(2)}</strong>
                  </div>
                </Show>
                <div>
                  <span>{props.labels.colAvailability}</span>
                  <strong>
                    <span class={`ck-badge ${classifyStatus(item().stock_status)}`}>
                      {item().stock_status}
                    </span>
                  </strong>
                </div>
                <Show when={item().manufacturer_name.trim()}>
                  <div>
                    <span>{hi() ? 'निर्माता' : 'Manufacturer'}</span>
                    <strong>{item().manufacturer_name}</strong>
                  </div>
                </Show>
              </div>

              <Show when={!props.perms.maskSensitiveFields && phone()}>
                <a class="ck-btn ck-btn-primary ck-btn-full" href={`tel:${phone().replace(/\s+/g, '')}`}>
                  <IconPhone />
                  <span>{hi() ? `कॉल करके पूछें · ${phone()}` : `Call to Confirm · ${phone()}`}</span>
                </a>
              </Show>
            </div>
          </div>
        )}
      </Show>

      {/* Mobile slide-up Licence & Inspector Sheet */}
      <Show when={showLicenceSheet()}>
        <div class="ck-sheet-backdrop" onClick={() => setShowLicenceSheet(false)}>
          <div
            class="ck-sheet ck-sheet-tall"
            role="dialog"
            aria-modal="true"
            aria-label={hi() ? 'लाइसेंस और फ़ार्मासिस्ट विवरण' : 'Licence & Pharmacist Details'}
            onClick={(e) => e.stopPropagation()}
          >
            <div class="ck-sheet-handle" aria-hidden="true" />
            <div class="ck-sheet-head">
              <h3>{hi() ? 'लाइसेंस और फ़ार्मासिस्ट' : 'Licence & Pharmacist'}</h3>
              <button
                type="button"
                class="ck-sheet-close"
                aria-label={hi() ? 'बंद करें' : 'Close'}
                onClick={() => setShowLicenceSheet(false)}
              >
                <IconClose />
              </button>
            </div>
            <LicencePanel />
          </div>
        </div>
      </Show>
    </div>
  );
}
