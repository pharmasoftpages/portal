import '../styles/templates/pulse-timeline.css';
import { createMemo, createSignal, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { EmptyShelfArt } from '../StorefrontArt';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import {
  classifyStockStatus,
  countStockStatuses,
  filterStockItems,
  formatRupee,
  getComplianceFields,
  type StockStatusFilter,
  type StorefrontTemplateProps,
} from './shared';

export function PulseTimeline(props: StorefrontTemplateProps) {
  const [filter, setFilter] = createSignal<StockStatusFilter>('all');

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

  const licNo = () =>
    props.info.license_number.trim()
      ? props.perms.maskSensitiveFields
        ? maskValue(props.info.license_number)
        : props.info.license_number
      : '—';

  const regNo = () =>
    props.info.pharmacist_reg_no.trim()
      ? props.perms.maskSensitiveFields
        ? maskValue(props.info.pharmacist_reg_no)
        : props.info.pharmacist_reg_no
      : '—';

  const comp = createMemo(() => getComplianceFields(props));

  return (
    <div class="pt-shell">
      {/* Compact Sticky Top Pulse Strip */}
      <header class="pt-hero">
        <div class="pt-hero-row">
          <div class="pt-hero-id">
            <span class="pt-pulse-tag">
              <span class="pt-dot" aria-hidden="true" />
              {props.labels.unverified}
            </span>
            <h2>{name()}</h2>
            <p class="pt-sub">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</p>
          </div>
          <Show when={!props.perms.maskSensitiveFields && phone()}>
            <a class="pt-call-fab" href={`tel:${phone().replace(/\s+/g, '')}`} aria-label={phone()}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </a>
          </Show>
        </div>

        <Show when={address()}>
          <p class="pt-addr">{address()}</p>
        </Show>

        <Show when={!props.perms.maskSensitiveFields && mapsUrl()}>
          <a class="pt-dir-link" href={mapsUrl()} target="_blank" rel="noopener noreferrer">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>{props.labels.getDirections}</span>
          </a>
        </Show>
      </header>

      {/* Horizontal Snap-Scroll Facts Strip */}
      <section class="pt-rail" aria-label="Store details">
        <article class="pt-rail-card">
          <span>{props.labels.drugLicense}</span>
          <strong>
            {licNo()}
            <Show when={comp().licForm}> ({comp().licForm})</Show>
          </strong>
          <Show when={comp().licValid}>
            <small>{props.labels.licenseValidUpto}: {comp().licValid}</small>
          </Show>
        </article>
        <article class="pt-rail-card">
          <div class="tpl-pharm-row">
            <Show when={comp().pharmPhoto}>
              <img
                class={`tpl-pharm-thumb ${props.perms.blurPhoto ? 'blurred' : ''}`}
                src={comp().pharmPhoto}
                alt={pharmacist() || props.labels.pharmacist}
              />
            </Show>
            <div class="tpl-pharm-copy">
              <span>{props.labels.pharmacist}</span>
              <strong>{pharmacist() || '—'}</strong>
              <small>UPPC: {regNo()}</small>
              <Show when={comp().pharmValid}>
                <small>{hi() ? 'वैधता' : 'Valid Upto'}: {comp().pharmValid}</small>
              </Show>
            </div>
          </div>
        </article>
        <Show when={comp().licensee}>
          <article class="pt-rail-card">
            <span>{props.labels.licensee}</span>
            <strong>{comp().licensee}</strong>
          </article>
        </Show>
        <Show when={props.info.store_hours.trim()}>
          <article class="pt-rail-card">
            <span>{props.labels.openingHours}</span>
            <strong>{props.info.store_hours}</strong>
          </article>
        </Show>
        <Show when={props.info.last_updated.trim()}>
          <article class="pt-rail-card">
            <span>{props.labels.updated}</span>
            <strong>{props.formatDate(props.info.last_updated)}</strong>
          </article>
        </Show>
      </section>

      {/* Clickable Status KPI Counters */}
      <section class="pt-kpi-row" aria-label="Filter by availability">
        <button type="button" class={`pt-kpi ${filter() === 'in' ? 'active' : ''}`} onClick={() => setFilter(filter() === 'in' ? 'all' : 'in')}>
          <strong>{counts().in}</strong>
          <span>{hi() ? 'उपलब्ध' : 'In Stock'}</span>
        </button>
        <button type="button" class={`pt-kpi pt-kpi-low ${filter() === 'low' ? 'active' : ''}`} onClick={() => setFilter(filter() === 'low' ? 'all' : 'low')}>
          <strong>{counts().low}</strong>
          <span>{hi() ? 'कम' : 'Low'}</span>
        </button>
        <button type="button" class={`pt-kpi pt-kpi-out ${filter() === 'out' ? 'active' : ''}`} onClick={() => setFilter(filter() === 'out' ? 'all' : 'out')}>
          <strong>{counts().out}</strong>
          <span>{hi() ? 'समाप्त' : 'Out'}</span>
        </button>
      </section>

      {/* Search */}
      <div class="pt-search-wrap">
        <svg class="pt-search-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          type="search"
          class="pt-search-input"
          placeholder={props.labels.searchPlaceholder}
          value={props.search}
          onInput={(e) => props.onSearch(e.currentTarget.value)}
          aria-label={props.labels.searchPlaceholder}
        />
      </div>

      {/* Timeline-Accented Medicine Stack */}
      <section class="pt-list-section">
        <div class="pt-list-head">
          <h3>{props.labels.stockTitle}</h3>
          <Show when={filter() !== 'all'}>
            <button type="button" class="pt-reset" onClick={() => setFilter('all')}>
              {hi() ? 'सभी दिखाएँ' : 'Show all'}
            </button>
          </Show>
        </div>

        <Show
          when={props.stock.length > 0}
          fallback={
            <div class="pt-empty">
              <EmptyShelfArt />
              <p>{props.labels.emptyCatalog}</p>
            </div>
          }
        >
          <Show
            when={visible().length > 0}
            fallback={<div class="pt-empty"><p>{props.labels.noResults}</p></div>}
          >
            <div class="pt-timeline">
              <For each={visible()}>
                {(item) => {
                  const tone = () => classifyStockStatus(item.stock_status);
                  return (
                    <article class={`pt-item pt-tone-${tone()}`}>
                      <div class="pt-item-main">
                        <strong>{item.brand_name || '—'}</strong>
                        <span>{item.generic_name || '—'}</span>
                        <Show when={item.manufacturer_name}>
                          <small>{item.manufacturer_name}</small>
                        </Show>
                      </div>
                      <div class="pt-item-side">
                        <span class="pt-price">{formatRupee(item.ptc)}</span>
                        <Show when={isHospital() && item.ptr > 0}>
                          <small>PTR {formatRupee(item.ptr)}</small>
                        </Show>
                        <em class={`pt-badge pt-badge-${tone()}`}>{item.stock_status || 'In Stock'}</em>
                      </div>
                    </article>
                  );
                }}
              </For>
            </div>
          </Show>
        </Show>
      </section>

      <Show when={props.mapEmbedUrl}>
        <section class="pt-list-section" aria-label={props.labels.getDirections}>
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
        </section>
      </Show>
    </div>
  );
}
