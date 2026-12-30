import '../styles/templates/bento-trust.css';
import { createMemo, createSignal, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { EmptyShelfArt } from '../StorefrontArt';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress, type StockItem } from '../types';
import {
  classifyStockStatus,
  countStockStatuses,
  filterStockItems,
  formatRupee,
  type StockStatusFilter,
  type StorefrontTemplateProps,
} from './shared';

export function BentoTrust(props: StorefrontTemplateProps) {
  const [filter, setFilter] = createSignal<StockStatusFilter>('all');
  const [expandedKey, setExpandedKey] = createSignal<string | null>(null);

  const hi = () => props.lang === 'hi';
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const pharmacist = () => titleCaseText(props.info.pharmacist_name);
  const address = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };
  const phone = () => props.info.store_phone.trim();
  const mapsUrl = () => buildGoogleMapsUrl(props.info);
  const isHospital = () => props.info.pharmacy_type === 'Hospital';

  const counts = createMemo(() => countStockStatuses(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, filter()));

  const licText = () => {
    if (!props.info.license_number.trim()) return '—';
    return props.perms.maskSensitiveFields
      ? maskValue(props.info.license_number)
      : props.info.license_number;
  };

  const regText = () => {
    if (!props.info.pharmacist_reg_no.trim()) return '';
    return props.perms.maskSensitiveFields
      ? maskValue(props.info.pharmacist_reg_no)
      : props.info.pharmacist_reg_no;
  };

  const itemKey = (item: StockItem, idx: number) => `${item.brand_name}-${item.generic_name}-${idx}`;

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div class="bt-shell">
      {/* Asymmetric Bento Header Grid */}
      <section id="bt-overview" class="bt-bento" aria-label={name()}>
        {/* Primary Hero Tile */}
        <article class="bt-tile bt-tile-hero">
          <div class="bt-hero-top">
            <span class="pill pill-unverified">{props.labels.unverified}</span>
            <span class="bt-type-pill">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
          </div>
          <h2 class="bt-name">{name()}</h2>
          <Show when={address()}>
            <p class="bt-addr">{address()}</p>
          </Show>
          <div class="bt-hero-actions">
            <Show when={!props.perms.maskSensitiveFields && phone()}>
              <a class="bt-btn bt-btn-primary" href={`tel:${phone().replace(/\s+/g, '')}`}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                <span>{phone()}</span>
              </a>
            </Show>
            <Show when={!props.perms.maskSensitiveFields && mapsUrl()}>
              <a class="bt-btn bt-btn-soft" href={mapsUrl()} target="_blank" rel="noopener noreferrer">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>{props.labels.getDirections}</span>
              </a>
            </Show>
          </div>
        </article>

        {/* Side-by-side Mobile Bento Pair: Pharmacist + Licence */}
        <div class="bt-pair">
          <article class="bt-tile bt-tile-sage">
            <span class="bt-eyebrow">{props.labels.pharmacist}</span>
            <div class="bt-pharm">
              <Show
                when={props.info.pharmacist_photo_url}
                fallback={
                  <div class="bt-avatar-fallback" aria-hidden="true">
                    {(pharmacist() || 'P').charAt(0).toUpperCase()}
                  </div>
                }
              >
                <img
                  class={props.perms.blurPhoto ? 'blurred' : ''}
                  src={props.info.pharmacist_photo_url}
                  alt={pharmacist() || props.labels.pharmacist}
                />
              </Show>
              <div class="bt-pharm-meta">
                <strong>{pharmacist() || '—'}</strong>
                <Show when={regText()}>
                  <span>{regText()}</span>
                </Show>
              </div>
            </div>
          </article>

          <article class="bt-tile bt-tile-stat">
            <span class="bt-eyebrow">{props.labels.stockTitle}</span>
            <div class="bt-big-num">{counts().all}</div>
            <span class="bt-stat-sub">
              {counts().in} {hi() ? 'उपलब्ध' : 'in stock'}
            </span>
          </article>
        </div>

        {/* Licence + Hours Bento Row */}
        <article class="bt-tile bt-tile-lic">
          <div class="bt-lic-grid">
            <div>
              <span class="bt-eyebrow">{props.labels.drugLicense}</span>
              <strong>{licText()}</strong>
              <Show when={!props.perms.maskSensitiveFields && props.info.license_form_type.trim()}>
                <small>{props.info.license_form_type}</small>
              </Show>
            </div>
            <Show when={props.info.store_hours.trim()}>
              <div>
                <span class="bt-eyebrow">{props.labels.openingHours}</span>
                <strong>{props.info.store_hours}</strong>
              </div>
            </Show>
            <Show when={props.info.licensee_name.trim()}>
              <div>
                <span class="bt-eyebrow">{props.labels.licensee}</span>
                <strong>
                  {props.perms.maskSensitiveFields
                    ? maskValue(props.info.licensee_name)
                    : titleCaseText(props.info.licensee_name)}
                </strong>
              </div>
            </Show>
            <Show when={props.info.last_updated.trim()}>
              <div>
                <span class="bt-eyebrow">{props.labels.updated}</span>
                <strong>{props.formatDate(props.info.last_updated)}</strong>
              </div>
            </Show>
            <Show when={!props.perms.maskSensitiveFields && props.info.license_valid_upto.trim()}>
              <div>
                <span class="bt-eyebrow">{props.labels.licenseValidUpto}</span>
                <strong>{props.formatDate(props.info.license_valid_upto)}</strong>
              </div>
            </Show>
            <Show when={!props.perms.maskSensitiveFields && props.info.pharmacist_valid_upto.trim()}>
              <div>
                <span class="bt-eyebrow">{hi() ? 'फ़ार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</span>
                <strong>{props.formatDate(props.info.pharmacist_valid_upto)}</strong>
              </div>
            </Show>
          </div>
        </article>

        {/* Map Tile */}
        <Show when={props.mapEmbedUrl}>
          <article class="bt-tile bt-tile-map">
            <iframe
              src={props.mapEmbedUrl}
              title={name()}
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
            />
          </article>
        </Show>
      </section>

      {/* Catalog Section */}
      <section id="bt-stock" class="bt-stock-section">
        <div class="bt-stock-head">
          <h3>{props.labels.stockTitle}</h3>
          <span class="bt-count-badge">{visible().length}</span>
        </div>

        <div class="bt-search-wrap">
          <svg class="bt-search-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            class="bt-search-input"
            placeholder={props.labels.searchPlaceholder}
            value={props.search}
            onInput={(e) => props.onSearch(e.currentTarget.value)}
            aria-label={props.labels.searchPlaceholder}
          />
          <Show when={props.search}>
            <button type="button" class="bt-search-clear" onClick={() => props.onSearch('')} aria-label="Clear">
              ×
            </button>
          </Show>
        </div>

        <div class="bt-chips" role="tablist" aria-label="Stock status">
          <button type="button" role="tab" aria-selected={filter() === 'all'} class={`bt-chip ${filter() === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
            {hi() ? 'सभी' : 'All'} <span>{counts().all}</span>
          </button>
          <button type="button" role="tab" aria-selected={filter() === 'in'} class={`bt-chip ${filter() === 'in' ? 'active' : ''}`} onClick={() => setFilter('in')}>
            {hi() ? 'उपलब्ध' : 'In Stock'} <span>{counts().in}</span>
          </button>
          <button type="button" role="tab" aria-selected={filter() === 'low'} class={`bt-chip ${filter() === 'low' ? 'active' : ''}`} onClick={() => setFilter('low')}>
            {hi() ? 'कम' : 'Low'} <span>{counts().low}</span>
          </button>
          <button type="button" role="tab" aria-selected={filter() === 'out'} class={`bt-chip ${filter() === 'out' ? 'active' : ''}`} onClick={() => setFilter('out')}>
            {hi() ? 'समाप्त' : 'Out'} <span>{counts().out}</span>
          </button>
        </div>

        <Show
          when={props.stock.length > 0}
          fallback={
            <div class="bt-empty">
              <EmptyShelfArt />
              <p>{props.labels.emptyCatalog}</p>
            </div>
          }
        >
          <Show
            when={visible().length > 0}
            fallback={<div class="bt-empty"><p>{props.labels.noResults}</p></div>}
          >
            <div class="bt-grid">
              <For each={visible()}>
                {(item, idx) => {
                  const key = () => itemKey(item, idx());
                  const open = () => expandedKey() === key();
                  const tone = () => classifyStockStatus(item.stock_status);
                  return (
                    <button
                      type="button"
                      class={`bt-med-card ${open() ? 'expanded' : ''}`}
                      aria-expanded={open()}
                      onClick={() => setExpandedKey(open() ? null : key())}
                    >
                      <div class="bt-med-top">
                        <div class="bt-med-title">
                          <strong>{item.brand_name || '—'}</strong>
                          <span>{item.generic_name || '—'}</span>
                        </div>
                        <div class="bt-med-price">
                          <span class="bt-ptc">{formatRupee(item.ptc)}</span>
                          <span class={`bt-status bt-status-${tone()}`}>{item.stock_status || 'In Stock'}</span>
                        </div>
                      </div>
                      <Show when={open()}>
                        <div class="bt-med-detail">
                          <Show when={item.manufacturer_name}>
                            <div>
                              <small>{hi() ? 'निर्माता' : 'Manufacturer'}</small>
                              <span>{item.manufacturer_name}</span>
                            </div>
                          </Show>
                          <Show when={isHospital() && item.ptr > 0}>
                            <div>
                              <small>{props.labels.colPtr}</small>
                              <span>{formatRupee(item.ptr)}</span>
                            </div>
                          </Show>
                        </div>
                      </Show>
                    </button>
                  );
                }}
              </For>
            </div>
          </Show>
        </Show>
      </section>

      {/* Mobile Floating Pill Dock */}
      <nav class="bt-dock" aria-label="Quick navigation">
        <button type="button" onClick={() => scrollTo('bt-overview')}>
          {hi() ? 'विवरण' : 'Overview'}
        </button>
        <button type="button" onClick={() => scrollTo('bt-stock')}>
          {hi() ? 'दवाएँ' : 'Stock'}
        </button>
        <Show when={!props.perms.maskSensitiveFields && phone()}>
          <a class="bt-dock-cta" href={`tel:${phone().replace(/\s+/g, '')}`}>
            {hi() ? 'कॉल' : 'Call'}
          </a>
        </Show>
      </nav>
    </div>
  );
}
