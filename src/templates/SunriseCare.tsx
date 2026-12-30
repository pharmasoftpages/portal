import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, type StorefrontTemplateProps } from './shared';

export function SunriseCare(props: StorefrontTemplateProps) {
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
    <div class="sc-shell">
      <header class="sc-hero">
        <div class="sc-bubble">{hi() ? 'नमस्ते! दवा उपलब्धता नीचे देखें' : 'Welcome! Check live medicine availability below'}</div>
        <h2>{name()}</h2>
        <Show when={address()}><p class="sc-addr">{address()}</p></Show>
        <div class="sc-pills">
          <span class="sc-chip">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
          <span class="sc-chip">{props.labels.unverified}</span>
          <Show when={props.info.store_hours.trim()}><span class="sc-chip">{props.info.store_hours}</span></Show>
        </div>
        <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
          <div class="sc-actions">
            <Show when={phone()}><a class="sc-btn sc-btn-w" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a></Show>
            <Show when={mapsUrl()}><a class="sc-btn sc-btn-g" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a></Show>
          </div>
        </Show>
      </header>

      <div class="sc-lic-line">
        <span>{props.labels.drugLicense}: <strong>{props.info.license_number.trim() ? (props.perms.maskSensitiveFields ? maskValue(props.info.license_number) : props.info.license_number) : '—'}</strong></span>
        <span>{props.labels.pharmacist}: <strong>{titleCaseText(props.info.pharmacist_name) || '—'}</strong></span>
      </div>

      <input type="search" class="sc-search" placeholder={props.labels.searchPlaceholder} value={props.search} onInput={(e) => props.onSearch(e.currentTarget.value)} />

      <section class="sc-list">
        <Show when={visible().length > 0} fallback={<p class="sc-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}>
          <For each={visible()}>
            {(item) => {
              const tone = () => classifyStockStatus(item.stock_status);
              return (
                <article class="sc-card">
                  <div>
                    <strong>{item.brand_name || '—'}</strong>
                    <span>{item.generic_name || '—'}</span>
                    <Show when={item.manufacturer_name}><small>{item.manufacturer_name}</small></Show>
                  </div>
                  <div class="sc-right">
                    <b>{formatRupee(item.ptc)}</b>
                    <Show when={isHospital() && item.ptr > 0}><small>PTR {formatRupee(item.ptr)}</small></Show>
                    <em class={`sc-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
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
