import '../styles/templates/apothecary-reader.css';
import { createMemo, createSignal, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import {
  classifyStockStatus,
  filterStockItems,
  formatRupee,
  type StorefrontTemplateProps,
} from './shared';

export function ApothecaryReader(props: StorefrontTemplateProps) {
  const [detailsOpen, setDetailsOpen] = createSignal(false);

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

  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));

  const licLine = () => {
    if (!props.info.license_number.trim()) return '—';
    const lic = props.perms.maskSensitiveFields
      ? maskValue(props.info.license_number)
      : props.info.license_number;
    const form = !props.perms.maskSensitiveFields && props.info.license_form_type.trim()
      ? ` · ${props.info.license_form_type}`
      : '';
    return `${lic}${form}`;
  };

  return (
    <div class="ar-shell">
      {/* Editorial Header */}
      <header class="ar-header">
        <div class="ar-kicker">
          <span>{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
          <span class="ar-dot" aria-hidden="true">·</span>
          <span>{props.labels.unverified}</span>
        </div>
        <h2 class="ar-title">{name()}</h2>
        <Show when={address()}>
          <p class="ar-address">{address()}</p>
        </Show>

        <div class="ar-action-links">
          <Show when={!props.perms.maskSensitiveFields && phone()}>
            <a class="ar-link-primary" href={`tel:${phone().replace(/\s+/g, '')}`}>
              {hi() ? 'कॉल करें' : 'Call'} {phone()}
            </a>
          </Show>
          <Show when={!props.perms.maskSensitiveFields && mapsUrl()}>
            <a class="ar-link" href={mapsUrl()} target="_blank" rel="noopener noreferrer">
              {props.labels.getDirections}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style={{ 'margin-left': '4px' }}>
                <line x1="7" y1="17" x2="17" y2="7" />
                <polyline points="7 7 17 7 17 17" />
              </svg>
            </a>
          </Show>
        </div>
      </header>

      {/* Accessible Collapsible Compliance Accordion */}
      <section class="ar-accordion">
        <button
          type="button"
          class="ar-acc-trigger"
          aria-expanded={detailsOpen()}
          aria-controls="ar-licence-body"
          onClick={() => setDetailsOpen((v) => !v)}
        >
          <div>
            <strong>{hi() ? 'लाइसेंस और फ़ार्मासिस्ट विवरण' : 'Licence & Pharmacist Details'}</strong>
            <span>{licLine()}</span>
          </div>
          <span class="ar-acc-icon" aria-hidden="true">{detailsOpen() ? '−' : '+'}</span>
        </button>

        <Show when={detailsOpen()}>
          <div id="ar-licence-body" class="ar-acc-body">
            <Show when={props.info.pharmacist_photo_url}>
              <div class="ar-pharm-row">
                <img
                  class={props.perms.blurPhoto ? 'blurred' : ''}
                  src={props.info.pharmacist_photo_url}
                  alt={pharmacist() || props.labels.pharmacist}
                />
                <div>
                  <small>{props.labels.pharmacist}</small>
                  <strong>{pharmacist() || '—'}</strong>
                  <Show when={props.info.pharmacist_reg_no.trim()}>
                    <span>
                      {props.perms.maskSensitiveFields
                        ? maskValue(props.info.pharmacist_reg_no)
                        : props.info.pharmacist_reg_no}
                    </span>
                  </Show>
                </div>
              </div>
            </Show>

            <dl class="ar-dl">
              <div>
                <dt>{props.labels.drugLicense}</dt>
                <dd>{licLine()}</dd>
              </div>
              <Show when={props.info.licensee_name.trim()}>
                <div>
                  <dt>{props.labels.licensee}</dt>
                  <dd>
                    {props.perms.maskSensitiveFields
                      ? maskValue(props.info.licensee_name)
                      : titleCaseText(props.info.licensee_name)}
                  </dd>
                </div>
              </Show>
              <Show when={props.info.store_hours.trim()}>
                <div>
                  <dt>{props.labels.openingHours}</dt>
                  <dd>{props.info.store_hours}</dd>
                </div>
              </Show>
              <Show when={props.info.last_updated.trim()}>
                <div>
                  <dt>{props.labels.updated}</dt>
                  <dd>{props.formatDate(props.info.last_updated)}</dd>
                </div>
              </Show>
              <Show when={!props.perms.maskSensitiveFields && props.info.license_valid_upto.trim()}>
                <div>
                  <dt>{props.labels.licenseValidUpto}</dt>
                  <dd>{props.formatDate(props.info.license_valid_upto)}</dd>
                </div>
              </Show>
              <Show when={!props.perms.maskSensitiveFields && props.info.pharmacist_valid_upto.trim()}>
                <div>
                  <dt>{hi() ? 'फ़ार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</dt>
                  <dd>{props.formatDate(props.info.pharmacist_valid_upto)}</dd>
                </div>
              </Show>
            </dl>

            <Show when={props.mapEmbedUrl}>
              <div class="ar-map">
                <iframe
                  src={props.mapEmbedUrl}
                  title={name()}
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                />
              </div>
            </Show>
          </div>
        </Show>
      </section>

      {/* Elderly-Friendly Editorial Medicine Index */}
      <section class="ar-catalog">
        <div class="ar-cat-head">
          <h3>{props.labels.stockTitle}</h3>
          <span class="ar-cat-count">{visible().length}</span>
        </div>

        <div class="ar-search-wrap">
          <input
            type="search"
            class="ar-search-input"
            placeholder={props.labels.searchPlaceholder}
            value={props.search}
            onInput={(e) => props.onSearch(e.currentTarget.value)}
            aria-label={props.labels.searchPlaceholder}
          />
          <Show when={props.search}>
            <button type="button" class="ar-clear" onClick={() => props.onSearch('')} aria-label="Clear">
              {hi() ? 'साफ़ करें' : 'Clear'}
            </button>
          </Show>
        </div>

        <Show
          when={props.stock.length > 0}
          fallback={<p class="ar-empty">{props.labels.emptyCatalog}</p>}
        >
          <Show
            when={visible().length > 0}
            fallback={<p class="ar-empty">{props.labels.noResults}</p>}
          >
            <ul class="ar-list">
              <For each={visible()}>
                {(item) => {
                  const tone = () => classifyStockStatus(item.stock_status);
                  return (
                    <li class="ar-item">
                      <div class="ar-item-left">
                        <strong>{item.brand_name || '—'}</strong>
                        <span class="ar-item-salt">{item.generic_name || '—'}</span>
                        <Show when={item.manufacturer_name}>
                          <small>{item.manufacturer_name}</small>
                        </Show>
                      </div>
                      <div class="ar-item-right">
                        <span class="ar-price">{formatRupee(item.ptc)}</span>
                        <Show when={isHospital() && item.ptr > 0}>
                          <small class="ar-ptr">PTR {formatRupee(item.ptr)}</small>
                        </Show>
                        <span class={`ar-status ar-status-${tone()}`}>{item.stock_status || 'In Stock'}</span>
                      </div>
                    </li>
                  );
                }}
              </For>
            </ul>
          </Show>
        </Show>
      </section>
    </div>
  );
}
