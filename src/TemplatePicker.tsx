import { createMemo, createSignal, For, Show } from 'solid-js';
import { buildContactLinks } from './compliance';
import { type Lang } from './i18n';
import { CONTACT_EMAIL, CONTACT_WHATSAPP, getStatusPermissions } from './registry';
import { StorefrontView } from './StorefrontView';
import {
  DEFAULT_TEMPLATE_ID,
  STORE_TEMPLATES,
  type StoreTemplate,
} from './templates';
import { type PharmacyInfo, type StockItem } from './types';

interface Props {
  lang: Lang;
  selectedId: string;
  pharmacyName: string;
  shareUrl: string;
  busy: boolean;
  info: PharmacyInfo;
  stock: StockItem[];
  slug: string;
  formatDate: (iso: string) => string;
  mapEmbedUrl: string;
  labels: {
    unverified: string;
    defaultPharmacy: string;
    pharmacySuffix: (t: 'Hospital' | 'Retail') => string;
    getDirections: string;
    drugLicense: string;
    pharmacist: string;
    licensee: string;
    licenseValidUpto: string;
    openingHours: string;
    updated: string;
    stockTitle: string;
    searchPlaceholder: string;
    emptyCatalog: string;
    colMedicine: string;
    colPtr: string;
    colPrice: string;
    colAvailability: string;
    noResults: string;
  };
  onSelectFree: (tpl: StoreTemplate) => void;
}

