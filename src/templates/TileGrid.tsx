import '../styles/templates/tile-grid.css';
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

export function TileGrid(props: StorefrontTemplateProps) {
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

  const renderRow = (item: StockItem) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <article class="tg-row">
        <div class="tg-row-main">
          <strong>{item.brand_name || '—'}</strong>
          <span>{item.generic_name || '—'}</span>
          <Show when={item.manufacturer_name}>
            <small>{item.manufacturer_name}</small>
          </Show>
        </div>
        <div class="tg-row-side">
          <span class="tg-price">{formatRupee(item.ptc)}</span>
          <Show when={isHospital() && item.ptr > 0}>
            <span class="tg-ptr">PTR {formatRupee(item.ptr)}</span>
          </Show>
          <span class={`tg-badge tg-tone-${tone()}`}>{item.stock_status || 'In Stock'}</span>
        </div>
      </article>
    );
  };

  return (
    <div class="tg-shell">
      <nav class="tg-nav" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Store navigation'}>
        <button type="button" class={`tg-nav-btn ${view() === 'home' ? 'active' : ''}`} aria-current={view() === 'home' ? 'page' : undefined} onClick={() => nav('home')}>
          {hi() ? 'होम' : 'Home'}
        </button>
        <button type="button" class={`tg-nav-btn ${view() === 'stock' ? 'active' : ''}`} aria-current={view() === 'stock' ? 'page' : undefined} onClick={() => nav('stock')}>
          {hi() ? 'स्टॉक' : 'Stock'} ({view() === 'stock' ? visible().length : counts().all})
        </button>
        <button type="button" class={`tg-nav-btn ${view() === 'license' ? 'active' : ''}`} aria-current={view() === 'license' ? 'page' : undefined} onClick={() => nav('license')}>
          {hi() ? 'लाइसेंस' : 'License'}
        </button>
      </nav>

      <Show when={view() === 'stock'}>
        <div class="tg-stock-sticky">
          <div class="tg-search-wrap">
            <svg class="tg-search-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              class="tg-search"
              placeholder={props.labels.searchPlaceholder}
              value={props.search}
              onInput={(e) => props.onSearch(e.currentTarget.value)}
              aria-label={props.labels.searchPlaceholder}
            />
          </div>
          <div class="tg-pills" role="tablist" aria-label={hi() ? 'स्टॉक फ़िल्टर' : 'Stock filter'}>
            <button type="button" role="tab" aria-selected={filter() === 'all'} class={`tg-pill ${filter() === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
              {hi() ? 'सभी' : 'All'} ({counts().all})
            </button>
            <button type="button" role="tab" aria-selected={filter() === 'in'} class={`tg-pill ${filter() === 'in' ? 'active' : ''}`} onClick={() => setFilter('in')}>
              {hi() ? 'उपलब्ध' : 'In'} ({counts().in})
            </button>
            <button type="button" role="tab" aria-selected={filter() === 'low'} class={`tg-pill ${filter() === 'low' ? 'active' : ''}`} onClick={() => setFilter('low')}>
              {hi() ? 'कम' : 'Low'} ({counts().low})
            </button>
            <button type="button" role="tab" aria-selected={filter() === 'out'} class={`tg-pill ${filter() === 'out' ? 'active' : ''}`} onClick={() => setFilter('out')}>
              {hi() ? 'समाप्त' : 'Out'} ({counts().out})
            </button>
          </div>
        </div>
      </Show>

      <Switch>
        <Match when={view() === 'home'}>
          <header class="tg-head">
            <div class="tg-head-top">
              <div>
                <span class="tg-kicker">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
                <h2>{name()}</h2>
              </div>
              <span class="pill pill-unverified">{props.labels.unverified}</span>
            </div>
            <Show when={comp().address}><p class="tg-addr">{comp().address}</p></Show>
          </header>

          <section class="tg-tiles" aria-label={hi() ? 'त्वरित विकल्प' : 'Quick actions'}>
            <button type="button" class="tg-tile tg-tile-teal" onClick={() => nav('stock')}>
              <span class="tg-tile-ico" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" /><path d="m8.5 8.5 7 7" /></svg>
              </span>
              <div>
                <strong>{hi() ? 'दवा स्टॉक' : 'Medicine Stock'}</strong>
                <span>{hi() ? `${counts().in} उपलब्ध · ${counts().all} कुल` : `${counts().in} in · ${counts().all} total`}</span>
              </div>
            </button>

            <button type="button" class="tg-tile tg-tile-indigo" onClick={() => nav('license')}>
              <span class="tg-tile-ico" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg>
              </span>
              <div>
                <strong>{props.labels.drugLicense}</strong>
                <span>{comp().licNo}</span>
              </div>
            </button>

            <button type="button" class="tg-tile tg-tile-slate" onClick={() => nav('license')}>
              <span class="tg-tile-ico" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
              </span>
              <div>
                <strong>{props.labels.pharmacist}</strong>
                <span>{comp().pharmacist || comp().pharmReg || '—'}</span>
              </div>
            </button>

            <button type="button" class="tg-tile tg-tile-amber" onClick={() => nav('license')}>
              <span class="tg-tile-ico" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
              </span>
              <div>
                <strong>{props.labels.openingHours}</strong>
                <span>{comp().hours || '—'}</span>
              </div>
            </button>

            <Show
              when={!props.perms.maskSensitiveFields && phone()}
              fallback={
                <button type="button" class="tg-tile tg-tile-green" onClick={() => nav('license')}>
                  <span class="tg-tile-ico" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                  </span>
                  <div>
                    <strong>{hi() ? 'संपर्क' : 'Contact'}</strong>
                    <span>{hi() ? 'विवरण देखें' : 'View details'}</span>
                  </div>
                </button>
              }
            >
              <a class="tg-tile tg-tile-green" href={`tel:${phone().replace(/\s+/g, '')}`}>
                <span class="tg-tile-ico" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                </span>
                <div>
                  <strong>{hi() ? 'स्टोर कॉल' : 'Call Store'}</strong>
                  <span>{phone()}</span>
                </div>
              </a>
            </Show>

            <Show
              when={!props.perms.maskSensitiveFields && comp().mapsUrl}
              fallback={
                <button type="button" class="tg-tile tg-tile-sky" onClick={() => nav('license')}>
                  <span class="tg-tile-ico" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>
                  </span>
                  <div>
                    <strong>{props.labels.getDirections}</strong>
                    <span>{hi() ? 'मानचित्र देखें' : 'View map'}</span>
                  </div>
                </button>
              }
            >
              <a class="tg-tile tg-tile-sky" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                <span class="tg-tile-ico" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>
                </span>
                <div>
                  <strong>{props.labels.getDirections}</strong>
                  <span>{hi() ? 'मैप खोलें' : 'Open Maps'}</span>
                </div>
              </a>
            </Show>
          </section>

          <section class="tg-section">
            <div class="tg-sec-head">
              <h3>{props.labels.stockTitle}</h3>
              <button type="button" class="tg-link-btn" onClick={() => nav('stock')}>
                {hi() ? `सभी (${counts().all})` : `View all (${counts().all})`}
              </button>
            </div>
            <Show
              when={props.stock.length > 0}
              fallback={<div class="tg-empty"><EmptyShelfArt /><p>{props.labels.emptyCatalog}</p></div>}
            >
              <div class="tg-list">
                <For each={homePreview()}>{(item) => renderRow(item)}</For>
              </div>
            </Show>
          </section>
        </Match>

        <Match when={view() === 'stock'}>
          <section class="tg-section">
            <Show
              when={props.stock.length > 0}
              fallback={<div class="tg-empty"><EmptyShelfArt /><p>{props.labels.emptyCatalog}</p></div>}
            >
              <Show
                when={visible().length > 0}
                fallback={<div class="tg-empty"><p>{props.labels.noResults}</p></div>}
              >
                <div class="tg-list">
                  <For each={visible()}>{(item) => renderRow(item)}</For>
                </div>
              </Show>
            </Show>
          </section>
        </Match>

        <Match when={view() === 'license'}>
          <header class="tg-head">
            <span class="tg-kicker">{hi() ? 'यूपीएफएसडीए अनुपालन एवं लाइसेंस' : 'UPFSDA Compliance & License'}</span>
            <h2>{name()}</h2>
            <Show when={comp().address}><p class="tg-addr">{comp().address}</p></Show>
          </header>

          <section class="tg-lic-card">
            <h3>{hi() ? 'औषधि लाइसेंस विवरण' : 'Drug License Details'}</h3>
            <dl class="tg-dl">
              <div class="tg-dl-row"><dt>{props.labels.drugLicense}</dt><dd>{comp().licNo}</dd></div>
              <div class="tg-dl-row"><dt>{hi() ? 'फॉर्म प्रकार' : 'Form Type'}</dt><dd>{comp().licForm || '—'}</dd></div>
              <div class="tg-dl-row"><dt>{props.labels.licensee}</dt><dd>{comp().licensee || '—'}</dd></div>
              <div class="tg-dl-row"><dt>{props.labels.licenseValidUpto}</dt><dd>{comp().licValid || '—'}</dd></div>
              <div class="tg-dl-row"><dt>{props.labels.openingHours}</dt><dd>{comp().hours || '—'}</dd></div>
              <div class="tg-dl-row"><dt>{hi() ? 'पूरा पता' : 'Full Address'}</dt><dd>{comp().address || '—'}</dd></div>
              <div class="tg-dl-row"><dt>{props.labels.updated}</dt><dd>{comp().updated || '—'}</dd></div>
            </dl>
          </section>

          <section class="tg-lic-card">
            <h3>{hi() ? 'पंजीकृत फार्मासिस्ट' : 'Registered Pharmacist'}</h3>
            <div class="tg-pharm-row">
              <Show
                when={comp().pharmPhoto}
                fallback={
                  <div class="tg-photo-ph" aria-hidden="true">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                  </div>
                }
              >
                <img class={`tg-photo ${props.perms.blurPhoto ? 'blurred' : ''}`} src={comp().pharmPhoto} alt={comp().pharmacist || props.labels.pharmacist} />
              </Show>
              <dl class="tg-dl">
                <div class="tg-dl-row"><dt>{props.labels.pharmacist}</dt><dd>{comp().pharmacist || '—'}</dd></div>
                <div class="tg-dl-row"><dt>{hi() ? 'UPPC पंजीकरण संख्या' : 'UPPC Reg No'}</dt><dd>{comp().pharmReg || '—'}</dd></div>
                <div class="tg-dl-row"><dt>{hi() ? 'फार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</dt><dd>{comp().pharmValid || '—'}</dd></div>
              </dl>
            </div>
          </section>

          <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
            <section class="tg-lic-card">
              <div class="tg-map-head">
                <h3>{hi() ? 'स्थान और मानचित्र' : 'Location & Map'}</h3>
                <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                  <a class="tg-btn" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a>
                </Show>
              </div>
              <Show when={props.mapEmbedUrl}>
                <div class="tg-map-box">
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
