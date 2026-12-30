import '../styles/templates/sidebar-index.css';
import { createMemo, For, Show } from 'solid-js';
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
  type StorefrontTemplateProps,
  type StorefrontViewMode,
} from './shared';

export function SidebarIndex(props: StorefrontTemplateProps) {
  const hi = () => props.lang === 'hi';
  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);

  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const pharmacist = () => titleCaseText(props.info.pharmacist_name);
  const address = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };
  const phone = () => props.info.store_phone.trim();
  const mapsUrl = () => buildGoogleMapsUrl(props.info);
  const isHospital = () => props.info.pharmacy_type === 'Hospital';
  const comp = createMemo(() => getComplianceFields(props));
  const counts = createMemo(() => countStockStatuses(props.stock));

  const previewStock = createMemo(() => getHomeStockSlice(props.stock));

  const visible = createMemo(() => {
    const list = filterStockItems(props.stock, props.search, 'all');
    return [...list].sort((a, b) => a.brand_name.localeCompare(b.brand_name));
  });

  const letters = createMemo(() => {
    const set = new Set<string>();
    for (const item of visible()) {
      const ch = (item.brand_name || '').trim().charAt(0).toUpperCase();
      if (ch && /[A-Z0-9]/.test(ch)) set.add(ch);
    }
    return Array.from(set).sort();
  });

  const firstIndexByLetter = createMemo(() => {
    const map = new Map<string, number>();
    visible().forEach((item, idx) => {
      const ch = (item.brand_name || '').trim().charAt(0).toUpperCase();
      if (ch && !map.has(ch)) map.set(ch, idx);
    });
    return map;
  });

  const jumpToLetter = (ch: string) => {
    const idx = firstIndexByLetter().get(ch);
    if (idx !== undefined) {
      document.getElementById(`si-item-${idx}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const renderStockCard = (
    item: StorefrontTemplateProps['stock'][number],
    id?: string,
  ) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <article id={id} class="si-card">
        <div class="si-card-left">
          <strong>{item.brand_name || '—'}</strong>
          <span>{item.generic_name || '—'}</span>
          <Show when={item.manufacturer_name}>
            <small>{item.manufacturer_name}</small>
          </Show>
        </div>
        <div class="si-card-right">
          <div class="si-price-pills">
            <Show when={isHospital() && item.ptr > 0}>
              <span class="si-ptr-pill">PTR {formatRupee(item.ptr)}</span>
            </Show>
            <span class="si-ptc-pill">{formatRupee(item.ptc)}</span>
          </div>
          <span class={`si-status si-status-${tone()}`}>{item.stock_status || 'In Stock'}</span>
        </div>
      </article>
    );
  };

  return (
    <div class={`si-shell ${view() === 'stock' ? 'si-shell-stock' : ''}`}>
      {/* Dedicated HOME View */}
      <Show when={view() === 'home'}>
        <nav class="si-topbar" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Storefront navigation'}>
          <button
            type="button"
            class="si-nav-btn is-active"
            aria-current="page"
            onClick={() => nav('home')}
          >
            {hi() ? 'होम' : 'Home'}
          </button>
          <button
            type="button"
            class="si-nav-btn"
            onClick={() => nav('stock')}
          >
            {hi() ? 'स्टॉक' : 'Stock'}
            <span class="si-nav-count">{props.stock.length}</span>
          </button>
          <button
            type="button"
            class="si-nav-btn"
            onClick={() => nav('license')}
          >
            {hi() ? 'लाइसेंस' : 'License'}
          </button>
        </nav>

        <header class="si-hero">
          <div class="si-hero-copy">
            <div class="si-hero-top">
              <span class="pill pill-unverified">{props.labels.unverified}</span>
              <span class="si-type">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
            </div>
            <h2>{name()}</h2>
            <Show when={address()}>
              <p class="si-addr">{address()}</p>
            </Show>
            <div class="si-actions">
              <Show when={!props.perms.maskSensitiveFields && phone()}>
                <a class="si-btn si-btn-light" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a>
              </Show>
              <Show when={!props.perms.maskSensitiveFields && mapsUrl()}>
                <a class="si-btn si-btn-ghost" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a>
              </Show>
              <button type="button" class="si-btn si-btn-ghost" onClick={() => nav('license')}>
                {hi() ? 'लाइसेंस विवरण' : 'License Details'}
              </button>
            </div>
          </div>

          <div class="si-hero-meta">
            <div>
              <span>{props.labels.drugLicense}</span>
              <strong>
                {comp().licNo}
                <Show when={comp().licForm}> ({comp().licForm})</Show>
              </strong>
            </div>
            <div class="tpl-pharm-row">
              <Show when={comp().pharmPhoto}>
                <img
                  class={`tpl-pharm-thumb ${props.perms.blurPhoto ? 'blurred' : ''}`}
                  src={comp().pharmPhoto}
                  alt={pharmacist() || props.labels.pharmacist}
                />
              </Show>
              <div class="tpl-pharm-copy">
                <span>{props.labels.pharmacist}</span>
                <strong>{pharmacist() || '—'}</strong>
              </div>
            </div>
            <Show when={comp().hours}>
              <div>
                <span>{props.labels.openingHours}</span>
                <strong>{comp().hours}</strong>
              </div>
            </Show>
            <Show when={comp().updated}>
              <div>
                <span>{props.labels.updated}</span>
                <strong>{comp().updated}</strong>
              </div>
            </Show>
          </div>
        </header>

        <section class="si-metrics" aria-label={hi() ? 'स्टॉक सारांश' : 'Stock overview'}>
          <div class="si-metric-card">
            <span>{hi() ? 'कुल दवाएं' : 'Total Listed'}</span>
            <strong>{counts().all}</strong>
          </div>
          <div class="si-metric-card si-metric-in">
            <span>{hi() ? 'उपलब्ध' : 'In Stock'}</span>
            <strong>{counts().in}</strong>
          </div>
          <div class="si-metric-card si-metric-low">
            <span>{hi() ? 'कम स्टॉक' : 'Low Stock'}</span>
            <strong>{counts().low}</strong>
          </div>
          <div class="si-metric-card si-metric-out">
            <span>{hi() ? 'समाप्त' : 'Out of Stock'}</span>
            <strong>{counts().out}</strong>
          </div>
        </section>

        <section class="si-body">
          <div class="si-section-head">
            <div class="si-section-title">
              <h3>{props.labels.stockTitle}</h3>
              <span class="si-count-pill">{props.stock.length}</span>
            </div>
            <Show when={props.stock.length > 0}>
              <button type="button" class="si-link-btn" onClick={() => nav('stock')}>
                {hi() ? 'सभी देखें' : 'View all'}
              </button>
            </Show>
          </div>

          <Show
            when={previewStock().length > 0}
            fallback={
              <div class="si-empty">
                <EmptyShelfArt />
                <p>{props.labels.emptyCatalog}</p>
              </div>
            }
          >
            <div class="si-list">
              <For each={previewStock()}>
                {(item) => renderStockCard(item)}
              </For>
            </div>
            <button type="button" class="si-cta-btn" onClick={() => nav('stock')}>
              {hi()
                ? `पूरा स्टॉक देखें (${props.stock.length})`
                : `View all stock (${props.stock.length})`}
            </button>
          </Show>
        </section>

        <section class="si-compliance-strip">
          <div class="si-compliance-strip-copy">
            <strong>{hi() ? 'UPFSDA लाइसेंस एवं फार्मासिस्ट रिकॉर्ड' : 'UPFSDA License & Pharmacist Record'}</strong>
            <span>
              {hi()
                ? 'लाइसेंस संख्या, वैधता, फार्मासिस्ट पंजीकरण, पता एवं नक्शा देखें।'
                : 'Inspect drug license number, validity, pharmacist registration, address, and map.'}
            </span>
          </div>
          <button type="button" class="si-btn si-btn-primary" onClick={() => nav('license')}>
            {hi() ? 'लाइसेंस देखें' : 'View License'}
          </button>
        </section>
      </Show>

      {/* Dedicated STOCK View */}
      <Show when={view() === 'stock'}>
        <header class="si-sticky-bar">
          <div class="si-sticky-row">
            <button type="button" class="si-nav-btn" onClick={() => nav('home')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              <span>{hi() ? 'होम' : 'Home'}</span>
            </button>
            <div class="si-sticky-title">
              <strong>{props.labels.stockTitle}</strong>
              <span class="si-count-pill">{visible().length}</span>
            </div>
            <button type="button" class="si-nav-btn" onClick={() => nav('license')}>
              {hi() ? 'लाइसेंस' : 'License'}
            </button>
          </div>

          <div class="si-search-wrap">
            <svg class="si-search-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              class="si-search-input"
              placeholder={props.labels.searchPlaceholder}
              value={props.search}
              onInput={(e) => props.onSearch(e.currentTarget.value)}
              aria-label={props.labels.searchPlaceholder}
            />
          </div>
        </header>

        <section class="si-body">
          <Show
            when={props.stock.length > 0}
            fallback={
              <div class="si-empty">
                <EmptyShelfArt />
                <p>{props.labels.emptyCatalog}</p>
              </div>
            }
          >
            <Show
              when={visible().length > 0}
              fallback={<div class="si-empty"><p>{props.labels.noResults}</p></div>}
            >
              <div class="si-index-layout">
                <div class="si-list">
                  <For each={visible()}>
                    {(item, idx) => renderStockCard(item, `si-item-${idx()}`)}
                  </For>
                </div>

                <Show when={letters().length > 1}>
                  <nav class="si-az-rail" aria-label={hi() ? 'वर्णमाला अनुक्रमणिका' : 'Alphabetical index'}>
                    <For each={letters()}>
                      {(ch) => (
                        <button type="button" onClick={() => jumpToLetter(ch)}>{ch}</button>
                      )}
                    </For>
                  </nav>
                </Show>
              </div>
            </Show>
          </Show>
        </section>
      </Show>

      {/* Dedicated LICENSE / UPFSDA Compliance View */}
      <Show when={view() === 'license'}>
        <nav class="si-topbar" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Storefront navigation'}>
          <button type="button" class="si-nav-btn" onClick={() => nav('home')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            <span>{hi() ? 'होम' : 'Home'}</span>
          </button>
          <button type="button" class="si-nav-btn" onClick={() => nav('stock')}>
            {hi() ? 'स्टॉक' : 'Stock'}
            <span class="si-nav-count">{props.stock.length}</span>
          </button>
          <button
            type="button"
            class="si-nav-btn is-active"
            aria-current="page"
            onClick={() => nav('license')}
          >
            {hi() ? 'लाइसेंस' : 'License'}
          </button>
        </nav>

        <header class="si-license-hero">
          <div class="si-hero-top">
            <span class="pill pill-unverified">{props.labels.unverified}</span>
            <span class="si-type">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
          </div>
          <h2>{hi() ? 'UPFSDA लाइसेंस एवं अनुपालन' : 'UPFSDA License & Compliance'}</h2>
          <p class="si-addr">{name()}</p>
        </header>

        <section class="si-compliance-grid" aria-label={hi() ? 'अनुपालन विवरण' : 'Compliance details'}>
          <div class="si-detail-card">
            <span>{props.labels.drugLicense}</span>
            <strong>{comp().licNo}</strong>
          </div>
          <div class="si-detail-card">
            <span>{hi() ? 'फॉर्म प्रकार' : 'Form Type'}</span>
            <strong>{comp().licForm || '—'}</strong>
          </div>
          <div class="si-detail-card">
            <span>{props.labels.licensee}</span>
            <strong>{comp().licensee || '—'}</strong>
          </div>
          <div class="si-detail-card">
            <span>{props.labels.licenseValidUpto}</span>
            <strong>{comp().licValid || '—'}</strong>
          </div>
          <div class="si-detail-card">
            <span>{props.labels.openingHours}</span>
            <strong>{comp().hours || '—'}</strong>
          </div>
          <div class="si-detail-card">
            <span>{props.labels.updated}</span>
            <strong>{comp().updated || '—'}</strong>
          </div>
        </section>

        <section class="si-pharmacist-card" aria-label={props.labels.pharmacist}>
          <div class="si-pharm-head">
            <Show when={comp().pharmPhoto}>
              <img
                class={`tpl-pharm-thumb si-pharm-photo ${props.perms.blurPhoto ? 'blurred' : ''}`}
                src={comp().pharmPhoto}
                alt={comp().pharmacist || props.labels.pharmacist}
              />
            </Show>
            <div class="si-pharm-meta">
              <span class="si-field-label">{props.labels.pharmacist}</span>
              <strong>{comp().pharmacist || '—'}</strong>
            </div>
          </div>
          <div class="si-pharm-details">
            <div class="si-detail-card">
              <span>{hi() ? 'UPPC पंजीकरण संख्या' : 'UPPC Reg No'}</span>
              <strong>{comp().pharmReg || '—'}</strong>
            </div>
            <div class="si-detail-card">
              <span>{hi() ? 'फार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</span>
              <strong>{comp().pharmValid || '—'}</strong>
            </div>
          </div>
        </section>

        <section class="si-detail-card si-address-card" aria-label={hi() ? 'पूरा पता' : 'Full Address'}>
          <span>{hi() ? 'पूरा पता' : 'Full Address'}</span>
          <strong>{comp().address || '—'}</strong>
          <div class="si-address-actions">
            <Show when={!props.perms.maskSensitiveFields && phone()}>
              <a class="si-btn si-btn-soft" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a>
            </Show>
            <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
              <a class="si-btn si-btn-primary" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                {props.labels.getDirections}
              </a>
            </Show>
          </div>
        </section>

        <Show when={props.mapEmbedUrl}>
          <section class="si-body" aria-label={props.labels.getDirections}>
            <div class="tpl-map-frame">
              <iframe
                src={props.mapEmbedUrl}
                title={comp().address || name()}
                loading="lazy"
                referrerpolicy="no-referrer-when-downgrade"
              />
              <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                <a class="tpl-map-link" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                  {props.labels.getDirections}
                </a>
              </Show>
            </div>
          </section>
        </Show>
      </Show>
    </div>
  );
}