export function TemplatePicker(props: Props) {
  const [filter, setFilter] = createSignal<'all' | 'free' | 'paid'>('all');
  const [previewTpl, setPreviewTpl] = createSignal<StoreTemplate | null>(null);
  const [previewDevice, setPreviewDevice] = createSignal<'desktop' | 'mobile'>('desktop');
  const [previewSearch, setPreviewSearch] = createSignal('');
  const hi = () => props.lang === 'hi';

  const activeId = () => (props.selectedId || DEFAULT_TEMPLATE_ID).trim().toLowerCase();

  const freeCount = STORE_TEMPLATES.filter((t) => t.tier === 'free').length;
  const paidCount = STORE_TEMPLATES.filter((t) => t.tier === 'paid').length;

  const filtered = createMemo(() => {
    const f = filter();
    if (f === 'free') return STORE_TEMPLATES.filter((t) => t.tier === 'free');
    if (f === 'paid') return STORE_TEMPLATES.filter((t) => t.tier === 'paid');
    return STORE_TEMPLATES;
  });

  const filteredPreviewStock = createMemo(() => {
    const q = previewSearch().trim().toLowerCase();
    if (!q) return props.stock;
    return props.stock.filter(
      (i) =>
        i.brand_name.toLowerCase().includes(q) ||
        i.generic_name.toLowerCase().includes(q) ||
        i.manufacturer_name.toLowerCase().includes(q),
    );
  });

  function purchaseLinks(tpl: StoreTemplate) {
    const shop = props.pharmacyName.trim() || (hi() ? 'मेरी फ़ार्मेसी' : 'My Pharmacy');
    const url = props.shareUrl || '';
    const subject = `Template Purchase Request: ${tpl.name} (₹${tpl.priceInr}) — ${shop}`;
    const msg = buildContactLinks(CONTACT_WHATSAPP, CONTACT_EMAIL, subject);
    const waText = encodeURIComponent(
      hi()
        ? `नमस्ते, मैं अपनी फ़ार्मेसी (${shop}${url ? ` · ${url}` : ''}) के लिए "${tpl.name}" (₹${tpl.priceInr}) टेम्पलेट खरीदना चाहता हूँ।`
        : `Hi, I would like to purchase the "${tpl.name}" (₹${tpl.priceInr}) website template for my pharmacy (${shop}${url ? ` · ${url}` : ''}).`,
    );
    const waBase = msg.whatsappUrl.split('?')[0];
    return {
      whatsappUrl: waBase ? `${waBase}?text=${waText}` : '',
      emailUrl: msg.emailUrl,
    };
  }

  return (
    <>
      <section class="card tpl-picker no-print">
        <div class="tpl-picker-head">
          <div>
            <h3 class="section-title" style={{ margin: '0 0 4px' }}>
              {hi() ? 'अपनी वेबसाइट का डिज़ाइन चुनें' : 'Choose Your Website Design'}
            </h3>
            <p class="muted" style={{ margin: 0 }}>
              {hi()
                ? 'किसी भी टेम्पलेट का लाइव प्रीव्यू देखें। FREE डिज़ाइन तुरंत लागू करें, या प्रीमियम के लिए अनुरोध भेजें।'
                : 'Try any template live with your own store details. Apply FREE designs instantly or request a paid one.'}
            </p>
          </div>

          <div class="tpl-filters" role="tablist" aria-label={hi() ? 'टेम्पलेट फ़िल्टर' : 'Template filter'}>
            <button
              type="button"
              role="tab"
              aria-selected={filter() === 'all'}
              class={filter() === 'all' ? 'tpl-filter active' : 'tpl-filter'}
              onClick={() => setFilter('all')}
            >
              {hi() ? `सभी (${STORE_TEMPLATES.length})` : `All (${STORE_TEMPLATES.length})`}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter() === 'free'}
              class={filter() === 'free' ? 'tpl-filter active' : 'tpl-filter'}
              onClick={() => setFilter('free')}
            >
              {hi() ? `FREE (${freeCount})` : `FREE (${freeCount})`}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter() === 'paid'}
              class={filter() === 'paid' ? 'tpl-filter active' : 'tpl-filter'}
              onClick={() => setFilter('paid')}
            >
              {hi() ? `प्रीमियम (${paidCount})` : `Paid (${paidCount})`}
            </button>
          </div>
        </div>

        <div class="tpl-grid">
          <For each={filtered()}>
            {(tpl) => {
              const isSelected = () => activeId() === tpl.id;
              const links = () => purchaseLinks(tpl);
              return (
                <article class={`tpl-card ${isSelected() ? 'selected' : ''}`}>
                  {/* Corner cover ribbon for FREE templates */}
                  <Show when={tpl.tier === 'free'}>
                    <div class="tpl-ribbon-free" aria-label="Free template">
                      FREE
                    </div>
                  </Show>
                  <Show when={tpl.tier === 'paid'}>
                    <div class="tpl-price-badge">
                      ₹{tpl.priceInr.toLocaleString('en-IN')}
                    </div>
                  </Show>

                  {/* Clickable layout-accurate miniature preview */}
                  <div
                    class={`tpl-mock tpl-mock-${tpl.style}`}
                    style={{ background: tpl.colors.pageBg, 'border-color': tpl.colors.border, cursor: 'pointer' }}
                    role="button"
                    tabIndex={0}
                    title={hi() ? 'लाइव प्रीव्यू देखें' : 'Try live preview'}
                    onClick={() => {
                      setPreviewSearch('');
                      setPreviewTpl(tpl);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPreviewSearch('');
                        setPreviewTpl(tpl);
                      }
                    }}
                  >
                    <Show when={tpl.style === 'banner'}>
                      <div class="tpl-mock-hero" style={{ background: tpl.colors.heroBg }}>
                        <div class="tpl-mock-hero-lines">
                          <span class="tpl-mock-line lg" />
                          <span class="tpl-mock-line sm" />
                        </div>
                        <div class="tpl-mock-art-box" />
                      </div>
                      <div class="tpl-mock-subnav" style={{ background: tpl.colors.surface, 'border-color': tpl.colors.border }}>
                        <span /><span /><span />
                      </div>
                      <div class="tpl-mock-body">
                        <div class="tpl-mock-split-row">
                          <div class="tpl-mock-card" style={{ background: tpl.colors.surface, 'border-color': tpl.colors.border }} />
                          <div class="tpl-mock-card" style={{ background: tpl.colors.accentSoft, 'border-color': tpl.colors.border }} />
                        </div>
                        <div class="tpl-mock-table" style={{ 'border-color': tpl.colors.border }}>
                          <div class="tpl-mock-th" style={{ background: tpl.colors.tableHead }} />
                          <div class="tpl-mock-tr" style={{ background: tpl.colors.surface }} />
                          <div class="tpl-mock-tr" style={{ background: tpl.colors.stripe }} />
                        </div>
                      </div>
                    </Show>

                    <Show when={tpl.style === 'split'}>
                      <div class="tpl-mock-split-hero">
                        <div class="tpl-mock-split-l" style={{ background: tpl.colors.surface }}>
                          <span class="tpl-mock-line lg" style={{ background: tpl.colors.primary }} />
                          <span class="tpl-mock-line sm" style={{ background: tpl.colors.primaryDark, opacity: '0.35' }} />
                          <span class="tpl-mock-pill" style={{ background: tpl.colors.primary }} />
                        </div>
                        <div class="tpl-mock-split-r" style={{ background: tpl.colors.heroBg }} />
                      </div>
                      <div class="tpl-mock-body">
                        <div class="tpl-mock-table" style={{ 'border-color': tpl.colors.border }}>
                          <div class="tpl-mock-th" style={{ background: tpl.colors.tableHead }} />
                          <div class="tpl-mock-tr" style={{ background: tpl.colors.surface }} />
                          <div class="tpl-mock-tr" style={{ background: tpl.colors.stripe }} />
                        </div>
                      </div>
                    </Show>

                    <Show when={tpl.style === 'compact'}>
                      <div class="tpl-mock-compact-bar" style={{ background: tpl.colors.heroBg }}>
                        <div class="tpl-mock-hero-dot" />
                        <span class="tpl-mock-line lg" />
                      </div>
                      <div class="tpl-mock-body">
                        <div class="tpl-mock-search" style={{ background: tpl.colors.surface, 'border-color': tpl.colors.border }} />
                        <div class="tpl-mock-table" style={{ 'border-color': tpl.colors.border }}>
                          <div class="tpl-mock-th" style={{ background: tpl.colors.tableHead }} />
                          <div class="tpl-mock-tr" style={{ background: tpl.colors.surface }} />
                          <div class="tpl-mock-tr" style={{ background: tpl.colors.stripe }} />
                          <div class="tpl-mock-tr" style={{ background: tpl.colors.surface }} />
                        </div>
                      </div>
                    </Show>

                    <Show when={tpl.style === 'editorial'}>
                      <div class="tpl-mock-editorial-hero" style={{ background: tpl.colors.heroBg }}>
                        <div class="tpl-mock-crest" />
                        <span class="tpl-mock-line lg" />
                        <span class="tpl-mock-line sm" />
                      </div>
                      <div class="tpl-mock-body">
                        <div class="tpl-mock-split-row">
                          <div class="tpl-mock-card" style={{ background: tpl.colors.accentSoft, 'border-color': tpl.colors.border }} />
                          <div class="tpl-mock-card" style={{ background: tpl.colors.surface, 'border-color': tpl.colors.border }} />
                        </div>
                        <div class="tpl-mock-table" style={{ 'border-color': tpl.colors.border }}>
                          <div class="tpl-mock-th" style={{ background: tpl.colors.tableHead }} />
                          <div class="tpl-mock-tr" style={{ background: tpl.colors.surface }} />
                        </div>
                      </div>
                    </Show>

                    <Show when={tpl.style === 'modern'}>
                      <div class="tpl-mock-modern-hero" style={{ background: tpl.colors.heroBg }}>
                        <span class="tpl-mock-line lg" />
                        <span class="tpl-mock-line sm" />
                      </div>
                      <div class="tpl-mock-float-bar" style={{ background: tpl.colors.surface, 'border-color': tpl.colors.border }} />
                      <div class="tpl-mock-body">
                        <div class="tpl-mock-table" style={{ 'border-color': tpl.colors.border }}>
                          <div class="tpl-mock-th" style={{ background: tpl.colors.tableHead }} />
                          <div class="tpl-mock-tr" style={{ background: tpl.colors.surface }} />
                          <div class="tpl-mock-tr" style={{ background: tpl.colors.stripe }} />
                        </div>
                      </div>
                    </Show>
                  </div>

                  <div class="tpl-info">
                    <div class="tpl-title-row">
                      <strong>{hi() ? tpl.nameHi : tpl.name}</strong>
                      <span class="tpl-tag">{hi() ? tpl.tagHi : tpl.tag}</span>
                    </div>
                    <p class="tpl-desc">{hi() ? tpl.descHi : tpl.desc}</p>
                  </div>

                  <div class="tpl-actions">
                    <button
                      type="button"
                      class="btn tpl-btn tpl-btn-preview"
                      onClick={() => {
                        setPreviewSearch('');
                        setPreviewTpl(tpl);
                      }}
                    >
                      {hi() ? 'लाइव प्रीव्यू / आज़माएँ' : 'Preview / Try Out'}
                    </button>

                    <Show
                      when={tpl.tier === 'free'}
                      fallback={
                        <div class="tpl-paid-actions">
                          <Show when={links().whatsappUrl}>
                            <a
                              class="btn primary tpl-btn"
                              href={links().whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {hi() ? 'खरीद अनुरोध भेजें' : 'Request Purchase'}
                            </a>
                          </Show>
                          <Show when={links().emailUrl}>
                            <a
                              class="btn tpl-btn-icon"
                              href={links().emailUrl}
                              title={hi() ? 'ईमेल से अनुरोध करें' : 'Request via Email'}
                              aria-label={hi() ? 'ईमेल से अनुरोध करें' : 'Request via Email'}
                            >
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <rect x="3" y="5" width="18" height="14" rx="2" />
                                <path d="m3 7 9 6 9-6" />
                              </svg>
                            </a>
                          </Show>
                        </div>
                      }
                    >
                      <button
                        type="button"
                        class={isSelected() ? 'btn tpl-btn tpl-btn-active' : 'btn primary tpl-btn'}
                        disabled={props.busy || isSelected()}
                        onClick={() => props.onSelectFree(tpl)}
                      >
                        {isSelected()
                          ? hi()
                            ? '✓ सक्रिय टेम्पलेट'
                            : '✓ Active Design'
                          : hi()
                            ? 'यह डिज़ाइन लागू करें'
                            : 'Use This Design'}
                      </button>
                    </Show>
                  </div>
                </article>
              );
            }}
          </For>
        </div>
      </section>

      {/* Isolated Owner-Only Live Preview Modal (NO tamperable public URL/query param) */}
      <Show when={previewTpl()}>
        {(tpl) => {
          const isSelected = () => activeId() === tpl().id;
          const links = () => purchaseLinks(tpl());
          const previewInfo = () => ({ ...props.info, template_id: tpl().id });
          return (
            <div class="tpl-preview-overlay no-print" role="dialog" aria-modal="true" aria-label={tpl().name}>
              <div class="tpl-preview-bar">
                <div class="tpl-preview-title">
                  <span class={`tpl-preview-tier ${tpl().tier}`}>
                    {tpl().tier === 'free' ? 'FREE' : `₹${tpl().priceInr.toLocaleString('en-IN')}`}
                  </span>
                  <strong>{hi() ? tpl().nameHi : tpl().name}</strong>
                  <span class="tpl-preview-note">
                    {hi() ? 'प्रीव्यू मोड (QR लिंक सुरक्षित)' : 'Preview Mode (QR route unchanged)'}
                  </span>
                </div>

                <div class="tpl-preview-controls">
                  <div class="tpl-device-toggle" role="group" aria-label="Device width">
                    <button
                      type="button"
                      class={previewDevice() === 'desktop' ? 'active' : ''}
                      onClick={() => setPreviewDevice('desktop')}
                    >
                      {hi() ? 'डेस्कटॉप' : 'Desktop'}
                    </button>
                    <button
                      type="button"
                      class={previewDevice() === 'mobile' ? 'active' : ''}
                      onClick={() => setPreviewDevice('mobile')}
                    >
                      {hi() ? 'मोबाइल' : 'Mobile'}
                    </button>
                  </div>

                  <Show
                    when={tpl().tier === 'free'}
                    fallback={
                      <Show when={links().whatsappUrl}>
                        <a
                          class="btn primary"
                          href={links().whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {hi() ? 'खरीद अनुरोध भेजें' : 'Request Purchase'}
                        </a>
                      </Show>
                    }
                  >
                    <button
                      type="button"
                      class="btn primary"
                      disabled={props.busy || isSelected()}
                      onClick={() => {
                        props.onSelectFree(tpl());
                        setPreviewTpl(null);
                      }}
                    >
                      {isSelected()
                        ? hi()
                          ? '✓ सक्रिय'
                          : '✓ Active'
                        : hi()
                          ? 'लागू करें'
                          : 'Use This Design'}
                    </button>
                  </Show>

                  <button
                    type="button"
                    class="btn"
                    onClick={() => setPreviewTpl(null)}
                  >
                    {hi() ? 'बंद करें' : 'Close'}
                  </button>
                </div>
              </div>

              <div class="tpl-preview-stage">
                <div class={`tpl-preview-frame ${previewDevice() === 'mobile' ? 'mobile' : ''}`}>
                  <Show when={tpl().tier === 'paid'}>
                    <div class="tpl-preview-watermark" aria-hidden="true">
                      {hi() ? 'केवल प्रीव्यू — प्रीमियम टेम्पलेट' : 'PREVIEW ONLY — PAID TEMPLATE'}
                    </div>
                  </Show>
                  <StorefrontView
                    info={previewInfo()}
                    stock={props.stock}
                    filteredStock={filteredPreviewStock()}
                    search={previewSearch()}
                    onSearch={setPreviewSearch}
                    perms={getStatusPermissions('active')}
                    slug={props.slug}
                    lang={props.lang}
                    labels={props.labels}
                    formatDate={props.formatDate}
                    mapEmbedUrl={props.mapEmbedUrl}
                  />
                </div>
              </div>
            </div>
          );
        }}
      </Show>
    </>
  );
}
