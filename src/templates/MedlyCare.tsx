import '../styles/templates/medly-care.css';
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

const Chevron = () => (
  <svg class="md-chev-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

export function MedlyCare(props: StorefrontTemplateProps) {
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

  const renderMedCard = (item: StockItem) => {
    const tone = () => classifyStockStatus(item.stock_status);
    return (
      <article class="md-med-card">
        <span class="md-med-ico" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
            <path d="m8.5 8.5 7 7" />
          </svg>
        </span>
        <div class="md-med-info">
          <strong>{item.brand_name || '—'}</strong>
          <span>{item.generic_name || '—'}</span>
          <Show when={item.manufacturer_name}>
            <small>{item.manufacturer_name}</small>
          </Show>
        </div>
        <div class="md-med-side">
          <span class="md-price">{formatRupee(item.ptc)}</span>
          <Show when={isHospital() && item.ptr > 0}>
            <span class="md-ptr">PTR {formatRupee(item.ptr)}</span>
          </Show>
          <span class={`md-badge md-tone-${tone()}`}>{item.stock_status || 'In Stock'}</span>
        </div>
      </article>
    );
  };

  return (
    <div class="md-shell">
      <nav class="md-nav" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Store navigation'}>
        <button type="button" class={`md-nav-btn ${view() === 'home' ? 'active' : ''}`} aria-current={view() === 'home' ? 'page' : undefined} onClick={() => nav('home')}>
          {hi() ? 'होम' : 'Home'}
        </button>
        <button type="button" class={`md-nav-btn ${view() === 'stock' ? 'active' : ''}`} aria-current={view() === 'stock' ? 'page' : undefined} onClick={() => nav('stock')}>
          {hi() ? 'स्टॉक' : 'Stock'} ({view() === 'stock' ? visible().length : counts().all})
        </button>
        <button type="button" class={`md-nav-btn ${view() === 'license' ? 'active' : ''}`} aria-current={view() === 'license' ? 'page' : undefined} onClick={() => nav('license')}>
          {hi() ? 'लाइसेंस' : 'License'}
        </button>
      </nav>

      <Show when={view() === 'stock'}>
        <div class="md-stock-sticky">
          <div class="md-search-wrap">
            <svg class="md-search-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              class="md-search"
              placeholder={props.labels.searchPlaceholder}
              value={props.search}
              onInput={(e) => props.onSearch(e.currentTarget.value)}
              aria-label={props.labels.searchPlaceholder}
            />
          </div>
          <div class="md-pills" role="tablist" aria-label={hi() ? 'स्टॉक फ़िल्टर' : 'Stock filter'}>
            <button type="button" role="tab" aria-selected={filter() === 'all'} class={`md-pill ${filter() === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
              {hi() ? 'सभी' : 'All'} ({counts().all})
            </button>
            <button type="button" role="tab" aria-selected={filter() === 'in'} class={`md-pill ${filter() === 'in' ? 'active' : ''}`} onClick={() => setFilter('in')}>
              {hi() ? 'उपलब्ध' : 'In'} ({counts().in})
            </button>
            <button type="button" role="tab" aria-selected={filter() === 'low'} class={`md-pill ${filter() === 'low' ? 'active' : ''}`} onClick={() => setFilter('low')}>
              {hi() ? 'कम' : 'Low'} ({counts().low})
            </button>
            <button type="button" role="tab" aria-selected={filter() === 'out'} class={`md-pill ${filter() === 'out' ? 'active' : ''}`} onClick={() => setFilter('out')}>
              {hi() ? 'समाप्त' : 'Out'} ({counts().out})
            </button>
          </div>
        </div>
      </Show>

      <Switch>
        <Match when={view() === 'home'}>
          <header class="md-profile-card">
            <div class="md-profile-band">
              <span class="md-type">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
              <h2>{name()}</h2>
              <Show when={comp().address}><p class="md-profile-addr">{comp().address}</p></Show>
            </div>
            <div class="md-avatar-wrap">
              <Show
                when={comp().pharmPhoto}
                fallback={
                  <div class="md-avatar-ph" aria-hidden="true">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                  </div>
                }
              >
                <img class={`md-avatar ${props.perms.blurPhoto ? 'blurred' : ''}`} src={comp().pharmPhoto} alt={comp().pharmacist || props.labels.pharmacist} />
              </Show>
            </div>
            <div class="md-profile-body">
              <div class="md-pharm-caption">
                <strong>{comp().pharmacist || props.labels.pharmacist}</strong>
                <span>{comp().pharmReg ? `${hi() ? 'UPPC' : 'Reg'}: ${comp().pharmReg}` : props.labels.unverified}</span>
              </div>

              <div class="md-circle-acts">
                <Show when={!props.perms.maskSensitiveFields && phone()}>
                  <a class="md-circle-act" href={`tel:${phone().replace(/\s+/g, '')}`}>
                    <span class="md-circle-ico" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                    </span>
                    <span>{hi() ? 'कॉल' : 'Call'}</span>
                  </a>
                </Show>
                <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                  <a class="md-circle-act" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                    <span class="md-circle-ico" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>
                    </span>
                    <span>{hi() ? 'रास्ता' : 'Map'}</span>
                  </a>
                </Show>
                <button type="button" class="md-circle-act" onClick={() => nav('license')}>
                  <span class="md-circle-ico" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg>
                  </span>
                  <span>{hi() ? 'लाइसेंस' : 'License'}</span>
                </button>
              </div>
            </div>
          </header>

          <section class="md-mini-stats" aria-label={hi() ? 'स्टॉक सारांश' : 'Stock summary'}>
            <div class="md-mini-stat"><b>{counts().all}</b><small>{hi() ? 'कुल आइटम' : 'Total'}</small></div>
            <div class="md-mini-stat md-mini-in"><b>{counts().in}</b><small>{hi() ? 'उपलब्ध' : 'In Stock'}</small></div>
            <div class="md-mini-stat md-mini-low"><b>{counts().low + counts().out}</b><small>{hi() ? 'कम / समाप्त' : 'Low / Out'}</small></div>
          </section>

          <div class="md-chev-list">
            <button type="button" class="md-chev-row" onClick={() => nav('license')}>
              <span class="md-chev-text">
                <small>{props.labels.drugLicense}</small>
                <strong>{comp().licNo}<Show when={comp().licForm}> ({comp().licForm})</Show></strong>
              </span>
              <Chevron />
            </button>
            <Show when={comp().hours}>
              <button type="button" class="md-chev-row" onClick={() => nav('license')}>
                <span class="md-chev-text">
                  <small>{props.labels.openingHours}</small>
                  <strong>{comp().hours}</strong>
                </span>
                <Chevron />
              </button>
            </Show>
            <button type="button" class="md-chev-row" onClick={() => nav('stock')}>
              <span class="md-chev-text">
                <small>{props.labels.stockTitle}</small>
                <strong>{hi() ? `${counts().all} दवाएँ देखें` : `Browse ${counts().all} medicines`}</strong>
              </span>
              <Chevron />
            </button>
          </div>

          <section class="md-section">
            <div class="md-sec-head">
              <h3>{props.labels.stockTitle}</h3>
              <button type="button" class="md-link-btn" onClick={() => nav('stock')}>
                {hi() ? `सभी (${counts().all})` : `See all (${counts().all})`}
              </button>
            </div>
            <Show
              when={props.stock.length > 0}
              fallback={<div class="md-empty"><EmptyShelfArt /><p>{props.labels.emptyCatalog}</p></div>}
            >
              <div class="md-cards">
                <For each={homePreview()}>{(item) => renderMedCard(item)}</For>
              </div>
            </Show>
          </section>
        </Match>

        <Match when={view() === 'stock'}>
          <section class="md-section">
            <Show
              when={props.stock.length > 0}
              fallback={<div class="md-empty"><EmptyShelfArt /><p>{props.labels.emptyCatalog}</p></div>}
            >
              <Show
                when={visible().length > 0}
                fallback={<div class="md-empty"><p>{props.labels.noResults}</p></div>}
              >
                <div class="md-cards">
                  <For each={visible()}>{(item) => renderMedCard(item)}</For>
                </div>
              </Show>
            </Show>
          </section>
        </Match>

        <Match when={view() === 'license'}>
          <header class="md-profile-card">
            <div class="md-profile-band">
              <span class="md-type">{hi() ? 'यूपीएफएसडीए अनुपालन एवं लाइसेंस' : 'UPFSDA Compliance & License'}</span>
              <h2>{name()}</h2>
              <Show when={comp().address}><p class="md-profile-addr">{comp().address}</p></Show>
            </div>
            <div class="md-avatar-wrap">
              <Show
                when={comp().pharmPhoto}
                fallback={
                  <div class="md-avatar-ph" aria-hidden="true">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                  </div>
                }
              >
                <img class={`md-avatar ${props.perms.blurPhoto ? 'blurred' : ''}`} src={comp().pharmPhoto} alt={comp().pharmacist || props.labels.pharmacist} />
              </Show>
            </div>
            <div class="md-profile-body">
              <div class="md-pharm-caption">
                <strong>{comp().pharmacist || '—'}</strong>
                <span>{comp().pharmReg ? `${hi() ? 'UPPC पंजीकरण' : 'UPPC Reg No'}: ${comp().pharmReg}` : props.labels.pharmacist}</span>
              </div>
              <span class="pill pill-unverified">{props.labels.unverified}</span>
            </div>
          </header>

          <div class="md-chev-list">
            <div class="md-chev-row"><span class="md-chev-text"><small>{props.labels.drugLicense}</small><strong>{comp().licNo}</strong></span></div>
            <div class="md-chev-row"><span class="md-chev-text"><small>{hi() ? 'फॉर्म प्रकार' : 'Form Type'}</small><strong>{comp().licForm || '—'}</strong></span></div>
            <div class="md-chev-row"><span class="md-chev-text"><small>{props.labels.licensee}</small><strong>{comp().licensee || '—'}</strong></span></div>
            <div class="md-chev-row"><span class="md-chev-text"><small>{props.labels.licenseValidUpto}</small><strong>{comp().licValid || '—'}</strong></span></div>
            <div class="md-chev-row"><span class="md-chev-text"><small>{hi() ? 'फार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</small><strong>{comp().pharmValid || '—'}</strong></span></div>
            <div class="md-chev-row"><span class="md-chev-text"><small>{props.labels.openingHours}</small><strong>{comp().hours || '—'}</strong></span></div>
            <div class="md-chev-row"><span class="md-chev-text"><small>{hi() ? 'पूरा पता' : 'Full Address'}</small><strong>{comp().address || '—'}</strong></span></div>
            <div class="md-chev-row"><span class="md-chev-text"><small>{props.labels.updated}</small><strong>{comp().updated || '—'}</strong></span></div>
          </div>

          <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
            <section class="md-map-card">
              <div class="md-map-head">
                <h3>{hi() ? 'स्थान और मानचित्र' : 'Location & Map'}</h3>
                <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                  <a class="md-btn" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a>
                </Show>
              </div>
              <Show when={props.mapEmbedUrl}>
                <div class="md-map-box">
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
