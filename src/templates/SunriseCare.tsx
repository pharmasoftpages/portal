import '../styles/templates/sunrise-care.css';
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

export function SunriseCare(props: StorefrontTemplateProps) {
  const hi = () => props.lang === 'hi';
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
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));
  const homePreview = createMemo(() => getHomeStockSlice(props.stock));
  const comp = createMemo(() => getComplianceFields(props));

  const renderStockCard = (item: StockItem) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <article class="sc-card">
        <div class="sc-card-main">
          <strong>{item.brand_name || '—'}</strong>
          <span>{item.generic_name || '—'}</span>
          <Show when={item.manufacturer_name}><small>{item.manufacturer_name}</small></Show>
        </div>
        <div class="sc-right">
          <b>{formatRupee(item.ptc)}</b>
          <Show when={isHospital() && item.ptr > 0}><small>PTR {formatRupee(item.ptr)}</small></Show>
          <em class={`sc-tone-${tone()}`}>{item.stock_status || (hi() ? 'उपलब्ध' : 'In Stock')}</em>
        </div>
      </article>
    );
  };

  const renderNav = () => (
    <nav class="sc-nav" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Store navigation'}>
      <button
        type="button"
        class={`sc-nav-btn ${view() === 'home' ? 'is-active' : ''}`}
        aria-current={view() === 'home' ? 'page' : undefined}
        onClick={() => nav('home')}
      >
        {hi() ? 'होम' : 'Home'}
      </button>
      <button
        type="button"
        class={`sc-nav-btn ${view() === 'stock' ? 'is-active' : ''}`}
        aria-current={view() === 'stock' ? 'page' : undefined}
        onClick={() => nav('stock')}
      >
        {hi() ? 'स्टॉक' : 'Stock'} ({props.stock.length})
      </button>
      <button
        type="button"
        class={`sc-nav-btn ${view() === 'license' ? 'is-active' : ''}`}
        aria-current={view() === 'license' ? 'page' : undefined}
        onClick={() => nav('license')}
      >
        {hi() ? 'लाइसेंस' : 'License'}
      </button>
    </nav>
  );

  return (
    <div class="sc-shell" data-view={view()}>
      <Show when={view() === 'home'}>
        {renderNav()}

        <header class="sc-hero">
          <div class="sc-bubble">{hi() ? 'नमस्ते! दवा उपलब्धता नीचे देखें' : 'Welcome! Check live medicine availability below'}</div>
          <h2>{name()}</h2>
          <Show when={address()}><p class="sc-addr">{address()}</p></Show>
          <div class="sc-pills">
            <span class="sc-chip">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
            <span class="sc-chip">{props.labels.unverified}</span>
            <Show when={comp().hours}><span class="sc-chip">{comp().hours}</span></Show>
          </div>
          <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
            <div class="sc-actions">
              <Show when={phone()}><a class="sc-btn sc-btn-w" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a></Show>
              <Show when={mapsUrl()}><a class="sc-btn sc-btn-g" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a></Show>
            </div>
          </Show>
        </header>

        <section class="sc-overview" aria-label={hi() ? 'स्टोर सारांश' : 'Store overview'}>
          <div class="sc-overview-item">
            <span class="sc-label">{props.labels.drugLicense}</span>
            <strong>{comp().licNo}<Show when={comp().licForm}> ({comp().licForm})</Show></strong>
          </div>
          <div class="sc-overview-item">
            <span class="sc-label">{props.labels.pharmacist}</span>
            <strong>{comp().pharmacist || '—'}</strong>
          </div>
          <div class="sc-overview-item">
            <span class="sc-label">{hi() ? 'सूचीबद्ध दवाएं' : 'Medicines Listed'}</span>
            <strong>{props.stock.length}</strong>
          </div>
          <Show when={comp().updated}>
            <div class="sc-overview-item">
              <span class="sc-label">{props.labels.updated}</span>
              <strong>{comp().updated}</strong>
            </div>
          </Show>
        </section>

        <section class="sc-preview" aria-label={props.labels.stockTitle}>
          <div class="sc-section-head">
            <h3>{props.labels.stockTitle}</h3>
            <span class="sc-count-pill">{props.stock.length}</span>
          </div>

          <div class="sc-list">
            <Show when={homePreview().length > 0} fallback={<p class="sc-empty">{props.labels.emptyCatalog}</p>}>
              <For each={homePreview()}>{(item) => renderStockCard(item)}</For>
            </Show>
          </div>

          <div class="sc-preview-actions">
            <button type="button" class="sc-cta-btn" onClick={() => nav('stock')}>
              {hi() ? `पूरा स्टॉक देखें (${props.stock.length})` : `View all stock (${props.stock.length})`}
            </button>
            <button type="button" class="sc-ghost-btn" onClick={() => nav('license')}>
              {hi() ? 'लाइसेंस व पता देखें' : 'License & location'}
            </button>
          </div>
        </section>
      </Show>

      <Show when={view() === 'stock'}>
        <div class="sc-stock-sticky">
          <div class="sc-stock-bar">
            <button type="button" class="sc-nav-btn" onClick={() => nav('home')}>
              <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12.5 4.5L7 10l5.5 5.5" />
              </svg>
              <span>{hi() ? 'होम' : 'Home'}</span>
            </button>
            <div class="sc-stock-title">
              <h2>{props.labels.stockTitle}</h2>
              <span class="sc-count-pill">{visible().length} / {props.stock.length}</span>
            </div>
            <button type="button" class="sc-nav-btn" onClick={() => nav('license')}>
              {hi() ? 'लाइसेंस' : 'License'}
            </button>
          </div>
          <input
            type="search"
            class="sc-search"
            placeholder={props.labels.searchPlaceholder}
            aria-label={props.labels.searchPlaceholder}
            value={props.search}
            onInput={(e) => props.onSearch(e.currentTarget.value)}
          />
        </div>

        <section class="sc-list" aria-label={props.labels.stockTitle}>
          <Show when={visible().length > 0} fallback={<p class="sc-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}>
            <For each={visible()}>{(item) => renderStockCard(item)}</For>
          </Show>
        </section>
      </Show>

      <Show when={view() === 'license'}>
        {renderNav()}

        <header class="sc-hero sc-lic-hero">
          <div class="sc-bubble">{hi() ? 'UPFSDA अनुपालन विवरण' : 'UPFSDA Compliance Details'}</div>
          <h2>{name()}</h2>
          <Show when={comp().updated}>
            <p class="sc-addr">{props.labels.updated}: {comp().updated}</p>
          </Show>
        </header>

        <section class="sc-panel" aria-label={props.labels.drugLicense}>
          <h3 class="sc-panel-title">{hi() ? 'लाइसेंस एवं स्टोर विवरण' : 'License & Store Details'}</h3>
          <dl class="sc-dl">
            <div class="sc-dl-row">
              <dt>{props.labels.drugLicense}</dt>
              <dd>{comp().licNo}</dd>
            </div>
            <div class="sc-dl-row">
              <dt>{hi() ? 'फॉर्म प्रकार' : 'Form Type'}</dt>
              <dd>{comp().licForm || '—'}</dd>
            </div>
            <div class="sc-dl-row">
              <dt>{props.labels.licensee}</dt>
              <dd>{comp().licensee || '—'}</dd>
            </div>
            <div class="sc-dl-row">
              <dt>{props.labels.licenseValidUpto}</dt>
              <dd>{comp().licValid || '—'}</dd>
            </div>
            <div class="sc-dl-row">
              <dt>{props.labels.openingHours}</dt>
              <dd>{comp().hours || '—'}</dd>
            </div>
            <div class="sc-dl-row sc-dl-wide">
              <dt>{hi() ? 'पूरा पता' : 'Full Address'}</dt>
              <dd>{comp().address || '—'}</dd>
            </div>
            <div class="sc-dl-row">
              <dt>{props.labels.updated}</dt>
              <dd>{comp().updated || '—'}</dd>
            </div>
          </dl>
        </section>

        <section class="sc-panel" aria-label={props.labels.pharmacist}>
          <h3 class="sc-panel-title">{props.labels.pharmacist}</h3>
          <div class="sc-pharm-card">
            <Show when={comp().pharmPhoto}>
              <img
                class={`sc-pharm-photo ${props.perms.blurPhoto ? 'blurred' : ''}`}
                src={comp().pharmPhoto}
                alt={comp().pharmacist || props.labels.pharmacist}
              />
            </Show>
            <dl class="sc-dl sc-pharm-dl">
              <div class="sc-dl-row">
                <dt>{props.labels.pharmacist}</dt>
                <dd>{comp().pharmacist || '—'}</dd>
              </div>
              <div class="sc-dl-row">
                <dt>{hi() ? 'UPPC पंजीकरण सं.' : 'UPPC Reg No'}</dt>
                <dd>{comp().pharmReg || '—'}</dd>
              </div>
              <div class="sc-dl-row">
                <dt>{hi() ? 'फार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</dt>
                <dd>{comp().pharmValid || '—'}</dd>
              </div>
            </dl>
          </div>
        </section>

        <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
          <section class="sc-panel" aria-label={props.labels.getDirections}>
            <h3 class="sc-panel-title">{props.labels.getDirections}</h3>
            <Show when={props.mapEmbedUrl}>
              <div class="sc-map-frame">
                <iframe
                  src={props.mapEmbedUrl}
                  title={comp().address || name()}
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                />
              </div>
            </Show>
            <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
              <a class="sc-cta-btn sc-map-link" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                {props.labels.getDirections}
              </a>
            </Show>
          </section>
        </Show>

        <div class="sc-preview-actions">
          <button type="button" class="sc-ghost-btn" onClick={() => nav('home')}>
            {hi() ? 'होम पर लौटें' : 'Back to Home'}
          </button>
          <button type="button" class="sc-cta-btn" onClick={() => nav('stock')}>
            {hi() ? `स्टॉक देखें (${props.stock.length})` : `View Stock (${props.stock.length})`}
          </button>
        </div>
      </Show>
    </div>
  );
}
