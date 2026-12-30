import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, type StorefrontTemplateProps } from './shared';

export function HospitalWard(props: StorefrontTemplateProps) {
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const address = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };
  const phone = () => props.info.store_phone.trim();
  const mapsUrl = () => buildGoogleMapsUrl(props.info);
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));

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
            <div><small>{props.labels.drugLicense}</small><strong>{props.info.license_number.trim() ? (props.perms.maskSensitiveFields ? maskValue(props.info.license_number) : props.info.license_number) : '—'}</strong></div>
            <div><small>{props.labels.pharmacist}</small><strong>{titleCaseText(props.info.pharmacist_name) || '—'}</strong></div>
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
    </div>
  );
}
