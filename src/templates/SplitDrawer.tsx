import '../styles/templates/split-drawer.css';
import { createMemo, createSignal, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { classifyStockStatus, filterStockItems, formatRupee, type StorefrontTemplateProps } from './shared';

type Tab = 'stock' | 'licence' | 'map';

export function SplitDrawer(props: StorefrontTemplateProps) {
  const [tab, setTab] = createSignal<Tab>('stock');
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
    <div class="sd-shell">
      <header class="sd-top">
        <div>
          <span class="sd-tag">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
          <h2>{name()}</h2>
        </div>
        <Show when={!props.perms.maskSensitiveFields && phone()}>
          <a class="sd-call" href={`tel:${phone().replace(/\s+/g, '')}`}>{hi() ? 'कॉल' : 'Call'}</a>
        </Show>
      </header>

      <nav class="sd-seg" role="tablist" aria-label="View switcher">
        <button type="button" role="tab" aria-selected={tab() === 'stock'} class={tab() === 'stock' ? 'active' : ''} onClick={() => setTab('stock')}>
          {hi() ? 'दवाएँ' : 'Stock'} ({props.stock.length})
        </button>
        <button type="button" role="tab" aria-selected={tab() === 'licence'} class={tab() === 'licence' ? 'active' : ''} onClick={() => setTab('licence')}>
          {hi() ? 'लाइसेंस' : 'Licence'}
        </button>
        <button type="button" role="tab" aria-selected={tab() === 'map'} class={tab() === 'map' ? 'active' : ''} onClick={() => setTab('map')}>
          {hi() ? 'नक्शा' : 'Map'}
        </button>
      </nav>

      <Show when={tab() === 'stock'}>
        <section class="sd-pane">
          <input type="search" class="sd-search" placeholder={props.labels.searchPlaceholder} value={props.search} onInput={(e) => props.onSearch(e.currentTarget.value)} />
          <Show when={visible().length > 0} fallback={<p class="sd-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}>
            <div class="sd-cards">
              <For each={visible()}>
                {(item) => {
                  const tone = () => classifyStockStatus(item.stock_status);
                  return (
                    <article class="sd-card">
                      <div>
                        <strong>{item.brand_name || '—'}</strong>
                        <span>{item.generic_name || '—'}</span>
                        <Show when={item.manufacturer_name}><small>{item.manufacturer_name}</small></Show>
                      </div>
                      <div class="sd-price">
                        <b>{formatRupee(item.ptc)}</b>
                        <Show when={isHospital() && item.ptr > 0}><small>PTR {formatRupee(item.ptr)}</small></Show>
                        <em class={`sd-tone-${tone()}`}>{item.stock_status || 'In Stock'}</em>
                      </div>
                    </article>
                  );
                }}
              </For>
            </div>
          </Show>
        </section>
      </Show>

      <Show when={tab() === 'licence'}>
        <section class="sd-pane sd-lic">
          <span class="pill pill-unverified">{props.labels.unverified}</span>
          <Show when={props.info.pharmacist_photo_url}>
            <div style={{ display: 'flex', 'align-items': 'center', gap: '12px' }}>
              <img
                class={props.perms.blurPhoto ? 'blurred' : ''}
                src={props.info.pharmacist_photo_url}
                alt={titleCaseText(props.info.pharmacist_name) || props.labels.pharmacist}
                style={{ width: '56px', height: '56px', 'border-radius': '12px', 'object-fit': 'cover' }}
              />
              <div>
                <div style={{ 'font-size': '0.875rem', opacity: 0.72 }}>{props.labels.pharmacist}</div>
                <strong>{titleCaseText(props.info.pharmacist_name) || '—'}</strong>
                <Show when={props.info.pharmacist_reg_no.trim()}>
                  <div style={{ 'font-size': '0.875rem', opacity: 0.8 }}>
                    UPPC: {props.perms.maskSensitiveFields ? maskValue(props.info.pharmacist_reg_no) : props.info.pharmacist_reg_no}
                  </div>
                </Show>
              </div>
            </div>
          </Show>
          <div class="sd-kv">
            <span>{props.labels.drugLicense}</span>
            <strong>
              {props.info.license_number.trim() ? (props.perms.maskSensitiveFields ? maskValue(props.info.license_number) : props.info.license_number) : '—'}
              {!props.perms.maskSensitiveFields && props.info.license_form_type.trim() ? ` (${props.info.license_form_type})` : ''}
            </strong>
          </div>
          <Show when={!props.perms.maskSensitiveFields && props.info.license_valid_upto.trim()}>
            <div class="sd-kv"><span>{props.labels.licenseValidUpto}</span><strong>{props.formatDate(props.info.license_valid_upto)}</strong></div>
          </Show>
          <Show when={!props.perms.maskSensitiveFields && props.info.pharmacist_valid_upto.trim()}>
            <div class="sd-kv"><span>{hi() ? 'फ़ार्मासिस्ट वैधता' : 'Pharmacist Valid Upto'}</span><strong>{props.formatDate(props.info.pharmacist_valid_upto)}</strong></div>
          </Show>
          <Show when={props.info.licensee_name.trim()}><div class="sd-kv"><span>{props.labels.licensee}</span><strong>{props.perms.maskSensitiveFields ? maskValue(props.info.licensee_name) : titleCaseText(props.info.licensee_name)}</strong></div></Show>
          <Show when={props.info.store_hours.trim()}><div class="sd-kv"><span>{props.labels.openingHours}</span><strong>{props.info.store_hours}</strong></div></Show>
          <Show when={props.info.last_updated.trim()}><div class="sd-kv"><span>{props.labels.updated}</span><strong>{props.formatDate(props.info.last_updated)}</strong></div></Show>
        </section>
      </Show>

      <Show when={tab() === 'map'}>
        <section class="sd-pane sd-map-pane">
          <Show when={address()}><p class="sd-addr">{address()}</p></Show>
          <Show when={props.mapEmbedUrl}>
            <iframe src={props.mapEmbedUrl} title={name()} loading="lazy" referrerpolicy="no-referrer-when-downgrade" />
          </Show>
          <Show when={!props.perms.maskSensitiveFields && mapsUrl()}>
            <a class="sd-dir-btn" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a>
          </Show>
        </section>
      </Show>
    </div>
  );
}
