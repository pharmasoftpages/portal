import '../styles/templates/magazine-cover.css';
import { createMemo, For, Show } from 'solid-js';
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

export function MagazineCover(props: StorefrontTemplateProps) {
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
  const comp = createMemo(() => getComplianceFields(props));
  const homePreview = createMemo(() => getHomeStockSlice(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));

  const StockRows = (listProps: { items: StorefrontTemplateProps['stock'] }) => (
    <For each={listProps.items}>
      {(item) => {
        const tone = () => classifyStockStatus(item.stock_status);
        return (
          <article class="mc-row">
            <div class="mc-row-main">
              <strong>{item.brand_name || '—'}</strong>
              <span>{item.generic_name || '—'}{item.manufacturer_name ? ` · ${item.manufacturer_name}` : ''}</span>
            </div>
            <div class="mc-right">
              <b>{formatRupee(item.ptc)}</b>
              <Show when={isHospital() && item.ptr > 0}><small>PTR {formatRupee(item.ptr)}</small></Show>
              <em class={`mc-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
            </div>
          </article>
        );
      }}
    </For>
  );

  return (
    <div class="mc-shell">
      <Show when={view() === 'home'}>
        <header class="mc-masthead">
          <div class="mc-rule-top">
            <span>{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
            <span>{props.labels.unverified}</span>
          </div>
          <h2>{name()}</h2>
          <Show when={address()}><p class="mc-lead">{address()}</p></Show>
          <div class="mc-lead-grid">
            <div>
              <small>{props.labels.drugLicense}</small>
              <strong>
                {comp().licNo}
                <Show when={comp().licForm}> ({comp().licForm})</Show>
              </strong>
            </div>
            <div>
              <small>{props.labels.pharmacist}</small>
              <strong>{comp().pharmacist || '—'}</strong>
            </div>
            <Show when={comp().hours}>
              <div>
                <small>{props.labels.openingHours}</small>
                <strong>{comp().hours}</strong>
              </div>
            </Show>
          </div>
          <nav class="mc-nav" aria-label={hi() ? 'नेविगेशन' : 'Navigation'}>
            <button type="button" class="mc-nav-btn is-active" aria-current="page" onClick={() => nav('home')}>
              {hi() ? 'होम' : 'Home'}
            </button>
            <button type="button" class="mc-nav-btn" onClick={() => nav('stock')}>
              {hi() ? 'स्टॉक' : 'Stock'} ({props.stock.length})
            </button>
            <button type="button" class="mc-nav-btn" onClick={() => nav('license')}>
              {hi() ? 'लाइसेंस' : 'License'}
            </button>
          </nav>
          <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
            <div class="mc-acts">
              <Show when={phone()}>
                <a class="mc-btn" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a>
              </Show>
              <Show when={mapsUrl()}>
                <a class="mc-btn mc-btn-alt" href={mapsUrl()} target="_blank" rel="noopener noreferrer">
                  {props.labels.getDirections}
                </a>
              </Show>
            </div>
          </Show>
        </header>

        <section class="mc-preview" aria-label={props.labels.stockTitle}>
          <div class="mc-section-head">
            <h3>{props.labels.stockTitle}</h3>
            <span>{hi() ? `शीर्ष ${homePreview().length} / ${props.stock.length}` : `Showing ${homePreview().length} of ${props.stock.length}`}</span>
          </div>
          <div class="mc-index">
            <Show when={homePreview().length > 0} fallback={<p class="mc-empty">{props.labels.emptyCatalog}</p>}>
              <StockRows items={homePreview()} />
            </Show>
          </div>
          <Show when={props.stock.length > 0}>
            <div class="mc-preview-foot">
              <button type="button" class="mc-btn mc-view-all" onClick={() => nav('stock')}>
                {hi() ? `पूरा स्टॉक देखें (${props.stock.length})` : `View all stock (${props.stock.length})`}
              </button>
            </div>
          </Show>
        </section>
      </Show>

      <Show when={view() === 'stock'}>
        <div class="mc-sticky-bar">
          <nav class="mc-nav" aria-label={hi() ? 'नेविगेशन' : 'Navigation'}>
            <button type="button" class="mc-nav-btn" onClick={() => nav('home')}>
              {hi() ? 'होम' : 'Home'}
            </button>
            <button type="button" class="mc-nav-btn is-active" aria-current="page" onClick={() => nav('stock')}>
              {hi() ? 'स्टॉक' : 'Stock'} ({visible().length})
            </button>
            <button type="button" class="mc-nav-btn" onClick={() => nav('license')}>
              {hi() ? 'लाइसेंस' : 'License'}
            </button>
          </nav>
          <input
            type="search"
            class="mc-search"
            placeholder={props.labels.searchPlaceholder}
            value={props.search}
            onInput={(e) => props.onSearch(e.currentTarget.value)}
            aria-label={props.labels.searchPlaceholder}
          />
        </div>

        <section class="mc-index" aria-label={props.labels.stockTitle}>
          <Show when={visible().length > 0} fallback={<p class="mc-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}>
            <StockRows items={visible()} />
          </Show>
        </section>
      </Show>

      <Show when={view() === 'license'}>
        <nav class="mc-nav" aria-label={hi() ? 'नेविगेशन' : 'Navigation'}>
          <button type="button" class="mc-nav-btn" onClick={() => nav('home')}>
            {hi() ? 'होम' : 'Home'}
          </button>
          <button type="button" class="mc-nav-btn" onClick={() => nav('stock')}>
            {hi() ? 'स्टॉक' : 'Stock'} ({props.stock.length})
          </button>
          <button type="button" class="mc-nav-btn is-active" aria-current="page" onClick={() => nav('license')}>
            {hi() ? 'लाइसेंस' : 'License'}
          </button>
        </nav>

        <header class="mc-masthead">
          <div class="mc-rule-top">
            <span>{hi() ? 'UPFSDA अनुपालन अभिलेख' : 'UPFSDA Compliance Record'}</span>
            <span>{props.labels.unverified}</span>
          </div>
          <h2>{name()}</h2>
          <p class="mc-lead">
            {hi()
              ? 'ड्रग लाइसेंस, पंजीकृत फार्मासिस्ट और स्थान विवरण'
              : 'Drug license, registered pharmacist, and location details'}
          </p>
        </header>

        <section class="mc-comp-section" aria-label={hi() ? 'लाइसेंस विवरण' : 'License details'}>
          <div class="mc-section-head">
            <h3>{hi() ? 'लाइसेंस एवं संचालन विवरण' : 'License & Store Details'}</h3>
          </div>
          <dl class="mc-comp-grid">
            <div class="mc-comp-item">
              <dt>{props.labels.drugLicense}</dt>
              <dd>{comp().licNo}</dd>
            </div>
            <div class="mc-comp-item">
              <dt>{hi() ? 'फॉर्म प्रकार' : 'Form Type'}</dt>
              <dd>{comp().licForm || '—'}</dd>
            </div>
            <div class="mc-comp-item">
              <dt>{props.labels.licensee}</dt>
              <dd>{comp().licensee || '—'}</dd>
            </div>
            <div class="mc-comp-item">
              <dt>{props.labels.licenseValidUpto}</dt>
              <dd>{comp().licValid || '—'}</dd>
            </div>
            <div class="mc-comp-item">
              <dt>{props.labels.openingHours}</dt>
              <dd>{comp().hours || '—'}</dd>
            </div>
            <div class="mc-comp-item">
              <dt>{props.labels.updated}</dt>
              <dd>{comp().updated || '—'}</dd>
            </div>
            <div class="mc-comp-item mc-comp-full">
              <dt>{hi() ? 'पूरा पता' : 'Full Address'}</dt>
              <dd>{comp().address || '—'}</dd>
            </div>
          </dl>
        </section>

        <section class="mc-comp-section" aria-label={props.labels.pharmacist}>
          <div class="mc-section-head">
            <h3>{props.labels.pharmacist}</h3>
          </div>
          <div class="mc-pharm-card">
            <Show when={comp().pharmPhoto}>
              <img
                class={`tpl-pharm-thumb tpl-pharm-thumb-sm ${props.perms.blurPhoto ? 'blurred' : ''}`}
                src={comp().pharmPhoto}
                alt={comp().pharmacist || props.labels.pharmacist}
              />
            </Show>
            <dl class="mc-comp-grid mc-pharm-fields">
              <div class="mc-comp-item">
                <dt>{props.labels.pharmacist}</dt>
                <dd>{comp().pharmacist || '—'}</dd>
              </div>
              <div class="mc-comp-item">
                <dt>{hi() ? 'UPPC पंजीकरण संख्या' : 'UPPC Reg No'}</dt>
                <dd>{comp().pharmReg || '—'}</dd>
              </div>
              <div class="mc-comp-item">
                <dt>{hi() ? 'पंजीकरण वैधता' : 'Pharmacist Valid Upto'}</dt>
                <dd>{comp().pharmValid || '—'}</dd>
              </div>
            </dl>
          </div>
        </section>

        <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
          <section class="mc-comp-section" aria-label={props.labels.getDirections}>
            <div class="mc-section-head">
              <h3>{hi() ? 'स्थान और मानचित्र' : 'Location & Map'}</h3>
            </div>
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
              <div class="mc-acts">
                <a class="mc-btn mc-btn-alt" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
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
