import { createMemo, Show } from 'solid-js';
import { buildContactLinks } from './compliance';
import { type Lang } from './i18n';
import { CONTACT_EMAIL, CONTACT_WHATSAPP, getStatusPermissions } from './registry';
import { StorefrontView } from './StorefrontView';
import { getTemplateById, STORE_TEMPLATES, type StoreTemplate } from './templates';
import { type PharmacyInfo, type StockItem } from './types';

interface Props {
  lang: Lang;
  tplId: string;
  selectedId: string;
  device: 'desktop' | 'mobile';
  search: string;
  busy: boolean;
  info: PharmacyInfo;
  stock: StockItem[];
  slug: string;
  shareUrl: string;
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
  onBack: () => void;
  onChangeTemplate: (tpl: StoreTemplate) => void;
  onChangeDevice: (device: 'desktop' | 'mobile') => void;
  onSearchChange: (q: string) => void;
  onSelectFree: (tpl: StoreTemplate) => void;
}

export function TemplatePreviewPage(props: Props) {
  const hi = () => props.lang === 'hi';
  const tpl = () => getTemplateById(props.tplId);
  const idx = () => Math.max(0, STORE_TEMPLATES.findIndex((t) => t.id === tpl().id));
  const isSelected = () => (props.selectedId || STORE_TEMPLATES[0].id) === tpl().id;

  const filteredStock = createMemo(() => {
    const q = props.search.trim().toLowerCase();
    if (!q) return props.stock;
    return props.stock.filter(
      (i) =>
        i.brand_name.toLowerCase().includes(q) ||
        i.generic_name.toLowerCase().includes(q) ||
        i.manufacturer_name.toLowerCase().includes(q),
    );
  });

  function stepTemplate(delta: number) {
    const nextIdx = (idx() + delta + STORE_TEMPLATES.length) % STORE_TEMPLATES.length;
    props.onChangeTemplate(STORE_TEMPLATES[nextIdx]);
  }

  function purchaseUrl() {
    const shop = props.info.pharmacy_name.trim() || (hi() ? 'मेरी फ़ार्मेसी' : 'My Pharmacy');
    const url = props.shareUrl || '';
    const msg = buildContactLinks(CONTACT_WHATSAPP, CONTACT_EMAIL, `Template Purchase: ${tpl().name}`);
    const waBase = msg.whatsappUrl.split('?')[0];
    if (!waBase) return '';
    const text = encodeURIComponent(
      hi()
        ? `नमस्ते, मैं अपनी फ़ार्मेसी (${shop}${url ? ` · ${url}` : ''}) के लिए "${tpl().name}" (₹${tpl().priceInr}) टेम्पलेट खरीदना चाहता हूँ।`
        : `Hi, I would like to purchase the "${tpl().name}" (₹${tpl().priceInr}) website template for my pharmacy (${shop}${url ? ` · ${url}` : ''}).`,
    );
    return `${waBase}?text=${text}`;
  }

  return (
    <div class="tpl-page-preview">
      <div class="tpl-page-bar no-print">
        <div class="tpl-page-bar-left">
          <button type="button" class="btn" onClick={() => props.onBack()}>
            ← {hi() ? 'वापस' : 'Templates'}
          </button>

          <div class="tpl-step-nav">
            <button
              type="button"
              class="btn tpl-step-btn"
              aria-label={hi() ? 'पिछला टेम्पलेट' : 'Previous template'}
              onClick={() => stepTemplate(-1)}
            >
              ‹
            </button>
            <div class="tpl-page-meta">
              <span class={`tpl-preview-tier ${tpl().tier}`}>
                {tpl().tier === 'free' ? 'FREE' : `₹${tpl().priceInr.toLocaleString('en-IN')}`}
              </span>
              <strong>{hi() ? tpl().nameHi : tpl().name}</strong>
              <span class="muted">
                ({idx() + 1}/{STORE_TEMPLATES.length})
              </span>
            </div>
            <button
              type="button"
              class="btn tpl-step-btn"
              aria-label={hi() ? 'अगला टेम्पलेट' : 'Next template'}
              onClick={() => stepTemplate(1)}
            >
              ›
            </button>
          </div>
        </div>

        <div class="tpl-page-bar-right">
          <div class="tpl-device-toggle" role="group" aria-label="Device width">
            <button
              type="button"
              class={props.device === 'desktop' ? 'active' : ''}
              onClick={() => props.onChangeDevice('desktop')}
            >
              {hi() ? 'डेस्कटॉप' : 'Desktop'}
            </button>
            <button
              type="button"
              class={props.device === 'mobile' ? 'active' : ''}
              onClick={() => props.onChangeDevice('mobile')}
            >
              {hi() ? 'मोबाइल' : 'Mobile'}
            </button>
          </div>

          <Show
            when={tpl().tier === 'free'}
            fallback={
              <Show when={purchaseUrl()}>
                <a
                  class="btn primary"
                  href={purchaseUrl()}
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
              onClick={() => props.onSelectFree(tpl())}
            >
              {isSelected()
                ? hi()
                  ? '✓ सक्रिय'
                  : '✓ Active'
                : hi()
                  ? 'यह डिज़ाइन लागू करें'
                  : 'Use This Design'}
            </button>
          </Show>
        </div>
      </div>

      <Show when={tpl().tier === 'paid'}>
        <div class="tpl-preview-watermark no-print" aria-hidden="true">
          {hi()
            ? 'केवल प्रीव्यू — यह प्रीमियम टेम्पलेट है। आपका QR लिंक अभी बदला नहीं गया है।'
            : 'PREVIEW ONLY — PAID TEMPLATE. Your live QR link is unchanged.'}
        </div>
      </Show>

      <div class={`tpl-page-canvas ${props.device === 'mobile' ? 'mobile' : ''}`}>
        <StorefrontView
          info={{ ...props.info, template_id: tpl().id }}
          stock={props.stock}
          filteredStock={filteredStock()}
          search={props.search}
          onSearch={props.onSearchChange}
          perms={getStatusPermissions('active')}
          slug={props.slug}
          lang={props.lang}
          labels={props.labels}
          formatDate={props.formatDate}
          mapEmbedUrl={props.mapEmbedUrl}
        />
      </div>
    </div>
  );
}
