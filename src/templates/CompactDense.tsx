import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, type StorefrontTemplateProps } from './shared';

export function CompactDense(props: StorefrontTemplateProps) {
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const phone = () => props.info.store_phone.trim();
  const mapsUrl = () => buildGoogleMapsUrl(props.info);
  const isHospital = () => props.info.pharmacy_type === 'Hospital';
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));
  const addr = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };

  return (
    <div class="cd-shell">
      <header class="cd-head">
        <div>
          <h2>{name()}</h2>
          <p>{props.info.license_number.trim() ? (props.perms.maskSensitiveFields ? maskValue(props.info.license_number) : props.info.license_number) : '—'} · {titleCaseText(props.info.pharmacist_name) || '—'}</p>
          <Show when={addr()}><small>{addr()}</small></Show>
        </div>
        <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
          <div class="cd-acts">
            <Show when={phone()}><a href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a></Show>
            <Show when={mapsUrl()}><a href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a></Show>
          </div>
        </Show>
      </header>

      <div class="cd-search-row">
        <input type="search" class="cd-search" placeholder={props.labels.searchPlaceholder} value={props.search} onInput={(e) => props.onSearch(e.currentTarget.value)} />
        <span class="cd-count">{visible().length}</span>
      </div>

      <section class="cd-list">
        <Show when={visible().length > 0} fallback={<p class="cd-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}>
          <For each={visible()}>
            {(item) => {
              const tone = () => classifyStockStatus(item.stock_status);
              return (
                <div class="cd-row">
                  <div class="cd-name">
                    <strong>{item.brand_name || '—'}</strong>
                    <span>{item.generic_name || '—'}{item.manufacturer_name ? ` · ${item.manufacturer_name}` : ''}</span>
                  </div>
                  <Show when={isHospital()}>
                    <span class="cd-mono cd-ptr">{item.ptr > 0 ? formatRupee(item.ptr) : '—'}</span>
                  </Show>
                  <span class="cd-mono cd-ptc">{formatRupee(item.ptc)}</span>
                  <span class={`cd-dot cd-tone-${tone()}`} title={item.stock_status || 'In Stock'} aria-label={item.stock_status || 'In Stock'} />
                </div>
              );
            }}
          </For>
        </Show>
      </section>
    </div>
  );
}
