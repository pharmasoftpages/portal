import '../styles/templates/hospital-ward.css';
import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, getComplianceFields, type StorefrontTemplateProps } from './shared';

export function HospitalWard(props: StorefrontTemplateProps) {
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const address = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };
  const phone = () => props.info.store_phone.trim();
  const mapsUrl = () => buildGoogleMapsUrl(props.info);
  const hi = () => props.lang === 'hi';
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));
  const comp = createMemo(() => getComplianceFields(props));

  return (
    <div class="hw-shell">
      <header class="hw-head">
        <div class="hw-head-band">
          <span>{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
          <span>{props.labels.unverified}</span>
        </div>
        <div class="hw-head-body">
          <h2>{name()}</h2>
          <Show when={address()}><p>{address()}</p></Show>
          <div class="hw-badge-grid">
            <div>
              <small>{props.labels.drugLicense}</small>
              <strong>
                {comp().licNo}
                <Show when={comp().licForm}> ({comp().licForm})</Show>
              </strong>
              <Show when={comp().licValid}>
                <small class="tpl-sub-line">{props.labels.licenseValidUpto}: {comp().licValid}</small>
              </Show>
            </div>
            <div class="tpl-pharm-row">
              <Show when={comp().pharmPhoto}>
                <img
                  class={`tpl-pharm-thumb tpl-pharm-thumb-sm ${props.perms.blurPhoto ? 'blurred' : ''}`}
                  src={comp().pharmPhoto}
                  alt={comp().pharmacist || props.labels.pharmacist}
                />
              </Show>
              <div class="tpl-pharm-copy">
                <small>{props.labels.pharmacist}</small>
                <strong>{comp().pharmacist || '—'}</strong>
                <Show when={comp().pharmReg}>
                  <small class="tpl-sub-line">UPPC: {comp().pharmReg}</small>
                </Show>
                <Show when={comp().pharmValid}>
                  <small class="tpl-sub-line">{hi() ? 'वैधता' : 'Valid'}: {comp().pharmValid}</small>
                </Show>
              </div>
            </div>
            <Show when={comp().licensee}>
              <div><small>{props.labels.licensee}</small><strong>{comp().licensee}</strong></div>
            </Show>
            <div><small>{props.labels.openingHours}</small><strong>{props.info.store_hours.trim() || '—'}</strong></div>
            <div><small>{props.labels.updated}</small><strong>{props.info.last_updated.trim() ? props.formatDate(props.info.last_updated) : '—'}</strong></div>
          </div>
          <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
            <div class="hw-actions">
              <Show when={phone()}><a class="hw-btn hw-btn-main" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a></Show>
              <Show when={mapsUrl()}><a class="hw-btn" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a></Show>
            </div>
          </Show>
        </div>
      </header>

      <input type="search" class="hw-search" placeholder={props.labels.searchPlaceholder} value={props.search} onInput={(e) => props.onSearch(e.currentTarget.value)} />

      <section class="hw-cards">
        <Show when={visible().length > 0} fallback={<p class="hw-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}>
          <For each={visible()}>
            {(item) => {
              const tone = () => classifyStockStatus(item.stock_status);
              return (
                <article class="hw-card">
                  <div class="hw-card-top">
                    <div>
                      <strong>{item.brand_name || '—'}</strong>
                      <span>{item.generic_name || '—'}</span>
                    </div>
                    <em class={`hw-badge hw-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
                  </div>
                  <div class="hw-compare">
                    <div><small>{props.labels.colPtr}</small><strong>{item.ptr > 0 ? formatRupee(item.ptr) : '—'}</strong></div>
                    <div><small>{props.labels.colPrice}</small><strong>{formatRupee(item.ptc)}</strong></div>
                    <div><small>{props.lang === 'hi' ? 'निर्माता' : 'Maker'}</small><strong>{item.manufacturer_name || '—'}</strong></div>
                  </div>
                </article>
              );
            }}
          </For>
        </Show>
      </section>

      <Show when={props.mapEmbedUrl}>
        <section class="hw-cards" aria-label={props.labels.getDirections}>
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
