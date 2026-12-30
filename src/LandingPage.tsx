import { createSignal, For, Show } from 'solid-js';
import './styles/landing.css';
import { BrandLogo } from './BrandLogo';
import { buildContactLinks } from './compliance';
import { ContactFooter } from './ContactFooter';
import { getLandingCopy, type Lang } from './i18n';
import { CONTACT_EMAIL, CONTACT_WHATSAPP } from './registry';

const CIRCULAR_PDF_URL = 'circular-upfsda.pdf';

interface Props {
  busy: boolean;
  errorMsg: string;
  notice: string;
  theme: 'light' | 'dark';
  lang: Lang;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onSignIn: () => void;
  onOpenPolicy?: (policy: 'privacy' | 'terms') => void;
}

function makeSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 24) || 'aarogya-medical'
  );
}

function SampleQr(props: { size: number; color?: string }) {
  const fg = () => props.color || '#0d2623';
  return (
    <svg viewBox="0 0 64 64" width={props.size} height={props.size} aria-hidden="true">
      <rect width="64" height="64" rx="6" fill="#fff" />
      <rect x="6" y="6" width="18" height="18" rx="2" fill={fg()} />
      <rect x="10" y="10" width="10" height="10" fill="#fff" />
      <rect x="13" y="13" width="4" height="4" fill="#0f766e" />
      <rect x="40" y="6" width="18" height="18" rx="2" fill={fg()} />
      <rect x="44" y="10" width="10" height="10" fill="#fff" />
      <rect x="47" y="13" width="4" height="4" fill="#0f766e" />
      <rect x="6" y="40" width="18" height="18" rx="2" fill={fg()} />
      <rect x="10" y="44" width="10" height="10" fill="#fff" />
      <rect x="13" y="47" width="4" height="4" fill="#0f766e" />
      <rect x="29" y="8" width="6" height="6" fill={fg()} />
      <rect x="29" y="20" width="6" height="10" fill="#0f766e" />
      <rect x="8" y="29" width="12" height="6" fill={fg()} />
      <rect x="29" y="34" width="10" height="6" fill={fg()} />
      <rect x="44" y="29" width="14" height="6" fill={fg()} />
      <rect x="30" y="46" width="8" height="12" fill="#0f766e" />
      <rect x="44" y="42" width="14" height="14" fill={fg()} />
    </svg>
  );
}

function IconCheck(props: { size?: number }) {
  const s = () => props.size ?? 14;
  return (
    <svg viewBox="0 0 24 24" width={s()} height={s()} fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function IconShield() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function IconMapPin() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function IconRefresh() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <polyline points="21 3 21 9 15 9" />
    </svg>
  );
}

function IconFile() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="8" y1="13" x2="16" y2="13" />
      <line x1="8" y1="17" x2="13" y2="17" />
    </svg>
  );
}

function IconGlobe() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

function IconQr() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3zM17 17h4v4h-4zM14 20h1" />
    </svg>
  );
}

function IconUpload() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function IconCamera() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}

function IconStore() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 9l2-5h14l2 5" />
      <path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" />
      <path d="M9 20v-6h6v6" />
    </svg>
  );
}

function IconArrowRight() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

function IconWhatsApp() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

function IconLock() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

