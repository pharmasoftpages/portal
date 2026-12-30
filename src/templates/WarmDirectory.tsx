import '../styles/templates/warm-directory.css';
import { createMemo, createSignal, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { EmptyShelfArt } from '../StorefrontArt';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import {
  classifyStockStatus,
  filterStockItems,
  formatRupee,
  getComplianceFields,
  type StorefrontTemplateProps,
} from './shared';

export function WarmDirectory(props: StorefrontTemplateProps) {
  const [expanded, setExpanded] = createSignal<number | null>(null);

  const hi = () => props.lang === 'hi';
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const monogram = () => (name().trim().charAt(0) || 'P').toUpperCase();
  const pharmacist = () => titleCaseText(props.info.pharmacist_name);
  const address = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };
  const phone = () => props.info.store_phone.trim();
  const mapsUrl = () => buildGoogleMapsUrl(props.info);
  const isHospital = () => props.info.pharmacy_type === 'Hospital';

  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));

  const licText = () =>
    props.info.license_number.trim()
      ? props.perms.maskSensitiveFields
        ? maskValue(props.info.license_number)
        : props.info.license_number
      : '—';
  const comp = createMemo(() => getComplianceFields(props));

  return (
    <div class="wd-shell">
      {/* Centered Heritage Emblem Header */}
      <header class="wd-hero">
        <Show
          when={props.info.pharmacist_photo_url}
          fallback={<div class="wd-crest" aria-hidden="true">{monogram()}</div>}
        >
          <img
            class={`wd-crest wd-crest-img ${props.perms.blurPhoto ? 'blurred' : ''}`}
            src={props.info.pharmacist_photo_url}
            alt={pharmacist() || name()}
          />
        </Show>
        <span class="wd-kicker">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
        <h2>{name()}</h2>
        <Show when={address()}>
          <p class="wd-addr">{address()}</p>
        </Show>
        <span class="pill pill-unverified">{props.labels.unverified}</span>

        <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
          <div class="wd-actions">
            <Show when={phone()}>
              <a class="wd-btn wd-btn-solid" href={`tel:${phone().replace(/\s+/g, '')}`}>
                {hi() ? 'कॉल करें' : 'Call'} {phone()}
              </a>
            </Show>
            <Show when={mapsUrl()}>
              <a class="wd-btn wd-btn-line" href={mapsUrl()} target="_blank" rel="noopener noreferrer">
                {props.labels.getDirections}
              </a>
            </Show>
          </div>
        </Show>
      </header>

      {/* Structured 2x2 Key Facts */}
      <section class="wd-facts" aria-label="Licence facts">
        <div class="wd-fact">
          <span>{props.labels.drugLicense}</span>
          <strong>
            {licText()}
            <Show when={comp().licForm}> ({comp().licForm})</Show>
          </strong>
          <Show when={comp().licValid}>
            <small class="tpl-sub-line">{props.labels.licenseValidUpto}: {comp().licValid}</small>
          </Show>
        </div>
        <div class="wd-fact">
          <span>{props.labels.pharmacist}</span>
          <strong>{pharmacist() || '—'}</strong>
          <Show when={comp().pharmReg}>
            <small class="tpl-sub-line">UPPC: {comp().pharmReg}</small>
          </Show>
          <Show when={comp().pharmValid}>
            <small class="tpl-sub-line">{hi() ? 'वैधता' : 'Valid Upto'}: {comp().pharmValid}</small>
          </Show>
        </div>
        <Show when={comp().licensee}>
          <div class="wd-fact">
            <span>{props.labels.licensee}</span>
            <strong>{comp().licensee}</strong>
          </div>
        </Show>
        <div class="wd-fact">
          <span>{props.labels.openingHours}</span>
          <strong>{props.info.store_hours.trim() || '—'}</strong>
        </div>
        <div class="wd-fact">
          <span>{props.labels.updated}</span>
          <strong>{props.info.last_updated.trim() ? props.formatDate(props.info.last_updated) : '—'}</strong>
        </div>
      </section>

      {/* Warm Cream Medicine Index */}
      <section class="wd-catalog">
        <div class="wd-cat-top">
          <h3>{props.labels.stockTitle}</h3>
          <span class="wd-count">{visible().length}</span>
        </div>

        <input
          type="search"
          class="wd-search"
          placeholder={props.labels.searchPlaceholder}
          value={props.search}
          onInput={(e) => props.onSearch(e.currentTarget.value)}
          aria-label={props.labels.searchPlaceholder}
        />

        <Show
          when={props.stock.length > 0}
          fallback={
            <div class="wd-empty">
              <EmptyShelfArt />
              <p>{props.labels.emptyCatalog}</p>
            </div>
          }
        >
          <Show
            when={visible().length > 0}
            fallback={<div class="wd-empty"><p>{props.labels.noResults}</p></div>}
          >
            <div class="wd-rows">
              <For each={visible()}>
                {(item, idx) => {
                  const open = () => expanded() === idx();
                  const tone = () => classifyStockStatus(item.stock_status);
                  return (
                    <button
                      type="button"
                      class={`wd-row ${open() ? 'open' : ''}`}
                      aria-expanded={open()}
                      onClick={() => setExpanded(open() ? null : idx())}
                    >
                      <div class="wd-row-main">
                        <div class="wd-row-left">
                          <strong>{item.brand_name || '—'}</strong>
                          <span>{item.generic_name || '—'}</span>
                        </div>
                        <div class="wd-row-right">
                          <span class="wd-price">{formatRupee(item.ptc)}</span>
                          <span class={`wd-dot-label wd-tone-${tone()}`}>{item.stock_status || 'In Stock'}</span>
                        </div>
                      </div>
                      <Show when={open()}>
                        <div class="wd-row-extra">
                          <Show when={item.manufacturer_name}>
                            <span>{hi() ? 'निर्माता' : 'Maker'}: <strong>{item.manufacturer_name}</strong></span>
                          </Show>
                          <Show when={isHospital() && item.ptr > 0}>
                            <span>PTR: <strong>{formatRupee(item.ptr)}</strong></span>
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

      <Show when={props.mapEmbedUrl}>
        <section class="wd-catalog" aria-label={props.labels.getDirections}>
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
