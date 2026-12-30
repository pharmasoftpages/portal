import '../styles/templates/glass-float.css';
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

export function GlassFloat(props: StorefrontTemplateProps) {
  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const phone = () => props.info.store_phone.trim();
  const isHospital = () => props.info.pharmacy_type === 'Hospital';
  const hi = () => props.lang === 'hi';
  const comp = createMemo(() => getComplianceFields(props));
  const preview = createMemo(() => getHomeStockSlice(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));

  const renderStockCard = (item: StorefrontTemplateProps['stock'][number]) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <article class="gf-glass gf-card">
        <div class="gf-card-main">
          <strong>{item.brand_name || '—'}</strong>
          <span>{item.generic_name || '—'}</span>
          <Show when={item.manufacturer_name}>
            <span class="gf-mfr">{item.manufacturer_name}</span>
          </Show>
        </div>
        <div class="gf-right">
          <b>{formatRupee(item.ptc)}</b>
          <Show when={isHospital() && item.ptr > 0}><small>PTR {formatRupee(item.ptr)}</small></Show>
          <em class={`gf-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
        </div>
      </article>
    );
  };

  return (
    <div class="gf-shell">
      <div class="gf-inner">
        <Show when={view() === 'home'}>
          <nav class="gf-glass gf-nav" aria-label={hi() ? 'नेविगेशन' : 'Navigation'}>
            <button
              type="button"
              class="gf-nav-btn is-active"
              aria-current="page"
              onClick={() => nav('home')}
            >
              {hi() ? 'होम' : 'Home'}
            </button>
            <button type="button" class="gf-nav-btn" onClick={() => nav('stock')}>
              {hi() ? 'स्टॉक' : 'Stock'} ({props.stock.length})
            </button>
            <button type="button" class="gf-nav-btn" onClick={() => nav('license')}>
              {hi() ? 'लाइसेंस' : 'License'}
            </button>
          </nav>

          <header class="gf-glass gf-hero">
            <div class="gf-top">
              <span class="pill pill-unverified">{props.labels.unverified}</span>
              <span class="gf-type">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
            </div>
            <h2>{name()}</h2>
            <Show when={comp().address}><p class="gf-addr">{comp().address}</p></Show>
            <div class="gf-meta">
              <span>
                {props.labels.drugLicense}: <strong>{comp().licNo}</strong>
              </span>
              <Show when={comp().hours}>
                <span>{props.labels.openingHours}: <strong>{comp().hours}</strong></span>
              </Show>
              <Show when={comp().updated}>
                <span>{props.labels.updated}: <strong>{comp().updated}</strong></span>
              </Show>
            </div>
            <div class="gf-actions">
              <Show when={!props.perms.maskSensitiveFields && phone()}>
                <a class="gf-btn gf-btn-main" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a>
              </Show>
              <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                <a class="gf-btn" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a>
              </Show>
              <button type="button" class="gf-btn" onClick={() => nav('license')}>
                {hi() ? 'लाइसेंस विवरण' : 'License details'}
              </button>
            </div>
          </header>

          <section class="gf-preview" aria-label={props.labels.stockTitle}>
            <div class="gf-section-head">
              <h3>{props.labels.stockTitle}</h3>
              <span class="gf-count">
                {hi()
                  ? `${preview().length} / ${props.stock.length}`
                  : `${preview().length} of ${props.stock.length}`}
              </span>
            </div>

            <div class="gf-list">
              <Show when={preview().length > 0} fallback={<p class="gf-glass gf-empty">{props.labels.emptyCatalog}</p>}>
                <For each={preview()}>{renderStockCard}</For>
              </Show>
            </div>

            <Show when={props.stock.length > 0}>
              <button type="button" class="gf-btn gf-btn-main gf-cta" onClick={() => nav('stock')}>
                {hi() ? `पूरा स्टॉक देखें (${props.stock.length})` : `View all stock (${props.stock.length})`}
              </button>
            </Show>
          </section>
        </Show>

        <Show when={view() === 'stock'}>
          <div class="gf-sticky-bar">
            <nav class="gf-glass gf-nav" aria-label={hi() ? 'नेविगेशन' : 'Navigation'}>
              <button type="button" class="gf-nav-btn" onClick={() => nav('home')}>
                {hi() ? 'होम' : 'Home'}
              </button>
              <button type="button" class="gf-nav-btn is-active" aria-current="page" onClick={() => nav('stock')}>
                {hi() ? 'स्टॉक' : 'Stock'} ({visible().length})
              </button>
              <button type="button" class="gf-nav-btn" onClick={() => nav('license')}>
                {hi() ? 'लाइसेंस' : 'License'}
              </button>
            </nav>
            <input
              type="search"
              class="gf-search"
              placeholder={props.labels.searchPlaceholder}
              value={props.search}
              onInput={(e) => props.onSearch(e.currentTarget.value)}
            />
          </div>

          <section class="gf-list" aria-label={props.labels.stockTitle}>
            <Show
              when={visible().length > 0}
              fallback={<p class="gf-glass gf-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}
            >
              <For each={visible()}>{renderStockCard}</For>
            </Show>
          </section>
        </Show>

        <Show when={view() === 'license'}>
          <nav class="gf-glass gf-nav" aria-label={hi() ? 'नेविगेशन' : 'Navigation'}>
            <button type="button" class="gf-nav-btn" onClick={() => nav('home')}>
              {hi() ? '← होम' : '← Home'}
            </button>
            <button type="button" class="gf-nav-btn" onClick={() => nav('stock')}>
              {hi() ? 'स्टॉक' : 'Stock'} ({props.stock.length})
            </button>
            <button
              type="button"
              class="gf-nav-btn is-active"
              aria-current="page"
              onClick={() => nav('license')}
            >
              {hi() ? 'लाइसेंस' : 'License'}
            </button>
          </nav>

          <header class="gf-glass gf-hero">
            <div class="gf-top">
              <span class="pill pill-unverified">{props.labels.unverified}</span>
              <span class="gf-type">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
            </div>
            <h2>{name()}</h2>
            <p class="gf-addr">{hi() ? 'UPFSDA अनुपालन एवं लाइसेंस विवरण' : 'UPFSDA compliance & license details'}</p>
          </header>

          <section class="gf-glass gf-pharm-card" aria-label={props.labels.pharmacist}>
            <Show when={comp().pharmPhoto}>
              <img
                class={`gf-pharm-photo ${props.perms.blurPhoto ? 'blurred' : ''}`}
                src={comp().pharmPhoto}
                alt={comp().pharmacist || props.labels.pharmacist}
              />
            </Show>
            <div class="gf-pharm-info">
              <span class="gf-field-label">{props.labels.pharmacist}</span>
              <strong>{comp().pharmacist || '—'}</strong>
              <span class="gf-pharm-sub">
                {hi() ? 'UPPC पंजीकरण सं.' : 'UPPC Reg No'}: <b>{comp().pharmReg || '—'}</b>
              </span>
              <span class="gf-pharm-sub">
                {hi() ? 'फार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}: <b>{comp().pharmValid || '—'}</b>
              </span>
            </div>
          </section>

          <section class="gf-glass gf-details-card" aria-label={props.labels.drugLicense}>
            <dl class="gf-dl">
              <div class="gf-dl-item">
                <dt>{props.labels.drugLicense}</dt>
                <dd>{comp().licNo}</dd>
              </div>
              <div class="gf-dl-item">
                <dt>{hi() ? 'फॉर्म प्रकार' : 'Form Type'}</dt>
                <dd>{comp().licForm || '—'}</dd>
              </div>
              <div class="gf-dl-item">
                <dt>{props.labels.licensee}</dt>
                <dd>{comp().licensee || '—'}</dd>
              </div>
              <div class="gf-dl-item">
                <dt>{props.labels.licenseValidUpto}</dt>
                <dd>{comp().licValid || '—'}</dd>
              </div>
              <div class="gf-dl-item">
                <dt>{props.labels.openingHours}</dt>
                <dd>{comp().hours || '—'}</dd>
              </div>
              <div class="gf-dl-item">
                <dt>{props.labels.updated}</dt>
                <dd>{comp().updated || '—'}</dd>
              </div>
              <div class="gf-dl-item gf-dl-full">
                <dt>{hi() ? 'पूरा पता' : 'Full Address'}</dt>
                <dd>{comp().address || '—'}</dd>
              </div>
            </dl>
          </section>

          <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
            <section class="gf-glass gf-map-card" aria-label={props.labels.getDirections}>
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
                <a class="gf-btn gf-btn-main gf-cta" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                  {props.labels.getDirections}
                </a>
              </Show>
            </section>
          </Show>
        </Show>
      </div>
    </div>
  );
}
