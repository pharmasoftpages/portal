import '../styles/templates/metro-line.css';
import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, getComplianceFields, type StorefrontTemplateProps } from './shared';

export function MetroLine(props: StorefrontTemplateProps) {
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const address = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };
  const phone = () => props.info.store_phone.trim();
  const mapsUrl = () => buildGoogleMapsUrl(props.info);
  const isHospital = () => props.info.pharmacy_type === 'Hospital';
  const hi = () => props.lang === 'hi';
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));
  const comp = createMemo(() => getComplianceFields(props));

  return (
    <div class="ml-shell">
      <header class="ml-header">
        <div class="ml-stripe" />
        <div class="ml-head-in">
          <div class="ml-kicker">{props.labels.pharmacySuffix(props.info.pharmacy_type)} / {props.labels.unverified}</div>
          <h2>{name()}</h2>
          <Show when={address()}><p>{address()}</p></Show>
          <div class="ml-meta">
            <span>
              <strong>{props.labels.drugLicense}:</strong> {comp().licNo}
              <Show when={comp().licForm}> ({comp().licForm})</Show>
            </span>
            <Show when={comp().licValid}>
              <span><strong>{props.labels.licenseValidUpto}:</strong> {comp().licValid}</span>
            </Show>
            <Show when={comp().licensee}>
              <span><strong>{props.labels.licensee}:</strong> {comp().licensee}</span>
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
                <strong>{props.labels.pharmacist}:</strong> {comp().pharmacist || '—'}
                <Show when={comp().pharmReg}> · UPPC: {comp().pharmReg}</Show>
                <Show when={comp().pharmValid}> · {hi() ? 'वैधता' : 'Valid'}: {comp().pharmValid}</Show>
              </span>
            </span>
            <Show when={comp().hours}>
              <span><strong>{props.labels.openingHours}:</strong> {comp().hours}</span>
            </Show>
            <Show when={comp().updated}>
              <span><strong>{props.labels.updated}:</strong> {comp().updated}</span>
            </Show>
          </div>
          <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
            <div class="ml-actions">
              <Show when={phone()}><a class="ml-btn ml-btn-red" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a></Show>
              <Show when={mapsUrl()}><a class="ml-btn ml-btn-blk" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a></Show>
            </div>
          </Show>
        </div>
      </header>

      <div class="ml-bar">
        <input type="search" class="ml-search" placeholder={props.labels.searchPlaceholder} value={props.search} onInput={(e) => props.onSearch(e.currentTarget.value)} />
      </div>

      <section class="ml-board">
        <Show when={visible().length > 0} fallback={<p class="ml-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}>
          <For each={visible()}>
            {(item) => {
              const tone = () => classifyStockStatus(item.stock_status);
              return (
                <article class="ml-row">
                  <div class="ml-row-info">
                    <strong>{item.brand_name || '—'}</strong>
                    <span>{item.generic_name || '—'}{item.manufacturer_name ? ` · ${item.manufacturer_name}` : ''}</span>
                  </div>
                  <div class="ml-row-right">
                    <span class="ml-price">{formatRupee(item.ptc)}</span>
                    <Show when={isHospital() && item.ptr > 0}><small>PTR {formatRupee(item.ptr)}</small></Show>
                    <em class={`ml-dot ml-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
                  </div>
                </article>
              );
            }}
          </For>
        </Show>
      </section>

      <Show when={props.mapEmbedUrl}>
        <section class="ml-board" aria-label={props.labels.getDirections}>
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
