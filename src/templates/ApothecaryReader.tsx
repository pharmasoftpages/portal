import '../styles/templates/apothecary-reader.css';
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

export function ApothecaryReader(props: StorefrontTemplateProps) {
  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);

  const hi = () => props.lang === 'hi';
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const phone = () => props.info.store_phone.trim();
  const isHospital = () => props.info.pharmacy_type === 'Hospital';

  const comp = createMemo(() => getComplianceFields(props));
  const previewStock = createMemo(() => getHomeStockSlice(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));

  const licSummary = () => {
    const c = comp();
    if (c.licNo === '—') return '—';
    return c.licForm ? `${c.licNo} · ${c.licForm}` : c.licNo;
  };

  const renderStockItem = (item: StorefrontTemplateProps['stock'][number]) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <li class="ar-item">
        <div class="ar-item-left">
          <strong>{item.brand_name || '—'}</strong>
          <span class="ar-item-salt">{item.generic_name || '—'}</span>
          <Show when={item.manufacturer_name}>
            <small>{item.manufacturer_name}</small>
          </Show>
        </div>
        <div class="ar-item-right">
          <span class="ar-price">{formatRupee(item.ptc)}</span>
          <Show when={isHospital() && item.ptr > 0}>
            <small class="ar-ptr">PTR {formatRupee(item.ptr)}</small>
          </Show>
          <span class={`ar-status ar-status-${tone()}`}>{item.stock_status || 'In Stock'}</span>
        </div>
      </li>
    );
  };

  const renderNav = () => (
    <nav class="ar-nav" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Store navigation'}>
      <button
        type="button"
        class={`ar-nav-btn ${view() === 'home' ? 'is-active' : ''}`}
        aria-current={view() === 'home' ? 'page' : undefined}
        onClick={() => nav('home')}
      >
        {hi() ? 'मुख्य' : 'Home'}
      </button>
      <button
        type="button"
        class={`ar-nav-btn ${view() === 'stock' ? 'is-active' : ''}`}
        aria-current={view() === 'stock' ? 'page' : undefined}
        onClick={() => nav('stock')}
      >
        {hi() ? 'स्टॉक' : 'Stock'}
      </button>
      <button
        type="button"
        class={`ar-nav-btn ${view() === 'license' ? 'is-active' : ''}`}
        aria-current={view() === 'license' ? 'page' : undefined}
        onClick={() => nav('license')}
      >
        {hi() ? 'लाइसेंस' : 'License'}
      </button>
    </nav>
  );

  return (
    <div class={`ar-shell ${view() === 'stock' ? 'ar-shell-stock' : ''}`}>
      {/* HOME VIEW */}
      <Show when={view() === 'home'}>
        {renderNav()}

        <header class="ar-header">
          <div class="ar-kicker">
            <span>{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
            <span class="ar-dot" aria-hidden="true">·</span>
            <span>{props.labels.unverified}</span>
          </div>
          <h2 class="ar-title">{name()}</h2>
          <Show when={comp().address}>
            <p class="ar-address">{comp().address}</p>
          </Show>

          <div class="ar-action-links">
            <Show when={!props.perms.maskSensitiveFields && phone()}>
              <a class="ar-link-primary" href={`tel:${phone().replace(/\s+/g, '')}`}>
                {hi() ? 'कॉल करें' : 'Call'} {phone()}
              </a>
            </Show>
            <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
              <a class="ar-link" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                {props.labels.getDirections}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ar-icon-arrow">
                  <line x1="7" y1="17" x2="17" y2="7" />
                  <polyline points="7 7 17 7 17 17" />
                </svg>
              </a>
            </Show>
          </div>
        </header>

        <section class="ar-summary" aria-label={hi() ? 'स्टोर सारांश' : 'Store summary'}>
          <dl class="ar-summary-grid">
            <div>
              <dt>{props.labels.drugLicense}</dt>
              <dd>{licSummary()}</dd>
            </div>
            <Show when={comp().hours}>
              <div>
                <dt>{props.labels.openingHours}</dt>
                <dd>{comp().hours}</dd>
              </div>
            </Show>
            <div>
              <dt>{hi() ? 'कुल दवाइयाँ' : 'Total Medicines'}</dt>
              <dd class="ar-tabular">{props.stock.length}</dd>
            </div>
          </dl>
          <button type="button" class="ar-text-btn" onClick={() => nav('license')}>
            {hi() ? 'लाइसेंस और फ़ार्मासिस्ट विवरण देखें' : 'View Licence & Pharmacist Details'}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ar-icon-arrow">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </section>

        <section class="ar-catalog">
          <div class="ar-cat-head">
            <h3>{props.labels.stockTitle}</h3>
            <span class="ar-cat-count">
              {props.stock.length > previewStock().length
                ? `${previewStock().length} / ${props.stock.length}`
                : props.stock.length}
            </span>
          </div>

          <Show
            when={props.stock.length > 0}
            fallback={<p class="ar-empty">{props.labels.emptyCatalog}</p>}
          >
            <ul class="ar-list">
              <For each={previewStock()}>{renderStockItem}</For>
            </ul>
            <button type="button" class="ar-view-all-btn" onClick={() => nav('stock')}>
              {hi()
                ? `सभी ${props.stock.length} दवाइयाँ देखें`
                : `View all ${props.stock.length} medicines`}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ar-icon-arrow">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </Show>
        </section>
      </Show>

      {/* STOCK VIEW (dedicated full-height route, sticky search/nav header) */}
      <Show when={view() === 'stock'}>
        <div class="ar-stock-sticky">
          <div class="ar-stock-topbar">
            <button type="button" class="ar-back-btn" onClick={() => nav('home')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              <span>{hi() ? 'मुख्य' : 'Home'}</span>
            </button>
            <div class="ar-stock-heading">
              <h2>{props.labels.stockTitle}</h2>
              <span class="ar-cat-count">{visible().length}</span>
            </div>
            <button type="button" class="ar-nav-inline-btn" onClick={() => nav('license')}>
              {hi() ? 'लाइसेंस' : 'License'}
            </button>
          </div>

          <div class="ar-search-wrap">
            <input
              type="search"
              class="ar-search-input"
              placeholder={props.labels.searchPlaceholder}
              value={props.search}
              onInput={(e) => props.onSearch(e.currentTarget.value)}
              aria-label={props.labels.searchPlaceholder}
            />
            <Show when={props.search}>
              <button type="button" class="ar-clear" onClick={() => props.onSearch('')} aria-label={hi() ? 'साफ़ करें' : 'Clear'}>
                {hi() ? 'साफ़ करें' : 'Clear'}
              </button>
            </Show>
          </div>
        </div>

        <section class="ar-catalog ar-catalog-full">
          <Show
            when={props.stock.length > 0}
            fallback={<p class="ar-empty">{props.labels.emptyCatalog}</p>}
          >
            <Show
              when={visible().length > 0}
              fallback={<p class="ar-empty">{props.labels.noResults}</p>}
            >
              <ul class="ar-list">
                <For each={visible()}>{renderStockItem}</For>
              </ul>
            </Show>
          </Show>
        </section>
      </Show>

      {/* LICENSE VIEW (dedicated UPFSDA compliance page) */}
      <Show when={view() === 'license'}>
        {renderNav()}

        <header class="ar-header">
          <div class="ar-kicker">
            <span>{hi() ? 'UPFSDA अनुपालन' : 'UPFSDA Compliance'}</span>
            <span class="ar-dot" aria-hidden="true">·</span>
            <span>{name()}</span>
          </div>
          <h2 class="ar-title">
            {hi() ? 'लाइसेंस और फ़ार्मासिस्ट विवरण' : 'Licence & Pharmacist Details'}
          </h2>
          <div class="ar-action-links">
            <button type="button" class="ar-back-btn" onClick={() => nav('home')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              <span>{hi() ? 'मुख्य पृष्ठ' : 'Back to Home'}</span>
            </button>
            <button type="button" class="ar-nav-inline-btn" onClick={() => nav('stock')}>
              {hi() ? 'स्टॉक देखें' : 'View Stock'}
            </button>
          </div>
        </header>

        <Show when={comp().pharmPhoto || comp().pharmacist || comp().pharmReg || comp().pharmValid}>
          <section class="ar-compliance-section">
            <h3 class="ar-section-title">{props.labels.pharmacist}</h3>
            <div class="ar-pharm-row">
              <Show when={comp().pharmPhoto}>
                <img
                  class={props.perms.blurPhoto ? 'blurred' : ''}
                  src={comp().pharmPhoto}
                  alt={comp().pharmacist || props.labels.pharmacist}
                />
              </Show>
              <div class="ar-pharm-meta">
                <strong>{comp().pharmacist || '—'}</strong>
                <Show when={comp().pharmReg}>
                  <span>
                    {hi() ? 'UPPC पंजीकरण सं.' : 'UPPC Reg No'}: {comp().pharmReg}
                  </span>
                </Show>
                <Show when={comp().pharmValid}>
                  <span>
                    {hi() ? 'फ़ार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}: {comp().pharmValid}
                  </span>
                </Show>
              </div>
            </div>
          </section>
        </Show>

        <section class="ar-compliance-section">
          <h3 class="ar-section-title">{hi() ? 'लाइसेंस रिकॉर्ड' : 'Licence Record'}</h3>
          <dl class="ar-dl">
            <div>
              <dt>{props.labels.drugLicense}</dt>
              <dd>{comp().licNo}</dd>
            </div>
            <Show when={comp().licForm}>
              <div>
                <dt>{hi() ? 'फ़ॉर्म प्रकार' : 'Form Type'}</dt>
                <dd>{comp().licForm}</dd>
              </div>
            </Show>
            <Show when={comp().licensee}>
              <div>
                <dt>{props.labels.licensee}</dt>
                <dd>{comp().licensee}</dd>
              </div>
            </Show>
            <Show when={comp().licValid}>
              <div>
                <dt>{props.labels.licenseValidUpto}</dt>
                <dd>{comp().licValid}</dd>
              </div>
            </Show>
            <Show when={comp().hours}>
              <div>
                <dt>{props.labels.openingHours}</dt>
                <dd>{comp().hours}</dd>
              </div>
            </Show>
            <Show when={comp().updated}>
              <div>
                <dt>{props.labels.updated}</dt>
                <dd>{comp().updated}</dd>
              </div>
            </Show>
            <Show when={comp().address}>
              <div class="ar-dl-wide">
                <dt>{hi() ? 'पूरा पता' : 'Full Address'}</dt>
                <dd>{comp().address}</dd>
              </div>
            </Show>
          </dl>
        </section>

        <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
          <section class="ar-compliance-section">
            <h3 class="ar-section-title">{hi() ? 'स्थान और दिशा-निर्देश' : 'Location & Directions'}</h3>
            <Show when={props.mapEmbedUrl}>
              <div class="ar-map">
                <iframe
                  src={props.mapEmbedUrl}
                  title={name()}
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                />
              </div>
            </Show>
            <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
              <a class="ar-link-primary ar-directions-btn" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                {props.labels.getDirections}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ar-icon-arrow">
                  <line x1="7" y1="17" x2="17" y2="7" />
                  <polyline points="7 7 17 7 17 17" />
                </svg>
              </a>
            </Show>
          </section>
        </Show>
      </Show>
    </div>
  );
}
