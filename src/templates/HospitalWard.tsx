import '../styles/templates/hospital-ward.css';
import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress, type StockItem } from '../types';
import {
  classifyStockStatus,
  filterStockItems,
  formatRupee,
  getComplianceFields,
  getHomeStockSlice,
  type StorefrontTemplateProps,
  type StorefrontViewMode,
} from './shared';

export function HospitalWard(props: StorefrontTemplateProps) {
  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const address = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };
  const phone = () => props.info.store_phone.trim();
  const mapsUrl = () => buildGoogleMapsUrl(props.info);
  const hi = () => props.lang === 'hi';
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));
  const homePreview = createMemo(() => getHomeStockSlice(props.stock));
  const comp = createMemo(() => getComplianceFields(props));

  const renderStockCard = (item: StockItem) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <article class="hw-card">
        <div class="hw-card-top">
          <div class="hw-card-title">
            <strong>{item.brand_name || '—'}</strong>
            <span>{item.generic_name || '—'}</span>
          </div>
          <em class={`hw-badge hw-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
        </div>
        <div class="hw-compare">
          <div><small>{props.labels.colPtr}</small><strong>{item.ptr > 0 ? formatRupee(item.ptr) : '—'}</strong></div>
          <div><small>{props.labels.colPrice}</small><strong>{formatRupee(item.ptc)}</strong></div>
          <div><small>{hi() ? 'निर्माता' : 'Maker'}</small><strong>{item.manufacturer_name || '—'}</strong></div>
        </div>
      </article>
    );
  };

  return (
    <div class={`hw-shell hw-shell-${view()}`}>
      <Show when={view() === 'home'}>
        <header class="hw-head">
          <div class="hw-head-band">
            <span>{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
            <span>{props.labels.unverified}</span>
          </div>
          <div class="hw-head-body">
            <div class="hw-title-row">
              <h2>{name()}</h2>
              <Show when={address()}><p>{address()}</p></Show>
            </div>

            <nav class="hw-nav" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Store navigation'}>
              <button
                type="button"
                class="hw-nav-btn is-active"
                aria-current="page"
                onClick={() => nav('home')}
              >
                {hi() ? 'होम' : 'Home'}
              </button>
              <button
                type="button"
                class="hw-nav-btn"
                onClick={() => nav('stock')}
              >
                {hi() ? 'स्टॉक' : 'Stock'} ({props.stock.length})
              </button>
              <button
                type="button"
                class="hw-nav-btn"
                onClick={() => nav('license')}
              >
                {hi() ? 'लाइसेंस' : 'License'}
              </button>
            </nav>

            <div class="hw-badge-grid">
              <div>
                <small>{props.labels.drugLicense}</small>
                <strong>
                  {comp().licNo}
                  <Show when={comp().licForm}> ({comp().licForm})</Show>
                </strong>
              </div>
              <div>
                <small>{props.labels.pharmacist}</small>
                <strong>{comp().pharmacist || '—'}</strong>
              </div>
              <div>
                <small>{props.labels.openingHours}</small>
                <strong>{comp().hours || '—'}</strong>
              </div>
              <div>
                <small>{props.labels.updated}</small>
                <strong>{comp().updated || '—'}</strong>
              </div>
            </div>

            <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
              <div class="hw-actions">
                <Show when={phone()}>
                  <a class="hw-btn hw-btn-main" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a>
                </Show>
                <Show when={mapsUrl()}>
                  <a class="hw-btn" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a>
                </Show>
              </div>
            </Show>
          </div>
        </header>

        <section class="hw-preview" aria-label={props.labels.stockTitle}>
          <div class="hw-section-head">
            <h3>{props.labels.stockTitle}</h3>
            <span class="hw-count-pill">{homePreview().length} / {props.stock.length}</span>
          </div>

          <section class="hw-cards">
            <Show
              when={homePreview().length > 0}
              fallback={<p class="hw-empty">{props.labels.emptyCatalog}</p>}
            >
              <For each={homePreview()}>{(item) => renderStockCard(item)}</For>
            </Show>
          </section>

          <div class="hw-preview-cta">
            <button
              type="button"
              class="hw-btn hw-btn-main hw-btn-block"
              onClick={() => nav('stock')}
            >
              {hi() ? `पूरा स्टॉक देखें (${props.stock.length})` : `View all stock (${props.stock.length})`}
            </button>
          </div>
        </section>
      </Show>

      <Show when={view() === 'stock'}>
        <div class="hw-stock-sticky">
          <div class="hw-sticky-top">
            <button
              type="button"
              class="hw-nav-btn hw-back-btn"
              onClick={() => nav('home')}
            >
              {hi() ? 'होम' : 'Home'}
            </button>
            <div class="hw-sticky-title">
              <strong>{props.labels.stockTitle}</strong>
              <span>{visible().length} / {props.stock.length}</span>
            </div>
            <button
              type="button"
              class="hw-nav-btn"
              onClick={() => nav('license')}
            >
              {hi() ? 'लाइसेंस' : 'License'}
            </button>
          </div>
          <input
            type="search"
            class="hw-search"
            placeholder={props.labels.searchPlaceholder}
            value={props.search}
            onInput={(e) => props.onSearch(e.currentTarget.value)}
            aria-label={props.labels.searchPlaceholder}
          />
        </div>

        <section class="hw-cards" aria-label={props.labels.stockTitle}>
          <Show
            when={visible().length > 0}
            fallback={<p class="hw-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}
          >
            <For each={visible()}>{(item) => renderStockCard(item)}</For>
          </Show>
        </section>
      </Show>

      <Show when={view() === 'license'}>
        <div class="hw-sub-bar">
          <button
            type="button"
            class="hw-nav-btn hw-back-btn"
            onClick={() => nav('home')}
          >
            {hi() ? 'होम' : 'Home'}
          </button>
          <strong class="hw-sub-title">{hi() ? 'लाइसेंस और अनुपालन' : 'License & Compliance'}</strong>
          <button
            type="button"
            class="hw-nav-btn"
            onClick={() => nav('stock')}
          >
            {hi() ? 'स्टॉक' : 'Stock'}
          </button>
        </div>

        <section class="hw-panel">
          <div class="hw-head-band">
            <span>{name()}</span>
            <span>{hi() ? 'UPFSDA अनुपालन' : 'UPFSDA Compliance'}</span>
          </div>
          <div class="hw-panel-body">
            <div class="hw-compliance-grid">
              <div>
                <small>{props.labels.drugLicense}</small>
                <strong>{comp().licNo}</strong>
              </div>
              <div>
                <small>{hi() ? 'फ़ॉर्म प्रकार' : 'Form Type'}</small>
                <strong>{comp().licForm || '—'}</strong>
              </div>
              <div>
                <small>{props.labels.licensee}</small>
                <strong>{comp().licensee || '—'}</strong>
              </div>
              <div>
                <small>{props.labels.licenseValidUpto}</small>
                <strong>{comp().licValid || '—'}</strong>
              </div>
              <div>
                <small>{props.labels.openingHours}</small>
                <strong>{comp().hours || '—'}</strong>
              </div>
              <div>
                <small>{props.labels.updated}</small>
                <strong>{comp().updated || '—'}</strong>
              </div>
              <div class="hw-span-full">
                <small>{hi() ? 'पूरा पता' : 'Full Address'}</small>
                <strong>{comp().address || '—'}</strong>
              </div>
            </div>
          </div>
        </section>

        <section class="hw-panel">
          <div class="hw-panel-body">
            <h3 class="hw-panel-heading">{props.labels.pharmacist}</h3>
            <div class="hw-pharm-card">
              <Show
                when={comp().pharmPhoto}
                fallback={
                  <div class="hw-pharm-placeholder" aria-hidden="true">
                    {hi() ? 'फोटो नहीं' : 'No Photo'}
                  </div>
                }
              >
                <img
                  class={`hw-pharm-photo ${props.perms.blurPhoto ? 'is-blurred' : ''}`}
                  src={comp().pharmPhoto}
                  alt={comp().pharmacist || props.labels.pharmacist}
                />
              </Show>
              <div class="hw-pharm-details">
                <div>
                  <small>{hi() ? 'फ़ार्मासिस्ट नाम' : 'Pharmacist Name'}</small>
                  <strong>{comp().pharmacist || '—'}</strong>
                </div>
                <div>
                  <small>{hi() ? 'UPPC पंजीकरण सं.' : 'UPPC Reg No'}</small>
                  <strong>{comp().pharmReg || '—'}</strong>
                </div>
                <div>
                  <small>{hi() ? 'वैधता तिथि' : 'Pharmacist Valid Upto'}</small>
                  <strong>{comp().pharmValid || '—'}</strong>
                </div>
              </div>
            </div>
          </div>
        </section>

        <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
          <section class="hw-panel" aria-label={props.labels.getDirections}>
            <div class="hw-panel-body">
              <h3 class="hw-panel-heading">{props.labels.getDirections}</h3>
              <Show when={props.mapEmbedUrl}>
                <div class="hw-map-frame">
                  <iframe
                    src={props.mapEmbedUrl}
                    title={comp().address || name()}
                    loading="lazy"
                    referrerpolicy="no-referrer-when-downgrade"
                  />
                </div>
              </Show>
              <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                <a class="hw-btn hw-btn-main hw-btn-block" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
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
