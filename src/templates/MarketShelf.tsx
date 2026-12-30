import '../styles/templates/market-shelf.css';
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

export function MarketShelf(props: StorefrontTemplateProps) {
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
  const comp = createMemo(() => getComplianceFields(props));

  const counts = createMemo(() => countStockStatuses(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, filter()));

  return (
    <div class="ms-shell">
      {/* Compact Storefront Header Bar */}
      <header class="ms-header">
        <div class="ms-head-top">
          <div class="ms-title-block">
            <span class="ms-sub">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
            <h2>{name()}</h2>
          </div>
          <span class="pill pill-unverified">{props.labels.unverified}</span>
        </div>

        <Show when={address()}>
          <p class="ms-addr">{address()}</p>
        </Show>

        <div class="ms-meta-strip">
          <span>
            {props.labels.drugLicense}:{' '}
            <strong>
              {comp().licNo}
              <Show when={comp().licForm}> ({comp().licForm})</Show>
            </strong>
          </span>
          <Show when={comp().licValid}>
            <span>
              {props.labels.licenseValidUpto}: <strong>{comp().licValid}</strong>
            </span>
          </Show>
          <Show when={comp().licensee}>
            <span>
              {props.labels.licensee}: <strong>{comp().licensee}</strong>
            </span>
          </Show>
          <Show when={pharmacist() || comp().pharmReg || comp().pharmPhoto}>
            <span class="tpl-pharm-row">
              <Show when={comp().pharmPhoto}>
                <img
                  class={`tpl-pharm-thumb tpl-pharm-thumb-sm ${props.perms.blurPhoto ? 'blurred' : ''}`}
                  src={comp().pharmPhoto}
                  alt={pharmacist() || props.labels.pharmacist}
                />
              </Show>
              <span class="tpl-pharm-copy">
                {props.labels.pharmacist}: <strong>{pharmacist() || '—'}</strong>
                <Show when={comp().pharmReg}> · UPPC: {comp().pharmReg}</Show>
                <Show when={comp().pharmValid}> · {hi() ? 'वैधता' : 'Valid'}: {comp().pharmValid}</Show>
              </span>
            </span>
          </Show>
          <Show when={comp().hours}>
            <span>
              {props.labels.openingHours}: <strong>{comp().hours}</strong>
            </span>
          </Show>
          <Show when={comp().updated}>
            <span>
              {props.labels.updated}: <strong>{comp().updated}</strong>
            </span>
          </Show>
        </div>

        <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
          <div class="ms-actions">
            <Show when={phone()}>
              <a class="ms-btn ms-btn-main" href={`tel:${phone().replace(/\s+/g, '')}`}>{hi() ? 'कॉल' : 'Call'} · {phone()}</a>
            </Show>
            <Show when={mapsUrl()}>
              <a class="ms-btn ms-btn-soft" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a>
            </Show>
          </div>
        </Show>
      </header>

      {/* Sticky Rounded Search + Shelf Filter Pills */}
      <div class="ms-sticky">
        <div class="ms-search-wrap">
          <svg class="ms-search-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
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

        <div class="ms-pills" role="tablist" aria-label="Stock filter">
          <button type="button" role="tab" aria-selected={filter() === 'all'} class={`ms-pill ${filter() === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
            {hi() ? 'सभी' : 'All'} ({counts().all})
          </button>
          <button type="button" role="tab" aria-selected={filter() === 'in'} class={`ms-pill ${filter() === 'in' ? 'active' : ''}`} onClick={() => setFilter('in')}>
            {hi() ? 'उपलब्ध' : 'In'} ({counts().in})
          </button>
          <button type="button" role="tab" aria-selected={filter() === 'low'} class={`ms-pill ${filter() === 'low' ? 'active' : ''}`} onClick={() => setFilter('low')}>
            {hi() ? 'कम' : 'Low'} ({counts().low})
          </button>
          <button type="button" role="tab" aria-selected={filter() === 'out'} class={`ms-pill ${filter() === 'out' ? 'active' : ''}`} onClick={() => setFilter('out')}>
            {hi() ? 'समाप्त' : 'Out'} ({counts().out})
          </button>
        </div>
      </div>

      {/* 2-Column Mobile Product Shelf Grid */}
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
            fallback={<div class="ms-empty"><p>{props.labels.noResults}</p></div>}
          >
            <div class="ms-grid">
              <For each={visible()}>
                {(item) => {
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
                }}
              </For>
            </div>
          </Show>
        </Show>
      </section>

      <Show when={props.mapEmbedUrl}>
        <section class="ms-shelf-section" aria-label={props.labels.getDirections}>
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
