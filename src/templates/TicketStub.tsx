import '../styles/templates/ticket-stub.css';
import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import {
  classifyStockStatus,
  filterStockItems,
  formatRupee,
  getComplianceFields,
  getHomeStockSlice,
  type StorefrontTemplateProps,
  type StorefrontViewMode,
} from './shared';

export function TicketStub(props: StorefrontTemplateProps) {
  const view = (): StorefrontViewMode => props.view ?? 'home';
  const nav = (v: StorefrontViewMode) => props.onNavigate?.(v);
  const hi = () => props.lang === 'hi';
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const address = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };
  const phone = () => props.info.store_phone.trim();
  const mapsUrl = () => buildGoogleMapsUrl(props.info);
  const isHospital = () => props.info.pharmacy_type === 'Hospital';
  const homePreview = createMemo(() => getHomeStockSlice(props.stock));
  const visible = createMemo(() => filterStockItems(props.stock, props.search, 'all'));
  const comp = createMemo(() => getComplianceFields(props));

  const navLabel = {
    home: () => (hi() ? 'होम' : 'Home'),
    stock: () => (hi() ? 'स्टॉक' : 'Stock'),
    license: () => (hi() ? 'लाइसेंस' : 'License'),
    backHome: () => (hi() ? 'वापस होम' : 'Back to Home'),
    viewAllStock: (count: number) => (hi() ? `पूरा स्टॉक देखें (${count})` : `View all stock (${count})`),
    licenseDetails: () => (hi() ? 'लाइसेंस व फार्मासिस्ट विवरण' : 'License & Pharmacist Details'),
    formType: () => (hi() ? 'फॉर्म प्रकार' : 'Form Type'),
    uppcReg: () => (hi() ? 'UPPC पंजीकरण सं.' : 'UPPC Reg No'),
    fullAddress: () => (hi() ? 'पूरा पता' : 'Full Address'),
    locationMap: () => (hi() ? 'स्थान मानचित्र' : 'Location Map'),
  };

  const renderTear = () => (
    <div class="ts-tear" aria-hidden="true">
      <span class="ts-notch ts-left" />
      <span class="ts-dash" />
      <span class="ts-notch ts-right" />
    </div>
  );

  const renderNav = () => (
    <nav class="ts-nav" aria-label={hi() ? 'स्टोर नेविगेशन' : 'Store navigation'}>
      <button
        type="button"
        class={`ts-nav-btn ${view() === 'home' ? 'ts-nav-active' : ''}`}
        aria-current={view() === 'home' ? 'page' : undefined}
        onClick={() => nav('home')}
      >
        {navLabel.home()}
      </button>
      <button
        type="button"
        class={`ts-nav-btn ${view() === 'stock' ? 'ts-nav-active' : ''}`}
        aria-current={view() === 'stock' ? 'page' : undefined}
        onClick={() => nav('stock')}
      >
        {navLabel.stock()}
      </button>
      <button
        type="button"
        class={`ts-nav-btn ${view() === 'license' ? 'ts-nav-active' : ''}`}
        aria-current={view() === 'license' ? 'page' : undefined}
        onClick={() => nav('license')}
      >
        {navLabel.license()}
      </button>
    </nav>
  );

  const renderSlipRows = (items: typeof props.stock) => (
    <ul class="ts-slip-list">
      <For each={items}>
        {(item) => {
          const tone = () => classifyStockStatus(item.stock_status);
          return (
            <li class="ts-slip-row">
              <div class="ts-slip-meta">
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
  );

  return (
    <div class="ts-shell">
      <article class="ts-ticket">
        <Show when={view() === 'home'}>
          <header class="ts-head">
            <div class="ts-stamp">{props.labels.unverified}</div>
            <h2>{name()}</h2>
            <p class="ts-sub">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</p>
            <Show when={address()}><p class="ts-addr">{address()}</p></Show>
            <div class="ts-barcode" aria-hidden="true" />
            {renderNav()}
          </header>

          {renderTear()}

          <div class="ts-body">
            <div class="ts-kv">
              <span>{props.labels.drugLicense}</span>
              <strong>
                {comp().licNo}
                <Show when={comp().licForm}> ({comp().licForm})</Show>
              </strong>
            </div>
            <Show when={comp().pharmacist}>
              <div class="ts-kv">
                <span>{props.labels.pharmacist}</span>
                <strong>{comp().pharmacist}</strong>
              </div>
            </Show>
            <Show when={comp().hours}>
              <div class="ts-kv">
                <span>{props.labels.openingHours}</span>
                <strong>{comp().hours}</strong>
              </div>
            </Show>
            <Show when={comp().updated}>
              <div class="ts-kv">
                <span>{props.labels.updated}</span>
                <strong>{comp().updated}</strong>
              </div>
            </Show>

            <Show when={!props.perms.maskSensitiveFields && (phone() || mapsUrl())}>
              <div class="ts-actions">
                <Show when={phone()}><a class="ts-btn ts-btn-main" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a></Show>
                <Show when={mapsUrl()}><a class="ts-btn ts-btn-alt" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a></Show>
              </div>
            </Show>

            <button type="button" class="ts-more-btn" onClick={() => nav('license')}>
              {navLabel.licenseDetails()}
            </button>
          </div>

          {renderTear()}

          <section class="ts-items">
            <div class="ts-items-head">
              <h3>{props.labels.stockTitle}</h3>
              <span class="ts-count">{props.stock.length}</span>
            </div>
            <Show when={homePreview().length > 0} fallback={<p class="ts-empty">{props.labels.emptyCatalog}</p>}>
              {renderSlipRows(homePreview())}
              <button type="button" class="ts-all-btn" onClick={() => nav('stock')}>
                {navLabel.viewAllStock(props.stock.length)}
              </button>
            </Show>
          </section>
        </Show>

        <Show when={view() === 'stock'}>
          <div class="ts-stock-sticky">
            <div class="ts-subbar">
              <button type="button" class="ts-back-btn" onClick={() => nav('home')}>
                &larr; {navLabel.backHome()}
              </button>
              <button type="button" class="ts-back-btn" onClick={() => nav('license')}>
                {navLabel.license()}
              </button>
            </div>
            <div class="ts-items-head">
              <h2>{props.labels.stockTitle}</h2>
              <span class="ts-count">{visible().length}</span>
            </div>
            <input
              type="search"
              class="ts-search"
              placeholder={props.labels.searchPlaceholder}
              value={props.search}
              onInput={(e) => props.onSearch(e.currentTarget.value)}
            />
          </div>

          <section class="ts-items ts-stock-list-wrap">
            <Show when={visible().length > 0} fallback={<p class="ts-empty">{props.stock.length ? props.labels.noResults : props.labels.emptyCatalog}</p>}>
              {renderSlipRows(visible())}
            </Show>
          </section>
        </Show>

        <Show when={view() === 'license'}>
          <div class="ts-subbar ts-subbar-pad">
            <button type="button" class="ts-back-btn" onClick={() => nav('home')}>
              &larr; {navLabel.backHome()}
            </button>
            <button type="button" class="ts-back-btn" onClick={() => nav('stock')}>
              {navLabel.stock()} ({props.stock.length})
            </button>
          </div>

          <header class="ts-head ts-head-compact">
            <div class="ts-stamp">{props.labels.unverified}</div>
            <h2>{name()}</h2>
            <p class="ts-sub">{navLabel.licenseDetails()}</p>
            <div class="ts-barcode" aria-hidden="true" />
          </header>

          {renderTear()}

          <section class="ts-body" aria-label={navLabel.licenseDetails()}>
            <div class="ts-kv">
              <span>{props.labels.drugLicense}</span>
              <strong>{comp().licNo}</strong>
            </div>
            <Show when={comp().licForm}>
              <div class="ts-kv">
                <span>{navLabel.formType()}</span>
                <strong>{comp().licForm}</strong>
              </div>
            </Show>
            <Show when={comp().licensee}>
              <div class="ts-kv">
                <span>{props.labels.licensee}</span>
                <strong>{comp().licensee}</strong>
              </div>
            </Show>
            <Show when={comp().licValid}>
              <div class="ts-kv">
                <span>{props.labels.licenseValidUpto}</span>
                <strong>{comp().licValid}</strong>
              </div>
            </Show>
            <Show when={comp().hours}>
              <div class="ts-kv">
                <span>{props.labels.openingHours}</span>
                <strong>{comp().hours}</strong>
              </div>
            </Show>
            <Show when={comp().updated}>
              <div class="ts-kv">
                <span>{props.labels.updated}</span>
                <strong>{comp().updated}</strong>
              </div>
            </Show>
            <Show when={comp().address}>
              <div class="ts-kv">
                <span>{navLabel.fullAddress()}</span>
                <strong>{comp().address}</strong>
              </div>
            </Show>
          </section>

          {renderTear()}

          <section class="ts-body" aria-label={props.labels.pharmacist}>
            <h3 class="ts-sec-title">{props.labels.pharmacist}</h3>
            <div class="ts-pharm-card">
              <Show when={comp().pharmPhoto}>
                <img
                  class={`tpl-pharm-thumb ts-pharm-photo ${props.perms.blurPhoto ? 'blurred' : ''}`}
                  src={comp().pharmPhoto}
                  alt={comp().pharmacist || props.labels.pharmacist}
                />
              </Show>
              <div class="ts-pharm-meta">
                <strong>{comp().pharmacist || '—'}</strong>
                <Show when={comp().pharmReg}>
                  <span>{navLabel.uppcReg()}: {comp().pharmReg}</span>
                </Show>
                <Show when={comp().pharmValid}>
                  <span>{props.labels.licenseValidUpto}: {comp().pharmValid}</span>
                </Show>
              </div>
            </div>
          </section>

          <Show when={props.mapEmbedUrl || (!props.perms.maskSensitiveFields && comp().mapsUrl)}>
            {renderTear()}
            <section class="ts-body" aria-label={navLabel.locationMap()}>
              <h3 class="ts-sec-title">{navLabel.locationMap()}</h3>
              <Show when={props.mapEmbedUrl}>
                <div class="tpl-map-frame ts-map-frame">
                  <iframe
                    src={props.mapEmbedUrl}
                    title={comp().address || name()}
                    loading="lazy"
                    referrerpolicy="no-referrer-when-downgrade"
                  />
                </div>
              </Show>
              <Show when={!props.perms.maskSensitiveFields && comp().mapsUrl}>
                <a class="ts-btn ts-btn-main" href={comp().mapsUrl} target="_blank" rel="noopener noreferrer">
                  {props.labels.getDirections}
                </a>
              </Show>
            </section>
          </Show>
        </Show>
      </article>
    </div>
  );
}
