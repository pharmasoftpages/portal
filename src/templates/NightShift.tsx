import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, type StorefrontTemplateProps } from './shared';

export function NightShift(props: StorefrontTemplateProps) {
  const hi = () => props.lang === 'hi';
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
    <div class="ns-shell">
      <header class="ns-hero">
        <div class="ns-live"><span class="ns-pulse" /> {props.labels.pharmacySuffix(props.info.pharmacy_type)} · {props.labels.unverified}</div>
        <h2>{name()}</h2>
        <Show when={address()}><p class="ns-addr">{address()}</p></Show>
        <div class="ns-meta">
          <span>{props.info.license_number.trim() ? (props.perms.maskSensitiveFields ? maskValue(props.info.license_number) : props.info.license_number) : '—'}</span>
          <Show when={props.info.store_hours.trim()}><span>{props.info.store_hours}</span></Show>
        </div>
        <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
          <div class="ns-cta-row">
            <Show when={phone()}><a class="ns-call" href={`tel:${phone().replace(/\s+/g, '')}`}>{hi() ? 'आपातकालीन कॉल' : 'Call'} {phone()}</a></Show>
            <Show when={mapsUrl()}><a class="ns-dir" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a></Show>
          </div>
        </Show>
      </header>

      <div class="ns-search-bar">
        <input type="search" class="ns-search" placeholder={props.labels.searchPlaceholder} value={props.search} onInput={(e) => props.onSearch(e.currentTarget.value)} />
      </div>

      <section class="ns-list">
        <Show when={visible().length > 0} fallback={<p class="ns-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}>
          <For each={visible()}>
            {(item) => {
              const tone = () => classifyStockStatus(item.stock_status);
              return (
                <article class="ns-card">
                  <div>
                    <strong>{item.brand_name || '—'}</strong>
                    <span>{item.generic_name || '—'}</span>
                    <Show when={item.manufacturer_name}><small>{item.manufacturer_name}</small></Show>
                  </div>
                  <div class="ns-right">
                    <b>{formatRupee(item.ptc)}</b>
                    <Show when={isHospital() && item.ptr > 0}><small>PTR {formatRupee(item.ptr)}</small></Show>
                    <em class={`ns-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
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
