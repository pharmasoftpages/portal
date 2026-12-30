import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, type StorefrontTemplateProps } from './shared';

export function OceanDeck(props: StorefrontTemplateProps) {
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const address = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };
  const phone = () => props.info.store_phone.trim();
  const mapsUrl = () => buildGoogleMapsUrl(props.info);
  const isHospital = () => props.info.pharmacy_type === 'Hospital';
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));

  return (
    <div class="od-shell">
      <header class="od-wave">
        <span class="od-pill">{props.labels.unverified}</span>
        <h2>{name()}</h2>
        <p>{props.labels.pharmacySuffix(props.info.pharmacy_type)}</p>
        <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
          <div class="od-acts">
            <Show when={phone()}><a class="od-btn od-btn-w" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a></Show>
            <Show when={mapsUrl()}><a class="od-btn od-btn-o" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a></Show>
          </div>
        </Show>
      </header>

      <section class="od-deck" aria-label="Pharmacy info deck">
        <article class="od-deck-card">
          <small>{props.labels.drugLicense}</small>
          <strong>{props.info.license_number.trim() ? (props.perms.maskSensitiveFields ? maskValue(props.info.license_number) : props.info.license_number) : '—'}</strong>
        </article>
        <article class="od-deck-card">
          <small>{props.labels.pharmacist}</small>
          <strong>{titleCaseText(props.info.pharmacist_name) || '—'}</strong>
        </article>
        <Show when={props.info.store_hours.trim()}>
          <article class="od-deck-card">
            <small>{props.labels.openingHours}</small>
            <strong>{props.info.store_hours}</strong>
          </article>
        </Show>
        <Show when={address()}>
          <article class="od-deck-card od-deck-wide">
            <small>{props.lang === 'hi' ? 'पता' : 'Address'}</small>
            <strong>{address()}</strong>
          </article>
        </Show>
      </section>

      <input type="search" class="od-search" placeholder={props.labels.searchPlaceholder} value={props.search} onInput={(e) => props.onSearch(e.currentTarget.value)} />

      <section class="od-list">
        <Show when={visible().length > 0} fallback={<p class="od-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}>
          <For each={visible()}>
            {(item) => {
              const tone = () => classifyStockStatus(item.stock_status);
              return (
                <article class="od-item">
                  <div>
                    <strong>{item.brand_name || '—'}</strong>
                    <span>{item.generic_name || '—'}{item.manufacturer_name ? ` · ${item.manufacturer_name}` : ''}</span>
                  </div>
                  <div class="od-right">
                    <b>{formatRupee(item.ptc)}</b>
                    <Show when={isHospital() && item.ptr > 0}><small>PTR {formatRupee(item.ptr)}</small></Show>
                    <em class={`od-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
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
