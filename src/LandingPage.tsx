import { createSignal, For, Show } from 'solid-js';
import { buildContactLinks } from './compliance';
import { CONTACT_EMAIL, CONTACT_WHATSAPP } from './registry';

interface Props {
  busy: boolean;
  errorMsg: string;
  notice: string;
  onSignIn: () => void;
}

const CHECKLIST_ITEMS = [
  {
    num: '1',
    title: 'Pharmacy name & drug licence',
    desc: 'Display your Form 20 / 21 license number clearly for customers and Drug Inspectors.',
  },
  {
    num: '2',
    title: 'Licensee & premises address',
    desc: 'Licensed owner name and full shop address, mapped straight to your counter QR.',
  },
  {
    num: '3',
    title: 'Pharmacist details & photo',
    desc: 'Appointed pharmacist name, registration number, passport photo, and WhatsApp check.',
  },
  {
    num: '4',
    title: 'Weekly stock & pricing list',
    desc: 'Manufacturer, brand name, generic salt, PTR, PTC, and live availability in one searchable table.',
  },
  {
    num: '5',
    title: 'Printable counter QR poster',
    desc: 'High-contrast PNG and print-ready poster for your billing counter — zero app download needed.',
  },
  {
    num: '6',
    title: 'Duplicate & dispute protection',
    desc: 'Blocks duplicate license claims automatically and gives real owners a direct dispute line.',
  },
];

const TRUST_ITEMS = [
  { icon: '✓', title: 'Built for UPFSDA order', sub: 'License, pharmacist, stock & QR' },
  { icon: '₹', title: 'Free forever', sub: 'Data stays in your Google Drive' },
  { icon: '📊', title: 'Marg, Busy, Tally, Excel', sub: 'CSV import + bill photo OCR' },
  { icon: '📱', title: 'No app needed', sub: 'Opens in any phone browser' },
  { icon: '🔒', title: 'Pharmacist verified', sub: 'Reverse-WhatsApp mobile check' },
  { icon: '🛡', title: 'Anti-squatting lock', sub: 'Custom URL unlocks when verified' },
];

const FAQ_ITEMS = [
  {
    q: 'Is this really free forever?',
    a: 'Yes. Your pharmacy data is stored inside your own Google Sheet on your Google Drive, and the portal is hosted on a free global CDN. There are no monthly server fees.',
  },
  {
    q: 'How do I upload my medicine stock every week?',
    a: 'Export Excel or CSV from Marg, GoFrugal, Busy, Tally, or any billing software and upload it in one click—or scan a photo of your distributor bill.',
  },
  {
    q: 'Do customers need to install an app?',
    a: 'No. Customers and Drug Inspectors scan your counter QR code and view your searchable stock and pricing directly in their mobile browser.',
  },
  {
    q: 'How do you stop someone from using my license number?',
    a: 'Each license and pharmacist registration number is hashed and locked server-side. If another account tries to use your license, it is blocked immediately and logged for review. Custom URLs only unlock after verification.',
  },
  {
    q: 'What if I want to dispute or update a listing?',
    a: 'Every public page includes a Dispute this listing link plus our direct WhatsApp Business number and support email below.',
  },
];

function previewSlug(name: string): string {
  const clean = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 26);
  return clean || 'sharma-medical';
}

