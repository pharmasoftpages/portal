import { createEffect, createSignal, For, onCleanup, Show } from 'solid-js';
import './styles/picker.css';
import { CornerRibbon } from './CornerRibbon';
import { type Lang } from './i18n';
import {
  DEFAULT_QR_TEMPLATE_ID,
  QR_TEMPLATES,
  renderA4PosterDataUrl,
  type QrPosterTemplate,
} from './qrPoster';

interface Props {
  lang: Lang;
  posterLang: Lang;
  selectedId: string;
  pharmacyName: string;
  shareUrl: string;
  qrDataUrl: string;
  scanPrompt: string;
  onPosterLangChange: (lang: Lang) => void;
  onSelect: (tpl: QrPosterTemplate) => void;
  onBack: () => void;
}

function QrTemplateCard(props: {
  tpl: QrPosterTemplate;
  lang: Lang;
  posterLang: Lang;
  isSelected: boolean;
  pharmacyName: string;
  shareUrl: string;
  qrDataUrl: string;
  scanPrompt: string;
  onSelect: (tpl: QrPosterTemplate) => void;
}) {
  const hi = () => props.lang === 'hi';
  const [thumb, setThumb] = createSignal('');

  createEffect(() => {
    const qr = props.qrDataUrl;
    const url = props.shareUrl || 'https://pharmasoft.pages.dev/your-pharmacy';
    const name = props.pharmacyName || (props.posterLang === 'hi' ? 'आपकी फ़ार्मेसी' : 'Your Pharmacy');
    const prompt = props.scanPrompt;
    const pLang = props.posterLang;
    const tplId = props.tpl.id;
    if (!qr) return;
    let cancelled = false;
    void renderA4PosterDataUrl({
      pharmacyName: name,
      shareUrl: url,
      qrDataUrl: qr,
      scanPrompt: prompt,
      lang: pLang,
      templateId: tplId,
      scale: 0.25,
    })
      .then((src) => {
        if (!cancelled) setThumb(src);
      })
      .catch(() => {
        if (!cancelled) setThumb('');
      });
    onCleanup(() => {
      cancelled = true;
    });
  });

  return (
    <article class={`tpl-card qr-tpl-card ${props.isSelected ? 'selected' : ''}`}>
      <CornerRibbon label="FREE" ariaLabel="Free QR template" variant="free" />
      <div
        class="qr-tpl-thumb-wrap"
        onClick={() => props.onSelect(props.tpl)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            props.onSelect(props.tpl);
          }
        }}
      >
        <Show
          when={thumb()}
          fallback={
            <div class="qr-tpl-thumb-placeholder" style={{ background: props.tpl.bg }}>
              <span style={{ color: props.tpl.accent }}>{props.tpl.name}</span>
            </div>
          }
        >
          <img
            class="qr-tpl-thumb"
            src={thumb()}
            alt={hi() ? props.tpl.nameHi : props.tpl.name}
            loading="lazy"
          />
        </Show>
      </div>
      <div class="tpl-card-body">
        <div class="tpl-card-head">
          <h4>{hi() ? props.tpl.nameHi : props.tpl.name}</h4>
          <Show when={props.isSelected}>
            <span class="tpl-active-chip">{hi() ? 'सक्रिय' : 'Active'}</span>
          </Show>
        </div>
        <div class="tpl-card-actions">
          <button
            type="button"
            class={props.isSelected ? 'btn' : 'btn primary'}
            style={{ width: '100%' }}
            onClick={() => props.onSelect(props.tpl)}
          >
            {props.isSelected
              ? hi()
                ? 'चुना गया'
                : 'Selected'
              : hi()
                ? 'चुनें'
                : 'Use'}
          </button>
        </div>
      </div>
    </article>
  );
}

export function QrTemplatePicker(props: Props) {
  const hi = () => props.lang === 'hi';
  const activeId = () => (props.selectedId || DEFAULT_QR_TEMPLATE_ID).trim().toLowerCase();

  return (
    <section class="card tpl-picker no-print">
      <div class="tpl-picker-head">
        <div>
          <button
            type="button"
            class="btn"
            style={{ 'margin-bottom': '10px' }}
            onClick={props.onBack}
          >
            {hi() ? '← QR पर वापस जाएँ' : '← Back to QR'}
          </button>
          <h3 class="section-title" style={{ margin: '0 0 4px' }}>
            {hi() ? 'QR पोस्टर टेम्पलेट (सभी 20 मुफ़्त)' : 'QR Poster Templates (All 20 Free)'}
          </h3>
          <p class="muted" style={{ margin: 0 }}>
            {hi()
              ? 'कोई भी A4 पोस्टर डिज़ाइन चुनें — प्रीव्यू, डाउनलोड और प्रिंट बिल्कुल एक जैसे दिखेंगे।'
              : 'Pick any A4 poster style — preview, download, and print match pixel-for-pixel.'}
          </p>
        </div>

        <div class="tpl-filters" role="group" aria-label={hi() ? 'पोस्टर भाषा' : 'Poster language'}>
          <button
            type="button"
            class={props.posterLang === 'en' ? 'tpl-filter active' : 'tpl-filter'}
            onClick={() => props.onPosterLangChange('en')}
          >
            English
          </button>
          <button
            type="button"
            class={props.posterLang === 'hi' ? 'tpl-filter active' : 'tpl-filter'}
            onClick={() => props.onPosterLangChange('hi')}
          >
            हिन्दी
          </button>
        </div>
      </div>

      <div class="tpl-grid qr-tpl-grid">
        <For each={QR_TEMPLATES}>
          {(tpl) => (
            <QrTemplateCard
              tpl={tpl}
              lang={props.lang}
              posterLang={props.posterLang}
              isSelected={activeId() === tpl.id}
              pharmacyName={props.pharmacyName}
              shareUrl={props.shareUrl}
              qrDataUrl={props.qrDataUrl}
              scanPrompt={props.scanPrompt}
              onSelect={props.onSelect}
            />
          )}
        </For>
      </div>
    </section>
  );
}
