import '../styles/templates/bold-mono.css';
import { createMemo, createSignal, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import {
  classifyStockStatus,
  countStockStatuses,
  filterStockItems,
  formatRupee,
  getComplianceFields,
  getHomeStockSlice,
  type StockStatusFilter,
  type StorefrontTemplateProps,
  type StorefrontViewMode,
} from './shared';

export function BoldMono(props: StorefrontTemplateProps) {
  const [statusFilter, setStatusFilter] = createSignal<StockStatusFilter>('all');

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

  const counts = createMemo(() => countStockStatuses(props.stock));
  const homePreview = createMemo(() => getHomeStockSlice(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, statusFilter()));
  const comp = createMemo(() => getComplianceFields(props));

  const renderStockRow = (item: StorefrontTemplateProps['stock'][number]) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <article class="bm-row">
        <div class="bm-name">
          <strong>{item.brand_name || '—'}</strong>
          <span>{item.generic_name || '—'}</span>
          <Show when={item.manufacturer_name}>
            <span>{item.manufacturer_name}</span>
          </Show>
        </div>
        <div class="bm-price">
          <b>{formatRupee(item.ptc)}</b>
          <Show when={isHospital() && item.ptr > 0}>
            <small>PTR {formatRupee(item.ptr)}</small>
          </Show>
          <em class={`bm-tone-${tone()}`}>{item.stock_status || 'IN'}</em>
        </div>
      </article>
    );
  };

  const NavBar = () => (
    <nav class="bm-nav" aria-label={hi() ? 'नेविगेशन' : 'Navigation'}>
      <button
        type="button"
        class={`bm-nav-btn ${view() === 'home' ? 'is-active' : ''}`}
        aria-current={view() === 'home' ? 'page' : undefined}
        onClick={() => nav('home')}
      >
        {hi() ? 'होम' : 'HOME'}
      </button>
      <button
        type="button"
        class={`bm-nav-btn ${view() === 'stock' ? 'is-active' : ''}`}
        aria-current={view() === 'stock' ? 'page' : undefined}
        onClick={() => nav('stock')}
      >
        {hi() ? 'स्टॉक' : 'STOCK'} ({props.stock.length})
      </button>
      <button
        type="button"
        class={`bm-nav-btn ${view() === 'license' ? 'is-active' : ''}`}
        aria-current={view() === 'license' ? 'page' : undefined}
        onClick={() => nav('license')}
      >
        {hi() ? 'लाइसेंस' : 'LICENSE'}
      </button>
    </nav>
  );

  return (
    <div class={`bm-shell bm-view-${view()}`}>
      <Show when={view() === 'home'}>
        <NavBar />

        <header class="bm-head">
          <div class="bm-top">
            <span>{props.labels.pharmacySuffix(props.info.pharmacy_type).toUpperCase()}</span>
            <span class="bm-status">{props.labels.unverified.toUpperCase()}</span>
          </div>
          <h2>{name()}</h2>
          <Show when={address()}>
            <p>{address()}</p>
          </Show>
          <div class="bm-grid-meta">
            <div>
              <small>{props.labels.drugLicense}</small>
              <strong>
                {comp().licNo}
                <Show when={comp().licForm}> ({comp().licForm})</Show>
              </strong>
              <Show when={comp().licValid}>
                <small class="bm-sub-line">{props.labels.licenseValidUpto}: {comp().licValid}</small>
              </Show>
            </div>
            <div>
              <small>{props.labels.pharmacist}</small>
              <strong>{comp().pharmacist || '—'}</strong>
              <Show when={comp().pharmReg}>
                <small class="bm-sub-line">UPPC: {comp().pharmReg}</small>
              </Show>
            </div>
            <Show when={comp().hours}>
              <div>
                <small>{props.labels.openingHours}</small>
                <strong>{comp().hours}</strong>
              </div>
            </Show>
            <Show when={comp().updated}>
              <div>
                <small>{props.labels.updated}</small>
                <strong>{comp().updated}</strong>
              </div>
            </Show>
          </div>
          <div class="bm-acts">
            <Show when={!props.perms.maskSensitiveFields && phone()}>
              <a class="bm-btn bm-btn-acc" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a>
            </Show>
            <Show when={!props.perms.maskSensitiveFields && mapsUrl()}>
              <a class="bm-btn" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a>
            </Show>
            <button type="button" class="bm-btn" onClick={() => nav('license')}>
              {hi() ? 'लाइसेंस विवरण' : 'LICENSE DETAILS'}
            </button>
          </div>
        </header>

        <section class="bm-stats" aria-label={hi() ? 'स्टॉक सारांश' : 'Stock summary'}>
          <div class="bm-stat">
            <small>{hi() ? 'कुल' : 'TOTAL'}</small>
            <strong>{counts().all}</strong>
          </div>
          <div class="bm-stat">
            <small>{hi() ? 'उपलब्ध' : 'IN STOCK'}</small>
            <strong class="bm-tone-in">{counts().in}</strong>
          </div>
          <div class="bm-stat">
            <small>{hi() ? 'कम' : 'LOW'}</small>
            <strong class="bm-tone-low">{counts().low}</strong>
          </div>
          <div class="bm-stat">
            <small>{hi() ? 'समाप्त' : 'OUT'}</small>
            <strong class="bm-tone-out">{counts().out}</strong>
          </div>
        </section>

        <section class="bm-preview" aria-label={props.labels.stockTitle}>
          <div class="bm-section-bar">
            <h3>{props.labels.stockTitle.toUpperCase()}</h3>
            <span>{homePreview().length} / {props.stock.length}</span>
          </div>

          <div class="bm-table">
            <Show
              when={homePreview().length > 0}
              fallback={<p class="bm-empty">{props.labels.emptyCatalog}</p>}
            >
              <For each={homePreview()}>{(item) => renderStockRow(item)}</For>
            </Show>
          </div>

          <div class="bm-preview-acts">
            <button type="button" class="bm-btn bm-btn-acc bm-btn-block" onClick={() => nav('stock')}>
              {hi() ? `पूरा स्टॉक देखें (${props.stock.length})` : `View all stock (${props.stock.length})`}
            </button>
            <button type="button" class="bm-btn bm-btn-block" onClick={() => nav('license')}>
              {hi() ? 'UPFSDA लाइसेंस और पता' : 'UPFSDA license & address'}
            </button>
          </div>
        </section>
      </Show>

      <Show when={view() === 'stock'}>
        <div class="bm-sticky-bar">
          <div class="bm-sticky-nav">
            <button type="button" class="bm-btn bm-btn-sm" onClick={() => nav('home')}>
              ← {hi() ? 'होम' : 'HOME'}
            </button>
            <span class="bm-sticky-title">{props.labels.stockTitle.toUpperCase()}</span>
            <button type="button" class="bm-btn bm-btn-sm" onClick={() => nav('license')}>
              {hi() ? 'लाइसेंस' : 'LICENSE'}
            </button>
          </div>

          <input
            type="search"
            class="bm-search"
            placeholder={props.labels.searchPlaceholder}
            value={props.search}
            onInput={(e) => props.onSearch(e.currentTarget.value)}
            aria-label={props.labels.searchPlaceholder}
          />

          <div class="bm-filters" role="group" aria-label={hi() ? 'उपलब्धता फ़िल्टर' : 'Filter by availability'}>
            <button
              type="button"
              class={`bm-chip ${statusFilter() === 'all' ? 'is-active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              {hi() ? 'सभी' : 'ALL'} ({counts().all})
            </button>
            <button
              type="button"
              class={`bm-chip ${statusFilter() === 'in' ? 'is-active' : ''}`}
              onClick={() => setStatusFilter('in')}
            >
              {hi() ? 'उपलब्ध' : 'IN'} ({counts().in})
            </button>
            <button
              type="button"
              class={`bm-chip ${statusFilter() === 'low' ? 'is-active' : ''}`}
              onClick={() => setStatusFilter('low')}
            >
              {hi() ? 'कम' : 'LOW'} ({counts().low})
            </button>
            <button
              type="button"
              class={`bm-chip ${statusFilter() === 'out' ? 'is-active' : ''}`}
              onClick={() => setStatusFilter('out')}
            >
              {hi() ? 'समाप्त' : 'OUT'} ({counts().out})
            </button>
          </div>

          <div class="bm-count">
            {hi()
              ? `${visible().length} / ${props.stock.length} आइटम`
              : `${visible().length} / ${props.stock.length} items`}
          </div>
        </div>

        <section class="bm-table" aria-label={props.labels.stockTitle}>
          <Show
            when={visible().length > 0}
            fallback={<p class="bm-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}
          >
            <For each={visible()}>{(item) => renderStockRow(item)}</For>
          </Show>
        </section>
      </Show>

      <Show when={view() === 'license'}>
        <NavBar />

        <header class="bm-head">
          <div class="bm-top">
            <span>{hi() ? 'UPFSDA अनुपालन' : 'UPFSDA COMPLIANCE'}</span>
            <span class="bm-status">{props.labels.unverified.toUpperCase()}</span>
          </div>
          <h2>{name()}</h2>
          <Show when={comp().address}>
            <p>{comp().address}</p>
          </Show>
        </header>

        <section class="bm-card bm-pharm-card" aria-label={props.labels.pharmacist}>
          <Show when={comp().pharmPhoto}>
            <img
              class={`tpl-pharm-thumb bm-pharm-photo ${props.perms.blurPhoto ? 'blurred' : ''}`}
              src={comp().pharmPhoto}
              alt={comp().pharmacist || props.labels.pharmacist}
            />
          </Show>
          <div class="bm-pharm-info">
            <small>{props.labels.pharmacist.toUpperCase()}</small>
            <strong>{comp().pharmacist || '—'}</strong>
            <div class="bm-pharm-meta">
              <span>{hi() ? 'UPPC पंजीकरण' : 'UPPC Reg No'}: {comp().pharmReg || '—'}</span>
              <span>{hi() ? 'वैधता' : 'Valid Upto'}: {comp().pharmValid || '—'}</span>
            </div>
          </div>
        </section>

        <section class="bm-card" aria-label={hi() ? 'लाइसेंस विवरण' : 'License details'}>
          <div class="bm-card-title">{hi() ? 'लाइसेंस और रिकॉर्ड विवरण' : 'LICENSE & RECORD DETAILS'}</div>
          <dl class="bm-kv-grid">
            <div class="bm-kv">
              <dt>{props.labels.drugLicense}</dt>
              <dd>{comp().licNo}</dd>
            </div>
            <div class="bm-kv">
              <dt>{hi() ? 'फ़ॉर्म प्रकार' : 'Form Type'}</dt>
              <dd>{comp().licForm || '—'}</dd>
            </div>
            <div class="bm-kv">
              <dt>{props.labels.licensee}</dt>
              <dd>{comp().licensee || '—'}</dd>
            </div>
            <div class="bm-kv">
              <dt>{props.labels.licenseValidUpto}</dt>
              <dd>{comp().licValid || '—'}</dd>
            </div>
            <div class="bm-kv">
              <dt>{props.labels.openingHours}</dt>
              <dd>{comp().hours || '—'}</dd>
            </div>
            <div class="bm-kv">
              <dt>{props.labels.updated}</dt>
              <dd>{comp().updated || '—'}</dd>
            </div>
            <div class="bm-kv bm-kv-wide">
              <dt>{hi() ? 'पूरा पता' : 'Full Address'}</dt>
              <dd>{comp().address || '—'}</dd>
            </div>
          </dl>

          <Show when={!props.perms.maskSensitiveFields && (phone() || comp().mapsUrl)}>
            <div class="bm-acts">
              <Show when={phone()}>
                <a class="bm-btn bm-btn-acc" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a>
              </Show>
              <Show when={comp().mapsUrl}>
                <a class="bm-btn" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                  {props.labels.getDirections}
                </a>
              </Show>
            </div>
          </Show>
        </section>

        <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
          <section class="bm-table" aria-label={props.labels.getDirections}>
            <div class="tpl-map-frame">
              <Show when={props.mapEmbedUrl}>
                <iframe
                  src={props.mapEmbedUrl}
                  title={comp().address || name()}
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                />
              </Show>
              <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                <a class="tpl-map-link" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                  {props.labels.getDirections}
                </a>
              </Show>
            </div>
          </section>
        </Show>

        <div class="bm-preview-acts">
          <button type="button" class="bm-btn bm-btn-block" onClick={() => nav('home')}>
            ← {hi() ? 'होम पर वापस' : 'Back to home'}
          </button>
          <button type="button" class="bm-btn bm-btn-acc bm-btn-block" onClick={() => nav('stock')}>
            {hi() ? `पूरा स्टॉक देखें (${props.stock.length})` : `View all stock (${props.stock.length})`}
          </button>
        </div>
      </Show>
    </div>
  );
}
