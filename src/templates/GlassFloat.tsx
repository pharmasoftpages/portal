import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, type StorefrontTemplateProps } from './shared';

export function GlassFloat(props: StorefrontTemplateProps) {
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
    <div class="gf-shell">
      <div class="gf-inner">
        <header class="gf-glass gf-hero">
          <div class="gf-top">
            <span class="pill pill-unverified">{props.labels.unverified}</span>
            <span class="gf-type">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
          </div>
          <h2>{name()}</h2>
          <Show when={address()}><p class="gf-addr">{address()}</p></Show>
          <div class="gf-meta">
            <span>{props.labels.drugLicense}: <strong>{props.info.license_number.trim() ? (props.perms.maskSensitiveFields ? maskValue(props.info.license_number) : props.info.license_number) : '—'}</strong></span>
            <span>{props.labels.pharmacist}: <strong>{titleCaseText(props.info.pharmacist_name) || '—'}</strong></span>
          </div>
          <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
            <div class="gf-actions">
              <Show when={phone()}><a class="gf-btn gf-btn-main" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a></Show>
              <Show when={mapsUrl()}><a class="gf-btn" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a></Show>
            </div>
          </Show>
        </header>

        <input type="search" class="gf-search" placeholder={props.labels.searchPlaceholder} value={props.search} onInput={(e) => props.onSearch(e.currentTarget.value)} />

        <section class="gf-list">
          <Show when={visible().length > 0} fallback={<p class="gf-glass gf-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}>
            <For each={visible()}>
              {(item) => {
                const tone = () => classifyStockStatus(item.stock_status);
                return (
                  <article class="gf-glass gf-card">
                    <div>
                      <strong>{item.brand_name || '—'}</strong>
                      <span>{item.generic_name || '—'}</span>
                      <Show when={item.manufacturer_name}><span style={{ "font-size": "0.875rem", opacity: 0.7 }}>{item.manufacturer_name}</span></Show>
                    </div>
                    <div class="gf-right">
                      <b>{formatRupee(item.ptc)}</b>
                      <Show when={isHospital() && item.ptr > 0}><small>PTR {formatRupee(item.ptr)}</small></Show>
                      <em class={`gf-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
                    </div>
                  </article>
                );
              }}
            </For>
          </Show>
        </section>
      </div>
    </div>
  );
}
