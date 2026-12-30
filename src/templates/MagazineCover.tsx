import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, type StorefrontTemplateProps } from './shared';

export function MagazineCover(props: StorefrontTemplateProps) {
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
    <div class="mc-shell">
      <header class="mc-masthead">
        <div class="mc-rule-top">
          <span>{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
          <span>{props.labels.unverified}</span>
        </div>
        <h2>{name()}</h2>
        <Show when={address()}><p class="mc-lead">{address()}</p></Show>
        <div class="mc-lead-grid">
          <div><small>{props.labels.drugLicense}</small><strong>{props.info.license_number.trim() ? (props.perms.maskSensitiveFields ? maskValue(props.info.license_number) : props.info.license_number) : '—'}</strong></div>
          <div><small>{props.labels.pharmacist}</small><strong>{titleCaseText(props.info.pharmacist_name) || '—'}</strong></div>
        </div>
        <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
          <div class="mc-acts">
            <Show when={phone()}><a class="mc-btn" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a></Show>
            <Show when={mapsUrl()}><a class="mc-btn mc-btn-alt" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a></Show>
          </div>
        </Show>
      </header>

      <input type="search" class="mc-search" placeholder={props.labels.searchPlaceholder} value={props.search} onInput={(e) => props.onSearch(e.currentTarget.value)} />

      <section class="mc-index">
        <Show when={visible().length > 0} fallback={<p class="mc-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}>
          <For each={visible()}>
            {(item) => {
              const tone = () => classifyStockStatus(item.stock_status);
              return (
                <article class="mc-row">
                  <div>
                    <strong>{item.brand_name || '—'}</strong>
                    <span>{item.generic_name || '—'}{item.manufacturer_name ? ` · ${item.manufacturer_name}` : ''}</span>
                  </div>
                  <div class="mc-right">
                    <b>{formatRupee(item.ptc)}</b>
                    <Show when={isHospital() && item.ptr > 0}><small>PTR {formatRupee(item.ptr)}</small></Show>
                    <em class={`mc-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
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
