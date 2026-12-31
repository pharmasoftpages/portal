import { createMemo, For, Show } from 'solid-js';
import './styles/picker.css';
import { CornerRibbon } from './CornerRibbon';
import { buildContactLinks } from './compliance';
import { type Lang } from './i18n';
import { CONTACT_EMAIL, CONTACT_WHATSAPP } from './registry';
import {
  DEFAULT_TEMPLATE_ID,
  STORE_TEMPLATES,
  type StoreTemplate,
} from './templates';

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
          <Show when={props.onBack}>
            <button
              type="button"
              class="btn"
              style={{ 'margin-bottom': '10px' }}
              onClick={props.onBack}
            >
              {hi() ? '← वेबसाइट पर वापस जाएँ' : '← Back to Website'}
            </button>
          </Show>
          <h3 class="section-title" style={{ margin: '0 0 4px' }}>
            {hi() ? 'वेबसाइट डिज़ाइन मार्केटप्लेस' : 'Designs Marketplace'}
          </h3>
          <p class="muted" style={{ margin: 0 }}>
            {hi()
              ? 'किसी भी टेम्पलेट को पूरे पेज में आज़माएँ। FREE डिज़ाइन तुरंत लागू करें, या प्रीमियम के लिए अनुरोध भेजें।'
              : 'Open any template as a full page with your real store data. Apply FREE designs instantly or request a paid one.'}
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

                <div
                  class={`tpl-mock tpl-mock-${tpl.style}`}
                  style={{ background: tpl.colors.pageBg, 'border-color': tpl.colors.border, cursor: 'pointer' }}
                  role="button"
                  tabIndex={0}
                  title={hi() ? 'पूरे पेज में प्रीव्यू देखें' : 'Open full-page preview'}
                  onClick={() => props.onPreviewTemplate(tpl)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      props.onPreviewTemplate(tpl);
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
                    onClick={() => props.onPreviewTemplate(tpl)}
                  >
                    {hi() ? 'पूरे पेज में आज़माएँ' : 'Open Full Preview'}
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
                          ? 'सक्रिय टेम्पलेट'
                          : 'Active Design'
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
  );
}
