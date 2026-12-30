import '../styles/templates/night-shift.css';
import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, getComplianceFields, type StorefrontTemplateProps } from './shared';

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
  const comp = createMemo(() => getComplianceFields(props));

  return (
    <div class="ns-shell">
      <header class="ns-hero">
        <div class="ns-live"><span class="ns-pulse" /> {props.labels.pharmacySuffix(props.info.pharmacy_type)} · {props.labels.unverified}</div>
        <h2>{name()}</h2>
        <Show when={address()}><p class="ns-addr">{address()}</p></Show>
        <div class="ns-meta">
          <span>
            {props.labels.drugLicense}: {comp().licNo}
            <Show when={comp().licForm}> ({comp().licForm})</Show>
          </span>
          <Show when={comp().licValid}>
            <span>{props.labels.licenseValidUpto}: {comp().licValid}</span>
          </Show>
          <Show when={comp().licensee}>
            <span>{props.labels.licensee}: {comp().licensee}</span>
          </Show>
          <span class="tpl-pharm-row">
            <Show when={comp().pharmPhoto}>
              <img
                class={`tpl-pharm-thumb tpl-pharm-thumb-sm ${props.perms.blurPhoto ? 'blurred' : ''}`}
                src={comp().pharmPhoto}
                alt={comp().pharmacist || props.labels.pharmacist}
              />
            </Show>
            <span>
              {props.labels.pharmacist}: {comp().pharmacist || '—'}
              <Show when={comp().pharmReg}> · UPPC: {comp().pharmReg}</Show>
              <Show when={comp().pharmValid}> · {hi() ? 'वैधता' : 'Valid'}: {comp().pharmValid}</Show>
            </span>
          </span>
          <Show when={comp().hours}><span>{comp().hours}</span></Show>
          <Show when={comp().updated}><span>{props.labels.updated}: {comp().updated}</span></Show>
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

      <Show when={props.mapEmbedUrl}>
        <section class="ns-list" aria-label={props.labels.getDirections}>
          <div class="tpl-map-frame">
            <iframe
              src={props.mapEmbedUrl}
              title={comp().address || name()}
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
