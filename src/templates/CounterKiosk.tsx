import '../styles/templates/counter-kiosk.css';
import { createMemo, createSignal, For, Show } from 'solid-js';
import { EmptyShelfArt } from '../StorefrontArt';
import { titleCaseText } from '../templates';
import { type StockItem } from '../types';
import {
  classifyStockStatus,
  getComplianceFields,
  getHomeStockSlice,
  type StockStatusFilter,
  type StorefrontTemplateProps,
  type StorefrontViewMode,
} from './shared';

function IconHome() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5" />
    </svg>
  );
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

function IconArrowLeft() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function IconArrowRight() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export function CounterKiosk(props: StorefrontTemplateProps) {
  const [statusFilter, setStatusFilter] = createSignal<StockStatusFilter>('all');
  const [selectedItem, setSelectedItem] = createSignal<StockItem | null>(null);

  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);

  const hi = () => props.lang === 'hi';
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const phone = () => props.info.store_phone.trim();
  const isHospital = () => props.info.pharmacy_type === 'Hospital';

  const comp = createMemo(() => getComplianceFields(props));
  const homeStock = createMemo(() => getHomeStockSlice(props.stock));

  const counts = createMemo(() => {
    let inCount = 0;
    let lowCount = 0;
    let outCount = 0;
    for (const item of props.stock) {
      const c = classifyStockStatus(item.stock_status);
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
      if (f !== 'all' && classifyStockStatus(item.stock_status) !== f) return false;
      if (!q) return true;
      return (
        item.brand_name.toLowerCase().includes(q) ||
        item.generic_name.toLowerCase().includes(q) ||
        item.manufacturer_name.toLowerCase().includes(q)
      );
    });
  });

  const complianceRows = createMemo(() => {
    const c = comp();
    return [
      { label: props.labels.drugLicense, value: c.licNo || '—' },
      { label: hi() ? 'फ़ॉर्म प्रकार' : 'Form Type', value: c.licForm || '—' },
      { label: props.labels.licensee, value: c.licensee || '—' },
      { label: props.labels.licenseValidUpto, value: c.licValid || '—' },
      { label: props.labels.openingHours, value: c.hours || '—' },
      { label: props.labels.pharmacist, value: c.pharmacist || '—' },
      { label: hi() ? 'UPPC पंजीयन सं.' : 'UPPC Reg No', value: c.pharmReg || '—' },
      { label: hi() ? 'फ़ार्मासिस्ट वैधता' : 'Pharmacist Valid Upto', value: c.pharmValid || '—' },
      { label: props.labels.updated, value: c.updated || '—' },
    ];
  });

  const MedCard = (cardProps: { item: StockItem }) => {
    const statusKind = () => classifyStockStatus(cardProps.item.stock_status);
    return (
      <button
        type="button"
        class="ck-med-card"
        onClick={() => setSelectedItem(cardProps.item)}
      >
        <div class="ck-med-main">
          <strong>{cardProps.item.brand_name}</strong>
          <Show when={cardProps.item.generic_name.trim()}>
            <span class="ck-med-salt">{cardProps.item.generic_name}</span>
          </Show>
          <Show when={cardProps.item.manufacturer_name.trim()}>
            <small class="ck-med-mfg">{cardProps.item.manufacturer_name}</small>
          </Show>
        </div>
        <div class="ck-med-side">
          <span class="ck-med-price">₹{cardProps.item.ptc.toFixed(2)}</span>
          <Show when={isHospital()}>
            <span class="ck-med-ptr">PTR ₹{cardProps.item.ptr.toFixed(2)}</span>
          </Show>
          <span class={`ck-badge ${statusKind()}`}>{cardProps.item.stock_status}</span>
        </div>
      </button>
    );
  };

  return (
    <div class={`ck-root ck-mode-${view()}`}>
      {/* ==================== HOME VIEW ==================== */}
      <Show when={view() === 'home'}>
        <header class="ck-hero">
          <div class="ck-hero-top">
            <Show when={comp().pharmPhoto}>
              <img
                class={`ck-avatar ${props.perms.blurPhoto ? 'blurred' : ''}`}
                src={comp().pharmPhoto}
                alt={comp().pharmacist || props.labels.pharmacist}
              />
            </Show>
            <div class="ck-hero-id">
              <div class="ck-type-row">
                <span class="ck-type">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
                <span class="pill pill-unverified">{props.labels.unverified}</span>
              </div>
              <h2>{name()}</h2>
              <Show when={comp().hours}>
                <div class="ck-hours">
                  <span class="ck-dot" aria-hidden="true" />
                  <span>{comp().hours}</span>
                </div>
              </Show>
            </div>
          </div>

          <Show when={comp().address}>
            <p class="ck-hero-addr">{comp().address}</p>
          </Show>

          <div class="ck-quick-row">
            <Show when={!props.perms.maskSensitiveFields && phone()}>
              <a class="ck-pill-cta primary" href={`tel:${phone().replace(/\s+/g, '')}`}>
                <IconPhone />
                <span>{hi() ? 'कॉल करें' : 'Call Store'}</span>
              </a>
            </Show>
            <button type="button" class="ck-pill-cta" onClick={() => nav('stock')}>
              <IconSearch />
              <span>{hi() ? 'पूरा स्टॉक' : 'Full Stock'}</span>
            </button>
            <button type="button" class="ck-pill-cta" onClick={() => nav('license')}>
              <IconShield />
              <span>{hi() ? 'लाइसेंस' : 'Licence'}</span>
            </button>
            <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
              <a class="ck-pill-cta" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                <IconPin />
                <span>{props.labels.getDirections}</span>
              </a>
            </Show>
          </div>
        </header>

        <div class="ck-layout ck-home-layout">
          <section class="ck-home-stock" aria-label={props.labels.stockTitle}>
            <div class="ck-section-head">
              <div>
                <h3>{hi() ? 'स्टॉक झलक' : 'Stock Preview'}</h3>
                <span class="ck-section-sub">
                  {hi()
                    ? `${props.stock.length} में से ${homeStock().length} दवाएं`
                    : `Showing ${homeStock().length} of ${props.stock.length} items`}
                </span>
              </div>
              <button type="button" class="ck-link-btn" onClick={() => nav('stock')}>
                <span>{hi() ? 'सभी देखें' : 'See all'}</span>
                <IconArrowRight />
              </button>
            </div>

            <Show
              when={homeStock().length > 0}
              fallback={
                <div class="ck-empty">
                  <EmptyShelfArt />
                  <strong>{props.labels.emptyCatalog}</strong>
                  <span>
                    {hi()
                      ? 'दवा की उपलब्धता जानने के लिए कॉल करें।'
                      : 'Tap Call Store to confirm medicine availability directly.'}
                  </span>
                </div>
              }
            >
              <div class="ck-card-list">
                <For each={homeStock()}>
                  {(item) => <MedCard item={item} />}
                </For>
              </div>

              <button type="button" class="ck-btn ck-btn-primary ck-btn-full ck-view-all-btn" onClick={() => nav('stock')}>
                <IconSearch />
                <span>
                  {hi()
                    ? `पूरा स्टॉक देखें (${props.stock.length})`
                    : `View all stock (${props.stock.length})`}
                </span>
              </button>
            </Show>
          </section>

          <aside class="ck-sidebar">
            <div class="ck-licence-panel">
              <div class="ck-lic-head">
                <span class="pill pill-unverified">{props.labels.unverified}</span>
                <span class="ck-slug">/{props.slug}</span>
              </div>

              <div class="ck-meta-list">
                <div class="ck-meta-row">
                  <span>{props.labels.drugLicense}</span>
                  <strong>{comp().licNo}</strong>
                </div>
                <Show when={comp().pharmacist}>
                  <div class="ck-meta-row">
                    <span>{props.labels.pharmacist}</span>
                    <strong>{comp().pharmacist}</strong>
                  </div>
                </Show>
                <Show when={comp().hours}>
                  <div class="ck-meta-row">
                    <span>{props.labels.openingHours}</span>
                    <strong>{comp().hours}</strong>
                  </div>
                </Show>
              </div>

              <button type="button" class="ck-btn ck-btn-outline ck-btn-full" onClick={() => nav('license')}>
                <IconShield />
                <span>{hi() ? 'पूरा लाइसेंस और मैप देखें' : 'View Full Licence & Map'}</span>
              </button>
            </div>
          </aside>
        </div>
      </Show>

      {/* ==================== STOCK VIEW ==================== */}
      <Show when={view() === 'stock'}>
        <section class="ck-stock-view" aria-label={props.labels.stockTitle}>
          <div class="ck-sticky-bar">
            <div class="ck-sticky-nav">
              <button type="button" class="ck-nav-pill" onClick={() => nav('home')}>
                <IconArrowLeft />
                <span>{hi() ? 'होम' : 'Home'}</span>
              </button>
              <div class="ck-sticky-title">
                <strong>{props.labels.stockTitle}</strong>
                <span>{visibleStock().length}/{counts().all}</span>
              </div>
              <button type="button" class="ck-nav-pill" onClick={() => nav('license')}>
                <IconShield />
                <span>{hi() ? 'लाइसेंस' : 'Licence'}</span>
              </button>
            </div>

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

            <div class="ck-chips-row" role="tablist" aria-label={hi() ? 'स्टॉक फ़िल्टर' : 'Stock filter'}>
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
                {hi() ? 'उपलब्ध' : 'In'} ({counts().in})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={statusFilter() === 'low'}
                class={statusFilter() === 'low' ? 'ck-chip active' : 'ck-chip'}
                onClick={() => setStatusFilter('low')}
              >
                {hi() ? 'कम' : 'Low'} ({counts().low})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={statusFilter() === 'out'}
                class={statusFilter() === 'out' ? 'ck-chip active' : 'ck-chip'}
                onClick={() => setStatusFilter('out')}
              >
                {hi() ? 'समाप्त' : 'Out'} ({counts().out})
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
                    ? 'दवा की उपलब्धता जानने के लिए कॉल करें।'
                    : 'Tap Call Store to confirm medicine availability directly.'}
                </span>
              </div>
            }
          >
            <div class="ck-card-list">
              <For each={visibleStock()}>
                {(item) => <MedCard item={item} />}
              </For>
            </div>

            <Show when={visibleStock().length === 0}>
              <div class="ck-empty ck-empty-compact">
                <strong>{props.labels.noResults}</strong>
              </div>
            </Show>
          </Show>
        </section>
      </Show>

      {/* ==================== LICENSE VIEW ==================== */}
      <Show when={view() === 'license'}>
        <section class="ck-license-view" aria-label={hi() ? 'लाइसेंस और अनुपालन' : 'Licence & Compliance'}>
          <div class="ck-subpage-bar">
            <button type="button" class="ck-nav-pill" onClick={() => nav('home')}>
              <IconArrowLeft />
              <span>{hi() ? 'होम' : 'Home'}</span>
            </button>
            <h2 class="ck-subpage-title">{hi() ? 'लाइसेंस और अनुपालन' : 'Licence & Compliance'}</h2>
            <button type="button" class="ck-nav-pill" onClick={() => nav('stock')}>
              <IconSearch />
              <span>{hi() ? 'स्टॉक' : 'Stock'}</span>
            </button>
          </div>

          <div class="ck-licence-panel ck-license-full">
            <div class="ck-lic-head">
              <span class="pill pill-unverified">{props.labels.unverified}</span>
              <span class="ck-slug">pharmasoft.pages.dev/{props.slug}</span>
            </div>

            <div class="ck-pharm-card">
              <Show when={comp().pharmPhoto}>
                <img
                  class={props.perms.blurPhoto ? 'blurred' : ''}
                  src={comp().pharmPhoto}
                  alt={comp().pharmacist || props.labels.pharmacist}
                />
              </Show>
              <div>
                <span class="ck-label">{props.labels.pharmacist}</span>
                <strong>{comp().pharmacist || '—'}</strong>
                <Show when={comp().pharmReg}>
                  <small>{hi() ? 'UPPC सं.' : 'UPPC Reg'}: {comp().pharmReg}</small>
                </Show>
                <Show when={comp().pharmValid}>
                  <small>{hi() ? 'वैधता' : 'Valid Upto'}: {comp().pharmValid}</small>
                </Show>
              </div>
            </div>

            <div class="ck-meta-list ck-meta-grid">
              <For each={complianceRows()}>
                {(row) => (
                  <div class="ck-meta-row">
                    <span>{row.label}</span>
                    <strong>{row.value}</strong>
                  </div>
                )}
              </For>
            </div>

            <Show when={comp().address}>
              <div class="ck-addr-box">
                <span>{hi() ? 'पूरा पता' : 'FULL ADDRESS'}</span>
                <strong>{comp().address}</strong>
              </div>
            </Show>

            <Show when={props.mapEmbedUrl}>
              <div class="ck-map-wrap ck-map-tall">
                <iframe
                  src={props.mapEmbedUrl}
                  title={name()}
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                />
              </div>
            </Show>

            <Show when={!props.perms.maskSensitiveFields && (phone() || comp().mapsUrl)}>
              <div class="ck-panel-actions ck-panel-actions-row">
                <Show when={phone()}>
                  <a class="ck-btn ck-btn-primary" href={`tel:${phone().replace(/\s+/g, '')}`}>
                    <IconPhone />
                    <span>{phone()}</span>
                  </a>
                </Show>
                <Show when={comp().mapsUrl}>
                  <a class="ck-btn ck-btn-outline" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                    <IconPin />
                    <span>{props.labels.getDirections}</span>
                  </a>
                </Show>
              </div>
            </Show>
          </div>
        </section>
      </Show>

      {/* Thumb-zone fixed mobile bottom dock */}
      <nav class="ck-dock no-print" aria-label={hi() ? 'त्वरित नेविगेशन' : 'Quick navigation'}>
        <button
          type="button"
          class={view() === 'home' ? 'ck-dock-btn active' : 'ck-dock-btn'}
          aria-current={view() === 'home' ? 'page' : undefined}
          onClick={() => nav('home')}
        >
          <IconHome />
          <span>{hi() ? 'होम' : 'Home'}</span>
        </button>
        <button
          type="button"
          class={view() === 'stock' ? 'ck-dock-btn active' : 'ck-dock-btn'}
          aria-current={view() === 'stock' ? 'page' : undefined}
          onClick={() => nav('stock')}
        >
          <IconSearch />
          <span>{hi() ? 'स्टॉक' : 'Stock'}</span>
        </button>
        <button
          type="button"
          class={view() === 'license' ? 'ck-dock-btn active' : 'ck-dock-btn'}
          aria-current={view() === 'license' ? 'page' : undefined}
          onClick={() => nav('license')}
        >
          <IconShield />
          <span>{hi() ? 'लाइसेंस' : 'Licence'}</span>
        </button>
        <Show
          when={!props.perms.maskSensitiveFields && phone()}
          fallback={
            <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
              <a href={comp().mapsUrl} target="_blank" rel="noopener noreferrer" class="ck-dock-btn">
                <IconPin />
                <span>{hi() ? 'मैप' : 'Map'}</span>
              </a>
            </Show>
          }
        >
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
                    <span class={`ck-badge ${classifyStockStatus(item().stock_status)}`}>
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
    </div>
  );
}
