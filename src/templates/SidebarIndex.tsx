import '../styles/templates/sidebar-index.css';
import { createMemo, For, Show } from 'solid-js';
import { maskValue } from '../registry';
import { EmptyShelfArt } from '../StorefrontArt';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import {
  classifyStockStatus,
  filterStockItems,
  formatRupee,
  getComplianceFields,
  type StorefrontTemplateProps,
} from './shared';

export function SidebarIndex(props: StorefrontTemplateProps) {
  const hi = () => props.lang === 'hi';
  const name = () => titleCaseText(props.info.pharmacy_name) || props.labels.defaultPharmacy;
  const pharmacist = () => titleCaseText(props.info.pharmacist_name);
  const address = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };
  const phone = () => props.info.store_phone.trim();
  const mapsUrl = () => buildGoogleMapsUrl(props.info);
  const isHospital = () => props.info.pharmacy_type === 'Hospital';
  const comp = createMemo(() => getComplianceFields(props));

  const visible = createMemo(() => {
    const list = filterStockItems(props.stock, props.search, 'all');
    return [...list].sort((a, b) => a.brand_name.localeCompare(b.brand_name));
  });

  const letters = createMemo(() => {
    const set = new Set<string>();
    for (const item of visible()) {
      const ch = (item.brand_name || '').trim().charAt(0).toUpperCase();
      if (ch && /[A-Z0-9]/.test(ch)) set.add(ch);
    }
    return Array.from(set).sort();
  });

  const firstIndexByLetter = createMemo(() => {
    const map = new Map<string, number>();
    visible().forEach((item, idx) => {
      const ch = (item.brand_name || '').trim().charAt(0).toUpperCase();
      if (ch && !map.has(ch)) map.set(ch, idx);
    });
    return map;
  });

  const jumpToLetter = (ch: string) => {
    const idx = firstIndexByLetter().get(ch);
    if (idx !== undefined) {
      document.getElementById(`si-item-${idx}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div class="si-shell">
      {/* Indigo Split Header */}
      <header class="si-hero">
        <div class="si-hero-copy">
          <div class="si-hero-top">
            <span class="pill pill-unverified">{props.labels.unverified}</span>
            <span class="si-type">{props.labels.pharmacySuffix(props.info.pharmacy_type)}</span>
          </div>
          <h2>{name()}</h2>
          <Show when={address()}>
            <p class="si-addr">{address()}</p>
          </Show>
          <div class="si-actions">
            <Show when={!props.perms.maskSensitiveFields && phone()}>
              <a class="si-btn si-btn-light" href={`tel:${phone().replace(/\s+/g, '')}`}>{phone()}</a>
            </Show>
            <Show when={!props.perms.maskSensitiveFields && mapsUrl()}>
              <a class="si-btn si-btn-ghost" href={mapsUrl()} target="_blank" rel="noopener noreferrer">{props.labels.getDirections}</a>
            </Show>
          </div>
        </div>

        <div class="si-hero-meta">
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
                class={`tpl-pharm-thumb ${props.perms.blurPhoto ? 'blurred' : ''}`}
                src={comp().pharmPhoto}
                alt={pharmacist() || props.labels.pharmacist}
              />
            </Show>
            <div class="tpl-pharm-copy">
              <span>{props.labels.pharmacist}</span>
              <strong>{pharmacist() || '—'}</strong>
              <Show when={comp().pharmReg}>
                <small class="tpl-sub-line">UPPC: {comp().pharmReg}</small>
              </Show>
              <Show when={comp().pharmValid}>
                <small class="tpl-sub-line">{hi() ? 'वैधता' : 'Valid Upto'}: {comp().pharmValid}</small>
              </Show>
            </div>
          </div>
          <Show when={comp().licensee}>
            <div>
              <span>{props.labels.licensee}</span>
              <strong>{comp().licensee}</strong>
            </div>
          </Show>
          <Show when={props.info.store_hours.trim()}>
            <div>
              <span>{props.labels.openingHours}</span>
              <strong>{props.info.store_hours}</strong>
            </div>
          </Show>
          <Show when={comp().updated}>
            <div>
              <span>{props.labels.updated}</span>
              <strong>{comp().updated}</strong>
            </div>
          </Show>
        </div>
      </header>

      {/* Search + A-Z Index Body */}
      <section class="si-body">
        <div class="si-search-wrap">
          <svg class="si-search-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            class="si-search-input"
            placeholder={props.labels.searchPlaceholder}
            value={props.search}
            onInput={(e) => props.onSearch(e.currentTarget.value)}
            aria-label={props.labels.searchPlaceholder}
          />
        </div>

        <Show
          when={props.stock.length > 0}
          fallback={
            <div class="si-empty">
              <EmptyShelfArt />
              <p>{props.labels.emptyCatalog}</p>
            </div>
          }
        >
          <Show
            when={visible().length > 0}
            fallback={<div class="si-empty"><p>{props.labels.noResults}</p></div>}
          >
            <div class="si-index-layout">
              <div class="si-list">
                <For each={visible()}>
                  {(item, idx) => {
                    const tone = () => classifyStockStatus(item.stock_status);
                    return (
                      <article id={`si-item-${idx()}`} class="si-card">
                        <div class="si-card-left">
                          <strong>{item.brand_name || '—'}</strong>
                          <span>{item.generic_name || '—'}</span>
                          <Show when={item.manufacturer_name}>
                            <small>{item.manufacturer_name}</small>
                          </Show>
                        </div>
                        <div class="si-card-right">
                          <div class="si-price-pills">
                            <Show when={isHospital() && item.ptr > 0}>
                              <span class="si-ptr-pill">PTR {formatRupee(item.ptr)}</span>
                            </Show>
                            <span class="si-ptc-pill">{formatRupee(item.ptc)}</span>
                          </div>
                          <span class={`si-status si-status-${tone()}`}>{item.stock_status || 'In Stock'}</span>
                        </div>
                      </article>
                    );
                  }}
                </For>
              </div>

              <Show when={letters().length > 1}>
                <nav class="si-az-rail" aria-label={hi() ? 'वर्णमाला अनुक्रमणिका' : 'Alphabetical index'}>
                  <For each={letters()}>
                    {(ch) => (
                      <button type="button" onClick={() => jumpToLetter(ch)}>{ch}</button>
                    )}
                  </For>
                </nav>
              </Show>
            </div>
          </Show>
        </Show>
      </section>

      <Show when={props.mapEmbedUrl}>
        <section class="si-body" aria-label={props.labels.getDirections}>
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
