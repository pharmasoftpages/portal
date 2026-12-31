import { createMemo, createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import './styles/picker.css';
import { CornerRibbon } from './CornerRibbon';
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

interface PreviewLabels {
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
}

interface Props {
  lang: Lang;
  selectedId: string;
  pharmacyName: string;
  shareUrl: string;
  busy: boolean;
  tier: 'all' | 'free' | 'paid';
  onTierChange: (tier: 'all' | 'free' | 'paid') => void;
  onSelectFree: (tpl: StoreTemplate) => void;
  onPreviewTemplate: (tpl: StoreTemplate) => void;
  onBack?: () => void;
  info?: PharmacyInfo;
  stock?: StockItem[];
  slug?: string;
  theme?: 'light' | 'dark';
  formatDate?: (iso: string) => string;
  mapEmbedUrl?: string;
  labels?: PreviewLabels;
}

function LiveTemplateThumb(props: {
  tpl: StoreTemplate;
  lang: Lang;
  info: PharmacyInfo;
  stock: StockItem[];
  slug: string;
  theme: 'light' | 'dark';
  formatDate: (iso: string) => string;
  mapEmbedUrl: string;
  labels: PreviewLabels;
  onPreview: () => void;
}) {
  let hostRef: HTMLDivElement | undefined;
  const [visible, setVisible] = createSignal(false);
  const perms = () => getStatusPermissions('active');

  onMount(() => {
    if (!hostRef) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '220px 0px' },
    );
    io.observe(hostRef);
    onCleanup(() => io.disconnect());
  });

  return (
    <div
      ref={hostRef}
      class="tpl-live-thumb"
      role="button"
      tabIndex={0}
      aria-label={`Preview ${props.tpl.name}`}
      onClick={props.onPreview}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          props.onPreview();
        }
      }}
    >
      <Show
        when={visible()}
        fallback={<div class={`tpl-mock tpl-mock-${props.tpl.style}`} />}
      >
        <div class="tpl-live-thumb-inner">
          <StorefrontView
            info={{ ...props.info, template_id: props.tpl.id }}
            stock={props.stock.slice(0, 4)}
            filteredStock={props.stock.slice(0, 4)}
            search=""
            onSearch={() => undefined}
            perms={perms()}
            slug={props.slug || 'your-pharmacy'}
            lang={props.lang}
            labels={props.labels}
            formatDate={props.formatDate}
            mapEmbedUrl={props.mapEmbedUrl}
            theme={props.theme}
            view="home"
          />
        </div>
        <div class="tpl-live-thumb-fade" />
      </Show>
    </div>
  );
}

