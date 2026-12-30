import '../styles/templates/magazine-cover.css';
import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, getComplianceFields, type StorefrontTemplateProps } from './shared';

export function MagazineCover(props: StorefrontTemplateProps) {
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
    <div class="mc-shell">
      <header class="mc-masthead">
        <div class="mc-rule-top">
          <span>{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
          <span>{props.labels.unverified}</span>
        </div>
        <h2>{name()}</h2>
        <Show when={address()}><p class="mc-lead">{address()}</p></Show>
        <div class="mc-lead-grid">
          <div>
            <small>{props.labels.drugLicense}</small>
            <strong>
              {comp().licNo}
              <Show when={comp().licForm}> ({comp().licForm})</Show>
            </strong>
            <Show when={comp().licValid}>
              <small class="tpl-sub-line">{props.labels.licenseValidUpto}: {comp().licValid}</small>
            </Show>
          </div>
          <div class="tpl-pharm-row">
            <Show when={comp().pharmPhoto}>
              <img
                class={`tpl-pharm-thumb tpl-pharm-thumb-sm ${props.perms.blurPhoto ? 'blurred' : ''}`}
                src={comp().pharmPhoto}
                alt={comp().pharmacist || props.labels.pharmacist}
              />
            </Show>
            <div class="tpl-pharm-copy">
              <small>{props.labels.pharmacist}</small>
              <strong>{comp().pharmacist || '—'}</strong>
              <Show when={comp().pharmReg}>
                <small class="tpl-sub-line">UPPC: {comp().pharmReg}</small>
              </Show>
              <Show when={comp().pharmValid}>
                <small class="tpl-sub-line">{hi() ? 'वैधता' : 'Valid'}: {comp().pharmValid}</small>
              </Show>
            </div>
          </div>
          <Show when={comp().licensee}>
            <div><small>{props.labels.licensee}</small><strong>{comp().licensee}</strong></div>
          </Show>
          <Show when={comp().hours}>
            <div><small>{props.labels.openingHours}</small><strong>{comp().hours}</strong></div>
          </Show>
          <Show when={comp().updated}>
            <div><small>{props.labels.updated}</small><strong>{comp().updated}</strong></div>
          </Show>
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

      <Show when={props.mapEmbedUrl}>
        <section class="mc-index" aria-label={props.labels.getDirections}>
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
