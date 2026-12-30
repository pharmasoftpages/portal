import '../styles/templates/night-shift.css';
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

export function NightShift(props: StorefrontTemplateProps) {
  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);
  const hi = () => props.lang === 'hi';
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const phone = () => props.info.store_phone.trim();
  const isHospital = () => props.info.pharmacy_type === 'Hospital';

  const comp = createMemo(() => getComplianceFields(props));
  const previewStock = createMemo(() => getHomeStockSlice(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));

  const renderStockCard = (item: StorefrontTemplateProps['stock'][number]) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <article class="ns-card">
        <div class="ns-card-main">
          <strong>{item.brand_name || '—'}</strong>
          <span>{item.generic_name || '—'}</span>
          <Show when={item.manufacturer_name}>
            <small>{item.manufacturer_name}</small>
          </Show>
        </div>
        <div class="ns-right">
          <b>{formatRupee(item.ptc)}</b>
          <Show when={isHospital() && item.ptr > 0}>
            <small>PTR {formatRupee(item.ptr)}</small>
          </Show>
          <em class={`ns-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
        </div>
      </article>
    );
  };

  return (
    <div class={`ns-shell ns-view-${view()}`}>
      <Show when={view() === 'home'}>
        <nav class="ns-nav" aria-label={hi() ? 'पेज नेविगेशन' : 'Page navigation'}>
          <button
            type="button"
            class="ns-nav-btn active"
            aria-current="page"
            onClick={() => nav('home')}
          >
            {hi() ? 'होम' : 'Home'}
          </button>
          <button
            type="button"
            class="ns-nav-btn"
            onClick={() => nav('stock')}
          >
            {hi() ? `स्टॉक (${props.stock.length})` : `Stock (${props.stock.length})`}
          </button>
          <button
            type="button"
            class="ns-nav-btn"
            onClick={() => nav('license')}
          >
            {hi() ? 'लाइसेंस' : 'License'}
          </button>
        </nav>

        <header class="ns-hero">
          <div class="ns-live">
            <span class="ns-pulse" />
            <span>
              {props.labels.pharmacySuffix(props.info.pharmacy_type)} · {props.labels.unverified}
            </span>
          </div>
          <h2>{name()}</h2>
          <Show when={comp().address}>
            <p class="ns-addr">{comp().address}</p>
          </Show>
          <div class="ns-meta">
            <span>
              {props.labels.drugLicense}: {comp().licNo}
            </span>
            <Show when={comp().hours}>
              <span>{comp().hours}</span>
            </Show>
            <Show when={comp().updated}>
              <span>
                {props.labels.updated}: {comp().updated}
              </span>
            </Show>
          </div>
          <Show when={!props.perms.maskSensitiveFields && (phone() || comp().mapsUrl)}>
            <div class="ns-cta-row">
              <Show when={phone()}>
                <a class="ns-call" href={`tel:${phone().replace(/\s+/g, '')}`}>
                  {hi() ? 'आपातकालीन कॉल' : 'Call'} {phone()}
                </a>
              </Show>
              <Show when={comp().mapsUrl}>
                <a
                  class="ns-dir"
                  href={comp().mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {props.labels.getDirections}
                </a>
              </Show>
            </div>
          </Show>
        </header>

        <section class="ns-preview" aria-label={props.labels.stockTitle}>
          <div class="ns-section-head">
            <h3>{props.labels.stockTitle}</h3>
            <span class="ns-count">{props.stock.length}</span>
          </div>
          <Show
            when={previewStock().length > 0}
            fallback={<p class="ns-empty">{props.labels.emptyCatalog}</p>}
          >
            <div class="ns-list">
              <For each={previewStock()}>{(item) => renderStockCard(item)}</For>
            </div>
          </Show>
          <Show when={props.stock.length > 0}>
            <button
              type="button"
              class="ns-view-all"
              onClick={() => nav('stock')}
            >
              {hi()
                ? `पूरा स्टॉक देखें (${props.stock.length})`
                : `View all stock (${props.stock.length})`}
            </button>
          </Show>
        </section>

        <button
          type="button"
          class="ns-license-banner"
          onClick={() => nav('license')}
        >
          <span>
            {hi()
              ? 'लाइसेंस, फार्मासिस्ट विवरण एवं नक्शा देखें'
              : 'View Drug License, Pharmacist & Map'}
          </span>
          <span class="ns-license-arrow" aria-hidden="true">→</span>
        </button>
      </Show>

      <Show when={view() === 'stock'}>
        <header class="ns-stock-sticky">
          <div class="ns-sub-nav">
            <button
              type="button"
              class="ns-nav-btn"
              onClick={() => nav('home')}
            >
              {hi() ? '← होम' : '← Home'}
            </button>
            <div class="ns-sub-title">
              <strong>{name()}</strong>
              <span>
                {visible().length} / {props.stock.length} {hi() ? 'दवाइयां' : 'items'}
              </span>
            </div>
            <button
              type="button"
              class="ns-nav-btn"
              onClick={() => nav('license')}
            >
              {hi() ? 'लाइसेंस' : 'License'}
            </button>
          </div>
          <div class="ns-search-wrap">
            <input
              type="search"
              class="ns-search"
              placeholder={props.labels.searchPlaceholder}
              value={props.search}
              onInput={(e) => props.onSearch(e.currentTarget.value)}
            />
          </div>
        </header>

        <section class="ns-list ns-stock-list" aria-label={props.labels.stockTitle}>
          <Show
            when={visible().length > 0}
            fallback={
              <p class="ns-empty">
                {props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}
              </p>
            }
          >
            <For each={visible()}>{(item) => renderStockCard(item)}</For>
          </Show>
        </section>
      </Show>

      <Show when={view() === 'license'}>
        <nav class="ns-nav" aria-label={hi() ? 'पेज नेविगेशन' : 'Page navigation'}>
          <button
            type="button"
            class="ns-nav-btn"
            onClick={() => nav('home')}
          >
            {hi() ? '← होम' : '← Home'}
          </button>
          <button
            type="button"
            class="ns-nav-btn"
            onClick={() => nav('stock')}
          >
            {hi() ? `स्टॉक (${props.stock.length})` : `Stock (${props.stock.length})`}
          </button>
          <button
            type="button"
            class="ns-nav-btn active"
            aria-current="page"
            onClick={() => nav('license')}
          >
            {hi() ? 'लाइसेंस' : 'License'}
          </button>
        </nav>

        <section class="ns-license-card" aria-label={hi() ? 'लाइसेंस एवं अनुपालन' : 'License & Compliance'}>
          <div class="ns-live">
            <span class="ns-pulse" />
            <span>{hi() ? 'UPFSDA अनुपालन विवरण' : 'UPFSDA Compliance Details'}</span>
          </div>
          <h2>{name()}</h2>

          <div class="ns-pharm-panel">
            <Show when={comp().pharmPhoto}>
              <img
                class={`ns-pharm-photo tpl-pharm-thumb ${props.perms.blurPhoto ? 'blurred' : ''}`}
                src={comp().pharmPhoto}
                alt={comp().pharmacist || props.labels.pharmacist}
              />
            </Show>
            <div class="ns-pharm-info">
              <small>{props.labels.pharmacist}</small>
              <strong>{comp().pharmacist || '—'}</strong>
              <Show when={comp().pharmReg}>
                <span>
                  {hi() ? 'UPPC पंजीकरण' : 'UPPC Reg No'}: {comp().pharmReg}
                </span>
              </Show>
              <Show when={comp().pharmValid}>
                <span>
                  {hi() ? 'फार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}: {comp().pharmValid}
                </span>
              </Show>
            </div>
          </div>

          <dl class="ns-dl">
            <div class="ns-dl-row">
              <dt>{props.labels.drugLicense}</dt>
              <dd>{comp().licNo}</dd>
            </div>
            <Show when={comp().licForm}>
              <div class="ns-dl-row">
                <dt>{hi() ? 'फॉर्म प्रकार' : 'Form Type'}</dt>
                <dd>{comp().licForm}</dd>
              </div>
            </Show>
            <Show when={comp().licensee}>
              <div class="ns-dl-row">
                <dt>{props.labels.licensee}</dt>
                <dd>{comp().licensee}</dd>
              </div>
            </Show>
            <Show when={comp().licValid}>
              <div class="ns-dl-row">
                <dt>{props.labels.licenseValidUpto}</dt>
                <dd>{comp().licValid}</dd>
              </div>
            </Show>
            <Show when={comp().hours}>
              <div class="ns-dl-row">
                <dt>{props.labels.openingHours}</dt>
                <dd>{comp().hours}</dd>
              </div>
            </Show>
            <Show when={comp().address}>
              <div class="ns-dl-row">
                <dt>{hi() ? 'पूरा पता' : 'Full Address'}</dt>
                <dd>{comp().address}</dd>
              </div>
            </Show>
            <Show when={comp().updated}>
              <div class="ns-dl-row">
                <dt>{props.labels.updated}</dt>
                <dd>{comp().updated}</dd>
              </div>
            </Show>
          </dl>

          <Show when={props.mapEmbedUrl}>
            <div class="tpl-map-frame ns-map-frame">
              <iframe
                src={props.mapEmbedUrl}
                title={comp().address || name()}
                loading="lazy"
                referrerpolicy="no-referrer-when-downgrade"
              />
            </div>
          </Show>

          <Show when={!props.perms.maskSensitiveFields && (comp().mapsUrl || phone())}>
            <div class="ns-cta-row">
              <Show when={comp().mapsUrl}>
                <a
                  class="ns-call"
                  href={comp().mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {props.labels.getDirections}
                </a>
              </Show>
              <Show when={phone()}>
                <a class="ns-dir" href={`tel:${phone().replace(/\s+/g, '')}`}>
                  {hi() ? 'कॉल करें' : 'Call'} {phone()}
                </a>
              </Show>
            </div>
          </Show>
        </section>
      </Show>
    </div>
  );
}
