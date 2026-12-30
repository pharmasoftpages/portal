import '../styles/templates/warm-directory.css';
import { createMemo, createSignal, For, Match, Show, Switch } from 'solid-js';
import { EmptyShelfArt } from '../StorefrontArt';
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

export function WarmDirectory(props: StorefrontTemplateProps) {
  const [expanded, setExpanded] = createSignal<number | null>(null);

  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => {
    setExpanded(null);
    props.onNavigate?.(v);
  };

  const hi = () => props.lang === 'hi';
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const monogram = () => (name().trim().charAt(0) || 'P').toUpperCase();
  const phone = () => props.info.store_phone.trim();
  const isHospital = () => props.info.pharmacy_type === 'Hospital';

  const comp = createMemo(() => getComplianceFields(props));
  const previewStock = createMemo(() => getHomeStockSlice(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));

  const renderStockRows = (items: typeof props.stock) => (
    <div class="wd-rows">
      <For each={items}>
        {(item, idx) => {
          const open = () => expanded() === idx();
          const tone = () => classifyStockStatus(item.stock_status);
          return (
            <button
              type="button"
              class={`wd-row ${open() ? 'open' : ''}`}
              aria-expanded={open()}
              onClick={() => setExpanded(open() ? null : idx())}
            >
              <div class="wd-row-main">
                <div class="wd-row-left">
                  <strong>{item.brand_name || '—'}</strong>
                  <span>{item.generic_name || '—'}</span>
                </div>
                <div class="wd-row-right">
                  <span class="wd-price">{formatRupee(item.ptc)}</span>
                  <span class={`wd-dot-label wd-tone-${tone()}`}>
                    {item.stock_status || (hi() ? 'उपलब्ध' : 'In Stock')}
                  </span>
                </div>
              </div>
              <Show when={open()}>
                <div class="wd-row-extra">
                  <Show when={item.manufacturer_name}>
                    <span>
                      {hi() ? 'निर्माता' : 'Maker'}: <strong>{item.manufacturer_name}</strong>
                    </span>
                  </Show>
                  <Show when={isHospital() && item.ptr > 0}>
                    <span>
                      PTR: <strong>{formatRupee(item.ptr)}</strong>
                    </span>
                  </Show>
                </div>
              </Show>
            </button>
          );
        }}
      </For>
    </div>
  );

  const renderNav = () => (
    <nav class="wd-nav" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Store navigation'}>
      <button
        type="button"
        class={`wd-nav-btn ${view() === 'home' ? 'active' : ''}`}
        aria-current={view() === 'home' ? 'page' : undefined}
        onClick={() => nav('home')}
      >
        {hi() ? 'होम' : 'Home'}
      </button>
      <button
        type="button"
        class={`wd-nav-btn ${view() === 'stock' ? 'active' : ''}`}
        aria-current={view() === 'stock' ? 'page' : undefined}
        onClick={() => nav('stock')}
      >
        {hi() ? 'स्टॉक' : 'Stock'} ({props.stock.length})
      </button>
      <button
        type="button"
        class={`wd-nav-btn ${view() === 'license' ? 'active' : ''}`}
        aria-current={view() === 'license' ? 'page' : undefined}
        onClick={() => nav('license')}
      >
        {hi() ? 'लाइसेंस' : 'License'}
      </button>
    </nav>
  );

  return (
    <div class="wd-shell" data-view={view()}>
      <Switch>
        {/* HOME VIEW: Identity + concise overview + 5-item stock preview */}
        <Match when={view() === 'home'}>
          {renderNav()}

          <header class="wd-hero">
            <Show
              when={comp().pharmPhoto}
              fallback={<div class="wd-crest" aria-hidden="true">{monogram()}</div>}
            >
              <img
                class={`wd-crest wd-crest-img ${props.perms.blurPhoto ? 'blurred' : ''}`}
                src={comp().pharmPhoto}
                alt={comp().pharmacist || name()}
              />
            </Show>
            <span class="wd-kicker">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
            <h2>{name()}</h2>
            <Show when={comp().address}>
              <p class="wd-addr">{comp().address}</p>
            </Show>
            <span class="pill pill-unverified">{props.labels.unverified}</span>

            <Show when={!props.perms.maskSensitiveFields && (phone() || comp().mapsUrl)}>
              <div class="wd-actions">
                <Show when={phone()}>
                  <a class="wd-btn wd-btn-solid" href={`tel:${phone().replace(/\s+/g, '')}`}>
                    {hi() ? 'कॉल करें' : 'Call'} {phone()}
                  </a>
                </Show>
                <Show when={comp().mapsUrl}>
                  <a class="wd-btn wd-btn-line" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                    {props.labels.getDirections}
                  </a>
                </Show>
              </div>
            </Show>
          </header>

          {/* Concise 2x2 Key Facts */}
          <section class="wd-facts" aria-label={hi() ? 'प्रमुख विवरण' : 'Store overview'}>
            <div class="wd-fact">
              <span>{props.labels.drugLicense}</span>
              <strong>
                {comp().licNo}
                <Show when={comp().licForm}> ({comp().licForm})</Show>
              </strong>
            </div>
            <div class="wd-fact">
              <span>{props.labels.pharmacist}</span>
              <strong>{comp().pharmacist || '—'}</strong>
            </div>
            <div class="wd-fact">
              <span>{props.labels.openingHours}</span>
              <strong>{comp().hours || '—'}</strong>
            </div>
            <div class="wd-fact">
              <span>{props.labels.updated}</span>
              <strong>{comp().updated || '—'}</strong>
            </div>
          </section>

          {/* Short Stock Preview (max 5 items) */}
          <section class="wd-catalog" aria-label={props.labels.stockTitle}>
            <div class="wd-cat-top">
              <h3>{props.labels.stockTitle}</h3>
              <span class="wd-count">{props.stock.length}</span>
            </div>

            <Show
              when={props.stock.length > 0}
              fallback={
                <div class="wd-empty">
                  <EmptyShelfArt />
                  <p>{props.labels.emptyCatalog}</p>
                </div>
              }
            >
              {renderStockRows(previewStock())}
              <button
                type="button"
                class="wd-view-all"
                onClick={() => nav('stock')}
              >
                {hi()
                  ? `पूरा स्टॉक देखें (${props.stock.length})`
                  : `View all stock (${props.stock.length})`}
              </button>
            </Show>
          </section>
        </Match>

        {/* STOCK VIEW: Full-height natural scroll with sticky search header */}
        <Match when={view() === 'stock'}>
          <header class="wd-sticky-header">
            <div class="wd-sticky-bar">
              <button
                type="button"
                class="wd-bar-btn"
                onClick={() => nav('home')}
                aria-label={hi() ? 'होम पर वापस जाएं' : 'Back to home'}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
                <span>{hi() ? 'होम' : 'Home'}</span>
              </button>

              <div class="wd-sticky-title">
                <h2>{props.labels.stockTitle}</h2>
                <span class="wd-count">{visible().length}</span>
              </div>

              <button
                type="button"
                class="wd-bar-btn"
                onClick={() => nav('license')}
              >
                {hi() ? 'लाइसेंस' : 'License'}
              </button>
            </div>

            <input
              type="search"
              class="wd-search"
              placeholder={props.labels.searchPlaceholder}
              value={props.search}
              onInput={(e) => props.onSearch(e.currentTarget.value)}
              aria-label={props.labels.searchPlaceholder}
            />
          </header>

          <section class="wd-catalog wd-catalog-full" aria-label={props.labels.stockTitle}>
            <Show
              when={props.stock.length > 0}
              fallback={
                <div class="wd-empty">
                  <EmptyShelfArt />
                  <p>{props.labels.emptyCatalog}</p>
                </div>
              }
            >
              <Show
                when={visible().length > 0}
                fallback={<div class="wd-empty"><p>{props.labels.noResults}</p></div>}
              >
                {renderStockRows(visible())}
              </Show>
            </Show>
          </section>
        </Match>

        {/* LICENSE VIEW: Dedicated UPFSDA compliance page */}
        <Match when={view() === 'license'}>
          <div class="wd-sticky-bar wd-page-bar">
            <button
              type="button"
              class="wd-bar-btn"
              onClick={() => nav('home')}
              aria-label={hi() ? 'होम पर वापस जाएं' : 'Back to home'}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
              <span>{hi() ? 'होम' : 'Home'}</span>
            </button>

            <span class="wd-page-label">{hi() ? 'लाइसेंस और अनुपालन' : 'License & Compliance'}</span>

            <button
              type="button"
              class="wd-bar-btn"
              onClick={() => nav('stock')}
            >
              {hi() ? 'स्टॉक' : 'Stock'}
            </button>
          </div>

          <header class="wd-hero wd-license-hero">
            <Show
              when={comp().pharmPhoto}
              fallback={<div class="wd-crest" aria-hidden="true">{monogram()}</div>}
            >
              <img
                class={`wd-crest wd-crest-img ${props.perms.blurPhoto ? 'blurred' : ''}`}
                src={comp().pharmPhoto}
                alt={comp().pharmacist || name()}
              />
            </Show>
            <span class="wd-kicker">{hi() ? 'पंजीकृत फार्मासिस्ट' : 'Registered Pharmacist'}</span>
            <h2>{comp().pharmacist || '—'}</h2>
            <p class="wd-addr">{name()}</p>
            <span class="pill pill-unverified">{props.labels.unverified}</span>
          </header>

          <section class="wd-facts wd-compliance-grid" aria-label={hi() ? 'अनुपालन विवरण' : 'Compliance details'}>
            <div class="wd-fact">
              <span>{props.labels.drugLicense}</span>
              <strong>{comp().licNo}</strong>
            </div>
            <div class="wd-fact">
              <span>{hi() ? 'फॉर्म प्रकार' : 'Form Type'}</span>
              <strong>{comp().licForm || '—'}</strong>
            </div>
            <div class="wd-fact">
              <span>{props.labels.licensee}</span>
              <strong>{comp().licensee || '—'}</strong>
            </div>
            <div class="wd-fact">
              <span>{props.labels.licenseValidUpto}</span>
              <strong>{comp().licValid || '—'}</strong>
            </div>
            <div class="wd-fact">
              <span>{hi() ? 'UPPC पंजीकरण संख्या' : 'UPPC Reg No'}</span>
              <strong>{comp().pharmReg || '—'}</strong>
            </div>
            <div class="wd-fact">
              <span>{hi() ? 'फार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</span>
              <strong>{comp().pharmValid || '—'}</strong>
            </div>
            <div class="wd-fact">
              <span>{props.labels.openingHours}</span>
              <strong>{comp().hours || '—'}</strong>
            </div>
            <div class="wd-fact">
              <span>{props.labels.updated}</span>
              <strong>{comp().updated || '—'}</strong>
            </div>
            <div class="wd-fact wd-fact-wide">
              <span>{hi() ? 'पूरा पता' : 'Full Address'}</span>
              <strong>{comp().address || '—'}</strong>
            </div>
          </section>

          <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
            <section class="wd-catalog" aria-label={props.labels.getDirections}>
              <div class="wd-cat-top">
                <h3>{hi() ? 'स्थान और दिशा-निर्देश' : 'Location & Directions'}</h3>
              </div>
              <Show when={props.mapEmbedUrl}>
                <div class="wd-map-frame">
                  <iframe
                    src={props.mapEmbedUrl}
                    title={comp().address || name()}
                    loading="lazy"
                    referrerpolicy="no-referrer-when-downgrade"
                  />
                </div>
              </Show>
              <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                <a class="wd-btn wd-btn-solid wd-map-btn" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                  {props.labels.getDirections}
                </a>
              </Show>
            </section>
          </Show>
        </Match>
      </Switch>
    </div>
  );
}
