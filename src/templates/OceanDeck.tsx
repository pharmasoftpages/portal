import '../styles/templates/ocean-deck.css';
import { createMemo, For, Show } from 'solid-js';
import { titleCaseText } from '../templates';
import {
  classifyStockStatus,
  filterStockItems,
  formatRupee,
  getComplianceFields,
  getHomeStockSlice,
  type StorefrontTemplateProps,
  type StorefrontViewMode,
} from './shared';

export function OceanDeck(props: StorefrontTemplateProps) {
  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);
  const hi = () => props.lang === 'hi';
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const phone = () => props.info.store_phone.trim();
  const isHospital = () => props.info.pharmacy_type === 'Hospital';

  const comp = createMemo(() => getComplianceFields(props));
  const previewStock = createMemo(() => getHomeStockSlice(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));

  const labelHome = () => (hi() ? 'होम' : 'Home');
  const labelStock = () => (hi() ? 'स्टॉक' : 'Stock');
  const labelLicense = () => (hi() ? 'लाइसेंस' : 'License');
  const labelBack = () => (hi() ? 'वापस' : 'Back');

  const renderStockItem = (item: StorefrontTemplateProps['stock'][number]) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <article class="od-item">
        <div class="od-item-main">
          <strong>{item.brand_name || '—'}</strong>
          <span>
            {item.generic_name || '—'}
            {item.manufacturer_name ? ` · ${item.manufacturer_name}` : ''}
          </span>
        </div>
        <div class="od-right">
          <b>{formatRupee(item.ptc)}</b>
          <Show when={isHospital() && item.ptr > 0}>
            <small>PTR {formatRupee(item.ptr)}</small>
          </Show>
          <em class={`od-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
        </div>
      </article>
    );
  };

  return (
    <div class="od-shell">
      <Show when={view() === 'home'}>
        <header class="od-wave">
          <div class="od-wave-top">
            <span class="od-pill">{props.labels.unverified}</span>
            <nav class="od-nav" aria-label={hi() ? 'पेज नेविगेशन' : 'Page navigation'}>
              <button type="button" class="od-nav-btn is-active" aria-current="page" onClick={() => nav('home')}>
                {labelHome()}
              </button>
              <button type="button" class="od-nav-btn" onClick={() => nav('stock')}>
                {labelStock()}
              </button>
              <button type="button" class="od-nav-btn" onClick={() => nav('license')}>
                {labelLicense()}
              </button>
            </nav>
          </div>
          <h2>{name()}</h2>
          <p>{props.labels.pharmacySuffix(props.info.pharmacy_type)}</p>
          <Show when={!props.perms.maskSensitiveFields && (phone() || comp().mapsUrl)}>
            <div class="od-acts">
              <Show when={phone()}>
                <a class="od-btn od-btn-w" href={`tel:${phone().replace(/\s+/g, '')}`}>
                  {phone()}
                </a>
              </Show>
              <Show when={comp().mapsUrl}>
                <a class="od-btn od-btn-o" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                  {props.labels.getDirections}
                </a>
              </Show>
            </div>
          </Show>
        </header>

        <section class="od-deck" aria-label={hi() ? 'फ़ार्मेसी संक्षिप्त विवरण' : 'Pharmacy overview'}>
          <article class="od-deck-card">
            <small>{props.labels.drugLicense}</small>
            <strong>
              {comp().licNo}
              <Show when={comp().licForm}> ({comp().licForm})</Show>
            </strong>
            <Show when={comp().licValid}>
              <small class="od-sub">{props.labels.licenseValidUpto}: {comp().licValid}</small>
            </Show>
          </article>
          <article class="od-deck-card">
            <div class="tpl-pharm-row">
              <Show when={comp().pharmPhoto}>
                <img
                  class={`tpl-pharm-thumb tpl-pharm-thumb-sm ${props.perms.blurPhoto ? 'blurred' : ''}`}
                  src={comp().pharmPhoto}
                  alt={comp().pharmacist || props.labels.pharmacist}
                />
              </Show>
              <div class="tpl-pharm-copy">
                <small>{props.labels.pharmacist}</small>
                <strong>{comp().pharmacist || '—'}</strong>
                <Show when={comp().pharmReg}>
                  <small class="od-sub">UPPC: {comp().pharmReg}</small>
                </Show>
              </div>
            </div>
          </article>
          <Show when={comp().hours}>
            <article class="od-deck-card">
              <small>{props.labels.openingHours}</small>
              <strong>{comp().hours}</strong>
            </article>
          </Show>
          <Show when={comp().address}>
            <article class="od-deck-card">
              <small>{hi() ? 'पता' : 'Address'}</small>
              <strong>{comp().address}</strong>
            </article>
          </Show>
        </section>

        <section class="od-section" aria-label={props.labels.stockTitle}>
          <div class="od-section-head">
            <h3>{props.labels.stockTitle}</h3>
            <span class="od-count">{props.stock.length}</span>
          </div>
          <div class="od-list">
            <Show
              when={previewStock().length > 0}
              fallback={<p class="od-empty">{props.labels.emptyCatalog}</p>}
            >
              <For each={previewStock()}>{(item) => renderStockItem(item)}</For>
            </Show>
          </div>
          <div class="od-section-cta">
            <button type="button" class="od-cta-btn" onClick={() => nav('stock')}>
              {hi() ? `पूरा स्टॉक देखें (${props.stock.length})` : `View all stock (${props.stock.length})`}
            </button>
            <button type="button" class="od-sec-btn" onClick={() => nav('license')}>
              {hi() ? 'लाइसेंस और अनुपालन' : 'License & compliance'}
            </button>
          </div>
        </section>
      </Show>

      <Show when={view() === 'stock'}>
        <header class="od-sticky-bar">
          <nav class="od-nav" aria-label={hi() ? 'पेज नेविगेशन' : 'Page navigation'}>
            <button type="button" class="od-nav-btn" onClick={() => nav('home')}>
              {hi() ? 'होम' : 'Home'}
            </button>
            <button type="button" class="od-nav-btn active" aria-current="page" onClick={() => nav('stock')}>
              {hi() ? 'स्टॉक' : 'Stock'} ({visible().length})
            </button>
            <button type="button" class="od-nav-btn" onClick={() => nav('license')}>
              {labelLicense()}
            </button>
          </nav>
          <input
            type="search"
            class="od-search"
            placeholder={props.labels.searchPlaceholder}
            value={props.search}
            onInput={(e) => props.onSearch(e.currentTarget.value)}
            aria-label={props.labels.searchPlaceholder}
          />
        </header>

        <section class="od-list od-list-full" aria-label={props.labels.stockTitle}>
          <Show
            when={visible().length > 0}
            fallback={<p class="od-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}
          >
            <For each={visible()}>{(item) => renderStockItem(item)}</For>
          </Show>
        </section>
      </Show>

      <Show when={view() === 'license'}>
        <header class="od-wave">
          <div class="od-wave-top">
            <button type="button" class="od-nav-btn" onClick={() => nav('home')}>
              {labelBack()}
            </button>
            <nav class="od-nav" aria-label={hi() ? 'पेज नेविगेशन' : 'Page navigation'}>
              <button type="button" class="od-nav-btn" onClick={() => nav('home')}>
                {labelHome()}
              </button>
              <button type="button" class="od-nav-btn" onClick={() => nav('stock')}>
                {labelStock()}
              </button>
              <button type="button" class="od-nav-btn is-active" aria-current="page" onClick={() => nav('license')}>
                {labelLicense()}
              </button>
            </nav>
          </div>
          <span class="od-pill">{hi() ? 'UPFSDA अनुपालन विवरण' : 'UPFSDA Compliance'}</span>
          <h2>{name()}</h2>
          <p>{props.labels.pharmacySuffix(props.info.pharmacy_type)}</p>
        </header>

        <section class="od-license-grid" aria-label={hi() ? 'लाइसेंस और फ़ार्मासिस्ट विवरण' : 'License and pharmacist details'}>
          <article class="od-deck-card od-card-wide">
            <div class="tpl-pharm-row">
              <Show when={comp().pharmPhoto}>
                <img
                  class={`tpl-pharm-thumb ${props.perms.blurPhoto ? 'blurred' : ''}`}
                  src={comp().pharmPhoto}
                  alt={comp().pharmacist || props.labels.pharmacist}
                />
              </Show>
              <div class="tpl-pharm-copy">
                <small>{props.labels.pharmacist}</small>
                <strong>{comp().pharmacist || '—'}</strong>
                <small class="od-sub">
                  {hi() ? 'UPPC पंजीकरण संख्या' : 'UPPC Reg No'}: {comp().pharmReg || '—'}
                </small>
                <small class="od-sub">
                  {hi() ? 'फ़ार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}: {comp().pharmValid || '—'}
                </small>
              </div>
            </div>
          </article>

          <article class="od-deck-card">
            <small>{props.labels.drugLicense}</small>
            <strong>{comp().licNo}</strong>
          </article>

          <article class="od-deck-card">
            <small>{hi() ? 'फ़ॉर्म प्रकार' : 'Form Type'}</small>
            <strong>{comp().licForm || '—'}</strong>
          </article>

          <article class="od-deck-card">
            <small>{props.labels.licensee}</small>
            <strong>{comp().licensee || '—'}</strong>
          </article>

          <article class="od-deck-card">
            <small>{props.labels.licenseValidUpto}</small>
            <strong>{comp().licValid || '—'}</strong>
          </article>

          <article class="od-deck-card">
            <small>{props.labels.openingHours}</small>
            <strong>{comp().hours || '—'}</strong>
          </article>

          <article class="od-deck-card">
            <small>{props.labels.updated}</small>
            <strong>{comp().updated || '—'}</strong>
          </article>

          <article class="od-deck-card od-card-wide">
            <small>{hi() ? 'पूरा पता' : 'Full Address'}</small>
            <strong>{comp().address || '—'}</strong>
          </article>
        </section>

        <section class="od-map-card" aria-label={props.labels.getDirections}>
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
            <a class="od-cta-btn od-map-cta" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
              {props.labels.getDirections}
            </a>
          </Show>
        </section>
      </Show>
    </div>
  );
}
