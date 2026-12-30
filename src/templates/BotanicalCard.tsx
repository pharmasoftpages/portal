import '../styles/templates/botanical-card.css';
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

export function BotanicalCard(props: StorefrontTemplateProps) {
  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const address = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };
  const phone = () => props.info.store_phone.trim();
  const mapsUrl = () => buildGoogleMapsUrl(props.info);
  const isHospital = () => props.info.pharmacy_type === 'Hospital';
  const hi = () => props.lang === 'hi';
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));
  const preview = createMemo(() => getHomeStockSlice(props.stock));
  const comp = createMemo(() => getComplianceFields(props));

  const renderStockCard = (item: StockItem) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <article class="bc-card">
        <div class="bc-card-head">
          <strong>{item.brand_name || '—'}</strong>
          <b>{formatRupee(item.ptc)}</b>
        </div>
        <Show when={item.generic_name}>
          <span class="bc-salt-pill">{item.generic_name}</span>
        </Show>
        <div class="bc-card-foot">
          <small>
            {item.manufacturer_name || '—'}
            {isHospital() && item.ptr > 0 ? ` · PTR ${formatRupee(item.ptr)}` : ''}
          </small>
          <em class={`bc-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
        </div>
      </article>
    );
  };

  return (
    <div class={`bc-shell bc-view-${view()}`}>
      <Show when={view() === 'home'}>
        <header class="bc-frame">
          <div class="bc-inner">
            <nav class="bc-nav" aria-label={hi() ? 'स्टोरफ्रंट नेविगेशन' : 'Storefront navigation'}>
              <button
                type="button"
                class="bc-nav-btn is-active"
                aria-current="page"
                onClick={() => nav('home')}
              >
                {hi() ? 'होम' : 'Home'}
              </button>
              <button type="button" class="bc-nav-btn" onClick={() => nav('stock')}>
                {hi() ? 'स्टॉक' : 'Stock'} ({props.stock.length})
              </button>
              <button type="button" class="bc-nav-btn" onClick={() => nav('license')}>
                {hi() ? 'लाइसेंस' : 'License'}
              </button>
            </nav>

            <span class="bc-kicker">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
            <h2>{name()}</h2>
            <Show when={address()}>
              <p class="bc-addr">{address()}</p>
            </Show>
            <span class="pill pill-unverified">{props.labels.unverified}</span>

            <div class="bc-facts">
              <div>
                <span>{props.labels.drugLicense}</span>
                <strong>{comp().licNo}</strong>
              </div>
              <div>
                <span>{props.labels.pharmacist}</span>
                <strong>{comp().pharmacist || '—'}</strong>
              </div>
              <Show when={comp().hours}>
                <div>
                  <span>{props.labels.openingHours}</span>
                  <strong>{comp().hours}</strong>
                </div>
              </Show>
            </div>

            <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
              <div class="bc-actions">
                <Show when={phone()}>
                  <a class="bc-btn" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a>
                </Show>
                <Show when={mapsUrl()}>
                  <a class="bc-btn bc-btn-alt" href={mapsUrl()} target="_blank" rel="noopener noreferrer">
                    {props.labels.getDirections}
                  </a>
                </Show>
              </div>
            </Show>
          </div>
        </header>

        <section class="bc-preview" aria-label={hi() ? 'स्टॉक झलक' : 'Stock preview'}>
          <div class="bc-section-head">
            <h3>{props.labels.stockTitle}</h3>
            <span class="bc-count">{props.stock.length}</span>
          </div>

          <div class="bc-grid">
            <Show
              when={preview().length > 0}
              fallback={<p class="bc-empty">{props.labels.emptyCatalog}</p>}
            >
              <For each={preview()}>{(item) => renderStockCard(item)}</For>
            </Show>
          </div>

          <Show when={props.stock.length > 0}>
            <div class="bc-preview-cta">
              <button type="button" class="bc-btn" onClick={() => nav('stock')}>
                {hi() ? `पूरा स्टॉक देखें (${props.stock.length})` : `View all stock (${props.stock.length})`}
              </button>
              <button type="button" class="bc-btn bc-btn-alt" onClick={() => nav('license')}>
                {hi() ? 'लाइसेंस और अनुपालन' : 'License & Compliance'}
              </button>
            </div>
          </Show>
        </section>
      </Show>

      <Show when={view() === 'stock'}>
        <header class="bc-sticky-bar">
          <div class="bc-sticky-top">
            <div class="bc-sticky-nav">
              <button type="button" class="bc-nav-btn" onClick={() => nav('home')}>
                {hi() ? 'होम' : 'Home'}
              </button>
              <button type="button" class="bc-nav-btn" onClick={() => nav('license')}>
                {hi() ? 'लाइसेंस' : 'License'}
              </button>
            </div>
            <div class="bc-sticky-title">
              <strong>{name()}</strong>
              <span>
                {hi()
                  ? `${visible().length} / ${props.stock.length} आइटम`
                  : `${visible().length} / ${props.stock.length} items`}
              </span>
            </div>
          </div>
          <input
            type="search"
            class="bc-search"
            placeholder={props.labels.searchPlaceholder}
            value={props.search}
            onInput={(e) => props.onSearch(e.currentTarget.value)}
            aria-label={props.labels.searchPlaceholder}
          />
        </header>

        <section class="bc-grid bc-stock-full" aria-label={props.labels.stockTitle}>
          <Show
            when={visible().length > 0}
            fallback={
              <p class="bc-empty">
                {props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}
              </p>
            }
          >
            <For each={visible()}>{(item) => renderStockCard(item)}</For>
          </Show>
        </section>
      </Show>

      <Show when={view() === 'license'}>
        <header class="bc-frame">
          <div class="bc-inner">
            <nav class="bc-nav" aria-label={hi() ? 'लाइसेंस नेविगेशन' : 'License navigation'}>
              <button type="button" class="bc-nav-btn" onClick={() => nav('home')}>
                {hi() ? 'होम' : 'Home'}
              </button>
              <button type="button" class="bc-nav-btn" onClick={() => nav('stock')}>
                {hi() ? 'स्टॉक' : 'Stock'} ({props.stock.length})
              </button>
              <button type="button" class="bc-nav-btn is-active" aria-current="page" onClick={() => nav('license')}>
                {hi() ? 'लाइसेंस' : 'License'}
              </button>
            </nav>

            <span class="bc-kicker">{hi() ? 'यूपीएफएसडीए अनुपालन' : 'UPFSDA Compliance'}</span>
            <h2>{name()}</h2>
            <span class="pill pill-unverified">{props.labels.unverified}</span>
          </div>
        </header>

        <section class="bc-license-panel" aria-label={hi() ? 'लाइसेंस विवरण' : 'License details'}>
          <div class="bc-pharm-hero">
            <Show when={comp().pharmPhoto}>
              <img
                class={`tpl-pharm-thumb bc-pharm-photo ${props.perms.blurPhoto ? 'blurred' : ''}`}
                src={comp().pharmPhoto}
                alt={comp().pharmacist || props.labels.pharmacist}
              />
            </Show>
            <div class="bc-pharm-meta">
              <span class="bc-label">{props.labels.pharmacist}</span>
              <strong>{comp().pharmacist || '—'}</strong>
              <Show when={comp().pharmReg}>
                <span class="bc-sub">
                  {hi() ? 'यूपीपीसी पंजीकरण संख्या' : 'UPPC Reg No'}: {comp().pharmReg}
                </span>
              </Show>
              <Show when={comp().pharmValid}>
                <span class="bc-sub">
                  {hi() ? 'फ़ार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}: {comp().pharmValid}
                </span>
              </Show>
            </div>
          </div>

          <dl class="bc-dl">
            <div class="bc-dl-row">
              <dt>{props.labels.drugLicense}</dt>
              <dd>{comp().licNo}</dd>
            </div>
            <Show when={comp().licForm}>
              <div class="bc-dl-row">
                <dt>{hi() ? 'फ़ॉर्म प्रकार' : 'Form Type'}</dt>
                <dd>{comp().licForm}</dd>
              </div>
            </Show>
            <Show when={comp().licensee}>
              <div class="bc-dl-row">
                <dt>{props.labels.licensee}</dt>
                <dd>{comp().licensee}</dd>
              </div>
            </Show>
            <Show when={comp().licValid}>
              <div class="bc-dl-row">
                <dt>{props.labels.licenseValidUpto}</dt>
                <dd>{comp().licValid}</dd>
              </div>
            </Show>
            <Show when={comp().hours}>
              <div class="bc-dl-row">
                <dt>{props.labels.openingHours}</dt>
                <dd>{comp().hours}</dd>
              </div>
            </Show>
            <Show when={comp().address}>
              <div class="bc-dl-row">
                <dt>{hi() ? 'पूरा पता' : 'Full Address'}</dt>
                <dd>{comp().address}</dd>
              </div>
            </Show>
            <Show when={comp().updated}>
              <div class="bc-dl-row">
                <dt>{props.labels.updated}</dt>
                <dd>{comp().updated}</dd>
              </div>
            </Show>
          </dl>

          <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
            <div class="bc-map-block">
              <Show when={props.mapEmbedUrl}>
                <div class="tpl-map-frame">
                  <iframe
                    src={props.mapEmbedUrl}
                    title={comp().address || name()}
                    loading="lazy"
                    referrerpolicy="no-referrer-when-downgrade"
                  />
                </div>
              </Show>
              <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                <a class="bc-btn bc-btn-alt bc-map-cta" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                  {props.labels.getDirections}
                </a>
              </Show>
            </div>
          </Show>
        </section>
      </Show>
    </div>
  );
}
