import '../styles/templates/botanical-card.css';
import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, getComplianceFields, type StorefrontTemplateProps } from './shared';

export function BotanicalCard(props: StorefrontTemplateProps) {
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
    <div class="bc-shell">
      <header class="bc-frame">
        <div class="bc-inner">
          <span class="bc-kicker">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
          <h2>{name()}</h2>
          <Show when={address()}><p class="bc-addr">{address()}</p></Show>
          <span class="pill pill-unverified">{props.labels.unverified}</span>
          <div class="bc-facts">
            <div>
              <span>{props.labels.drugLicense}</span>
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
                <span>{props.labels.pharmacist}</span>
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
              <div><span>{props.labels.licensee}</span><strong>{comp().licensee}</strong></div>
            </Show>
            <Show when={comp().hours}>
              <div><span>{props.labels.openingHours}</span><strong>{comp().hours}</strong></div>
            </Show>
            <Show when={comp().updated}>
              <div><span>{props.labels.updated}</span><strong>{comp().updated}</strong></div>
            </Show>
          </div>
          <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
            <div class="bc-actions">
              <Show when={phone()}><a class="bc-btn" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a></Show>
              <Show when={mapsUrl()}><a class="bc-btn bc-btn-alt" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a></Show>
            </div>
          </Show>
        </div>
      </header>

      <input type="search" class="bc-search" placeholder={props.labels.searchPlaceholder} value={props.search} onInput={(e) => props.onSearch(e.currentTarget.value)} />

      <section class="bc-grid">
        <Show when={visible().length > 0} fallback={<p class="bc-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}>
          <For each={visible()}>
            {(item) => {
              const tone = () => classifyStockStatus(item.stock_status);
              return (
                <article class="bc-card">
                  <div class="bc-card-head">
                    <strong>{item.brand_name || '—'}</strong>
                    <b>{formatRupee(item.ptc)}</b>
                  </div>
                  <Show when={item.generic_name}><span class="bc-salt-pill">{item.generic_name}</span></Show>
                  <div class="bc-card-foot">
                    <small>{item.manufacturer_name || '—'}{isHospital() && item.ptr > 0 ? ` · PTR ${formatRupee(item.ptr)}` : ''}</small>
                    <em class={`bc-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
                  </div>
                </article>
              );
            }}
          </For>
        </Show>
      </section>

      <Show when={props.mapEmbedUrl}>
        <section class="bc-grid" aria-label={props.labels.getDirections}>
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
