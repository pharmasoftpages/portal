import '../styles/templates/pulse-timeline.css';
import { createMemo, createSignal, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { EmptyShelfArt } from '../StorefrontArt';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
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

export function PulseTimeline(props: StorefrontTemplateProps) {
  const [filter, setFilter] = createSignal<StockStatusFilter>('all');

  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);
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

  const counts = createMemo(() => countStockStatuses(props.stock));
  const previewStock = createMemo(() => getHomeStockSlice(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, filter()));

  const licNo = () =>
    props.info.license_number.trim()
      ? props.perms.maskSensitiveFields
        ? maskValue(props.info.license_number)
        : props.info.license_number
      : '—';

  const regNo = () =>
    props.info.pharmacist_reg_no.trim()
      ? props.perms.maskSensitiveFields
        ? maskValue(props.info.pharmacist_reg_no)
        : props.info.pharmacist_reg_no
      : '—';

  const comp = createMemo(() => getComplianceFields(props));

  const renderItem = (item: StorefrontTemplateProps['stock'][number]) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <article class={`pt-item pt-tone-${tone()}`}>
        <div class="pt-item-main">
          <strong>{item.brand_name || '—'}</strong>
          <span>{item.generic_name || '—'}</span>
          <Show when={item.manufacturer_name}>
            <small>{item.manufacturer_name}</small>
          </Show>
        </div>
        <div class="pt-item-side">
          <span class="pt-price">{formatRupee(item.ptc)}</span>
          <Show when={isHospital() && item.ptr > 0}>
            <small>PTR {formatRupee(item.ptr)}</small>
          </Show>
          <em class={`pt-badge pt-badge-${tone()}`}>{item.stock_status || 'In Stock'}</em>
        </div>
      </article>
    );
  };

  return (
    <div class="pt-shell">
      <Show when={view() === 'home'}>
        <header class="pt-hero">
          <div class="pt-hero-row">
            <div class="pt-hero-id">
              <span class="pt-pulse-tag">
                <span class="pt-dot" aria-hidden="true" />
                {props.labels.unverified}
              </span>
              <h2>{name()}</h2>
              <p class="pt-sub">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</p>
            </div>
            <Show when={!props.perms.maskSensitiveFields && phone()}>
              <a class="pt-call-fab" href={`tel:${phone().replace(/\s+/g, '')}`} aria-label={phone()}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
              </a>
            </Show>
          </div>

          <Show when={address()}>
            <p class="pt-addr">{address()}</p>
          </Show>

          <div class="pt-hero-actions">
            <Show when={!props.perms.maskSensitiveFields && mapsUrl()}>
              <a class="pt-dir-link" href={mapsUrl()} target="_blank" rel="noopener noreferrer">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>{props.labels.getDirections}</span>
              </a>
            </Show>
          </div>

          <nav class="pt-nav" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Store navigation'}>
            <button
              type="button"
              class="pt-nav-btn active"
              aria-current="page"
              onClick={() => nav('home')}
            >
              {hi() ? 'होम' : 'Home'}
            </button>
            <button
              type="button"
              class="pt-nav-btn"
              onClick={() => nav('stock')}
            >
              {hi() ? 'स्टॉक' : 'Stock'} ({counts().all})
            </button>
            <button
              type="button"
              class="pt-nav-btn"
              onClick={() => nav('license')}
            >
              {hi() ? 'लाइसेंस' : 'License'}
            </button>
          </nav>
        </header>

        {/* Horizontal Snap-Scroll Overview Rail */}
        <section class="pt-rail" aria-label={hi() ? 'स्टोर विवरण' : 'Store details'}>
          <article class="pt-rail-card">
            <span>{props.labels.drugLicense}</span>
            <strong>
              {licNo()}
              <Show when={comp().licForm}> ({comp().licForm})</Show>
            </strong>
            <Show when={comp().licValid}>
              <small>{props.labels.licenseValidUpto}: {comp().licValid}</small>
            </Show>
          </article>
          <article class="pt-rail-card">
            <div class="pt-pharm-mini">
              <Show when={comp().pharmPhoto}>
                <img
                  class={`pt-pharm-mini-img ${props.perms.blurPhoto ? 'blurred' : ''}`}
                  src={comp().pharmPhoto}
                  alt={pharmacist() || props.labels.pharmacist}
                />
              </Show>
              <div class="pt-pharm-mini-copy">
                <span>{props.labels.pharmacist}</span>
                <strong>{pharmacist() || '—'}</strong>
                <small>UPPC: {regNo()}</small>
              </div>
            </div>
          </article>
          <Show when={comp().hours}>
            <article class="pt-rail-card">
              <span>{props.labels.openingHours}</span>
              <strong>{comp().hours}</strong>
            </article>
          </Show>
          <Show when={comp().updated}>
            <article class="pt-rail-card">
              <span>{props.labels.updated}</span>
              <strong>{comp().updated}</strong>
            </article>
          </Show>
        </section>

        {/* Status KPI Counters */}
        <section class="pt-kpi-row" aria-label={hi() ? 'उपलब्धता सारांश' : 'Availability summary'}>
          <button
            type="button"
            class="pt-kpi"
            onClick={() => {
              setFilter('in');
              nav('stock');
            }}
          >
            <strong>{counts().in}</strong>
            <span>{hi() ? 'उपलब्ध' : 'In Stock'}</span>
          </button>
          <button
            type="button"
            class="pt-kpi pt-kpi-low"
            onClick={() => {
              setFilter('low');
              nav('stock');
            }}
          >
            <strong>{counts().low}</strong>
            <span>{hi() ? 'कम' : 'Low'}</span>
          </button>
          <button
            type="button"
            class="pt-kpi pt-kpi-out"
            onClick={() => {
              setFilter('out');
              nav('stock');
            }}
          >
            <strong>{counts().out}</strong>
            <span>{hi() ? 'समाप्त' : 'Out'}</span>
          </button>
        </section>

        {/* Short Stock Preview (max 5 items) */}
        <section class="pt-list-section">
          <div class="pt-list-head">
            <h3>{props.labels.stockTitle}</h3>
            <button type="button" class="pt-reset" onClick={() => nav('stock')}>
              {hi() ? 'पूरा स्टॉक देखें' : 'View all'}
            </button>
          </div>

          <Show
            when={props.stock.length > 0}
            fallback={
              <div class="pt-empty">
                <EmptyShelfArt />
                <p>{props.labels.emptyCatalog}</p>
              </div>
            }
          >
            <div class="pt-timeline">
              <For each={previewStock()}>{(item) => renderItem(item)}</For>
            </div>
            <button type="button" class="pt-cta-btn" onClick={() => nav('stock')}>
              <span>
                {hi()
                  ? `सभी ${counts().all} दवाइयाँ देखें`
                  : `View all ${counts().all} stock items`}
              </span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </Show>
        </section>
      </Show>

      <Show when={view() === 'stock'}>
        <header class="pt-sticky-bar">
          <div class="pt-bar-row">
            <button type="button" class="pt-nav-btn" onClick={() => nav('home')}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              <span>{hi() ? 'होम' : 'Home'}</span>
            </button>
            <h2 class="pt-bar-title">{props.labels.stockTitle}</h2>
            <button type="button" class="pt-nav-btn" onClick={() => nav('license')}>
              {hi() ? 'लाइसेंस' : 'License'}
            </button>
          </div>

          <div class="pt-search-wrap">
            <svg class="pt-search-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              class="pt-search-input"
              placeholder={props.labels.searchPlaceholder}
              value={props.search}
              onInput={(e) => props.onSearch(e.currentTarget.value)}
              aria-label={props.labels.searchPlaceholder}
            />
          </div>

          <div class="pt-filter-strip" role="group" aria-label={hi() ? 'उपलब्धता फ़िल्टर' : 'Filter by availability'}>
            <button
              type="button"
              class={`pt-pill ${filter() === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              {hi() ? 'सभी' : 'All'} ({counts().all})
            </button>
            <button
              type="button"
              class={`pt-pill pt-pill-in ${filter() === 'in' ? 'active' : ''}`}
              onClick={() => setFilter(filter() === 'in' ? 'all' : 'in')}
            >
              {hi() ? 'उपलब्ध' : 'In Stock'} ({counts().in})
            </button>
            <button
              type="button"
              class={`pt-pill pt-pill-low ${filter() === 'low' ? 'active' : ''}`}
              onClick={() => setFilter(filter() === 'low' ? 'all' : 'low')}
            >
              {hi() ? 'कम' : 'Low'} ({counts().low})
            </button>
            <button
              type="button"
              class={`pt-pill pt-pill-out ${filter() === 'out' ? 'active' : ''}`}
              onClick={() => setFilter(filter() === 'out' ? 'all' : 'out')}
            >
              {hi() ? 'समाप्त' : 'Out'} ({counts().out})
            </button>
          </div>
        </header>

        <section class="pt-list-section pt-stock-page">
          <div class="pt-list-head">
            <span class="pt-count-meta">
              {hi()
                ? `${visible().length} / ${counts().all} परिणाम`
                : `${visible().length} of ${counts().all} items`}
            </span>
            <Show when={filter() !== 'all' || props.search.trim()}>
              <button
                type="button"
                class="pt-reset"
                onClick={() => {
                  setFilter('all');
                  props.onSearch('');
                }}
              >
                {hi() ? 'फ़िल्टर रीसेट करें' : 'Reset'}
              </button>
            </Show>
          </div>

          <Show
            when={props.stock.length > 0}
            fallback={
              <div class="pt-empty">
                <EmptyShelfArt />
                <p>{props.labels.emptyCatalog}</p>
              </div>
            }
          >
            <Show
              when={visible().length > 0}
              fallback={<div class="pt-empty"><p>{props.labels.noResults}</p></div>}
            >
              <div class="pt-timeline">
                <For each={visible()}>{(item) => renderItem(item)}</For>
              </div>
            </Show>
          </Show>
        </section>
      </Show>

      <Show when={view() === 'license'}>
        <header class="pt-subhead">
          <div class="pt-bar-row">
            <button type="button" class="pt-nav-btn" onClick={() => nav('home')}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              <span>{hi() ? 'होम' : 'Home'}</span>
            </button>
            <h2 class="pt-bar-title">{hi() ? 'लाइसेंस और अनुपालन' : 'License & Compliance'}</h2>
            <button type="button" class="pt-nav-btn" onClick={() => nav('stock')}>
              {hi() ? 'स्टॉक' : 'Stock'}
            </button>
          </div>
          <div class="pt-subhead-id">
            <span class="pt-pulse-tag">
              <span class="pt-dot" aria-hidden="true" />
              {hi() ? 'UPFSDA अनुपालन विवरण' : 'UPFSDA Compliance Record'}
            </span>
            <p class="pt-sub">{name()} — {props.labels.pharmacySuffix(props.info.pharmacy_type)}</p>
          </div>
        </header>

        <div class="pt-comp-timeline">
          <section class="pt-comp-card">
            <span class="pt-comp-kicker">{hi() ? 'औषधि लाइसेंस' : 'Drug License'}</span>
            <dl class="pt-dl">
              <div class="pt-dl-row">
                <dt>{props.labels.drugLicense}</dt>
                <dd>{comp().licNo}</dd>
              </div>
              <div class="pt-dl-row">
                <dt>{hi() ? 'फ़ॉर्म प्रकार' : 'Form Type'}</dt>
                <dd>{comp().licForm || '—'}</dd>
              </div>
              <div class="pt-dl-row">
                <dt>{props.labels.licensee}</dt>
                <dd>{comp().licensee || '—'}</dd>
              </div>
              <div class="pt-dl-row">
                <dt>{props.labels.licenseValidUpto}</dt>
                <dd>{comp().licValid || '—'}</dd>
              </div>
              <div class="pt-dl-row">
                <dt>{props.labels.openingHours}</dt>
                <dd>{comp().hours || '—'}</dd>
              </div>
            </dl>
          </section>

          <section class="pt-comp-card">
            <span class="pt-comp-kicker">{props.labels.pharmacist}</span>
            <div class="pt-pharm-profile">
              <Show when={comp().pharmPhoto}>
                <img
                  class={`pt-pharm-photo ${props.perms.blurPhoto ? 'blurred' : ''}`}
                  src={comp().pharmPhoto}
                  alt={comp().pharmacist || props.labels.pharmacist}
                />
              </Show>
              <dl class="pt-dl pt-dl-grow">
                <div class="pt-dl-row">
                  <dt>{props.labels.pharmacist}</dt>
                  <dd>{comp().pharmacist || '—'}</dd>
                </div>
                <div class="pt-dl-row">
                  <dt>{hi() ? 'UPPC पंजीकरण संख्या' : 'UPPC Reg No'}</dt>
                  <dd>{comp().pharmReg || '—'}</dd>
                </div>
                <div class="pt-dl-row">
                  <dt>{hi() ? 'वैधता तिथि' : 'Pharmacist Valid Upto'}</dt>
                  <dd>{comp().pharmValid || '—'}</dd>
                </div>
              </dl>
            </div>
          </section>

          <section class="pt-comp-card">
            <span class="pt-comp-kicker">{hi() ? 'पता और स्थान' : 'Address & Location'}</span>
            <dl class="pt-dl">
              <div class="pt-dl-row">
                <dt>{hi() ? 'पूरा पता' : 'Full Address'}</dt>
                <dd>{comp().address || '—'}</dd>
              </div>
              <div class="pt-dl-row">
                <dt>{props.labels.updated}</dt>
                <dd>{comp().updated || '—'}</dd>
              </div>
            </dl>

            <Show when={props.mapEmbedUrl}>
              <div class="pt-map-frame">
                <iframe
                  src={props.mapEmbedUrl}
                  title={comp().address || name()}
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                />
              </div>
            </Show>

            <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
              <a class="pt-cta-btn pt-map-cta" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>{props.labels.getDirections}</span>
              </a>
            </Show>
          </section>
        </div>
      </Show>
    </div>
  );
}
