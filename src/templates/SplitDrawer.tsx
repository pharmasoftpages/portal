import '../styles/templates/split-drawer.css';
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

export function SplitDrawer(props: StorefrontTemplateProps) {
  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);
  const hi = () => props.lang === 'hi';
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const phone = () => props.info.store_phone.trim();
  const isHospital = () => props.info.pharmacy_type === 'Hospital';

  const comp = createMemo(() => getComplianceFields(props));
  const homePreview = createMemo(() => getHomeStockSlice(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));

  const renderCard = (item: StorefrontTemplateProps['stock'][number]) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <article class="sd-card">
        <div class="sd-card-main">
          <strong>{item.brand_name || '—'}</strong>
          <span>{item.generic_name || '—'}</span>
          <Show when={item.manufacturer_name}>
            <small>{item.manufacturer_name}</small>
          </Show>
        </div>
        <div class="sd-price">
          <b>{formatRupee(item.ptc)}</b>
          <Show when={isHospital() && item.ptr > 0}>
            <small>PTR {formatRupee(item.ptr)}</small>
          </Show>
          <em class={`sd-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
        </div>
      </article>
    );
  };

  const viewIndex = () => (view() === 'stock' ? 1 : view() === 'license' ? 2 : 0);

  return (
    <div class={`sd-shell sd-view-${view()}`}>
      <div
        class={`sd-top-collapse${view() === 'home' ? ' is-open' : ''}`}
        aria-hidden={view() !== 'home'}
        // @ts-expect-error inert is supported in modern browsers
        inert={view() !== 'home' ? '' : undefined}
      >
        <div class="sd-top-collapse-inner">
          <header class="sd-top">
            <div class="sd-top-main">
              <span class="sd-tag">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
              <h2>{name()}</h2>
            </div>
            <Show when={!props.perms.maskSensitiveFields && phone()}>
              <a class="sd-call" href={`tel:${phone().replace(/\s+/g, '')}`}>
                {hi() ? 'कॉल' : 'Call'}
              </a>
            </Show>
          </header>
        </div>
      </div>

      <div class="sd-chrome-sticky">
        <nav class="sd-seg" aria-label={hi() ? 'पृष्ठ नेविगेशन' : 'Page navigation'}>
          <span
            class="sd-seg-indicator"
            aria-hidden="true"
            style={{ transform: `translateX(${viewIndex() * 100}%)` }}
          />
          <button
            type="button"
            class={view() === 'home' ? 'active' : ''}
            aria-current={view() === 'home' ? 'page' : undefined}
            onClick={() => nav('home')}
          >
            {hi() ? 'होम' : 'Home'}
          </button>
          <button
            type="button"
            class={view() === 'stock' ? 'active' : ''}
            aria-current={view() === 'stock' ? 'page' : undefined}
            onClick={() => nav('stock')}
          >
            {hi() ? 'स्टॉक' : 'Stock'} ({props.stock.length})
          </button>
          <button
            type="button"
            class={view() === 'license' ? 'active' : ''}
            aria-current={view() === 'license' ? 'page' : undefined}
            onClick={() => nav('license')}
          >
            {hi() ? 'लाइसेंस' : 'License'}
          </button>
        </nav>

        <div
          class={`sd-search-collapse${view() === 'stock' ? ' is-open' : ''}`}
          aria-hidden={view() !== 'stock'}
          // @ts-expect-error inert is supported in modern browsers
          inert={view() !== 'stock' ? '' : undefined}
        >
          <div class="sd-search-collapse-inner">
            <div class="sd-search-wrap">
              <input
                type="search"
                class="sd-search"
                placeholder={props.labels.searchPlaceholder}
                value={props.search}
                onInput={(e) => props.onSearch(e.currentTarget.value)}
                aria-label={props.labels.searchPlaceholder}
              />
              <span class="sd-search-count">
                {visible().length} / {props.stock.length}
              </span>
            </div>
          </div>
        </div>
      </div>

      <Show when={view() === 'home'}>
        <div class="sd-view-panel">
          <section class="sd-summary" aria-label={hi() ? 'फार्मेसी सारांश' : 'Pharmacy summary'}>
            <div class="sd-summary-grid">
              <div class="sd-stat">
                <span>{hi() ? 'दवाएँ सूचीबद्ध' : 'Medicines Listed'}</span>
                <strong>{props.stock.length}</strong>
              </div>
              <div class="sd-stat">
                <span>{props.labels.drugLicense}</span>
                <strong>
                  {comp().licNo}
                  {comp().licForm ? ` (${comp().licForm})` : ''}
                </strong>
              </div>
            </div>
            <Show when={comp().hours || comp().address}>
              <div class="sd-summary-meta">
                <Show when={comp().hours}>
                  <div>
                    <span>{props.labels.openingHours}</span>
                    <strong>{comp().hours}</strong>
                  </div>
                </Show>
                <Show when={comp().address}>
                  <div>
                    <span>{hi() ? 'पता' : 'Address'}</span>
                    <strong>{comp().address}</strong>
                  </div>
                </Show>
              </div>
            </Show>
            <div class="sd-summary-actions">
              <button type="button" class="sd-outline-btn" onClick={() => nav('license')}>
                {hi() ? 'लाइसेंस और नक्शा देखें' : 'View license & map'}
              </button>
            </div>
          </section>

          <section class="sd-pane" aria-label={hi() ? 'स्टॉक झलक' : 'Stock preview'}>
            <div class="sd-pane-head">
              <h3>{props.labels.stockTitle}</h3>
              <span class="sd-pane-count">
                {hi()
                  ? `${homePreview().length} / ${props.stock.length}`
                  : `${homePreview().length} of ${props.stock.length}`}
              </span>
            </div>
            <Show
              when={homePreview().length > 0}
              fallback={<p class="sd-empty">{props.labels.emptyCatalog}</p>}
            >
              <div class="sd-cards">
                <For each={homePreview()}>{(item) => renderCard(item)}</For>
              </div>
            </Show>
            <button type="button" class="sd-primary-btn" onClick={() => nav('stock')}>
              {hi()
                ? `पूरा स्टॉक देखें (${props.stock.length})`
                : `View all stock (${props.stock.length})`}
            </button>
          </section>
        </div>
      </Show>

      <Show when={view() === 'stock'}>
        <div class="sd-view-panel">
          <section class="sd-pane" aria-label={props.labels.stockTitle}>
            <Show
              when={visible().length > 0}
              fallback={
                <p class="sd-empty">
                  {props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}
                </p>
              }
            >
              <div class="sd-cards">
                <For each={visible()}>{(item) => renderCard(item)}</For>
              </div>
            </Show>
          </section>
        </div>
      </Show>

      <Show when={view() === 'license'}>
        <div class="sd-view-panel">
          <section class="sd-pane sd-lic">
            <div class="sd-lic-top">
              <span class="pill pill-unverified">{props.labels.unverified}</span>
            </div>

            <Show when={comp().pharmPhoto || comp().pharmacist || comp().pharmReg}>
              <div class="sd-pharm-row">
                <Show when={comp().pharmPhoto}>
                  <img
                    class={`sd-pharm-photo${props.perms.blurPhoto ? ' blurred' : ''}`}
                    src={comp().pharmPhoto}
                    alt={comp().pharmacist || props.labels.pharmacist}
                  />
                </Show>
                <div class="sd-pharm-info">
                  <span class="sd-pharm-label">{props.labels.pharmacist}</span>
                  <strong>{comp().pharmacist || '—'}</strong>
                  <Show when={comp().pharmReg}>
                    <span class="sd-pharm-reg">UPPC: {comp().pharmReg}</span>
                  </Show>
                </div>
              </div>
            </Show>

            <div class="sd-kv">
              <span>{props.labels.drugLicense}</span>
              <strong>{comp().licNo}</strong>
            </div>
            <Show when={comp().licForm}>
              <div class="sd-kv">
                <span>{hi() ? 'फॉर्म प्रकार' : 'Form Type'}</span>
                <strong>{comp().licForm}</strong>
              </div>
            </Show>
            <Show when={comp().licensee}>
              <div class="sd-kv">
                <span>{props.labels.licensee}</span>
                <strong>{comp().licensee}</strong>
              </div>
            </Show>
            <Show when={comp().licValid}>
              <div class="sd-kv">
                <span>{props.labels.licenseValidUpto}</span>
                <strong>{comp().licValid}</strong>
              </div>
            </Show>
            <Show when={comp().hours}>
              <div class="sd-kv">
                <span>{props.labels.openingHours}</span>
                <strong>{comp().hours}</strong>
              </div>
            </Show>
            <Show when={comp().pharmValid}>
              <div class="sd-kv">
                <span>{hi() ? 'फ़ार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</span>
                <strong>{comp().pharmValid}</strong>
              </div>
            </Show>
            <Show when={comp().address}>
              <div class="sd-kv">
                <span>{hi() ? 'पूरा पता' : 'Full Address'}</span>
                <strong>{comp().address}</strong>
              </div>
            </Show>
            <Show when={comp().updated}>
              <div class="sd-kv sd-kv-last">
                <span>{props.labels.updated}</span>
                <strong>{comp().updated}</strong>
              </div>
            </Show>
          </section>

          <section class="sd-pane sd-map-pane">
            <Show when={props.mapEmbedUrl}>
              <iframe
                src={props.mapEmbedUrl}
                title={name()}
                loading="lazy"
                referrerpolicy="no-referrer-when-downgrade"
              />
            </Show>
            <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
              <a
                class="sd-dir-btn"
                href={comp().mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {props.labels.getDirections}
              </a>
            </Show>
          </section>
        </div>
      </Show>
    </div>
  );
}
