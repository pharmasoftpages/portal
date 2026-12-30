import '../styles/templates/bento-trust.css';
import { createMemo, createSignal, For, Show } from 'solid-js';
import { EmptyShelfArt } from '../StorefrontArt';
import { titleCaseText } from '../templates';
import { type StockItem } from '../types';
import {
  classifyStockStatus,
  countStockStatuses,
  filterStockItems,
  formatRupee,
  getComplianceFields,
  getHomeStockSlice,
  type StockStatusFilter,
  type StorefrontTemplateProps,
  type StorefrontViewMode,
} from './shared';

export function BentoTrust(props: StorefrontTemplateProps) {
  const [filter, setFilter] = createSignal<StockStatusFilter>('all');
  const [expandedKey, setExpandedKey] = createSignal<string | null>(null);

  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);

  const hi = () => props.lang === 'hi';
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const phone = () => props.info.store_phone.trim();
  const isHospital = () => props.info.pharmacy_type === 'Hospital';

  const comp = createMemo(() => getComplianceFields(props));
  const counts = createMemo(() => countStockStatuses(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, filter()));
  const homePreview = createMemo(() => getHomeStockSlice(props.stock));

  const itemKey = (item: StockItem, idx: number) => `${item.brand_name}-${item.generic_name}-${idx}`;

  const renderMedCard = (item: StockItem, idx: () => number) => {
    const key = () => itemKey(item, idx());
    const open = () => expandedKey() === key();
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <button
        type="button"
        class={`bt-med-card ${open() ? 'expanded' : ''}`}
        aria-expanded={open()}
        onClick={() => setExpandedKey(open() ? null : key())}
      >
        <div class="bt-med-top">
          <div class="bt-med-title">
            <strong>{item.brand_name || '—'}</strong>
            <span>{item.generic_name || '—'}</span>
          </div>
          <div class="bt-med-price">
            <span class="bt-ptc">{formatRupee(item.ptc)}</span>
            <span class={`bt-status bt-status-${tone()}`}>{item.stock_status || 'In Stock'}</span>
          </div>
        </div>
        <Show when={open()}>
          <div class="bt-med-detail">
            <Show when={item.manufacturer_name}>
              <div>
                <small>{hi() ? 'निर्माता' : 'Manufacturer'}</small>
                <span>{item.manufacturer_name}</span>
              </div>
            </Show>
            <Show when={isHospital() && item.ptr > 0}>
              <div>
                <small>{props.labels.colPtr}</small>
                <span>{formatRupee(item.ptr)}</span>
              </div>
            </Show>
          </div>
        </Show>
      </button>
    );
  };

  return (
    <div class="bt-shell">
      {/* HOME VIEW */}
      <Show when={view() === 'home'}>
        <section class="bt-bento" aria-label={name()}>
          {/* Primary Hero Tile */}
          <article class="bt-tile bt-tile-hero">
            <div class="bt-hero-top">
              <span class="pill pill-unverified">{props.labels.unverified}</span>
              <span class="bt-type-pill">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
            </div>
            <h2 class="bt-name">{name()}</h2>
            <Show when={comp().address}>
              <p class="bt-addr">{comp().address}</p>
            </Show>
            <div class="bt-hero-actions">
              <Show when={!props.perms.maskSensitiveFields && phone()}>
                <a class="bt-btn bt-btn-primary" href={`tel:${phone().replace(/\s+/g, '')}`}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  <span>{phone()}</span>
                </a>
              </Show>
              <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                <a class="bt-btn bt-btn-soft" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span>{props.labels.getDirections}</span>
                </a>
              </Show>
              <button type="button" class="bt-btn bt-btn-soft" onClick={() => nav('stock')}>
                <span>{hi() ? 'पूरा स्टॉक' : 'Full Stock'}</span>
              </button>
              <button type="button" class="bt-btn bt-btn-soft" onClick={() => nav('license')}>
                <span>{hi() ? 'लाइसेंस विवरण' : 'License'}</span>
              </button>
            </div>
          </article>

          {/* Side-by-side Mobile Bento Pair: Pharmacist + Stock Count */}
          <div class="bt-pair">
            <article class="bt-tile bt-tile-sage">
              <span class="bt-eyebrow">{props.labels.pharmacist}</span>
              <div class="bt-pharm">
                <Show
                  when={comp().pharmPhoto}
                  fallback={
                    <div class="bt-avatar-fallback" aria-hidden="true">
                      {(comp().pharmacist || 'P').charAt(0).toUpperCase()}
                    </div>
                  }
                >
                  <img
                    class={props.perms.blurPhoto ? 'blurred' : ''}
                    src={comp().pharmPhoto}
                    alt={comp().pharmacist || props.labels.pharmacist}
                  />
                </Show>
                <div class="bt-pharm-meta">
                  <strong>{comp().pharmacist || '—'}</strong>
                  <Show when={comp().pharmReg}>
                    <span>{comp().pharmReg}</span>
                  </Show>
                </div>
              </div>
            </article>

            <button type="button" class="bt-tile bt-tile-stat bt-tile-btn" onClick={() => nav('stock')}>
              <span class="bt-eyebrow">{props.labels.stockTitle}</span>
              <div class="bt-big-num">{counts().all}</div>
              <span class="bt-stat-sub">
                {counts().in} {hi() ? 'उपलब्ध' : 'in stock'}
              </span>
            </button>
          </div>

          {/* Compact Licence Summary Tile */}
          <article class="bt-tile bt-tile-lic">
            <div class="bt-lic-grid">
              <div>
                <span class="bt-eyebrow">{props.labels.drugLicense}</span>
                <strong>{comp().licNo}</strong>
                <Show when={comp().licForm}>
                  <small>{comp().licForm}</small>
                </Show>
              </div>
              <Show when={comp().hours}>
                <div>
                  <span class="bt-eyebrow">{props.labels.openingHours}</span>
                  <strong>{comp().hours}</strong>
                </div>
              </Show>
              <Show when={comp().updated}>
                <div>
                  <span class="bt-eyebrow">{props.labels.updated}</span>
                  <strong>{comp().updated}</strong>
                </div>
              </Show>
              <div class="bt-lic-cta-cell">
                <button type="button" class="bt-inline-link" onClick={() => nav('license')}>
                  <span>{hi() ? 'लाइसेंस और पता देखें' : 'View license & map'}</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>
              </div>
            </div>
          </article>
        </section>

        {/* Short Stock Preview (max 5 items, natural scroll) */}
        <section class="bt-stock-section bt-home-preview" aria-label={props.labels.stockTitle}>
          <div class="bt-stock-head">
            <div class="bt-stock-head-title">
              <h3>{props.labels.stockTitle}</h3>
              <span class="bt-count-badge">{counts().all}</span>
            </div>
            <Show when={props.stock.length > 0}>
              <button type="button" class="bt-inline-link" onClick={() => nav('stock')}>
                <span>{hi() ? `पूरा स्टॉक देखें (${counts().all})` : `View all stock (${counts().all})`}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            </Show>
          </div>

          <Show
            when={homePreview().length > 0}
            fallback={
              <div class="bt-empty">
                <EmptyShelfArt />
                <p>{props.labels.emptyCatalog}</p>
              </div>
            }
          >
            <div class="bt-grid">
              <For each={homePreview()}>{(item, idx) => renderMedCard(item, idx)}</For>
            </div>
            <button type="button" class="bt-btn bt-btn-primary bt-view-all-btn" onClick={() => nav('stock')}>
              <span>{hi() ? `पूरा स्टॉक देखें (${counts().all})` : `View all stock (${counts().all})`}</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </Show>
        </section>
      </Show>

      {/* DEDICATED STOCK VIEW */}
      <Show when={view() === 'stock'}>
        <section class="bt-stock-view" aria-label={props.labels.stockTitle}>
          <div class="bt-sticky-head">
            <div class="bt-route-bar">
              <button type="button" class="bt-back-btn" onClick={() => nav('home')}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m15 18-6-6 6-6" />
                </svg>
                <span>{hi() ? 'होम' : 'Home'}</span>
              </button>
              <div class="bt-route-title">
                <h2>{props.labels.stockTitle}</h2>
                <span class="bt-count-badge">{visible().length}</span>
              </div>
              <button type="button" class="bt-route-link" onClick={() => nav('license')}>
                {hi() ? 'लाइसेंस' : 'License'}
              </button>
            </div>

            <div class="bt-search-wrap">
              <svg class="bt-search-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                class="bt-search-input"
                placeholder={props.labels.searchPlaceholder}
                value={props.search}
                onInput={(e) => props.onSearch(e.currentTarget.value)}
                aria-label={props.labels.searchPlaceholder}
              />
              <Show when={props.search}>
                <button type="button" class="bt-search-clear" onClick={() => props.onSearch('')} aria-label="Clear">
                  ×
                </button>
              </Show>
            </div>

            <div class="bt-chips" role="tablist" aria-label="Stock status">
              <button type="button" role="tab" aria-selected={filter() === 'all'} class={`bt-chip ${filter() === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
                {hi() ? 'सभी' : 'All'} <span>{counts().all}</span>
              </button>
              <button type="button" role="tab" aria-selected={filter() === 'in'} class={`bt-chip ${filter() === 'in' ? 'active' : ''}`} onClick={() => setFilter('in')}>
                {hi() ? 'उपलब्ध' : 'In Stock'} <span>{counts().in}</span>
              </button>
              <button type="button" role="tab" aria-selected={filter() === 'low'} class={`bt-chip ${filter() === 'low' ? 'active' : ''}`} onClick={() => setFilter('low')}>
                {hi() ? 'कम' : 'Low'} <span>{counts().low}</span>
              </button>
              <button type="button" role="tab" aria-selected={filter() === 'out'} class={`bt-chip ${filter() === 'out' ? 'active' : ''}`} onClick={() => setFilter('out')}>
                {hi() ? 'समाप्त' : 'Out'} <span>{counts().out}</span>
              </button>
            </div>
          </div>

          <div class="bt-stock-list-wrap">
            <Show
              when={props.stock.length > 0}
              fallback={
                <div class="bt-empty">
                  <EmptyShelfArt />
                  <p>{props.labels.emptyCatalog}</p>
                </div>
              }
            >
              <Show
                when={visible().length > 0}
                fallback={<div class="bt-empty"><p>{props.labels.noResults}</p></div>}
              >
                <div class="bt-grid">
                  <For each={visible()}>{(item, idx) => renderMedCard(item, idx)}</For>
                </div>
              </Show>
            </Show>
          </div>
        </section>
      </Show>

      {/* DEDICATED LICENSE & COMPLIANCE VIEW */}
      <Show when={view() === 'license'}>
        <section class="bt-license-view" aria-label={hi() ? 'लाइसेंस एवं अनुपालन' : 'License & Compliance'}>
          <div class="bt-route-bar">
            <button type="button" class="bt-back-btn" onClick={() => nav('home')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
              <span>{hi() ? 'होम' : 'Home'}</span>
            </button>
            <div class="bt-route-title">
              <h2>{hi() ? 'लाइसेंस विवरण' : 'UPFSDA License'}</h2>
            </div>
            <button type="button" class="bt-route-link" onClick={() => nav('stock')}>
              {hi() ? 'स्टॉक' : 'Stock'}
            </button>
          </div>

          <div class="bt-bento bt-license-bento">
            {/* Identity & Drug License Tile */}
            <article class="bt-tile bt-tile-hero">
              <div class="bt-hero-top">
                <span class="pill pill-unverified">{props.labels.unverified}</span>
                <span class="bt-type-pill">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
              </div>
              <h3 class="bt-name">{name()}</h3>
              <div class="bt-lic-grid bt-lic-grid-spacious">
                <div>
                  <span class="bt-eyebrow">{props.labels.drugLicense}</span>
                  <strong>{comp().licNo}</strong>
                </div>
                <div>
                  <span class="bt-eyebrow">{hi() ? 'फ़ॉर्म प्रकार' : 'Form Type'}</span>
                  <strong>{comp().licForm || '—'}</strong>
                </div>
                <div>
                  <span class="bt-eyebrow">{props.labels.licensee}</span>
                  <strong>{comp().licensee || '—'}</strong>
                </div>
                <div>
                  <span class="bt-eyebrow">{props.labels.licenseValidUpto}</span>
                  <strong>{comp().licValid || '—'}</strong>
                </div>
                <div>
                  <span class="bt-eyebrow">{props.labels.openingHours}</span>
                  <strong>{comp().hours || '—'}</strong>
                </div>
                <div>
                  <span class="bt-eyebrow">{props.labels.updated}</span>
                  <strong>{comp().updated || '—'}</strong>
                </div>
              </div>
            </article>

            {/* Pharmacist Compliance Tile */}
            <article class="bt-tile bt-tile-sage bt-lic-pharm-tile">
              <span class="bt-eyebrow">{props.labels.pharmacist}</span>
              <div class="bt-pharm bt-pharm-lg">
                <Show
                  when={comp().pharmPhoto}
                  fallback={
                    <div class="bt-avatar-fallback bt-avatar-lg" aria-hidden="true">
                      {(comp().pharmacist || 'P').charAt(0).toUpperCase()}
                    </div>
                  }
                >
                  <img
                    class={props.perms.blurPhoto ? 'blurred' : ''}
                    src={comp().pharmPhoto}
                    alt={comp().pharmacist || props.labels.pharmacist}
                  />
                </Show>
                <div class="bt-pharm-meta">
                  <strong>{comp().pharmacist || '—'}</strong>
                  <span class="bt-meta-label">{hi() ? 'यूपीपीसी पंजीकरण सं.' : 'UPPC Reg No'}</span>
                  <span class="bt-meta-val">{comp().pharmReg || '—'}</span>
                  <span class="bt-meta-label">{hi() ? 'फ़ार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</span>
                  <span class="bt-meta-val">{comp().pharmValid || '—'}</span>
                </div>
              </div>
            </article>

            {/* Address & Directions Tile */}
            <article class="bt-tile bt-tile-lic">
              <span class="bt-eyebrow">{hi() ? 'पूरा पता' : 'Full Address'}</span>
              <p class="bt-addr bt-addr-full">{comp().address || '—'}</p>
              <div class="bt-hero-actions">
                <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                  <a class="bt-btn bt-btn-primary" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    <span>{props.labels.getDirections}</span>
                  </a>
                </Show>
                <Show when={!props.perms.maskSensitiveFields && phone()}>
                  <a class="bt-btn bt-btn-soft" href={`tel:${phone().replace(/\s+/g, '')}`}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                    <span>{phone()}</span>
                  </a>
                </Show>
              </div>
            </article>

            {/* Map Embed Tile */}
            <Show when={props.mapEmbedUrl}>
              <article class="bt-tile bt-tile-map bt-tile-map-lg">
                <iframe
                  src={props.mapEmbedUrl}
                  title={name()}
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                />
              </article>
            </Show>
          </div>
        </section>
      </Show>

      {/* Mobile Floating Pill Dock */}
      <nav class="bt-dock" aria-label="Quick navigation">
        <button type="button" class={view() === 'home' ? 'active' : ''} onClick={() => nav('home')}>
          {hi() ? 'होम' : 'Home'}
        </button>
        <button type="button" class={view() === 'stock' ? 'active' : ''} onClick={() => nav('stock')}>
          {hi() ? 'स्टॉक' : 'Stock'}
        </button>
        <button type="button" class={view() === 'license' ? 'active' : ''} onClick={() => nav('license')}>
          {hi() ? 'लाइसेंस' : 'License'}
        </button>
        <Show when={!props.perms.maskSensitiveFields && phone()}>
          <a class="bt-dock-cta" href={`tel:${phone().replace(/\s+/g, '')}`}>
            {hi() ? 'कॉल' : 'Call'}
          </a>
        </Show>
      </nav>
    </div>
  );
}
