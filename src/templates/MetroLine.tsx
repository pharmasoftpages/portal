import '../styles/templates/metro-line.css';
import { createMemo, For, Match, Show, Switch } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import {
  classifyStockStatus,
  filterStockItems,
  formatRupee,
  getComplianceFields,
  getHomeStockSlice,
  type StorefrontTemplateProps,
  type StorefrontViewMode,
} from './shared';

export function MetroLine(props: StorefrontTemplateProps) {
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

  const renderNav = () => (
    <nav class="ml-nav" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Storefront navigation'}>
      <button
        type="button"
        class={`ml-nav-btn ${view() === 'home' ? 'active' : ''}`}
        aria-current={view() === 'home' ? 'page' : undefined}
        onClick={() => nav('home')}
      >
        {hi() ? 'होम' : 'Home'}
      </button>
      <button
        type="button"
        class={`ml-nav-btn ${view() === 'stock' ? 'active' : ''}`}
        aria-current={view() === 'stock' ? 'page' : undefined}
        onClick={() => nav('stock')}
      >
        {hi() ? 'स्टॉक' : 'Stock'} ({props.stock.length})
      </button>
      <button
        type="button"
        class={`ml-nav-btn ${view() === 'license' ? 'active' : ''}`}
        aria-current={view() === 'license' ? 'page' : undefined}
        onClick={() => nav('license')}
      >
        {hi() ? 'लाइसेंस' : 'License'}
      </button>
    </nav>
  );

  const renderRow = (item: StorefrontTemplateProps['stock'][number]) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <article class="ml-row">
        <div class="ml-row-info">
          <strong>{item.brand_name || '—'}</strong>
          <span>{item.generic_name || '—'}{item.manufacturer_name ? ` · ${item.manufacturer_name}` : ''}</span>
        </div>
        <div class="ml-row-right">
          <span class="ml-price">{formatRupee(item.ptc)}</span>
          <Show when={isHospital() && item.ptr > 0}><small>PTR {formatRupee(item.ptr)}</small></Show>
          <em class={`ml-dot ml-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
        </div>
      </article>
    );
  };

  return (
    <div class={`ml-shell ml-view-${view()}`}>
      <Switch>
        <Match when={view() === 'stock'}>
          <div class="ml-stock-sticky">
            <div class="ml-stripe" />
            <div class="ml-stock-bar-in">
              <div class="ml-stock-top">
                <button type="button" class="ml-nav-btn ml-back-btn" onClick={() => nav('home')}>
                  {hi() ? 'होम' : 'Back / Home'}
                </button>
                <div class="ml-stock-title">
                  <strong>{props.labels.stockTitle}</strong>
                  <span>{visible().length} / {props.stock.length}</span>
                </div>
                <button type="button" class="ml-nav-btn" onClick={() => nav('license')}>
                  {hi() ? 'लाइसेंस' : 'License'}
                </button>
              </div>
              <div class="ml-bar">
                <input
                  type="search"
                  class="ml-search"
                  placeholder={props.labels.searchPlaceholder}
                  aria-label={props.labels.searchPlaceholder}
                  value={props.search}
                  onInput={(e) => props.onSearch(e.currentTarget.value)}
                />
              </div>
            </div>
          </div>

          <section class="ml-board" aria-label={props.labels.stockTitle}>
            <Show
              when={visible().length > 0}
              fallback={<p class="ml-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}
            >
              <For each={visible()}>{(item) => renderRow(item)}</For>
            </Show>
          </section>
        </Match>

        <Match when={view() === 'license'}>
          <header class="ml-header">
            <div class="ml-stripe" />
            {renderNav()}
            <div class="ml-head-in">
              <div class="ml-kicker">{hi() ? 'यूपीएफएसडीए अनुपालन विवरण' : 'UPFSDA Compliance Record'}</div>
              <h2>{name()}</h2>
              <Show when={comp().address}><p>{comp().address}</p></Show>
              <div class="ml-actions">
                <button type="button" class="ml-btn ml-btn-blk" onClick={() => nav('home')}>
                  {hi() ? 'होम पर वापस' : 'Back / Home'}
                </button>
                <button type="button" class="ml-btn ml-btn-red" onClick={() => nav('stock')}>
                  {hi() ? `पूरा स्टॉक देखें (${props.stock.length})` : `View Stock (${props.stock.length})`}
                </button>
              </div>
            </div>
          </header>

          <section class="ml-board" aria-label={hi() ? 'लाइसेंस विवरण' : 'Drug License Details'}>
            <div class="ml-board-head">
              <strong>{hi() ? 'लाइसेंस एवं स्टोर विवरण' : 'License & Store Details'}</strong>
            </div>
            <dl class="ml-comp-grid">
              <div class="ml-comp-item">
                <dt>{props.labels.drugLicense}</dt>
                <dd>{comp().licNo}</dd>
              </div>
              <div class="ml-comp-item">
                <dt>{hi() ? 'फॉर्म प्रकार' : 'Form Type'}</dt>
                <dd>{comp().licForm || '—'}</dd>
              </div>
              <div class="ml-comp-item">
                <dt>{props.labels.licensee}</dt>
                <dd>{comp().licensee || '—'}</dd>
              </div>
              <div class="ml-comp-item">
                <dt>{props.labels.licenseValidUpto}</dt>
                <dd>{comp().licValid || '—'}</dd>
              </div>
              <div class="ml-comp-item">
                <dt>{props.labels.openingHours}</dt>
                <dd>{comp().hours || '—'}</dd>
              </div>
              <div class="ml-comp-item">
                <dt>{props.labels.updated}</dt>
                <dd>{comp().updated || '—'}</dd>
              </div>
              <div class="ml-comp-item ml-comp-full">
                <dt>{hi() ? 'पूरा पता' : 'Full Address'}</dt>
                <dd>{comp().address || '—'}</dd>
              </div>
            </dl>
          </section>

          <section class="ml-board" aria-label={props.labels.pharmacist}>
            <div class="ml-board-head">
              <strong>{props.labels.pharmacist}</strong>
            </div>
            <div class="ml-pharm-card">
              <Show when={comp().pharmPhoto}>
                <img
                  class={`ml-pharm-photo tpl-pharm-thumb ${props.perms.blurPhoto ? 'blurred' : ''}`}
                  src={comp().pharmPhoto}
                  alt={comp().pharmacist || props.labels.pharmacist}
                />
              </Show>
              <dl class="ml-comp-grid ml-pharm-fields">
                <div class="ml-comp-item ml-comp-full">
                  <dt>{hi() ? 'फार्मासिस्ट नाम' : 'Pharmacist Name'}</dt>
                  <dd>{comp().pharmacist || '—'}</dd>
                </div>
                <div class="ml-comp-item">
                  <dt>{hi() ? 'UPPC पंजीकरण संख्या' : 'UPPC Reg No'}</dt>
                  <dd>{comp().pharmReg || '—'}</dd>
                </div>
                <div class="ml-comp-item">
                  <dt>{hi() ? 'फार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</dt>
                  <dd>{comp().pharmValid || '—'}</dd>
                </div>
              </dl>
            </div>
          </section>

          <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
            <section class="ml-board" aria-label={props.labels.getDirections}>
              <div class="ml-board-head">
                <strong>{props.labels.getDirections}</strong>
              </div>
              <Show when={props.mapEmbedUrl}>
                <div class="tpl-map-frame ml-map-frame">
                  <iframe
                    src={props.mapEmbedUrl}
                    title={comp().address || name()}
                    loading="lazy"
                    referrerpolicy="no-referrer-when-downgrade"
                  />
                </div>
              </Show>
              <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                <div class="ml-map-actions">
                  <a class="ml-btn ml-btn-red" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                    {props.labels.getDirections}
                  </a>
                </div>
              </Show>
            </section>
          </Show>
        </Match>

        <Match when={true}>
          <header class="ml-header">
            <div class="ml-stripe" />
            {renderNav()}
            <div class="ml-head-in">
              <div class="ml-kicker">{props.labels.pharmacySuffix(props.info.pharmacy_type)} / {props.labels.unverified}</div>
              <h2>{name()}</h2>
              <Show when={address()}><p>{address()}</p></Show>
              <div class="ml-meta">
                <span><strong>{props.labels.drugLicense}:</strong> {comp().licNo}</span>
                <Show when={comp().hours}>
                  <span><strong>{props.labels.openingHours}:</strong> {comp().hours}</span>
                </Show>
                <Show when={comp().pharmacist}>
                  <span><strong>{props.labels.pharmacist}:</strong> {comp().pharmacist}</span>
                </Show>
              </div>
              <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
                <div class="ml-actions">
                  <Show when={phone()}>
                    <a class="ml-btn ml-btn-red" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a>
                  </Show>
                  <Show when={mapsUrl()}>
                    <a class="ml-btn ml-btn-blk" href={mapsUrl()} target="_blank" rel="noopener noreferrer">
                      {props.labels.getDirections}
                    </a>
                  </Show>
                </div>
              </Show>
            </div>
          </header>

          <section class="ml-board" aria-label={props.labels.stockTitle}>
            <div class="ml-board-head">
              <strong>{props.labels.stockTitle}</strong>
              <span class="ml-board-count">
                {preview().length} / {props.stock.length}
              </span>
            </div>
            <Show
              when={preview().length > 0}
              fallback={<p class="ml-empty">{props.labels.emptyCatalog}</p>}
            >
              <For each={preview()}>{(item) => renderRow(item)}</For>
            </Show>
            <div class="ml-board-foot">
              <button type="button" class="ml-more-btn" onClick={() => nav('stock')}>
                {hi() ? `पूरा स्टॉक देखें (${props.stock.length})` : `View all stock (${props.stock.length})`}
              </button>
              <button type="button" class="ml-sub-btn" onClick={() => nav('license')}>
                {hi() ? 'लाइसेंस व पता' : 'License & Address'}
              </button>
            </div>
          </section>
        </Match>
      </Switch>
    </div>
  );
}
