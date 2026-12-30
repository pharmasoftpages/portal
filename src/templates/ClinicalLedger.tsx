import '../styles/templates/clinical-ledger.css';
import { createEffect, createMemo, createSignal, For, onCleanup, Show } from 'solid-js';
import { EmptyShelfArt } from '../StorefrontArt';
import { titleCaseText } from '../templates';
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

export function ClinicalLedger(props: StorefrontTemplateProps) {
  const [filter, setFilter] = createSignal<StockStatusFilter>('all');
  let stickyBarRef: HTMLDivElement | undefined;
  let ledgerFullRef: HTMLElement | undefined;

  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);

  const hi = () => props.lang === 'hi';
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const phone = () => props.info.store_phone.trim();
  const isHospital = () => props.info.pharmacy_type === 'Hospital';

  const compliance = createMemo(() => getComplianceFields(props));
  const counts = createMemo(() => countStockStatuses(props.stock));
  const previewStock = createMemo(() => getHomeStockSlice(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, filter()));

  createEffect(() => {
    if (view() !== 'stock') return;
    const bar = stickyBarRef;
    const container = ledgerFullRef;
    if (!bar || !container) return;

    const updateOffset = () => {
      container.style.setProperty('--cl-sticky-h', `${Math.ceil(bar.getBoundingClientRect().height)}px`);
    };

    updateOffset();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateOffset);
    ro.observe(bar);
    onCleanup(() => ro.disconnect());
  });

  const renderStockRows = (items: typeof props.stock, stickyHeader = false) => (
    <>
      {/* Mobile Card Stack (< 720px) */}
      <div class="cl-mobile-list">
        <For each={items}>
          {(item) => {
            const tone = () => classifyStockStatus(item.stock_status);
            return (
              <article class="cl-row-card">
                <div class="cl-row-head">
                  <div>
                    <strong>{item.brand_name || '—'}</strong>
                    <span>{item.generic_name || '—'}</span>
                  </div>
                  <span class={`cl-badge cl-badge-${tone()}`}>{item.stock_status || 'In Stock'}</span>
                </div>
                <div class="cl-row-meta">
                  <Show when={item.manufacturer_name}>
                    <small>{item.manufacturer_name}</small>
                  </Show>
                  <div class="cl-price-pair">
                    <Show when={isHospital() && item.ptr > 0}>
                      <span class="cl-ptr">PTR {formatRupee(item.ptr)}</span>
                    </Show>
                    <span class="cl-ptc">PTC {formatRupee(item.ptc)}</span>
                  </div>
                </div>
              </article>
            );
          }}
        </For>
      </div>

      {/* Desktop High-Contrast Audit Table (>= 720px) */}
      <div class={`cl-table-wrap ${stickyHeader ? 'cl-table-wrap-sticky' : ''}`}>
        <table class="cl-table">
          <thead>
            <tr>
              <th>{props.labels.colMedicine}</th>
              <th>{hi() ? 'निर्माता' : 'Manufacturer'}</th>
              <Show when={isHospital()}>
                <th class="num">{props.labels.colPtr}</th>
              </Show>
              <th class="num">{props.labels.colPrice}</th>
              <th>{props.labels.colAvailability}</th>
            </tr>
          </thead>
          <tbody>
            <For each={items}>
              {(item) => {
                const tone = () => classifyStockStatus(item.stock_status);
                return (
                  <tr>
                    <td>
                      <strong>{item.brand_name || '—'}</strong>
                      <span class="cl-salt">{item.generic_name || '—'}</span>
                    </td>
                    <td>{item.manufacturer_name || '—'}</td>
                    <Show when={isHospital()}>
                      <td class="num cl-mono">{item.ptr > 0 ? formatRupee(item.ptr) : '—'}</td>
                    </Show>
                    <td class="num cl-mono cl-bold">{formatRupee(item.ptc)}</td>
                    <td>
                      <span class={`cl-badge cl-badge-${tone()}`}>{item.stock_status || 'In Stock'}</span>
                    </td>
                  </tr>
                );
              }}
            </For>
          </tbody>
        </table>
      </div>
    </>
  );

  return (
    <div class={`cl-shell cl-view-${view()}`}>
      {/* Route Navigation Bar */}
      <Show when={view() !== 'stock'}>
        <nav class="cl-nav" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Storefront navigation'}>
          <button
            type="button"
            class={`cl-nav-btn ${view() === 'home' ? 'active' : ''}`}
            aria-current={view() === 'home' ? 'page' : undefined}
            onClick={() => nav('home')}
          >
            <Show when={view() !== 'home'}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </Show>
            <span>{hi() ? 'होम' : 'Home'}</span>
          </button>
          <button
            type="button"
            class="cl-nav-btn"
            onClick={() => nav('stock')}
          >
            <span>{hi() ? `स्टॉक (${counts().all})` : `Stock (${counts().all})`}</span>
          </button>
          <button
            type="button"
            class={`cl-nav-btn ${view() === 'license' ? 'active' : ''}`}
            aria-current={view() === 'license' ? 'page' : undefined}
            onClick={() => nav('license')}
          >
            <span>{hi() ? 'लाइसेंस' : 'License'}</span>
          </button>
        </nav>
      </Show>

      {/* ==================== HOME VIEW ==================== */}
      <Show when={view() === 'home'}>
        <header class="cl-header">
          <div class="cl-header-main">
            <div class="cl-badges">
              <span class="pill pill-unverified">{props.labels.unverified}</span>
              <span class="cl-type">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
            </div>
            <h2>{name()}</h2>
            <Show when={compliance().address}>
              <p class="cl-addr">{compliance().address}</p>
            </Show>
            <Show when={!props.perms.maskSensitiveFields && (phone() || compliance().mapsUrl)}>
              <div class="cl-actions">
                <Show when={phone()}>
                  <a class="cl-btn cl-btn-primary" href={`tel:${phone().replace(/\s+/g, '')}`}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                    <span>{phone()}</span>
                  </a>
                </Show>
                <Show when={compliance().mapsUrl}>
                  <a class="cl-btn cl-btn-outline" href={compliance().mapsUrl} target="_blank" rel="noopener noreferrer">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    <span>{props.labels.getDirections}</span>
                  </a>
                </Show>
              </div>
            </Show>
          </div>

          <div class="cl-pharm-box">
            <Show
              when={compliance().pharmPhoto}
              fallback={
                <div class="cl-avatar-fallback" aria-hidden="true">
                  {(compliance().pharmacist || 'P').charAt(0).toUpperCase()}
                </div>
              }
            >
              <img
                class={props.perms.blurPhoto ? 'blurred' : ''}
                src={compliance().pharmPhoto}
                alt={compliance().pharmacist || props.labels.pharmacist}
              />
            </Show>
            <div>
              <span class="cl-micro">{props.labels.pharmacist}</span>
              <strong>{compliance().pharmacist || '—'}</strong>
              <small>{compliance().pharmReg || '—'}</small>
            </div>
          </div>
        </header>

        {/* Concise Overview Audit Strip */}
        <section class="cl-audit-strip" aria-label={hi() ? 'संक्षिप्त विवरण' : 'Regulatory overview'}>
          <div class="cl-audit-cell">
            <span>{props.labels.drugLicense}</span>
            <strong>
              {compliance().licNo}
              <Show when={compliance().licForm}>
                <em> ({compliance().licForm})</em>
              </Show>
            </strong>
          </div>
          <div class="cl-audit-cell">
            <span>{props.labels.licensee}</span>
            <strong>{compliance().licensee || '—'}</strong>
          </div>
          <div class="cl-audit-cell">
            <span>{props.labels.openingHours}</span>
            <strong>{compliance().hours || '—'}</strong>
          </div>
          <div class="cl-audit-cell">
            <span>{props.labels.updated}</span>
            <strong>{compliance().updated || '—'}</strong>
          </div>
        </section>

        <div class="cl-overview-footer">
          <button type="button" class="cl-link-btn" onClick={() => nav('license')}>
            <span>{hi() ? 'पूर्ण लाइसेंस और अनुपालन विवरण देखें' : 'View full license & compliance details'}</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>

        {/* Short Stock Preview (5 items max, non-sticky, natural flow) */}
        <section class="cl-ledger cl-ledger-preview">
          <div class="cl-preview-head">
            <div class="cl-toolbar-title">
              <h3>{props.labels.stockTitle}</h3>
              <span>{previewStock().length} / {counts().all}</span>
            </div>
          </div>

          <Show
            when={props.stock.length > 0}
            fallback={
              <div class="cl-empty">
                <EmptyShelfArt />
                <p>{props.labels.emptyCatalog}</p>
              </div>
            }
          >
            {renderStockRows(previewStock(), false)}
            <div class="cl-preview-cta">
              <button type="button" class="cl-btn cl-btn-primary cl-view-all-btn" onClick={() => nav('stock')}>
                <span>
                  {hi()
                    ? `पूरा स्टॉक देखें (${counts().all})`
                    : `View all stock (${counts().all})`}
                </span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>
          </Show>
        </section>
      </Show>

      {/* ==================== STOCK VIEW ==================== */}
      <Show when={view() === 'stock'}>
        <section class="cl-ledger cl-ledger-full" ref={ledgerFullRef}>
          <div class="cl-stock-sticky" ref={stickyBarRef}>
            <div class="cl-stock-top">
              <div class="cl-stock-nav">
                <button type="button" class="cl-nav-btn" onClick={() => nav('home')}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                  <span>{hi() ? 'होम' : 'Home'}</span>
                </button>
                <button type="button" class="cl-nav-btn" onClick={() => nav('license')}>
                  <span>{hi() ? 'लाइसेंस' : 'License'}</span>
                </button>
              </div>
              <div class="cl-toolbar-title">
                <h3>{props.labels.stockTitle}</h3>
                <span>{visible().length} / {counts().all}</span>
              </div>
            </div>

            <div class="cl-stock-controls">
              <div class="cl-search-wrap">
                <svg class="cl-search-ico" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="search"
                  class="cl-search-input"
                  placeholder={props.labels.searchPlaceholder}
                  value={props.search}
                  onInput={(e) => props.onSearch(e.currentTarget.value)}
                  aria-label={props.labels.searchPlaceholder}
                />
              </div>

              <div class="cl-tabs" role="tablist" aria-label={hi() ? 'उपलब्धता फ़िल्टर' : 'Availability filter'}>
                <button type="button" role="tab" aria-selected={filter() === 'all'} class={`cl-tab ${filter() === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
                  {hi() ? 'सभी' : 'All'} ({counts().all})
                </button>
                <button type="button" role="tab" aria-selected={filter() === 'in'} class={`cl-tab ${filter() === 'in' ? 'active' : ''}`} onClick={() => setFilter('in')}>
                  {hi() ? 'उपलब्ध' : 'In Stock'} ({counts().in})
                </button>
                <button type="button" role="tab" aria-selected={filter() === 'low'} class={`cl-tab ${filter() === 'low' ? 'active' : ''}`} onClick={() => setFilter('low')}>
                  {hi() ? 'कम' : 'Low'} ({counts().low})
                </button>
                <button type="button" role="tab" aria-selected={filter() === 'out'} class={`cl-tab ${filter() === 'out' ? 'active' : ''}`} onClick={() => setFilter('out')}>
                  {hi() ? 'समाप्त' : 'Out'} ({counts().out})
                </button>
              </div>
            </div>
          </div>

          <Show
            when={props.stock.length > 0}
            fallback={
              <div class="cl-empty">
                <EmptyShelfArt />
                <p>{props.labels.emptyCatalog}</p>
              </div>
            }
          >
            <Show
              when={visible().length > 0}
              fallback={<div class="cl-empty"><p>{props.labels.noResults}</p></div>}
            >
              {renderStockRows(visible(), true)}
            </Show>
          </Show>
        </section>
      </Show>

      {/* ==================== LICENSE VIEW ==================== */}
      <Show when={view() === 'license'}>
        <header class="cl-license-header">
          <div class="cl-badges">
            <span class="pill pill-unverified">{props.labels.unverified}</span>
            <span class="cl-type">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
          </div>
          <h2>{hi() ? 'लाइसेंस और यूपीएफएसडीए अनुपालन' : 'License & UPFSDA Compliance'}</h2>
          <p class="cl-addr">{name()}</p>
        </header>

        <section class="cl-license-pharm" aria-label={props.labels.pharmacist}>
          <Show
            when={compliance().pharmPhoto}
            fallback={
              <div class="cl-avatar-fallback cl-avatar-lg" aria-hidden="true">
                {(compliance().pharmacist || 'P').charAt(0).toUpperCase()}
              </div>
            }
          >
            <img
              class={`cl-pharm-photo-lg ${props.perms.blurPhoto ? 'blurred' : ''}`}
              src={compliance().pharmPhoto}
              alt={compliance().pharmacist || props.labels.pharmacist}
            />
          </Show>
          <div class="cl-license-pharm-info">
            <span class="cl-micro">{props.labels.pharmacist}</span>
            <strong>{compliance().pharmacist || '—'}</strong>
            <small>{hi() ? 'यूपीपीसी पंजीकरण संख्या' : 'UPPC Reg No'}: {compliance().pharmReg || '—'}</small>
            <Show when={compliance().pharmValid}>
              <small>{hi() ? 'फ़ार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}: {compliance().pharmValid}</small>
            </Show>
          </div>
        </section>

        <section class="cl-ledger" aria-label={hi() ? 'अनुपालन विवरण तालिका' : 'Compliance details table'}>
          <div class="cl-toolbar-title">
            <h3>{hi() ? 'नियामक रिकॉर्ड' : 'Regulatory Record'}</h3>
            <Show when={compliance().updated}>
              <span>{props.labels.updated}: {compliance().updated}</span>
            </Show>
          </div>
          <div class="cl-comp-table-wrap">
            <table class="cl-comp-table">
              <tbody>
                <tr>
                  <th scope="row">{props.labels.drugLicense}</th>
                  <td>{compliance().licNo}</td>
                </tr>
                <tr>
                  <th scope="row">{hi() ? 'फ़ॉर्म प्रकार' : 'Form Type'}</th>
                  <td>{compliance().licForm || '—'}</td>
                </tr>
                <tr>
                  <th scope="row">{props.labels.licensee}</th>
                  <td>{compliance().licensee || '—'}</td>
                </tr>
                <tr>
                  <th scope="row">{props.labels.licenseValidUpto}</th>
                  <td>{compliance().licValid || '—'}</td>
                </tr>
                <tr>
                  <th scope="row">{props.labels.openingHours}</th>
                  <td>{compliance().hours || '—'}</td>
                </tr>
                <tr>
                  <th scope="row">{props.labels.pharmacist}</th>
                  <td>{compliance().pharmacist || '—'}</td>
                </tr>
                <tr>
                  <th scope="row">{hi() ? 'यूपीपीसी पंजीकरण संख्या' : 'UPPC Reg No'}</th>
                  <td>{compliance().pharmReg || '—'}</td>
                </tr>
                <tr>
                  <th scope="row">{hi() ? 'फ़ार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</th>
                  <td>{compliance().pharmValid || '—'}</td>
                </tr>
                <tr>
                  <th scope="row">{hi() ? 'पूरा पता' : 'Full Address'}</th>
                  <td>{compliance().address || '—'}</td>
                </tr>
                <tr>
                  <th scope="row">{props.labels.updated}</th>
                  <td>{compliance().updated || '—'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <Show when={props.mapEmbedUrl || compliance().mapsUrl}>
          <section class="cl-license-map" aria-label={hi() ? 'दुकान का स्थान' : 'Store location'}>
            <Show when={props.mapEmbedUrl}>
              <div class="cl-map-wrap cl-map-wrap-lg">
                <iframe
                  src={props.mapEmbedUrl}
                  title={name()}
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                />
              </div>
            </Show>
            <Show when={compliance().mapsUrl}>
              <div class="cl-license-actions">
                <a class="cl-btn cl-btn-primary" href={compliance().mapsUrl} target="_blank" rel="noopener noreferrer">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span>{props.labels.getDirections}</span>
                </a>
                <button type="button" class="cl-btn cl-btn-outline" onClick={() => nav('stock')}>
                  <span>{hi() ? `स्टॉक देखें (${counts().all})` : `Browse stock (${counts().all})`}</span>
                </button>
              </div>
            </Show>
          </section>
        </Show>
      </Show>
    </div>
  );
}
