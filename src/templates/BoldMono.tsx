import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, type StorefrontTemplateProps } from './shared';

export function BoldMono(props: StorefrontTemplateProps) {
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
    <div class="bm-shell">
      <header class="bm-head">
        <div class="bm-top">
          <span>{props.labels.pharmacySuffix(props.info.pharmacy_type).toUpperCase()}</span>
          <span class="bm-status">{props.labels.unverified.toUpperCase()}</span>
        </div>
        <h2>{name()}</h2>
        <Show when={address()}><p>{address()}</p></Show>
        <div class="bm-grid-meta">
          <div><small>DL</small><strong>{props.info.license_number.trim() ? (props.perms.maskSensitiveFields ? maskValue(props.info.license_number) : props.info.license_number) : '—'}</strong></div>
          <div><small>RPH</small><strong>{titleCaseText(props.info.pharmacist_name) || '—'}</strong></div>
        </div>
        <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
          <div class="bm-acts">
            <Show when={phone()}><a class="bm-btn bm-btn-acc" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a></Show>
            <Show when={mapsUrl()}><a class="bm-btn" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a></Show>
          </div>
        </Show>
      </header>

      <input type="search" class="bm-search" placeholder={props.labels.searchPlaceholder} value={props.search} onInput={(e) => props.onSearch(e.currentTarget.value)} />

      <section class="bm-table">
        <Show when={visible().length > 0} fallback={<p class="bm-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}>
          <For each={visible()}>
            {(item) => {
              const tone = () => classifyStockStatus(item.stock_status);
              return (
                <article class="bm-row">
                  <div class="bm-name">
                    <strong>{item.brand_name || '—'}</strong>
                    <span>{item.generic_name || '—'}</span>
                    <Show when={item.manufacturer_name}><span>{item.manufacturer_name}</span></Show>
                  </div>
                  <div class="bm-price">
                    <b>{formatRupee(item.ptc)}</b>
                    <Show when={isHospital() && item.ptr > 0}><small>PTR {formatRupee(item.ptr)}</small></Show>
                    <em class={`bm-tone-${tone()}`}>{item.stock_status || 'IN'}</em>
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
