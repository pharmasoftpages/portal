import '../styles/templates/compact-dense.css';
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

export function CompactDense(props: StorefrontTemplateProps) {
  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const phone = () => props.info.store_phone.trim();
  const isHospital = () => props.info.pharmacy_type === 'Hospital';
  const hi = () => props.lang === 'hi';
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));
  const preview = createMemo(() => getHomeStockSlice(props.stock));
  const comp = createMemo(() => getComplianceFields(props));

  const renderStockRow = (item: StorefrontTemplateProps['stock'][number]) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <div class={`cd-row ${isHospital() ? 'cd-row-hosp' : ''}`}>
        <div class="cd-name">
          <strong>{item.brand_name || '—'}</strong>
          <span>{item.generic_name || '—'}{item.manufacturer_name ? ` · ${item.manufacturer_name}` : ''}</span>
        </div>
        <Show when={isHospital()}>
          <span class="cd-mono cd-ptr">{item.ptr > 0 ? formatRupee(item.ptr) : '—'}</span>
        </Show>
        <span class="cd-mono cd-ptc">{formatRupee(item.ptc)}</span>
        <span
          class={`cd-dot cd-tone-${tone()}`}
          title={item.stock_status || 'In Stock'}
          aria-label={item.stock_status || 'In Stock'}
        />
      </div>
    );
  };

  return (
    <div class="cd-shell">
      <Show when={view() === 'home'}>
        <header class="cd-head">
          <div class="tpl-pharm-row">
            <Show when={comp().pharmPhoto}>
              <img
                class={`tpl-pharm-thumb ${props.perms.blurPhoto ? 'blurred' : ''}`}
                src={comp().pharmPhoto}
                alt={comp().pharmacist || props.labels.pharmacist}
              />
            </Show>
            <div class="tpl-pharm-copy">
              <h2>{name()}</h2>
              <p>
                {comp().licNo}
                <Show when={comp().licForm}> ({comp().licForm})</Show>
              </p>
              <Show when={comp().address}><small>{comp().address}</small></Show>
            </div>
          </div>
          <Show when={!props.perms.maskSensitiveFields && (phone() || comp().mapsUrl)}>
            <div class="cd-acts">
              <Show when={phone()}>
                <a href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a>
              </Show>
              <Show when={comp().mapsUrl}>
                <a href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a>
              </Show>
            </div>
          </Show>
        </header>

        <nav class="cd-nav" aria-label={hi() ? 'नेविगेशन' : 'Navigation'}>
          <button type="button" class="cd-nav-btn active" aria-current="page" onClick={() => nav('home')}>
            {hi() ? 'होम' : 'Home'}
          </button>
          <button type="button" class="cd-nav-btn" onClick={() => nav('stock')}>
            {hi() ? `स्टॉक (${props.stock.length})` : `Stock (${props.stock.length})`}
          </button>
          <button type="button" class="cd-nav-btn" onClick={() => nav('license')}>
            {hi() ? 'लाइसेंस' : 'License'}
          </button>
        </nav>

        <section class="cd-overview" aria-label={hi() ? 'संक्षिप्त विवरण' : 'Overview'}>
          <div class="cd-stat">
            <span>{props.labels.stockTitle}</span>
            <strong class="cd-mono">{props.stock.length}</strong>
          </div>
          <div class="cd-stat">
            <span>{props.labels.drugLicense}</span>
            <strong class="cd-mono cd-stat-sm">{comp().licNo}</strong>
          </div>
          <div class="cd-stat">
            <span>{props.labels.openingHours}</span>
            <strong class="cd-stat-sm">{comp().hours || '—'}</strong>
          </div>
          <div class="cd-stat">
            <span>{props.labels.updated}</span>
            <strong class="cd-stat-sm">{comp().updated || '—'}</strong>
          </div>
        </section>

        <section class="cd-preview">
          <div class="cd-preview-head">
            <h3>{hi() ? 'स्टॉक झलक' : 'Stock preview'}</h3>
            <span class="cd-preview-meta">{preview().length} / {props.stock.length}</span>
          </div>
          <div class="cd-list">
            <Show
              when={preview().length > 0}
              fallback={<p class="cd-empty">{props.labels.emptyCatalog}</p>}
            >
              <For each={preview()}>{renderStockRow}</For>
            </Show>
          </div>
          <button type="button" class="cd-view-all" onClick={() => nav('stock')}>
            {hi() ? `पूरा स्टॉक देखें (${props.stock.length})` : `View all stock (${props.stock.length})`}
          </button>
        </section>
      </Show>

      <Show when={view() === 'stock'}>
        <div class="cd-sticky-bar">
          <nav class="cd-nav" aria-label={hi() ? 'नेविगेशन' : 'Navigation'}>
            <button type="button" class="cd-nav-btn" onClick={() => nav('home')}>
              {hi() ? 'होम' : 'Home'}
            </button>
            <button type="button" class="cd-nav-btn active" aria-current="page" onClick={() => nav('stock')}>
              {hi() ? `स्टॉक (${visible().length})` : `Stock (${visible().length})`}
            </button>
            <button type="button" class="cd-nav-btn" onClick={() => nav('license')}>
              {hi() ? 'लाइसेंस' : 'License'}
            </button>
          </nav>
          <div class="cd-search-row">
            <input
              type="search"
              class="cd-search"
              placeholder={props.labels.searchPlaceholder}
              value={props.search}
              onInput={(e) => props.onSearch(e.currentTarget.value)}
            />
            <span class="cd-count">{visible().length}</span>
          </div>
        </div>

        <section class="cd-list" aria-label={props.labels.stockTitle}>
          <Show
            when={visible().length > 0}
            fallback={<p class="cd-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}
          >
            <For each={visible()}>{renderStockRow}</For>
          </Show>
        </section>
      </Show>

      <Show when={view() === 'license'}>
        <nav class="cd-nav" aria-label={hi() ? 'नेविगेशन' : 'Navigation'}>
          <button type="button" class="cd-nav-btn" onClick={() => nav('home')}>
            {hi() ? '← होम' : '← Home'}
          </button>
          <button type="button" class="cd-nav-btn" onClick={() => nav('stock')}>
            {hi() ? `स्टॉक (${props.stock.length})` : `Stock (${props.stock.length})`}
          </button>
          <button type="button" class="cd-nav-btn active" aria-current="page" onClick={() => nav('license')}>
            {hi() ? 'लाइसेंस' : 'License'}
          </button>
        </nav>

        <header class="cd-head">
          <div class="tpl-pharm-row">
            <Show when={comp().pharmPhoto}>
              <img
                class={`tpl-pharm-thumb cd-pharm-lg ${props.perms.blurPhoto ? 'blurred' : ''}`}
                src={comp().pharmPhoto}
                alt={comp().pharmacist || props.labels.pharmacist}
              />
            </Show>
            <div class="tpl-pharm-copy">
              <h2>{name()}</h2>
              <p>{hi() ? 'यूपीएफएसडीए अनुपालन विवरण' : 'UPFSDA Compliance Details'}</p>
              <small>
                {comp().pharmacist || '—'}
                <Show when={comp().pharmReg}> · UPPC: {comp().pharmReg}</Show>
              </small>
            </div>
          </div>
          <Show when={!props.perms.maskSensitiveFields && (phone() || comp().mapsUrl)}>
            <div class="cd-acts">
              <Show when={phone()}>
                <a href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a>
              </Show>
              <Show when={comp().mapsUrl}>
                <a href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a>
              </Show>
            </div>
          </Show>
        </header>

        <section class="cd-comp-grid" aria-label={hi() ? 'लाइसेंस विवरण' : 'License Details'}>
          <div class="cd-comp-cell">
            <span>{props.labels.drugLicense}</span>
            <strong class="cd-mono">{comp().licNo}</strong>
          </div>
          <div class="cd-comp-cell">
            <span>{hi() ? 'फ़ॉर्म प्रकार' : 'Form Type'}</span>
            <strong>{comp().licForm || '—'}</strong>
          </div>
          <div class="cd-comp-cell">
            <span>{props.labels.licensee}</span>
            <strong>{comp().licensee || '—'}</strong>
          </div>
          <div class="cd-comp-cell">
            <span>{props.labels.licenseValidUpto}</span>
            <strong class="cd-mono">{comp().licValid || '—'}</strong>
          </div>
          <div class="cd-comp-cell">
            <span>{props.labels.openingHours}</span>
            <strong>{comp().hours || '—'}</strong>
          </div>
          <div class="cd-comp-cell">
            <span>{props.labels.pharmacist}</span>
            <strong>{comp().pharmacist || '—'}</strong>
          </div>
          <div class="cd-comp-cell">
            <span>{hi() ? 'यूपीपीसी पंजीकरण सं.' : 'UPPC Reg No'}</span>
            <strong class="cd-mono">{comp().pharmReg || '—'}</strong>
          </div>
          <div class="cd-comp-cell">
            <span>{hi() ? 'फार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</span>
            <strong class="cd-mono">{comp().pharmValid || '—'}</strong>
          </div>
          <div class="cd-comp-cell cd-comp-wide">
            <span>{hi() ? 'पूरा पता' : 'Full Address'}</span>
            <strong>{comp().address || '—'}</strong>
          </div>
          <div class="cd-comp-cell cd-comp-wide">
            <span>{props.labels.updated}</span>
            <strong class="cd-mono">{comp().updated || '—'}</strong>
          </div>
        </section>

        <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
          <section class="cd-list" aria-label={props.labels.getDirections}>
            <Show when={props.mapEmbedUrl}>
              <div class="tpl-map-frame">
                <iframe
                  src={props.mapEmbedUrl}
                  title={comp().address || name()}
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                />
                <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                  <a class="tpl-map-link" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                    {props.labels.getDirections}
                  </a>
                </Show>
              </div>
            </Show>
            <Show when={!props.mapEmbedUrl && !props.perms.maskSensitiveFields && comp().mapsUrl}>
              <div class="cd-map-fallback">
                <a class="cd-dir-btn" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                  {props.labels.getDirections}
                </a>
              </div>
            </Show>
          </section>
        </Show>
      </Show>
    </div>
  );
}
