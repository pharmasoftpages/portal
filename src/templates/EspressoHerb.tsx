import '../styles/templates/espresso-herb.css';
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

export function EspressoHerb(props: StorefrontTemplateProps) {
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
      <article class="eh-card">
        <div class="eh-card-top">
          <span class={`eh-badge eh-tone-${tone()}`}>{item.stock_status || 'In Stock'}</span>
          <span class="eh-price-badge">{formatRupee(item.ptc)}</span>
        </div>
        <h4>{item.brand_name || '—'}</h4>
        <p>{item.generic_name || '—'}</p>
        <div class="eh-card-foot">
          <span>{item.manufacturer_name || '—'}</span>
          <Show when={isHospital() && item.ptr > 0}>
            <strong>PTR {formatRupee(item.ptr)}</strong>
          </Show>
        </div>
      </article>
    );
  };

  return (
    <div class="eh-shell">
      <nav class="eh-nav" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Store navigation'}>
        <button type="button" class={`eh-nav-btn ${view() === 'home' ? 'active' : ''}`} aria-current={view() === 'home' ? 'page' : undefined} onClick={() => nav('home')}>
          {hi() ? 'होम' : 'Home'}
        </button>
        <button type="button" class={`eh-nav-btn ${view() === 'stock' ? 'active' : ''}`} aria-current={view() === 'stock' ? 'page' : undefined} onClick={() => nav('stock')}>
          {hi() ? 'स्टॉक' : 'Stock'} ({view() === 'stock' ? visible().length : counts().all})
        </button>
        <button type="button" class={`eh-nav-btn ${view() === 'license' ? 'active' : ''}`} aria-current={view() === 'license' ? 'page' : undefined} onClick={() => nav('license')}>
          {hi() ? 'लाइसेंस' : 'License'}
        </button>
      </nav>

      <Show when={view() === 'stock'}>
        <div class="eh-stock-sticky">
          <div class="eh-search-wrap">
            <svg class="eh-search-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              class="eh-search"
              placeholder={props.labels.searchPlaceholder}
              value={props.search}
              onInput={(e) => props.onSearch(e.currentTarget.value)}
              aria-label={props.labels.searchPlaceholder}
            />
          </div>
          <div class="eh-pills" role="tablist" aria-label={hi() ? 'स्टॉक फ़िल्टर' : 'Stock filter'}>
            <button type="button" role="tab" aria-selected={filter() === 'all'} class={`eh-pill ${filter() === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
              {hi() ? 'सभी' : 'All'} ({counts().all})
            </button>
            <button type="button" role="tab" aria-selected={filter() === 'in'} class={`eh-pill ${filter() === 'in' ? 'active' : ''}`} onClick={() => setFilter('in')}>
              {hi() ? 'उपलब्ध' : 'In'} ({counts().in})
            </button>
            <button type="button" role="tab" aria-selected={filter() === 'low'} class={`eh-pill ${filter() === 'low' ? 'active' : ''}`} onClick={() => setFilter('low')}>
              {hi() ? 'कम' : 'Low'} ({counts().low})
            </button>
            <button type="button" role="tab" aria-selected={filter() === 'out'} class={`eh-pill ${filter() === 'out' ? 'active' : ''}`} onClick={() => setFilter('out')}>
              {hi() ? 'समाप्त' : 'Out'} ({counts().out})
            </button>
          </div>
        </div>
      </Show>

      <Switch>
        <Match when={view() === 'home'}>
          <header class="eh-hero">
            <div class="eh-hero-top">
              <span class="eh-kicker">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
              <span class="pill pill-unverified">{props.labels.unverified}</span>
            </div>
            <h2>{name()}</h2>
            <div class="eh-rule" aria-hidden="true" />
            <Show when={comp().address}><p class="eh-addr">{comp().address}</p></Show>
            <div class="eh-hero-meta">
              <span>{props.labels.drugLicense}: <strong>{comp().licNo}<Show when={comp().licForm}> ({comp().licForm})</Show></strong></span>
              <Show when={comp().hours}><span>{props.labels.openingHours}: <strong>{comp().hours}</strong></span></Show>
            </div>
            <div class="eh-actions">
              <Show when={!props.perms.maskSensitiveFields && phone()}>
                <a class="eh-btn eh-btn-caramel" href={`tel:${phone().replace(/\s+/g, '')}`}>{hi() ? 'कॉल' : 'Call'} · {phone()}</a>
              </Show>
              <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                <a class="eh-btn eh-btn-cream" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a>
              </Show>
              <button type="button" class="eh-btn eh-btn-cream" onClick={() => nav('license')}>
                {hi() ? 'लाइसेंस विवरण' : 'Compliance Details'}
              </button>
            </div>
          </header>

          <section class="eh-stats" aria-label={hi() ? 'स्टॉक सारांश' : 'Stock summary'}>
            <div class="eh-stat"><b>{counts().all}</b><small>{hi() ? 'कुल आइटम' : 'Total'}</small></div>
            <div class="eh-stat"><b>{counts().in}</b><small>{hi() ? 'उपलब्ध' : 'In Stock'}</small></div>
            <div class="eh-stat"><b>{counts().low}</b><small>{hi() ? 'कम स्टॉक' : 'Low Stock'}</small></div>
            <div class="eh-stat"><b>{counts().out}</b><small>{hi() ? 'समाप्त' : 'Out'}</small></div>
          </section>

          <section class="eh-section">
            <div class="eh-sec-head">
              <h3>{props.labels.stockTitle}</h3>
              <button type="button" class="eh-link-btn" onClick={() => nav('stock')}>
                {hi() ? `सभी (${counts().all})` : `View all (${counts().all})`}
              </button>
            </div>
            <Show
              when={props.stock.length > 0}
              fallback={<div class="eh-empty"><EmptyShelfArt /><p>{props.labels.emptyCatalog}</p></div>}
            >
              <div class="eh-grid">
                <For each={homePreview()}>{(item) => renderCard(item)}</For>
              </div>
            </Show>
          </section>
        </Match>

        <Match when={view() === 'stock'}>
          <section class="eh-section">
            <Show
              when={props.stock.length > 0}
              fallback={<div class="eh-empty"><EmptyShelfArt /><p>{props.labels.emptyCatalog}</p></div>}
            >
              <Show
                when={visible().length > 0}
                fallback={<div class="eh-empty"><p>{props.labels.noResults}</p></div>}
              >
                <div class="eh-grid">
                  <For each={visible()}>{(item) => renderCard(item)}</For>
                </div>
              </Show>
            </Show>
          </section>
        </Match>

        <Match when={view() === 'license'}>
          <header class="eh-hero">
            <span class="eh-kicker">{hi() ? 'यूपीएफएसडीए अनुपालन एवं लाइसेंस' : 'UPFSDA Compliance & License'}</span>
            <h2>{name()}</h2>
            <div class="eh-rule" aria-hidden="true" />
            <Show when={comp().address}><p class="eh-addr">{comp().address}</p></Show>
          </header>

          <div class="eh-lic-grid">
            <section class="eh-panel">
              <h3>{hi() ? 'औषधि लाइसेंस विवरण' : 'Drug License Details'}</h3>
              <dl class="eh-dl">
                <div class="eh-dl-row"><dt>{props.labels.drugLicense}</dt><dd>{comp().licNo}</dd></div>
                <div class="eh-dl-row"><dt>{hi() ? 'फॉर्म प्रकार' : 'Form Type'}</dt><dd>{comp().licForm || '—'}</dd></div>
                <div class="eh-dl-row"><dt>{props.labels.licensee}</dt><dd>{comp().licensee || '—'}</dd></div>
                <div class="eh-dl-row"><dt>{props.labels.licenseValidUpto}</dt><dd>{comp().licValid || '—'}</dd></div>
                <div class="eh-dl-row"><dt>{props.labels.openingHours}</dt><dd>{comp().hours || '—'}</dd></div>
                <div class="eh-dl-row"><dt>{hi() ? 'पूरा पता' : 'Full Address'}</dt><dd>{comp().address || '—'}</dd></div>
                <div class="eh-dl-row"><dt>{props.labels.updated}</dt><dd>{comp().updated || '—'}</dd></div>
              </dl>
            </section>

            <section class="eh-panel">
              <h3>{hi() ? 'पंजीकृत फार्मासिस्ट' : 'Registered Pharmacist'}</h3>
              <div class="eh-pharm-row">
                <Show
                  when={comp().pharmPhoto}
                  fallback={
                    <div class="eh-photo-ph" aria-hidden="true">
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                    </div>
                  }
                >
                  <img class={`eh-photo ${props.perms.blurPhoto ? 'blurred' : ''}`} src={comp().pharmPhoto} alt={comp().pharmacist || props.labels.pharmacist} />
                </Show>
                <dl class="eh-dl">
                  <div class="eh-dl-row"><dt>{props.labels.pharmacist}</dt><dd>{comp().pharmacist || '—'}</dd></div>
                  <div class="eh-dl-row"><dt>{hi() ? 'UPPC पंजीकरण संख्या' : 'UPPC Reg No'}</dt><dd>{comp().pharmReg || '—'}</dd></div>
                  <div class="eh-dl-row"><dt>{hi() ? 'फार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</dt><dd>{comp().pharmValid || '—'}</dd></div>
                </dl>
              </div>
            </section>
          </div>

          <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
            <section class="eh-panel">
              <div class="eh-map-head">
                <h3>{hi() ? 'स्थान और मानचित्र' : 'Location & Map'}</h3>
                <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                  <a class="eh-btn eh-btn-caramel" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a>
                </Show>
              </div>
              <Show when={props.mapEmbedUrl}>
                <div class="eh-map-box">
                  <iframe src={props.mapEmbedUrl} title={comp().address || name()} loading="lazy" referrerpolicy="no-referrer-when-downgrade" />
                </div>
              </Show>
            </section>
          </Show>
        </Match>
      </Switch>
    </div>
  );
}