export function LandingPage(props: Props) {
  const [sampleName, setSampleName] = createSignal('');
  const [sampleCity, setSampleCity] = createSignal('');
  const [openFaq, setOpenFaq] = createSignal<number | null>(0);

  const displayName = () => sampleName().trim() || 'Sharma Medical Store';
  const displayCity = () => sampleCity().trim() || 'Sector C, Aliganj, Lucknow';
  const displaySlug = () => previewSlug(displayName());
  const displayInitial = () => (displayName()[0] || 'S').toUpperCase();

  const links = () =>
    buildContactLinks(CONTACT_WHATSAPP, CONTACT_EMAIL, 'UP Pharmacy Directory Inquiry');

  return (
    <div class="lp">
      {/* Sticky Navbar */}
      <header class="lp-nav">
        <div class="lp-container lp-nav-inner">
          <a href="#top" class="lp-logo">
            <span class="lp-logo-mark">Rx</span>
            <span class="lp-logo-text">UP Pharmacy Directory</span>
          </a>

          <nav class="lp-nav-links" aria-label="Main navigation">
            <a href="#included">Included</a>
            <a href="#how-it-works">How it works</a>
            <a href="#faq">FAQ</a>
            <a href="#contact">Contact</a>
          </nav>

          <button
            type="button"
            class="lp-btn lp-btn-primary lp-nav-cta"
            disabled={props.busy}
            onClick={() => props.onSignIn()}
          >
            {props.busy ? 'Signing in…' : 'Get started free'}
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" class="lp-hero">
        <div class="lp-hero-bg-ring lp-ring-1" aria-hidden="true" />
        <div class="lp-hero-bg-ring lp-ring-2" aria-hidden="true" />

        <div class="lp-container lp-hero-grid">
          <div class="lp-hero-left">
            <div class="lp-eyebrow">UP FSDA COMPLIANCE PORTAL · FREE FOREVER</div>
            <h1 class="lp-h1">The FSDA website your pharmacy needs. Free.</h1>
            <p class="lp-hindi">आपकी फ़ार्मेसी की FSDA वेबसाइट और काउंटर QR — बिल्कुल मुफ़्त</p>
            <p class="lp-hero-sub">
              Publish your drug license, pharmacist details, and weekly stock &amp; pricing on one
              searchable page with a printable counter QR. Your data stays in your own Google account.
            </p>

            <Show when={props.errorMsg}>
              <div class="lp-alert lp-alert-error">{props.errorMsg}</div>
            </Show>
            <Show when={props.notice}>
              <div class="lp-alert lp-alert-ok">{props.notice}</div>
            </Show>

            <div class="lp-cta-card">
              <div class="lp-cta-title">Preview &amp; launch your free portal</div>
              <div class="lp-cta-fields">
                <input
                  type="text"
                  placeholder="Pharmacy name (e.g. Sharma Medical)"
                  value={sampleName()}
                  onInput={(e) => setSampleName(e.currentTarget.value)}
                />
                <input
                  type="text"
                  placeholder="Area / City (e.g. Aliganj, Lucknow)"
                  value={sampleCity()}
                  onInput={(e) => setSampleCity(e.currentTarget.value)}
                />
              </div>
              <button
                type="button"
                class="lp-btn lp-btn-primary lp-btn-lg lp-btn-full"
                disabled={props.busy}
                onClick={() => props.onSignIn()}
              >
                {props.busy ? 'Opening Google Sign-In…' : 'Continue with Google — Create Free Website'}
              </button>
              <div class="lp-cta-foot">
                <span>Already registered?</span>{' '}
                <button type="button" class="lp-inline-link" onClick={() => props.onSignIn()}>
                  Owner sign in
                </button>
                <Show when={links().whatsappUrl}>
                  <span> · Questions? </span>
                  <a class="lp-inline-link" href={links().whatsappUrl} target="_blank" rel="noopener noreferrer">
                    WhatsApp us
                  </a>
                </Show>
              </div>
            </div>
          </div>

          <div class="lp-hero-right" aria-label="Live pharmacy storefront preview">
            <div class="lp-float-pill lp-pill-1">
              <span class="lp-check-dot">✓</span> License hash protected
            </div>
            <div class="lp-float-pill lp-pill-2">
              <span class="lp-check-dot">✓</span> Weekly stock &amp; prices
            </div>

            <div class="lp-qr-card" aria-hidden="true">
              <div class="lp-qr-head">UP Pharmacy Directory</div>
              <div class="lp-qr-shop">{displayName()}</div>
              <div class="lp-qr-box">
                <svg viewBox="0 0 100 100" width="88" height="88">
                  <rect width="100" height="100" fill="#ffffff" />
                  <rect x="6" y="6" width="28" height="28" rx="3" fill="#0f172a" />
                  <rect x="11" y="11" width="18" height="18" rx="2" fill="#ffffff" />
                  <rect x="15" y="15" width="10" height="10" fill="#1769aa" />
                  <rect x="66" y="6" width="28" height="28" rx="3" fill="#0f172a" />
                  <rect x="71" y="11" width="18" height="18" rx="2" fill="#ffffff" />
                  <rect x="75" y="15" width="10" height="10" fill="#1769aa" />
                  <rect x="6" y="66" width="28" height="28" rx="3" fill="#0f172a" />
                  <rect x="11" y="71" width="18" height="18" rx="2" fill="#ffffff" />
                  <rect x="15" y="75" width="10" height="10" fill="#1769aa" />
                  <rect x="42" y="10" width="8" height="8" fill="#0f172a" />
                  <rect x="54" y="18" width="8" height="8" fill="#0f172a" />
                  <rect x="42" y="28" width="12" height="8" fill="#1769aa" />
                  <rect x="10" y="42" width="10" height="8" fill="#0f172a" />
                  <rect x="26" y="46" width="14" height="8" fill="#0f172a" />
                  <rect x="46" y="44" width="10" height="10" fill="#1769aa" />
                  <rect x="62" y="42" width="10" height="10" fill="#0f172a" />
                  <rect x="78" y="46" width="12" height="8" fill="#0f172a" />
                  <rect x="42" y="62" width="8" height="12" fill="#0f172a" />
                  <rect x="56" y="60" width="14" height="8" fill="#0f172a" />
                  <rect x="76" y="64" width="14" height="14" fill="#1769aa" />
                  <rect x="46" y="80" width="16" height="10" fill="#0f172a" />
                  <rect x="70" y="84" width="20" height="8" fill="#0f172a" />
                </svg>
              </div>
              <div class="lp-qr-url">pharmasoft.pages.dev/{displaySlug()}</div>
            </div>

            <div class="lp-phone">
              <div class="lp-phone-bar">
                <span class="lp-lock">🔒</span> pharmasoft.pages.dev/{displaySlug()}
              </div>
              <div class="lp-phone-head">
                <div class="lp-phone-avatar">{displayInitial()}</div>
                <div class="lp-phone-head-text">
                  <strong>{displayName()}</strong>
                  <span>{displayCity()}</span>
                </div>
              </div>
              <div class="lp-phone-body">
                <div class="lp-phone-section-title">License &amp; Pharmacist</div>
                <div class="lp-phone-meta">
                  <span>DRUG LICENCE</span>
                  <strong>UP-LKO-2026-XXXXX</strong>
                </div>
                <div class="lp-phone-meta">
                  <span>LICENSE HOLDER</span>
                  <strong>R. K. Sharma</strong>
                </div>
                <div class="lp-phone-pharm">
                  <div class="lp-pharm-photo">Rx</div>
                  <div>
                    <div class="lp-pharm-label">PHARMACIST</div>
                    <strong>Amit Verma · B.Pharm</strong>
                  </div>
                </div>
                <div class="lp-phone-stock">
                  <div class="lp-stock-icon">≡</div>
                  <div>
                    <strong>Medicine stock · 248 items</strong>
                    <span>PTR, PTC &amp; live availability</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="lp-float-pill lp-pill-3">
              <span class="lp-check-dot">✓</span> Pharmacist WhatsApp verified
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section class="lp-trust">
        <div class="lp-container lp-trust-grid">
          <For each={TRUST_ITEMS}>
            {(item) => (
              <div class="lp-trust-item">
                <span class="lp-trust-icon">{item.icon}</span>
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.sub}</span>
                </div>
              </div>
            )}
          </For>
        </div>
      </section>

      {/* Included Checklist */}
      <section id="included" class="lp-section lp-bg-white">
        <div class="lp-container">
          <div class="lp-section-head">
            <span class="lp-kicker">WHAT THE ORDER ASKS FOR</span>
            <h2>Every item, on one page</h2>
            <p>
              Built directly around the UPFSDA compliance checklist — clean for customers to search and
              simple for Drug Inspectors to verify.
            </p>
          </div>
          <div class="lp-cards-3">
            <For each={CHECKLIST_ITEMS}>
              {(item) => (
                <article class="lp-feature-card">
                  <span class="lp-feature-num">{item.num}</span>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </article>
              )}
            </For>
          </div>
        </div>
      </section>

      {/* 3 Steps */}
      <section id="how-it-works" class="lp-section lp-bg-soft">
        <div class="lp-container">
          <div class="lp-section-head">
            <span class="lp-kicker">SIMPLE SETUP</span>
            <h2>Live in three steps</h2>
            <p>No developer, no hosting bill, no monthly subscription.</p>
          </div>
          <div class="lp-cards-3">
            <article class="lp-step-card">
              <div class="lp-step-badge">Step 1</div>
              <h3>Sign in &amp; add details</h3>
              <p>
                Sign in with Google. Your own Google Sheet database is created automatically in your
                Drive. Add license, address, and pharmacist details.
              </p>
            </article>
            <article class="lp-step-card">
              <div class="lp-step-badge">Step 2</div>
              <h3>Upload weekly stock</h3>
              <p>
                Import Excel or CSV exports from Marg, Busy, Tally, or GoFrugal — or scan a distributor
                bill photo in seconds.
              </p>
            </article>
            <article class="lp-step-card">
              <div class="lp-step-badge">Step 3</div>
              <h3>Print your counter QR</h3>
              <p>
                Go live right away on your link, print the high-contrast QR poster, and unlock a custom
                URL once verified.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Dark Highlight Band */}
      <section class="lp-section lp-bg-dark">
        <div class="lp-container lp-dark-grid">
          <div>
            <span class="lp-kicker lp-kicker-light">OWN YOUR DATA</span>
            <h2 class="lp-light-h2">Your records stay in your own Google account.</h2>
            <p class="lp-light-p">
              Unlike closed SaaS portals that lock your medicine list behind a paid subscription, every
              edit saves straight to your Google Sheet. Export, back up, or delist anytime.
            </p>
            <button
              type="button"
              class="lp-btn lp-btn-white lp-btn-lg"
              disabled={props.busy}
              onClick={() => props.onSignIn()}
            >
              Start free with Google
            </button>
          </div>
          <div class="lp-dark-stats">
            <div class="lp-stat-box">
              <strong>₹0</strong>
              <span>Monthly hosting fee</span>
            </div>
            <div class="lp-stat-box">
              <strong>2 min</strong>
              <span>Weekly stock update</span>
            </div>
            <div class="lp-stat-box">
              <strong>100%</strong>
              <span>In your Google Drive</span>
            </div>
            <div class="lp-stat-box">
              <strong>Direct</strong>
              <span>WhatsApp &amp; email support</span>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" class="lp-section lp-bg-white">
        <div class="lp-container lp-faq-wrap">
          <div class="lp-section-head">
            <span class="lp-kicker">QUESTIONS</span>
            <h2>What chemists ask us</h2>
          </div>
          <div class="lp-faq-list">
            <For each={FAQ_ITEMS}>
              {(item, idx) => (
                <div class="lp-faq-item">
                  <button
                    type="button"
                    class="lp-faq-q"
                    aria-expanded={openFaq() === idx()}
                    onClick={() => setOpenFaq(openFaq() === idx() ? null : idx())}
                  >
                    <span>{item.q}</span>
                    <span class="lp-faq-plus">{openFaq() === idx() ? '−' : '+'}</span>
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

      {/* Final CTA */}
      <section class="lp-section lp-bg-soft lp-final-cta">
        <div class="lp-container">
          <h2>Get your FSDA website today</h2>
          <p>Free setup in minutes. Keep your counter compliant and your data in your own hands.</p>
          <button
            type="button"
            class="lp-btn lp-btn-primary lp-btn-lg"
            disabled={props.busy}
            onClick={() => props.onSignIn()}
          >
            Continue with Google
          </button>
        </div>
      </section>

      {/* Dark Footer */}
      <footer id="contact" class="lp-footer">
        <div class="lp-container lp-footer-grid">
          <div>
            <div class="lp-logo lp-logo-light">
              <span class="lp-logo-mark">Rx</span>
              <span class="lp-logo-text">UP Pharmacy Directory</span>
            </div>
            <p class="lp-footer-desc">
              Free UPFSDA-compliant stock, pricing &amp; counter QR portal for Uttar Pradesh retail and
              hospital pharmacies. Operated by Vishal Singh.
            </p>
          </div>
          <div>
            <h4>PORTAL</h4>
            <a href="#included">What's included</a>
            <a href="#how-it-works">How it works</a>
            <a href="#faq">FAQ</a>
            <a href="privacy.html">Privacy Policy</a>
          </div>
          <div>
            <h4>CONTACT US</h4>
            <Show when={links().whatsappUrl}>
              <a href={links().whatsappUrl} target="_blank" rel="noopener noreferrer">
                WhatsApp {links().whatsappDisplay}
              </a>
            </Show>
            <Show when={links().emailUrl}>
              <a href={links().emailUrl}>{links().emailDisplay}</a>
            </Show>
            <button type="button" class="lp-footer-btn" onClick={() => props.onSignIn()}>
              Pharmacy owner sign in
            </button>
          </div>
        </div>
        <div class="lp-container lp-footer-bottom">
          <span>© 2026 UP Pharmacy Directory</span>
          <span>Data stored in each pharmacy's own Google Drive</span>
        </div>
      </footer>
    </div>
  );
}