export function LandingPage(props: Props) {
  const [shopName, setShopName] = createSignal('');
  const [shopCity, setShopCity] = createSignal('');
  const [shopType, setShopType] = createSignal<'retail' | 'hospital'>('hospital');
  const [openFaq, setOpenFaq] = createSignal<number | null>(0);

  const lang = () => props.lang;
  const hi = () => lang() === 'hi';
  const t = () => getLandingCopy(lang());
  const links = () =>
    buildContactLinks(CONTACT_WHATSAPP, CONTACT_EMAIL, 'PharmaSoft Pages Inquiry');

  const previewName = () => shopName().trim() || t().preview.defaultName;
  const previewCity = () => shopCity().trim() || t().preview.defaultCity;
  const previewSlug = () => makeSlug(shopName());
  const previewUrl = () => `pharmasoft.pages.dev/${previewSlug()}`;
  const toggleLang = () => props.onToggleLang();

  const trustStrip = () =>
    hi()
      ? [
          { tone: 'teal', icon: <IconGlobe />, title: 'हिन्दी और अंग्रेज़ी', sub: 'फ़ॉर्म, पब्लिक पेज और QR दोनों में' },
          { tone: 'indigo', icon: <IconFile />, title: 'Marg, Busy, Tally, GoFrugal', sub: 'Excel या CSV से सीधे अपलोड' },
          { tone: 'amber', icon: <IconQr />, title: 'A4 / A5 काउंटर QR', sub: 'प्रिंट और PNG तुरंत डाउनलोड' },
          { tone: 'emerald', icon: <IconShield />, title: 'बिना किसी ऐप के', sub: 'हर मोबाइल कैमरे से स्कैन' },
          { tone: 'slate', icon: <IconMapPin />, title: 'सभी 75 यूपी ज़िले', sub: 'रिटेल और अस्पताल फ़ार्मेसी' },
        ]
      : [
          { tone: 'teal', icon: <IconGlobe />, title: 'Hindi & English', sub: 'Dashboard, public page & QR' },
          { tone: 'indigo', icon: <IconFile />, title: 'Marg, Busy, Tally, GoFrugal', sub: 'Upload Excel or CSV directly' },
          { tone: 'amber', icon: <IconQr />, title: 'Print-ready Counter QR', sub: 'A4 / A5 print & PNG download' },
          { tone: 'emerald', icon: <IconShield />, title: 'No app required', sub: 'Opens in any phone browser' },
          { tone: 'slate', icon: <IconMapPin />, title: 'All 75 UP districts', sub: 'Retail & hospital pharmacies' },
        ];

  const stockIcons = [<IconStore />, <IconUpload />, <IconCamera />];
  const stockTones = ['teal', 'amber', 'emerald'];
  const stepIcons = [<IconStore />, <IconRefresh />, <IconQr />];
  const stepTones = ['teal', 'indigo', 'emerald'];

  return (
    <div class="lp lp-v2">
      <header class="lp-nav">
        <div class="lp-wrap lp-nav-inner">
          <a href="#top" class="lp-brand">
            <span class="lp-brand-stack">
              <span class="lp-brand-name">FSDA Pharmacy pages</span>
              <span class="lp-brand-sub">
                {hi() ? 'pharmasoft.pages द्वारा' : 'by pharmasoft.pages'}
              </span>
            </span>
          </a>

          <nav class="lp-nav-links" aria-label="Primary">
            <a href="#checklist">{t().nav.checklist}</a>
            <a href="#the-order">{t().nav.order}</a>
            <a href="#qr-poster">{t().nav.qr}</a>
            <a href="#weekly-stock">{t().nav.stock}</a>
            <a href="#compare">{t().nav.compare}</a>
            <a href="#faq">{t().nav.faq}</a>
          </nav>

          <div class="lp-nav-tools">
            <button type="button" class="lp-chip-btn" aria-label={t().nav.langAria} onClick={toggleLang}>
              {t().nav.langLabel}
            </button>
            <button
              type="button"
              class="lp-chip-btn theme-icon-btn"
              aria-label={props.theme === 'dark' ? t().nav.themeAriaLight : t().nav.themeAriaDark}
              title={props.theme === 'dark' ? t().nav.themeAriaLight : t().nav.themeAriaDark}
              onClick={() => props.onToggleTheme()}
            >
              <Show
                when={props.theme === 'dark'}
                fallback={
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                }
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <line x1="12" y1="2" x2="12" y2="4" />
                  <line x1="12" y1="20" x2="12" y2="22" />
                  <line x1="4.93" y1="4.93" x2="6.34" y2="6.34" />
                  <line x1="17.66" y1="17.66" x2="19.07" y2="19.07" />
                  <line x1="2" y1="12" x2="4" y2="12" />
                  <line x1="20" y1="12" x2="22" y2="12" />
                  <line x1="4.93" y1="19.07" x2="6.34" y2="17.66" />
                  <line x1="17.66" y1="6.34" x2="19.07" y2="4.93" />
                </svg>
              </Show>
            </button>
            <button
              type="button"
              class="lp-btn lp-btn-primary lp-nav-cta"
              disabled={props.busy}
              onClick={() => props.onSignIn()}
            >
              {props.busy ? t().nav.ctaBusy : t().nav.cta}
            </button>
          </div>
        </div>
      </header>

      {/* FULL-BLEED GRADIENT HERO */}
      <section id="top" class="lp2-hero">
        <div class="lp2-hero-bg" aria-hidden="true" />
        <div class="lp-wrap lp2-hero-grid">
          <div class="lp2-hero-copy">
            <div class="lp2-eyebrow">{t().hero.eyebrow}</div>
            <h1 class="lp2-title">{t().hero.title}</h1>
            <p class="lp2-sub">{t().hero.sub}</p>

            <Show when={props.errorMsg}>
              <div class="lp-alert lp-alert-error">{props.errorMsg}</div>
            </Show>
            <Show when={props.notice}>
              <div class="lp-alert lp-alert-ok">{props.notice}</div>
            </Show>

            <div class="lp2-claim-card">
              <div class="lp2-claim-head">
                <strong>{t().hero.formTitle}</strong>
                <div class="lp-seg" role="group" aria-label="Pharmacy type">
                  <button
                    type="button"
                    class={shopType() === 'retail' ? 'lp-seg-btn active' : 'lp-seg-btn'}
                    onClick={() => setShopType('retail')}
                  >
                    {t().hero.typeRetail}
                  </button>
                  <button
                    type="button"
                    class={shopType() === 'hospital' ? 'lp-seg-btn active' : 'lp-seg-btn'}
                    onClick={() => setShopType('hospital')}
                  >
                    {t().hero.typeHospital}
                  </button>
                </div>
              </div>

              <div class="lp2-slug-bar">
                <span class="lp2-slug-host">pharmasoft.pages.dev/</span>
                <span class="lp2-slug-name">{previewSlug()}</span>
              </div>

              <div class="lp-start-fields">
                <input
                  type="text"
                  placeholder={t().hero.namePlaceholder}
                  value={shopName()}
                  onInput={(e) => setShopName(e.currentTarget.value)}
                />
                <input
                  type="text"
                  placeholder={t().hero.cityPlaceholder}
                  value={shopCity()}
                  onInput={(e) => setShopCity(e.currentTarget.value)}
                />
              </div>

              <button
                type="button"
                class="lp-btn lp-btn-primary lp-btn-lg lp-btn-full"
                disabled={props.busy}
                onClick={() => props.onSignIn()}
              >
                {props.busy ? t().hero.ctaBusy : t().hero.ctaPrimary}
              </button>

              <div class="lp-start-foot">
                <span>{t().hero.existing}</span>{' '}
                <button type="button" class="lp-link" onClick={() => props.onSignIn()}>
                  {t().hero.signIn}
                </button>
              </div>
              <div class="lp-legal-note">
                {t().hero.legalPrefix}{' '}
                <a
                  class="lp-link"
                  href="#terms"
                  onClick={(e) => {
                    if (!props.onOpenPolicy) return;
                    e.preventDefault();
                    props.onOpenPolicy('terms');
                  }}
                >
                  {t().hero.termsLink}
                </a>{' '}
                {t().hero.and}{' '}
                <a
                  class="lp-link"
                  href="#privacy"
                  onClick={(e) => {
                    if (!props.onOpenPolicy) return;
                    e.preventDefault();
                    props.onOpenPolicy('privacy');
                  }}
                >
                  {t().hero.privacyLink}
                </a>
                .
              </div>
            </div>
          </div>

          {/* LAYERED PHONE + QR SHOWCASE */}
          <div class="lp2-hero-visual" aria-label="Sample pharmacy page preview">
            <div class="lp2-float-chip lp2-float-top">
              <span class="lp2-dot lp2-dot-ok" />
              {hi() ? 'साप्ताहिक स्टॉक सूची तैयार' : 'Weekly stock list live'}
            </div>

            <div class="lp2-float-chip lp2-float-mid">
              <IconCheck size={13} />
              {hi() ? 'लाइसेंस और फ़ार्मासिस्ट दृश्य' : 'Licence & pharmacist visible'}
            </div>

            <div class="lp2-qr-standee" aria-hidden="true">
              <span class="lp2-qr-kicker">UPFSDA QR</span>
              <SampleQr size={82} />
              <strong>{previewName()}</strong>
              <small>{t().preview.qrCaption}</small>
            </div>

            <div class="lp2-phone">
              <div class="lp2-phone-notch" />
              <div class="lp2-phone-screen">
                <div class="lp2-phone-banner">
                  <div class="lp2-phone-logo">
                    <BrandLogo size={21} />
                  </div>
                  <div>
                    <div class="lp2-phone-shop">{previewName()}</div>
                    <div class="lp2-phone-city">{previewCity()}</div>
                  </div>
                </div>

                <div class="lp2-phone-meta-row">
                  <span>{t().preview.licenceLabel}</span>
                  <strong>{t().preview.licenceSample}</strong>
                </div>

                <div class="lp2-phone-meta-row lp2-phone-pharm">
                  <span class="lp2-avatar" aria-hidden="true">AK</span>
                  <div>
                    <small>{t().preview.pharmacistLabel}</small>
                    <strong>{t().preview.pharmacistSample}</strong>
                  </div>
                </div>

                <div class="lp2-phone-stock">
                  <div class="lp2-phone-stock-head">
                    <span>{t().preview.tableTitle}</span>
                    <em>{shopType() === 'hospital' ? 'PTR + PTC' : 'PTC'}</em>
                  </div>
                  <For each={t().preview.rows}>
                    {(row) => (
                      <div class="lp2-phone-row">
                        <div>
                          <strong>{row.brand}</strong>
                          <small>{row.generic}</small>
                        </div>
                        <div class="lp2-phone-price">
                          <strong>{row.ptc}</strong>
                          <span class="lp-status-pill">{row.status}</span>
                        </div>
                      </div>
                    )}
                  </For>
                </div>
                <div class="lp2-phone-foot">{previewUrl()}</div>
              </div>
            </div>

            <div class="lp2-float-chip lp2-float-bottom">
              <span class="lp2-dot lp2-dot-amber" />
              {hi() ? 'कोई ऐप ज़रूरी नहीं' : 'Zero app install'}
            </div>
          </div>
        </div>
      </section>

      {/* ICON TRUST STRIP */}
      <section class="lp2-trust-bar">
        <div class="lp-wrap lp2-trust-grid">
          <For each={trustStrip()}>
            {(item) => (
              <div class="lp2-trust-item">
                <span class={`lp2-icon-badge lp2-tone-${item.tone}`}>{item.icon}</span>
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.sub}</span>
                </div>
              </div>
            )}
          </For>
        </div>
      </section>

      {/* CHECKLIST SPLIT: LEFT NUMBERED LIST, RIGHT POPULATED MOCKUP */}
      <section id="checklist" class="lp-section">
        <div class="lp-wrap lp2-split">
          <div>
            <div class="lp-sec-head lp-sec-tight">
              <span class="lp-kicker">{t().checklist.kicker}</span>
              <h2>{t().checklist.title}</h2>
              <p>{t().checklist.sub}</p>
            </div>

            <div class="lp2-checklist">
              <For each={t().checklist.items}>
                {(item) => (
                  <div class="lp2-check-row">
                    <span class="lp2-check-badge">{item.num}</span>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.desc}</p>
                    </div>
                  </div>
                )}
              </For>
            </div>

            <div class="lp2-inline-actions">
              <button
                type="button"
                class="lp-btn lp-btn-primary"
                disabled={props.busy}
                onClick={() => props.onSignIn()}
              >
                {t().nav.cta}
              </button>
              <a href="#the-order" class="lp-btn lp-btn-outline">
                {hi() ? 'आदेश की जानकारी' : 'Read the order'}
              </a>
            </div>
          </div>

          <div class="lp2-doc-card" aria-label="Sample public listing">
            <div class="lp2-doc-top">
              <div>
                <div class="lp2-doc-tag">
                  {shopType() === 'hospital' ? t().preview.hospitalTag : t().preview.retailTag}
                </div>
                <h3>{previewName()}</h3>
                <p>{previewCity()}</p>
              </div>
              <span class="lp2-verified-pill">
                <IconCheck size={12} />
                {hi() ? 'अनुपालन दृश्य' : 'Inspection View'}
              </span>
            </div>

            <div class="lp2-doc-fields">
              <div class="lp2-doc-field">
                <span class="lp2-doc-num">1</span>
                <div>
                  <small>{t().preview.licenceLabel}</small>
                  <strong>{t().preview.licenceSample} · Form 20 / 21</strong>
                </div>
              </div>
              <div class="lp2-doc-field">
                <span class="lp2-doc-num">2</span>
                <div>
                  <small>{t().preview.pharmacistLabel}</small>
                  <strong>{t().preview.pharmacistSample}</strong>
                </div>
              </div>
              <div class="lp2-doc-field">
                <span class="lp2-doc-num">3</span>
                <div>
                  <small>{hi() ? 'दुकान का पता' : 'PREMISES ADDRESS'}</small>
                  <strong>{previewCity()}, Uttar Pradesh</strong>
                </div>
              </div>
              <div class="lp2-doc-field">
                <span class="lp2-doc-num">4</span>
                <div>
                  <small>{hi() ? 'वेब पेज लिंक' : 'COUNTER URL'}</small>
                  <strong class="lp2-mono">{previewUrl()}</strong>
                </div>
              </div>
            </div>

            <div class="lp2-doc-table-wrap">
              <div class="lp2-doc-table-head">
                <span>{t().preview.tableTitle}</span>
                <small>{hi() ? 'साप्ताहिक अपडेट' : 'Updated weekly'}</small>
              </div>
              <table class="lp-preview-table">
                <thead>
                  <tr>
                    <th>{t().preview.colMed}</th>
                    <Show when={shopType() === 'hospital'}>
                      <th class="num">{t().preview.colPtr}</th>
                    </Show>
                    <th class="num">{t().preview.colPtc}</th>
                    <th class="num">{t().preview.colStatus}</th>
                  </tr>
                </thead>
                <tbody>
                  <For each={t().preview.rows}>
                    {(row) => (
                      <tr>
                        <td>
                          <strong>{row.brand}</strong>
                          <span>{row.generic}</span>
                        </td>
                        <Show when={shopType() === 'hospital'}>
                          <td class="num">{row.ptr}</td>
                        </Show>
                        <td class="num">{row.ptc}</td>
                        <td class="num">
                          <span class="lp-status-pill">{row.status}</span>
                        </td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* THE ORDER: 4-COL FACTS + TWO-COL EXPLANATION + ACTION BAR */}
      <section id="the-order" class="lp-section lp-surface-band">
        <div class="lp-wrap">
          <div class="lp-sec-head">
            <span class="lp-kicker">{t().order.kicker}</span>
            <h2>{t().order.title}</h2>
            <p>{t().order.sub}</p>
          </div>

          <div class="lp2-facts-strip">
            <For each={t().order.facts}>
              {(f) => (
                <div class="lp2-fact-tile">
                  <span>{f.label}</span>
                  <strong>{f.value}</strong>
                </div>
              )}
            </For>
          </div>

          <div class="lp2-order-split">
            <div class="lp2-soft-card">
              <h3>{t().order.notTitle}</h3>
              <ul class="lp2-check-list">
                <For each={t().order.notItems}>
                  {(item) => (
                    <li>
                      <span class="lp2-bullet-check"><IconCheck size={12} /></span>
                      <span>{item}</span>
                    </li>
                  )}
                </For>
              </ul>
            </div>

            <div class="lp2-soft-card lp2-soft-card-tint">
              <span class="lp-kicker">{t().who.kicker}</span>
              <h3>{t().who.title}</h3>
              <div class="lp2-who-mini">
                <For each={t().who.cards}>
                  {(card) => (
                    <div class="lp2-who-row">
                      <span class="lp-card-tag">{card.tag}</span>
                      <strong>{card.title}</strong>
                      <p>{card.desc}</p>
                    </div>
                  )}
                </For>
              </div>
              <a
                class="lp2-pdf-link"
                href={CIRCULAR_PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t().order.pdfLabel}
                <IconArrowRight />
              </a>
            </div>
          </div>

          <div class="lp2-urgency-bar">
            <div class="lp2-urgency-left">
              <span class="lp2-icon-badge lp2-tone-teal"><IconShield /></span>
              <div>
                <strong>
                  {hi()
                    ? 'निरीक्षण से पहले अपना पेज और काउंटर QR तैयार रखें।'
                    : 'Get your compliance page and counter QR ready before inspection.'}
                </strong>
                <span>
                  {hi()
                    ? 'सेटअप में लगभग 5 मिनट लगते हैं। अपने मोबाइल या कंप्यूटर से शुरू करें।'
                    : 'Initial setup takes about 5 minutes from your phone or counter computer.'}
                </span>
              </div>
            </div>
            <div class="lp2-urgency-actions">
              <button
                type="button"
                class="lp-btn lp-btn-primary"
                disabled={props.busy}
                onClick={() => props.onSignIn()}
              >
                {t().nav.cta}
              </button>
              <Show when={links().whatsappUrl}>
                <a
                  class="lp-btn lp-btn-outline lp2-wa-btn"
                  href={links().whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <IconWhatsApp />
                  {t().hero.whatsapp}
                </a>
              </Show>
            </div>
          </div>
        </div>
      </section>

      {/* CONNECTED 3-STEP FLOW */}
      <section id="steps" class="lp-section">
        <div class="lp-wrap">
          <div class="lp-sec-head">
            <span class="lp-kicker">{t().steps.kicker}</span>
            <h2>{t().steps.title}</h2>
            <p>{t().steps.sub}</p>
          </div>

          <div class="lp2-steps-flow">
            <For each={t().steps.items}>
              {(item, i) => (
                <article class="lp2-step-node">
                  <div class="lp2-step-icon-row">
                    <span class={`lp2-icon-badge lp2-icon-lg lp2-tone-${stepTones[i() % stepTones.length]}`}>
                      {stepIcons[i() % stepIcons.length]}
                    </span>
                    <Show when={i() < t().steps.items.length - 1}>
                      <span class="lp2-step-connector" aria-hidden="true" />
                    </Show>
                  </div>
                  <div class="lp2-step-meta">
                    <span>{hi() ? `चरण ${item.num}` : `STEP ${item.num}`}</span>
                    <em>{item.meta}</em>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </article>
              )}
            </For>
          </div>

          <div class="lp2-inline-actions">
            <button
              type="button"
              class="lp-btn lp-btn-primary"
              disabled={props.busy}
              onClick={() => props.onSignIn()}
            >
              {t().finalCta.cta}
            </button>
            <Show when={links().whatsappUrl}>
              <a
                class="lp-btn lp-btn-outline lp2-wa-btn"
                href={links().whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <IconWhatsApp />
                {t().finalCta.whatsapp}
              </a>
            </Show>
          </div>
        </div>
      </section>

      {/* DARK SHOWCASE BAND: COUNTER QR POSTER */}
      <section id="qr-poster" class="lp-section lp2-dark-band">
        <div class="lp-wrap lp2-dark-grid">
          <div class="lp2-dark-copy">
            <span class="lp-kicker lp-kicker-amber">{t().qr.kicker}</span>
            <h2 class="lp-band-h2">{t().qr.title}</h2>
            <p class="lp-band-p">{t().qr.sub}</p>

            <div class="lp2-pill-list">
              <For each={t().qr.specs}>
                {(spec) => (
                  <div class="lp2-spec-pill">
                    <strong>{spec.title}</strong>
                    <span>{spec.desc}</span>
                  </div>
                )}
              </For>
            </div>

            <div class="lp2-inline-actions">
              <button
                type="button"
                class="lp-btn lp2-btn-bright"
                disabled={props.busy}
                onClick={() => props.onSignIn()}
              >
                {t().nav.cta}
              </button>
              <a href="#compare" class="lp-btn lp2-btn-ghost">
                {hi() ? 'विकल्पों की तुलना' : 'Compare options'}
              </a>
            </div>
          </div>

          <div class="lp2-poster-gallery" aria-label="Counter QR poster previews">
            <div class="lp2-poster-card lp2-poster-light">
              <span class="lp2-poster-tag">A4 / A5</span>
              <SampleQr size={96} color="#0f766e" />
              <strong>{previewName()}</strong>
              <small>{t().preview.licenceSample}</small>
            </div>
            <div class="lp2-poster-card lp2-poster-dark">
              <span class="lp2-poster-tag">PNG</span>
              <SampleQr size={96} color="#0d2623" />
              <strong>{hi() ? 'काउंटर स्टिकर' : 'Counter Standee'}</strong>
              <small>{t().preview.qrCaption}</small>
            </div>
            <div class="lp2-poster-card lp2-poster-mint">
              <span class="lp2-poster-tag">URL + QR</span>
              <SampleQr size={96} color="#0b5a54" />
              <strong>{hi() ? 'मोबाइल स्कैन' : 'Phone Scan'}</strong>
              <small>{previewUrl()}</small>
            </div>
          </div>
        </div>
      </section>

      {/* WEEKLY STOCK UPDATE SPLIT */}
      <section id="weekly-stock" class="lp-section">
        <div class="lp-wrap">
          <div class="lp-sec-head">
            <span class="lp-kicker">{t().stock.kicker}</span>
            <h2>{t().stock.title}</h2>
            <p>{t().stock.sub}</p>
          </div>

          <div class="lp2-stock-split">
            <div class="lp2-method-list">
              <For each={t().stock.methods}>
                {(m, i) => (
                  <article class="lp2-method-row">
                    <span class={`lp2-icon-badge lp2-icon-lg lp2-tone-${stockTones[i() % stockTones.length]}`}>
                      {stockIcons[i() % stockIcons.length]}
                    </span>
                    <div>
                      <h3>{m.title}</h3>
                      <p>{m.desc}</p>
                    </div>
                  </article>
                )}
              </For>
            </div>

            <div class="lp2-vis-panel">
              <h3>{t().stock.visTitle}</h3>
              <div class="lp2-vis-cols">
                <div class="lp2-vis-sub">
                  <span class="lp2-vis-label lp2-vis-pub">{t().stock.visRetailHead}</span>
                  <ul>
                    <For each={t().stock.visRetailItems}>
                      {(i) => (
                        <li>
                          <IconCheck size={13} />
                          <span>{i}</span>
                        </li>
                      )}
                    </For>
                  </ul>
                </div>
                <div class="lp2-vis-sub lp2-vis-sub-accent">
                  <span class="lp2-vis-label lp2-vis-hosp">{t().stock.visHospitalHead}</span>
                  <ul>
                    <For each={t().stock.visHospitalItems}>
                      {(i) => (
                        <li>
                          <IconCheck size={13} />
                          <span>{i}</span>
                        </li>
                      )}
                    </For>
                  </ul>
                </div>
              </div>
              <div class="lp2-vis-note">
                <IconLock />
                <span>
                  {hi()
                    ? 'आपका Google डेटा आपके अपने खाते में सुरक्षित रहता है।'
                    : 'Your store records stay inside your own Google Sheet account.'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COMPARISON TABLE */}
      <section id="compare" class="lp-section lp-surface-band">
        <div class="lp-wrap">
          <div class="lp-sec-head">
            <span class="lp-kicker">{t().compare.kicker}</span>
            <h2>{t().compare.title}</h2>
            <p>{t().compare.sub}</p>
          </div>

          <div class="lp2-compare-card">
            <table class="lp2-compare-table">
              <thead>
                <tr>
                  <For each={t().compare.headers}>
                    {(h, i) => <th class={i() === 1 ? 'lp2-col-head-ours' : ''}>{h}</th>}
                  </For>
                </tr>
              </thead>
              <tbody>
                <For each={t().compare.rows}>
                  {(row) => (
                    <tr>
                      <For each={row}>
                        {(cell, i) => <td class={i() === 1 ? 'lp2-col-ours' : ''}>{cell}</td>}
                      </For>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* WARM BILINGUAL CALLOUT */}
      <section class="lp-section lp2-bilingual-sec">
        <div class="lp-wrap">
          <div class="lp2-bilingual-card">
            <div>
              <span class="lp-kicker">
                {hi() ? 'English & हिन्दी' : 'हिन्दी और English'}
              </span>
              <h3>
                {hi()
                  ? 'पूरा पोर्टल, फ़ॉर्म और काउंटर पेज हिन्दी में भी उपलब्ध'
                  : 'हिन्दी में: पूरी UPFSDA वेबसाइट और काउंटर QR'}
              </h3>
              <div class="lp2-inline-actions">
                <button
                  type="button"
                  class="lp-btn lp-btn-primary"
                  disabled={props.busy}
                  onClick={() => props.onSignIn()}
                >
                  {t().nav.cta}
                </button>
                <button type="button" class="lp-btn lp-btn-outline" onClick={toggleLang}>
                  {hi() ? 'Switch to English' : 'हिन्दी में देखें'}
                </button>
              </div>
            </div>
            <p>
              {hi()
                ? 'रिटेल और अस्पताल फ़ार्मेसी मालिक बिना किसी तकनीकी झंझट के अपना लाइसेंस, फ़ार्मासिस्ट फ़ोटो, साप्ताहिक स्टॉक और QR पोस्टर सीधे मोबाइल या कंप्यूटर से प्रकाशित कर सकते हैं।'
                : 'उत्तर प्रदेश के हर मेडिकल स्टोर के लिए लाइसेंस, फ़ार्मासिस्ट फ़ोटो, साप्ताहिक स्टॉक सूची और प्रिंट करने योग्य काउंटर QR — अंग्रेज़ी और हिन्दी दोनों भाषाओं में।'}
            </p>
          </div>
        </div>
      </section>

      {/* 2-COLUMN FAQ */}
      <section id="faq" class="lp-section lp-surface-band">
        <div class="lp-wrap lp2-faq-grid">
          <div class="lp2-faq-intro">
            <span class="lp-kicker">{t().faq.kicker}</span>
            <h2>{t().faq.title}</h2>
            <p>
              {hi()
                ? 'कोई भी सवाल हो तो सीधे WhatsApp या ईमेल करें। हम हिन्दी और अंग्रेज़ी दोनों में जवाब देते हैं।'
                : 'Anything unclear? Message us on WhatsApp or email. We reply in Hindi or English.'}
            </p>
            <div class="lp2-faq-actions">
              <button
                type="button"
                class="lp-btn lp-btn-primary"
                disabled={props.busy}
                onClick={() => props.onSignIn()}
              >
                {t().nav.cta}
              </button>
              <Show when={links().whatsappUrl}>
                <a
                  class="lp-btn lp-btn-outline lp2-wa-btn"
                  href={links().whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <IconWhatsApp />
                  {t().hero.whatsapp}
                </a>
              </Show>
            </div>
          </div>

          <div class="lp-faq-list">
            <For each={t().faq.items}>
              {(item, idx) => (
                <div class={openFaq() === idx() ? 'lp-faq-item open' : 'lp-faq-item'}>
                  <button
                    type="button"
                    class="lp-faq-q"
                    aria-expanded={openFaq() === idx()}
                    onClick={() => setOpenFaq(openFaq() === idx() ? null : idx())}
                  >
                    <span>{item.q}</span>
                    <span class="lp-faq-icon">{openFaq() === idx() ? '−' : '+'}</span>
                  </button>
                  <Show when={openFaq() === idx()}>
                    <p class="lp-faq-a">{item.a}</p>
                  </Show>
                </div>
              )}
            </For>
          </div>
        </div>
      </section>

      {/* BOLD FINAL CTA BANNER */}
      <section class="lp-section lp2-final-sec">
        <div class="lp-wrap">
          <div class="lp2-cta-banner">
            <div>
              <h2>{t().finalCta.title}</h2>
              <p>{t().finalCta.sub}</p>
            </div>
            <div class="lp2-cta-actions">
              <button
                type="button"
                class="lp-btn lp2-btn-white lp-btn-lg"
                disabled={props.busy}
                onClick={() => props.onSignIn()}
              >
                {props.busy ? t().finalCta.ctaBusy : t().finalCta.cta}
              </button>
              <Show when={links().whatsappUrl}>
                <a
                  class="lp-btn lp2-btn-white-outline lp-btn-lg lp2-wa-btn"
                  href={links().whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <IconWhatsApp />
                  {t().finalCta.whatsapp}
                </a>
              </Show>
            </div>
          </div>
          <p class="lp2-disclaimer">{t().finalCta.disclaimer}</p>
        </div>
      </section>

      <ContactFooter
        lang={props.lang}
        onHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onOpenPolicy={props.onOpenPolicy}
        rightSlot={() => (
          <button type="button" class="lp-footer-btn" onClick={() => props.onSignIn()}>
            {t().footer.signIn}
          </button>
        )}
      />
    </div>
  );
}
