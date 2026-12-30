import '../styles/templates/compact-dense.css';
import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, getComplianceFields, type StorefrontTemplateProps } from './shared';

export function CompactDense(props: StorefrontTemplateProps) {
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const phone = () => props.info.store_phone.trim();
  const mapsUrl = () => buildGoogleMapsUrl(props.info);
  const isHospital = () => props.info.pharmacy_type === 'Hospital';
  const hi = () => props.lang === 'hi';
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));
  const comp = createMemo(() => getComplianceFields(props));
  const addr = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };

  return (
    <div class="cd-shell">
      <header class="cd-head">
        <div class="tpl-pharm-row">
          <Show when={comp().pharmPhoto}>
            <img
              class={`tpl-pharm-thumb ${props.perms.blurPhoto ? 'blurred' : ''}`}
              src={comp().pharmPhoto}
              alt={comp().pharmacist || props.labels.pharmacist}
            />
          </Show>
          <div class="tpl-pharm-copy">
            <h2>{name()}</h2>
            <p>
              {comp().licNo}
              <Show when={comp().licForm}> ({comp().licForm})</Show>
              <Show when={comp().licValid}> · {props.labels.licenseValidUpto}: {comp().licValid}</Show>
            </p>
            <p>
              {comp().pharmacist || '—'}
              <Show when={comp().pharmReg}> · UPPC: {comp().pharmReg}</Show>
              <Show when={comp().pharmValid}> · {hi() ? 'वैधता' : 'Valid'}: {comp().pharmValid}</Show>
            </p>
            <Show when={comp().licensee || comp().hours || comp().updated}>
              <small>
                <Show when={comp().licensee}>{props.labels.licensee}: {comp().licensee}</Show>
                <Show when={comp().licensee && comp().hours}> · </Show>
                <Show when={comp().hours}>{comp().hours}</Show>
                <Show when={(comp().licensee || comp().hours) && comp().updated}> · </Show>
                <Show when={comp().updated}>{props.labels.updated}: {comp().updated}</Show>
              </small>
            </Show>
            <Show when={addr()}><small>{addr()}</small></Show>
          </div>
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

      <Show when={props.mapEmbedUrl}>
        <section class="cd-list" aria-label={props.labels.getDirections}>
          <div class="tpl-map-frame">
            <iframe
              src={props.mapEmbedUrl}
              title={addr() || name()}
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