export function TemplatePicker(props: Props) {
  const hi = () => props.lang === 'hi';
  const activeId = () => (props.selectedId || DEFAULT_TEMPLATE_ID).trim().toLowerCase();

  const freeCount = STORE_TEMPLATES.filter((t) => t.tier === 'free').length;
  const paidCount = STORE_TEMPLATES.filter((t) => t.tier === 'paid').length;

  const filtered = createMemo(() => {
    const f = props.tier;
    if (f === 'free') return STORE_TEMPLATES.filter((t) => t.tier === 'free');
    if (f === 'paid') return STORE_TEMPLATES.filter((t) => t.tier === 'paid');
    return STORE_TEMPLATES;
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
    <section class="card tpl-picker no-print">
      <div class="tpl-picker-head">
        <div>
          <h3 class="section-title" style={{ margin: '0 0 4px' }}>
            {hi() ? 'वेबसाइट डिज़ाइन मार्केटप्लेस' : 'Designs Marketplace'}
          </h3>
          <p class="muted" style={{ margin: 0 }}>
            {hi()
              ? 'हर डिज़ाइन का असली लाइव प्रीव्यू देखें। FREE डिज़ाइन तुरंत लागू करें, या प्रीमियम के लिए अनुरोध भेजें।'
              : 'Browse real live previews of every design with your pharmacy data. Apply FREE designs instantly or request a paid one.'}
          </p>
        </div>

        <Show when={paidCount > 0}>
          <div class="tpl-filters" role="tablist" aria-label={hi() ? 'टेम्पलेट फ़िल्टर' : 'Template filter'}>
            <button
              type="button"
              role="tab"
              aria-selected={props.tier === 'all'}
              class={props.tier === 'all' ? 'tpl-filter active' : 'tpl-filter'}
              onClick={() => props.onTierChange('all')}
            >
              {hi() ? `सभी (${STORE_TEMPLATES.length})` : `All (${STORE_TEMPLATES.length})`}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={props.tier === 'free'}
              class={props.tier === 'free' ? 'tpl-filter active' : 'tpl-filter'}
              onClick={() => props.onTierChange('free')}
            >
              {hi() ? `FREE (${freeCount})` : `FREE (${freeCount})`}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={props.tier === 'paid'}
              class={props.tier === 'paid' ? 'tpl-filter active' : 'tpl-filter'}
              onClick={() => props.onTierChange('paid')}
            >
              {hi() ? `प्रीमियम (${paidCount})` : `Paid (${paidCount})`}
            </button>
          </div>
        </Show>
      </div>

      <div class="tpl-grid">
        <For each={filtered()}>
          {(tpl) => {
            const isSelected = () => activeId() === tpl.id;
            const links = () => purchaseLinks(tpl);
            return (
              <article class={`tpl-card ${isSelected() ? 'selected' : ''}`}>
                <Show when={tpl.tier === 'free'}>
                  <CornerRibbon label="FREE" ariaLabel="Free template" variant="free" />
                </Show>
                <Show when={tpl.tier === 'paid'}>
                  <div class="tpl-price-badge">
                    ₹{tpl.priceInr.toLocaleString('en-IN')}
                  </div>
                </Show>

                <Show
                  when={props.info && props.labels && props.formatDate}
                  fallback={
                    <div
                      class={`tpl-mock tpl-mock-${tpl.style}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => props.onPreviewTemplate(tpl)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          props.onPreviewTemplate(tpl);
                        }
                      }}
                    />
                  }
                >
                  <LiveTemplateThumb
                    tpl={tpl}
                    lang={props.lang}
                    info={props.info!}
                    stock={props.stock ?? []}
                    slug={props.slug ?? 'your-pharmacy'}
                    theme={props.theme ?? 'light'}
                    formatDate={props.formatDate!}
                    mapEmbedUrl={props.mapEmbedUrl ?? ''}
                    labels={props.labels!}
                    onPreview={() => props.onPreviewTemplate(tpl)}
                  />
                </Show>

                <div class="tpl-body">
                  <div class="tpl-meta-row">
                    <strong>{hi() ? tpl.nameHi : tpl.name}</strong>
                    <span class="tpl-cat">{hi() ? tpl.tagHi : tpl.tag}</span>
                  </div>
                  <p class="tpl-desc">{hi() ? tpl.descHi : tpl.desc}</p>

                  <div class="tpl-actions">
                    <button
                      type="button"
                      class="tpl-btn"
                      onClick={() => props.onPreviewTemplate(tpl)}
                    >
                      {hi() ? 'पूरा प्रीव्यू' : 'Full Preview'}
                    </button>

                    <Show when={tpl.tier === 'free'}>
                      <button
                        type="button"
                        class={`tpl-btn ${isSelected() ? 'applied' : 'primary'}`}
                        disabled={props.busy || isSelected()}
                        onClick={() => props.onSelectFree(tpl)}
                      >
                        {isSelected()
                          ? hi()
                            ? 'सक्रिय डिज़ाइन'
                            : 'Active Design'
                          : hi()
                            ? 'लागू करें'
                            : 'Apply Free'}
                      </button>
                    </Show>

                    <Show when={tpl.tier === 'paid'}>
                      <div class="tpl-paid-actions">
                        <a
                          class="tpl-btn wa"
                          href={links().whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {hi() ? 'WhatsApp' : 'Buy · WhatsApp'}
                        </a>
                        <a
                          class="tpl-btn mail"
                          href={links().emailUrl}
                        >
                          {hi() ? 'ईमेल' : 'Email'}
                        </a>
                      </div>
                    </Show>
                  </div>
                </div>
              </article>
            );
          }}
        </For>
      </div>
    </section>
  );
}
