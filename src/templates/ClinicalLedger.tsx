import '../styles/templates/clinical-ledger.css';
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
  type StockStatusFilter,
  type StorefrontTemplateProps,
} from './shared';

export function ClinicalLedger(props: StorefrontTemplateProps) {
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

  const licNo = () => {
    if (!props.info.license_number.trim()) return '—';
    return props.perms.maskSensitiveFields
      ? maskValue(props.info.license_number)
      : props.info.license_number;
  };

  const regNo = () => {
    if (!props.info.pharmacist_reg_no.trim()) return '—';
    return props.perms.maskSensitiveFields
      ? maskValue(props.info.pharmacist_reg_no)
      : props.info.pharmacist_reg_no;
  };

  return (
    <div class="cl-shell">
      {/* Top Institutional Compliance Header */}
      <header class="cl-header">
        <div class="cl-header-main">
          <div class="cl-badges">
            <span class="pill pill-unverified">{props.labels.unverified}</span>
            <span class="cl-type">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
          </div>
          <h2>{name()}</h2>
          <Show when={address()}>
            <p class="cl-addr">{address()}</p>
          </Show>
          <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
            <div class="cl-actions">
              <Show when={phone()}>
                <a class="cl-btn cl-btn-primary" href={`tel:${phone().replace(/\s+/g, '')}`}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  <span>{phone()}</span>
                </a>
              </Show>
              <Show when={mapsUrl()}>
                <a class="cl-btn cl-btn-outline" href={mapsUrl()} target="_blank" rel="noopener noreferrer">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span>{props.labels.getDirections}</span>
                </a>
              </Show>
            </div>
          </Show>
        </div>

        <div class="cl-pharm-box">
          <Show
            when={props.info.pharmacist_photo_url}
            fallback={
              <div class="cl-avatar-fallback" aria-hidden="true">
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
          <div>
            <span class="cl-micro">{props.labels.pharmacist}</span>
            <strong>{pharmacist() || '—'}</strong>
            <small>{regNo()}</small>
          </div>
        </div>
      </header>

      {/* High-Contrast Audit Strip for Drug Inspectors */}
      <section class="cl-audit-strip" aria-label="Regulatory details">
        <div class="cl-audit-cell">
          <span>{props.labels.drugLicense}</span>
          <strong>
            {licNo()}
            <Show when={!props.perms.maskSensitiveFields && props.info.license_form_type.trim()}>
              <em> ({props.info.license_form_type})</em>
            </Show>
          </strong>
        </div>
        <div class="cl-audit-cell">
          <span>{props.labels.licensee}</span>
          <strong>
            {props.info.licensee_name.trim()
              ? props.perms.maskSensitiveFields
                ? maskValue(props.info.licensee_name)
                : titleCaseText(props.info.licensee_name)
              : '—'}
          </strong>
        </div>
        <div class="cl-audit-cell">
          <span>{props.labels.openingHours}</span>
          <strong>{props.info.store_hours.trim() || '—'}</strong>
        </div>
        <div class="cl-audit-cell">
          <span>{props.labels.updated}</span>
          <strong>{props.info.last_updated.trim() ? props.formatDate(props.info.last_updated) : '—'}</strong>
        </div>
        <Show when={!props.perms.maskSensitiveFields && props.info.license_valid_upto.trim()}>
          <div class="cl-audit-cell">
            <span>{props.labels.licenseValidUpto}</span>
            <strong>{props.formatDate(props.info.license_valid_upto)}</strong>
          </div>
        </Show>
        <Show when={!props.perms.maskSensitiveFields && props.info.pharmacist_valid_upto.trim()}>
          <div class="cl-audit-cell">
            <span>{hi() ? 'फ़ार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</span>
            <strong>{props.formatDate(props.info.pharmacist_valid_upto)}</strong>
          </div>
        </Show>
      </section>

      {/* Optional Map Band */}
      <Show when={props.mapEmbedUrl}>
        <section class="cl-map-wrap">
          <iframe
            src={props.mapEmbedUrl}
            title={name()}
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
          />
        </section>
      </Show>

      {/* Ledger Toolbar */}
      <section class="cl-ledger">
        <div class="cl-toolbar">
          <div class="cl-toolbar-title">
            <h3>{props.labels.stockTitle}</h3>
            <span>{visible().length} / {counts().all}</span>
          </div>
          <div class="cl-search-wrap">
            <svg class="cl-search-ico" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              class="cl-search-input"
              placeholder={props.labels.searchPlaceholder}
              value={props.search}
              onInput={(e) => props.onSearch(e.currentTarget.value)}
              aria-label={props.labels.searchPlaceholder}
            />
          </div>
        </div>

        <div class="cl-tabs" role="tablist" aria-label="Availability filter">
          <button type="button" role="tab" aria-selected={filter() === 'all'} class={`cl-tab ${filter() === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
            {hi() ? 'सभी' : 'All'} ({counts().all})
          </button>
          <button type="button" role="tab" aria-selected={filter() === 'in'} class={`cl-tab ${filter() === 'in' ? 'active' : ''}`} onClick={() => setFilter('in')}>
            {hi() ? 'उपलब्ध' : 'In Stock'} ({counts().in})
          </button>
          <button type="button" role="tab" aria-selected={filter() === 'low'} class={`cl-tab ${filter() === 'low' ? 'active' : ''}`} onClick={() => setFilter('low')}>
            {hi() ? 'कम' : 'Low'} ({counts().low})
          </button>
          <button type="button" role="tab" aria-selected={filter() === 'out'} class={`cl-tab ${filter() === 'out' ? 'active' : ''}`} onClick={() => setFilter('out')}>
            {hi() ? 'समाप्त' : 'Out'} ({counts().out})
          </button>
        </div>

        <Show
          when={props.stock.length > 0}
          fallback={
            <div class="cl-empty">
              <EmptyShelfArt />
              <p>{props.labels.emptyCatalog}</p>
            </div>
          }
        >
          <Show
            when={visible().length > 0}
            fallback={<div class="cl-empty"><p>{props.labels.noResults}</p></div>}
          >
            {/* Mobile Card Stack (< 720px) */}
            <div class="cl-mobile-list">
              <For each={visible()}>
                {(item) => {
                  const tone = () => classifyStockStatus(item.stock_status);
                  return (
                    <article class="cl-row-card">
                      <div class="cl-row-head">
                        <div>
                          <strong>{item.brand_name || '—'}</strong>
                          <span>{item.generic_name || '—'}</span>
                        </div>
                        <span class={`cl-badge cl-badge-${tone()}`}>{item.stock_status || 'In Stock'}</span>
                      </div>
                      <div class="cl-row-meta">
                        <Show when={item.manufacturer_name}>
                          <small>{item.manufacturer_name}</small>
                        </Show>
                        <div class="cl-price-pair">
                          <Show when={isHospital() && item.ptr > 0}>
                            <span class="cl-ptr">PTR {formatRupee(item.ptr)}</span>
                          </Show>
                          <span class="cl-ptc">PTC {formatRupee(item.ptc)}</span>
                        </div>
                      </div>
                    </article>
                  );
                }}
              </For>
            </div>

            {/* Desktop High-Contrast Audit Table (>= 720px) */}
            <div class="cl-table-wrap">
              <table class="cl-table">
                <thead>
                  <tr>
                    <th>{props.labels.colMedicine}</th>
                    <th>{hi() ? 'निर्माता' : 'Manufacturer'}</th>
                    <Show when={isHospital()}>
                      <th class="num">{props.labels.colPtr}</th>
                    </Show>
                    <th class="num">{props.labels.colPrice}</th>
                    <th>{props.labels.colAvailability}</th>
                  </tr>
                </thead>
                <tbody>
                  <For each={visible()}>
                    {(item) => {
                      const tone = () => classifyStockStatus(item.stock_status);
                      return (
                        <tr>
                          <td>
                            <strong>{item.brand_name || '—'}</strong>
                            <span class="cl-salt">{item.generic_name || '—'}</span>
                          </td>
                          <td>{item.manufacturer_name || '—'}</td>
                          <Show when={isHospital()}>
                            <td class="num cl-mono">{item.ptr > 0 ? formatRupee(item.ptr) : '—'}</td>
                          </Show>
                          <td class="num cl-mono cl-bold">{formatRupee(item.ptc)}</td>
                          <td>
                            <span class={`cl-badge cl-badge-${tone()}`}>{item.stock_status || 'In Stock'}</span>
                          </td>
                        </tr>
                      );
                    }}
                  </For>
                </tbody>
              </table>
            </div>
          </Show>
        </Show>
      </section>
    </div>
  );
}
