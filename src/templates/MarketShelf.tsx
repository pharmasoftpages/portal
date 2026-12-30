import '../styles/templates/market-shelf.css';
import { createMemo, createSignal, For, Match, Show, Switch } from 'solid-js';
import { EmptyShelfArt } from '../StorefrontArt';
import { titleCaseText } from '../templates';
import { type StockItem } from '../types';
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

export function MarketShelf(props: StorefrontTemplateProps) {
  const [filter, setFilter] = createSignal<StockStatusFilter>('all');

  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);

  const hi = () => props.lang === 'hi';
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const phone = () => props.info.store_phone.trim();
  const isHospital = () => props.info.pharmacy_type === 'Hospital';
  const comp = createMemo(() => getComplianceFields(props));

  const counts = createMemo(() => countStockStatuses(props.stock));
  const homePreview = createMemo(() => getHomeStockSlice(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, filter()));

  const renderCard = (item: StockItem) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <article class="ms-card">
        <div class="ms-card-top">
          <span class={`ms-dot-badge ms-tone-${tone()}`}>{item.stock_status || 'In Stock'}</span>
          <span class="ms-price-pill">{formatRupee(item.ptc)}</span>
        </div>
        <h4 class="ms-brand">{item.brand_name || '—'}</h4>
        <p class="ms-salt">{item.generic_name || '—'}</p>
        <div class="ms-card-foot">
          <small>{item.manufacturer_name || '—'}</small>
          <Show when={isHospital() && item.ptr > 0}>
            <span class="ms-ptr">PTR {formatRupee(item.ptr)}</span>
          </Show>
        </div>
      </article>
    );
  };

  return (
    <div class="ms-shell">
      <Switch>
        {/* =================== HOME VIEW =================== */}
        <Match when={view() === 'home'}>
          <nav class="ms-nav" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Store navigation'}>
            <button
              type="button"
              class="ms-nav-btn active"
              aria-current="page"
              onClick={() => nav('home')}
            >
              {hi() ? 'होम' : 'Home'}
            </button>
            <button type="button" class="ms-nav-btn" onClick={() => nav('stock')}>
              {hi() ? 'स्टॉक' : 'Stock'} ({counts().all})
            </button>
            <button type="button" class="ms-nav-btn" onClick={() => nav('license')}>
              {hi() ? 'लाइसेंस' : 'License'}
            </button>
          </nav>

          <header class="ms-header">
            <div class="ms-head-top">
              <div class="ms-title-block">
                <span class="ms-sub">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
                <h2>{name()}</h2>
              </div>
              <span class="pill pill-unverified">{props.labels.unverified}</span>
            </div>

            <Show when={comp().address}>
              <p class="ms-addr">{comp().address}</p>
            </Show>

            <div class="ms-meta-strip">
              <span>
                {props.labels.drugLicense}:{' '}
                <strong>
                  {comp().licNo}
                  <Show when={comp().licForm}> ({comp().licForm})</Show>
                </strong>
              </span>
              <Show when={comp().hours}>
                <span>
                  {props.labels.openingHours}: <strong>{comp().hours}</strong>
                </span>
              </Show>
              <Show when={comp().pharmacist}>
                <span>
                  {props.labels.pharmacist}: <strong>{comp().pharmacist}</strong>
                </span>
              </Show>
            </div>

            <Show when={!props.perms.maskSensitiveFields && (phone() || comp().mapsUrl)}>
              <div class="ms-actions">
                <Show when={phone()}>
                  <a class="ms-btn ms-btn-main" href={`tel:${phone().replace(/\s+/g, '')}`}>
                    {hi() ? 'कॉल' : 'Call'} · {phone()}
                  </a>
                </Show>
                <Show when={comp().mapsUrl}>
                  <a
                    class="ms-btn ms-btn-soft"
                    href={comp().mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {props.labels.getDirections}
                  </a>
                </Show>
                <button type="button" class="ms-btn ms-btn-soft" onClick={() => nav('license')}>
                  {hi() ? 'अनुपालन विवरण' : 'Compliance Details'}
                </button>
              </div>
            </Show>
            <Show when={props.perms.maskSensitiveFields || (!phone() && !comp().mapsUrl)}>
              <div class="ms-actions">
                <button type="button" class="ms-btn ms-btn-soft" onClick={() => nav('license')}>
                  {hi() ? 'लाइसेंस व विवरण' : 'License & Details'}
                </button>
              </div>
            </Show>
          </header>

          <section class="ms-overview-stats" aria-label={hi() ? 'स्टॉक सारांश' : 'Stock summary'}>
            <div class="ms-stat">
              <span class="ms-stat-val">{counts().all}</span>
              <span class="ms-stat-lbl">{hi() ? 'कुल आइटम' : 'Total Items'}</span>
            </div>
            <div class="ms-stat ms-stat-in">
              <span class="ms-stat-val">{counts().in}</span>
              <span class="ms-stat-lbl">{hi() ? 'उपलब्ध' : 'In Stock'}</span>
            </div>
            <div class="ms-stat ms-stat-low">
              <span class="ms-stat-val">{counts().low}</span>
              <span class="ms-stat-lbl">{hi() ? 'कम स्टॉक' : 'Low Stock'}</span>
            </div>
            <div class="ms-stat ms-stat-out">
              <span class="ms-stat-val">{counts().out}</span>
              <span class="ms-stat-lbl">{hi() ? 'समाप्त' : 'Out'}</span>
            </div>
          </section>

          <section class="ms-shelf-section">
            <div class="ms-section-head">
              <div class="ms-section-title-wrap">
                <h3>{props.labels.stockTitle}</h3>
                <span class="ms-section-sub">
                  {hi()
                    ? `${props.stock.length} में से ${homePreview().length} का पूर्वावलोकन`
                    : `Showing ${homePreview().length} of ${props.stock.length}`}
                </span>
              </div>
              <button type="button" class="ms-link-btn" onClick={() => nav('stock')}>
                {hi() ? `पूरा स्टॉक देखें (${counts().all})` : `View all stock (${counts().all})`}
              </button>
            </div>

            <Show
              when={props.stock.length > 0}
              fallback={
                <div class="ms-empty">
                  <EmptyShelfArt />
                  <p>{props.labels.emptyCatalog}</p>
                </div>
              }
            >
              <div class="ms-grid">
                <For each={homePreview()}>{(item) => renderCard(item)}</For>
              </div>
              <div class="ms-preview-cta">
                <button type="button" class="ms-btn ms-btn-main" onClick={() => nav('stock')}>
                  {hi() ? `पूरा स्टॉक देखें (${counts().all})` : `View all stock (${counts().all})`}
                </button>
              </div>
            </Show>
          </section>
        </Match>

        {/* =================== STOCK VIEW =================== */}
        <Match when={view() === 'stock'}>
          <div class="ms-sticky">
            <div class="ms-sticky-top">
              <button type="button" class="ms-back-btn" onClick={() => nav('home')}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="15 18 9 12 15 6" />
                </svg>
                <span>{hi() ? 'होम' : 'Home'}</span>
              </button>
              <span class="ms-sticky-title">
                {props.labels.stockTitle} ({visible().length})
              </span>
              <button type="button" class="ms-nav-btn ms-nav-compact" onClick={() => nav('license')}>
                {hi() ? 'लाइसेंस' : 'License'}
              </button>
            </div>

            <div class="ms-search-wrap">
              <svg
                class="ms-search-ico"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                class="ms-search-input"
                placeholder={props.labels.searchPlaceholder}
                value={props.search}
                onInput={(e) => props.onSearch(e.currentTarget.value)}
                aria-label={props.labels.searchPlaceholder}
              />
            </div>

            <div class="ms-pills" role="tablist" aria-label={hi() ? 'स्टॉक फ़िल्टर' : 'Stock filter'}>
              <button
                type="button"
                role="tab"
                aria-selected={filter() === 'all'}
                class={`ms-pill ${filter() === 'all' ? 'active' : ''}`}
                onClick={() => setFilter('all')}
              >
                {hi() ? 'सभी' : 'All'} ({counts().all})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filter() === 'in'}
                class={`ms-pill ${filter() === 'in' ? 'active' : ''}`}
                onClick={() => setFilter('in')}
              >
                {hi() ? 'उपलब्ध' : 'In'} ({counts().in})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filter() === 'low'}
                class={`ms-pill ${filter() === 'low' ? 'active' : ''}`}
                onClick={() => setFilter('low')}
              >
                {hi() ? 'कम' : 'Low'} ({counts().low})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filter() === 'out'}
                class={`ms-pill ${filter() === 'out' ? 'active' : ''}`}
                onClick={() => setFilter('out')}
              >
                {hi() ? 'समाप्त' : 'Out'} ({counts().out})
              </button>
            </div>
          </div>

          <section class="ms-shelf-section">
            <Show
              when={props.stock.length > 0}
              fallback={
                <div class="ms-empty">
                  <EmptyShelfArt />
                  <p>{props.labels.emptyCatalog}</p>
                </div>
              }
            >
              <Show
                when={visible().length > 0}
                fallback={
                  <div class="ms-empty">
                    <p>{props.labels.noResults}</p>
                  </div>
                }
              >
                <div class="ms-grid">
                  <For each={visible()}>{(item) => renderCard(item)}</For>
                </div>
              </Show>
            </Show>
          </section>
        </Match>

        {/* =================== LICENSE VIEW =================== */}
        <Match when={view() === 'license'}>
          <nav class="ms-nav" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Store navigation'}>
            <button type="button" class="ms-back-btn" onClick={() => nav('home')}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <polyline points="15 18 9 12 15 6" />
              </svg>
              <span>{hi() ? 'होम' : 'Home'}</span>
            </button>
            <button type="button" class="ms-nav-btn" onClick={() => nav('stock')}>
              {hi() ? 'स्टॉक' : 'Stock'} ({counts().all})
            </button>
            <button
              type="button"
              class="ms-nav-btn active"
              aria-current="page"
              onClick={() => nav('license')}
            >
              {hi() ? 'लाइसेंस' : 'License'}
            </button>
          </nav>

          <header class="ms-header">
            <div class="ms-head-top">
              <div class="ms-title-block">
                <span class="ms-sub">
                  {hi() ? 'यूपीएफएसडीए अनुपालन एवं लाइसेंस' : 'UPFSDA Compliance & License'}
                </span>
                <h2>{name()}</h2>
              </div>
              <span class="pill pill-unverified">{props.labels.unverified}</span>
            </div>
            <Show when={comp().address}>
              <p class="ms-addr">{comp().address}</p>
            </Show>
          </header>

          <div class="ms-license-grid">
            <section class="ms-comp-card" aria-label={hi() ? 'औषधि लाइसेंस विवरण' : 'Drug License Details'}>
              <h3 class="ms-comp-title">
                {hi() ? 'औषधि लाइसेंस विवरण' : 'Drug License Details'}
              </h3>
              <dl class="ms-dl">
                <div class="ms-dl-row">
                  <dt>{props.labels.drugLicense}</dt>
                  <dd>{comp().licNo}</dd>
                </div>
                <div class="ms-dl-row">
                  <dt>{hi() ? 'फॉर्म प्रकार' : 'Form Type'}</dt>
                  <dd>{comp().licForm || '—'}</dd>
                </div>
                <div class="ms-dl-row">
                  <dt>{props.labels.licensee}</dt>
                  <dd>{comp().licensee || '—'}</dd>
                </div>
                <div class="ms-dl-row">
                  <dt>{props.labels.licenseValidUpto}</dt>
                  <dd>{comp().licValid || '—'}</dd>
                </div>
                <div class="ms-dl-row">
                  <dt>{props.labels.openingHours}</dt>
                  <dd>{comp().hours || '—'}</dd>
                </div>
                <div class="ms-dl-row">
                  <dt>{hi() ? 'पूरा पता' : 'Full Address'}</dt>
                  <dd>{comp().address || '—'}</dd>
                </div>
                <div class="ms-dl-row">
                  <dt>{props.labels.updated}</dt>
                  <dd>{comp().updated || '—'}</dd>
                </div>
              </dl>
            </section>

            <section class="ms-comp-card" aria-label={props.labels.pharmacist}>
              <h3 class="ms-comp-title">
                {hi() ? 'पंजीकृत फार्मासिस्ट' : 'Registered Pharmacist'}
              </h3>
              <div class="ms-pharm-panel">
                <Show
                  when={comp().pharmPhoto}
                  fallback={
                    <div class="ms-pharm-placeholder" aria-hidden="true">
                      <svg
                        width="32"
                        height="32"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.6"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </div>
                  }
                >
                  <img
                    class={`ms-pharm-photo ${props.perms.blurPhoto ? 'blurred' : ''}`}
                    src={comp().pharmPhoto}
                    alt={comp().pharmacist || props.labels.pharmacist}
                  />
                </Show>
                <dl class="ms-dl">
                  <div class="ms-dl-row">
                    <dt>{props.labels.pharmacist}</dt>
                    <dd>{comp().pharmacist || '—'}</dd>
                  </div>
                  <div class="ms-dl-row">
                    <dt>{hi() ? 'UPPC पंजीकरण संख्या' : 'UPPC Reg No'}</dt>
                    <dd>{comp().pharmReg || '—'}</dd>
                  </div>
                  <div class="ms-dl-row">
                    <dt>{hi() ? 'फार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</dt>
                    <dd>{comp().pharmValid || '—'}</dd>
                  </div>
                </dl>
              </div>
            </section>
          </div>

          <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
            <section class="ms-comp-card" aria-label={props.labels.getDirections}>
              <div class="ms-map-head">
                <h3 class="ms-comp-title">{hi() ? 'स्थान और मानचित्र' : 'Location & Map'}</h3>
                <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                  <a
                    class="ms-btn ms-btn-main"
                    href={comp().mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {props.labels.getDirections}
                  </a>
                </Show>
              </div>
              <Show when={props.mapEmbedUrl}>
                <div class="ms-map-frame">
                  <iframe
                    src={props.mapEmbedUrl}
                    title={comp().address || name()}
                    loading="lazy"
                    referrerpolicy="no-referrer-when-downgrade"
                  />
                </div>
              </Show>
            </section>
          </Show>
        </Match>
      </Switch>
    </div>
  );
}
