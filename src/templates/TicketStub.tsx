import { createMemo, createSignal, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, type StorefrontTemplateProps } from './shared';

export function TicketStub(props: StorefrontTemplateProps) {
  const [showLic, setShowLic] = createSignal(false);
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
  const lic = () => (props.info.license_number.trim() ? (props.perms.maskSensitiveFields ? maskValue(props.info.license_number) : props.info.license_number) : '—');

  return (
    <div class="ts-shell">
      <article class="ts-ticket">
        <div class="ts-head">
          <div class="ts-stamp">{props.labels.unverified}</div>
          <h2>{name()}</h2>
          <p class="ts-sub">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</p>
          <Show when={address()}><p class="ts-addr">{address()}</p></Show>
          <div class="ts-barcode" aria-hidden="true" />
        </div>

        <div class="ts-tear">
          <span class="ts-notch ts-left" />
          <span class="ts-dash" />
          <span class="ts-notch ts-right" />
        </div>

        <div class="ts-body">
          <div class="ts-kv">
            <span>{props.labels.drugLicense}</span>
            <strong>{lic()}</strong>
          </div>
          <div class="ts-kv">
            <span>{props.labels.pharmacist}</span>
            <strong>{titleCaseText(props.info.pharmacist_name) || '—'}</strong>
          </div>
          <Show when={props.info.store_hours.trim()}>
            <div class="ts-kv">
              <span>{props.labels.openingHours}</span>
              <strong>{props.info.store_hours}</strong>
            </div>
          </Show>
          <button type="button" class="ts-more-btn" aria-expanded={showLic()} onClick={() => setShowLic((v) => !v)}>
            {showLic() ? (hi() ? 'कम विवरण' : 'Hide extra details') : (hi() ? 'और विवरण' : 'Show licensee & map')}
          </button>
          <Show when={showLic()}>
            <div class="ts-extra">
              <Show when={props.info.licensee_name.trim()}>
                <div class="ts-kv"><span>{props.labels.licensee}</span><strong>{props.perms.maskSensitiveFields ? maskValue(props.info.licensee_name) : titleCaseText(props.info.licensee_name)}</strong></div>
              </Show>
              <Show when={props.info.last_updated.trim()}>
                <div class="ts-kv"><span>{props.labels.updated}</span><strong>{props.formatDate(props.info.last_updated)}</strong></div>
              </Show>
            </div>
          </Show>

          <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
            <div class="ts-actions">
              <Show when={phone()}><a class="ts-btn ts-btn-main" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a></Show>
              <Show when={mapsUrl()}><a class="ts-btn ts-btn-alt" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a></Show>
            </div>
          </Show>
        </div>

        <div class="ts-tear">
          <span class="ts-notch ts-left" />
          <span class="ts-dash" />
          <span class="ts-notch ts-right" />
        </div>

        <section class="ts-items">
          <div class="ts-items-head">
            <h3>{props.labels.stockTitle}</h3>
            <span>{visible().length}</span>
          </div>
          <input type="search" class="ts-search" placeholder={props.labels.searchPlaceholder} value={props.search} onInput={(e) => props.onSearch(e.currentTarget.value)} />
          <Show when={visible().length > 0} fallback={<p class="ts-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}>
            <ul class="ts-slip-list">
              <For each={visible()}>
                {(item) => {
                  const tone = () => classifyStockStatus(item.stock_status);
                  return (
                    <li class="ts-slip-row">
                      <div>
                        <strong>{item.brand_name || '—'}</strong>
                        <span>{item.generic_name || '—'}{item.manufacturer_name ? ` · ${item.manufacturer_name}` : ''}</span>
                      </div>
                      <div class="ts-slip-price">
                        <b>{formatRupee(item.ptc)}</b>
                        <Show when={isHospital() && item.ptr > 0}><small>PTR {formatRupee(item.ptr)}</small></Show>
                        <em class={`ts-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
                      </div>
                    </li>
                  );
                }}
              </For>
            </ul>
          </Show>
        </section>
      </article>
    </div>
  );
}
