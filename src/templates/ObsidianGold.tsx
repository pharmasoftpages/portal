import '../styles/templates/obsidian-gold.css';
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

const RING_R = 31;
const RING_C = 2 * Math.PI * RING_R;

export function ObsidianGold(props: StorefrontTemplateProps) {
  const [filter, setFilter] = createSignal<StockStatusFilter>('all');

  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);
  const hi = () => props.lang === 'hi';
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const phone = () => props.info.store_phone.trim();
  const isHospital = () => props.info.pharmacy_type === 'Hospital';
  const comp = createMemo(() => getComplianceFields(props));

  const counts = createMemo(() => countStockStatuses(props.stock));
  const inPct = createMemo(() => (counts().all > 0 ? Math.round((counts().in / counts().all) * 100) : 0));
  const dashOffset = createMemo(() => RING_C * (1 - inPct() / 100));
  const homePreview = createMemo(() => getHomeStockSlice(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, filter()));
  const initials = createMemo(() => {
    const src = comp().pharmacist || name();
    return src.trim().slice(0, 1).toUpperCase() || 'P';
  });

  const renderCard = (item: StockItem) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <article class="og-card">
        <div class="og-card-main">
          <h4>{item.brand_name || '—'}</h4>
          <p>{item.generic_name || '—'}</p>
          <Show when={item.manufacturer_name}>
            <small>{item.manufacturer_name}</small>
          </Show>
        </div>
        <div class="og-card-side">
          <span class="og-price">{formatRupee(item.ptc)}</span>
          <Show when={isHospital() && item.ptr > 0}>
            <span class="og-ptr">PTR {formatRupee(item.ptr)}</span>
          </Show>
          <span class={`og-badge og-tone-${tone()}`}>{item.stock_status || 'In Stock'}</span>
        </div>
      </article>
    );
  };

  return (
    <div class="og-shell">
      <nav class="og-nav" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Store navigation'}>
        <button
          type="button"
          class={`og-nav-btn ${view() === 'home' ? 'active' : ''}`}
          aria-current={view() === 'home' ? 'page' : undefined}
          onClick={() => nav('home')}
        >
          {hi() ? 'होम' : 'Home'}
        </button>
        <button
          type="button"
          class={`og-nav-btn ${view() === 'stock' ? 'active' : ''}`}
          aria-current={view() === 'stock' ? 'page' : undefined}
          onClick={() => nav('stock')}
        >
          {hi() ? 'स्टॉक' : 'Stock'} ({view() === 'stock' ? visible().length : counts().all})
        </button>
        <button
          type="button"
          class={`og-nav-btn ${view() === 'license' ? 'active' : ''}`}
          aria-current={view() === 'license' ? 'page' : undefined}
          onClick={() => nav('license')}
        >
          {hi() ? 'लाइसेंस' : 'License'}
        </button>
      </nav>

      <Show when={view() === 'stock'}>
        <div class="og-stock-sticky">
          <div class="og-search-wrap">
            <svg class="og-search-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              class="og-search"
              placeholder={props.labels.searchPlaceholder}
              value={props.search}
              onInput={(e) => props.onSearch(e.currentTarget.value)}
              aria-label={props.labels.searchPlaceholder}
            />
          </div>
          <div class="og-pills" role="tablist" aria-label={hi() ? 'स्टॉक फ़िल्टर' : 'Stock filter'}>
            <button type="button" role="tab" aria-selected={filter() === 'all'} class={`og-pill ${filter() === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
              {hi() ? 'सभी' : 'All'} ({counts().all})
            </button>
            <button type="button" role="tab" aria-selected={filter() === 'in'} class={`og-pill ${filter() === 'in' ? 'active' : ''}`} onClick={() => setFilter('in')}>
              {hi() ? 'उपलब्ध' : 'In'} ({counts().in})
            </button>
            <button type="button" role="tab" aria-selected={filter() === 'low'} class={`og-pill ${filter() === 'low' ? 'active' : ''}`} onClick={() => setFilter('low')}>
              {hi() ? 'कम' : 'Low'} ({counts().low})
            </button>
            <button type="button" role="tab" aria-selected={filter() === 'out'} class={`og-pill ${filter() === 'out' ? 'active' : ''}`} onClick={() => setFilter('out')}>
              {hi() ? 'समाप्त' : 'Out'} ({counts().out})
            </button>
          </div>
        </div>
      </Show>

      <Switch>
        <Match when={view() === 'home'}>
          <header class="og-hero">
            <div class="og-hero-top">
              <Show
                when={comp().pharmPhoto}
                fallback={<div class="og-avatar-fallback" aria-hidden="true">{initials()}</div>}
              >
                <img
                  class={`og-avatar ${props.perms.blurPhoto ? 'blurred' : ''}`}
                  src={comp().pharmPhoto}
                  alt={comp().pharmacist || props.labels.pharmacist}
                />
              </Show>
              <div class="og-hero-id">
                <span class="og-kicker">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
                <h2>{name()}</h2>
                <Show when={comp().address}>
                  <p class="og-addr">{comp().address}</p>
                </Show>
              </div>
            </div>

            <div class="og-hero-badges">
              <span class="og-chip og-chip-gold">{props.labels.unverified}</span>
              <span class="og-chip">
                {props.labels.drugLicense}: {comp().licNo}
                <Show when={comp().licForm}> ({comp().licForm})</Show>
              </span>
              <Show when={comp().hours}>
                <span class="og-chip">{comp().hours}</span>
              </Show>
            </div>

            <div class="og-actions">
              <Show when={!props.perms.maskSensitiveFields && phone()}>
                <a class="og-btn og-btn-gold" href={`tel:${phone().replace(/\s+/g, '')}`}>
                  {hi() ? 'कॉल' : 'Call'} · {phone()}
                </a>
              </Show>
              <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                <a class="og-btn og-btn-dark" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                  {props.labels.getDirections}
                </a>
              </Show>
              <button type="button" class="og-btn og-btn-dark" onClick={() => nav('license')}>
                {hi() ? 'लाइसेंस विवरण' : 'Compliance Details'}
              </button>
            </div>
          </header>

          <section class="og-kpi-band" aria-label={hi() ? 'स्टॉक सारांश' : 'Stock summary'}>
            <div class="og-gauge-card">
              <div class="og-ring-wrap" aria-hidden="true">
                <svg class="og-ring-svg" viewBox="0 0 78 78">
                  <circle class="og-ring-track" cx="39" cy="39" r={RING_R} />
                  <circle
                    class="og-ring-fill"
                    cx="39"
                    cy="39"
                    r={RING_R}
                    stroke-dasharray={`${RING_C}`}
                    stroke-dashoffset={`${dashOffset()}`}
                  />
                </svg>
                <span class="og-ring-val">{inPct()}%</span>
              </div>
              <div class="og-gauge-copy">
                <strong>{hi() ? 'उपलब्धता दर' : 'In-Stock Rate'}</strong>
                <span>
                  {hi()
                    ? `${counts().all} में से ${counts().in} उपलब्ध`
                    : `${counts().in} of ${counts().all} ready`}
                </span>
              </div>
            </div>

            <div class="og-stat-grid">
              <div class="og-stat og-stat-featured">
                <b>{counts().all}</b>
                <small>{hi() ? 'कुल दवाएँ' : 'Total Items'}</small>
              </div>
              <div class="og-stat og-stat-in">
                <b>{counts().in}</b>
                <small>{hi() ? 'उपलब्ध' : 'In Stock'}</small>
              </div>
              <div class="og-stat og-stat-low">
                <b>{counts().low}</b>
                <small>{hi() ? 'कम स्टॉक' : 'Low Stock'}</small>
              </div>
              <div class="og-stat og-stat-out">
                <b>{counts().out}</b>
                <small>{hi() ? 'समाप्त' : 'Out'}</small>
              </div>
            </div>
          </section>

          <section class="og-section">
            <div class="og-sec-head">
              <h3>{props.labels.stockTitle}</h3>
              <span>
                {hi()
                  ? `${props.stock.length} में से ${homePreview().length}`
                  : `Showing ${homePreview().length} of ${props.stock.length}`}
              </span>
            </div>

            <Show
              when={props.stock.length > 0}
              fallback={
                <div class="og-empty">
                  <EmptyShelfArt />
                  <p>{props.labels.emptyCatalog}</p>
                </div>
              }
            >
              <div class="og-list">
                <For each={homePreview()}>{(item) => renderCard(item)}</For>
              </div>
              <div class="og-cta-row">
                <button type="button" class="og-btn og-btn-gold" onClick={() => nav('stock')}>
                  {hi() ? `पूरा स्टॉक देखें (${counts().all})` : `View all stock (${counts().all})`}
                </button>
              </div>
            </Show>
          </section>
        </Match>

        <Match when={view() === 'stock'}>
          <section class="og-section">
            <Show
              when={props.stock.length > 0}
              fallback={
                <div class="og-empty">
                  <EmptyShelfArt />
                  <p>{props.labels.emptyCatalog}</p>
                </div>
              }
            >
              <Show
                when={visible().length > 0}
                fallback={<div class="og-empty"><p>{props.labels.noResults}</p></div>}
              >
                <div class="og-list">
                  <For each={visible()}>{(item) => renderCard(item)}</For>
                </div>
              </Show>
            </Show>
          </section>
        </Match>

        <Match when={view() === 'license'}>
          <header class="og-hero">
            <span class="og-kicker">{hi() ? 'यूपीएफएसडीए अनुपालन एवं लाइसेंस' : 'UPFSDA Compliance & License'}</span>
            <h2>{name()}</h2>
            <Show when={comp().address}><p class="og-addr">{comp().address}</p></Show>
          </header>

          <div class="og-lic-grid">
            <section class="og-panel">
              <h3>{hi() ? 'औषधि लाइसेंस विवरण' : 'Drug License Details'}</h3>
              <dl class="og-dl">
                <div class="og-dl-row"><dt>{props.labels.drugLicense}</dt><dd>{comp().licNo}</dd></div>
                <div class="og-dl-row"><dt>{hi() ? 'फॉर्म प्रकार' : 'Form Type'}</dt><dd>{comp().licForm || '—'}</dd></div>
                <div class="og-dl-row"><dt>{props.labels.licensee}</dt><dd>{comp().licensee || '—'}</dd></div>
                <div class="og-dl-row"><dt>{props.labels.licenseValidUpto}</dt><dd>{comp().licValid || '—'}</dd></div>
                <div class="og-dl-row"><dt>{props.labels.openingHours}</dt><dd>{comp().hours || '—'}</dd></div>
                <div class="og-dl-row"><dt>{hi() ? 'पूरा पता' : 'Full Address'}</dt><dd>{comp().address || '—'}</dd></div>
                <div class="og-dl-row"><dt>{props.labels.updated}</dt><dd>{comp().updated || '—'}</dd></div>
              </dl>
            </section>

            <section class="og-panel">
              <h3>{hi() ? 'पंजीकृत फार्मासिस्ट' : 'Registered Pharmacist'}</h3>
              <div class="og-pharm-row">
                <Show
                  when={comp().pharmPhoto}
                  fallback={
                    <div class="og-pharm-ph" aria-hidden="true">
                      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </div>
                  }
                >
                  <img
                    class={`og-pharm-img ${props.perms.blurPhoto ? 'blurred' : ''}`}
                    src={comp().pharmPhoto}
                    alt={comp().pharmacist || props.labels.pharmacist}
                  />
                </Show>
                <dl class="og-dl">
                  <div class="og-dl-row"><dt>{props.labels.pharmacist}</dt><dd>{comp().pharmacist || '—'}</dd></div>
                  <div class="og-dl-row"><dt>{hi() ? 'UPPC पंजीकरण संख्या' : 'UPPC Reg No'}</dt><dd>{comp().pharmReg || '—'}</dd></div>
                  <div class="og-dl-row"><dt>{hi() ? 'फार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</dt><dd>{comp().pharmValid || '—'}</dd></div>
                </dl>
              </div>
            </section>
          </div>

          <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
            <section class="og-panel">
              <div class="og-map-head">
                <h3>{hi() ? 'स्थान और मानचित्र' : 'Location & Map'}</h3>
                <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                  <a class="og-btn og-btn-gold" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                    {props.labels.getDirections}
                  </a>
                </Show>
              </div>
              <Show when={props.mapEmbedUrl}>
                <div class="og-map-box">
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
