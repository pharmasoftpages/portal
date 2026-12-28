import { createSignal, For, Show } from 'solid-js';
import { buildContactLinks } from './compliance';
import { getInitialLang, getLandingCopy, saveLang, type Lang } from './i18n';
import { CONTACT_EMAIL, CONTACT_WHATSAPP } from './registry';

const CIRCULAR_PDF_URL =
  'https://jbsewasansthanhospital.in/img/1796625252_Circular_Hospital_PharmacyOrder.pdf';

interface Props {
  busy: boolean;
  errorMsg: string;
  notice: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSignIn: () => void;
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

function SampleQr(props: { size: number }) {
  return (
    <svg viewBox="0 0 64 64" width={props.size} height={props.size} aria-hidden="true">
      <rect width="64" height="64" rx="6" fill="#fff" />
      <rect x="6" y="6" width="18" height="18" rx="2" fill="var(--lp-ink-qr)" />
      <rect x="10" y="10" width="10" height="10" fill="#fff" />
      <rect x="13" y="13" width="4" height="4" fill="#0f766e" />
      <rect x="40" y="6" width="18" height="18" rx="2" fill="var(--lp-ink-qr)" />
      <rect x="44" y="10" width="10" height="10" fill="#fff" />
      <rect x="47" y="13" width="4" height="4" fill="#0f766e" />
      <rect x="6" y="40" width="18" height="18" rx="2" fill="var(--lp-ink-qr)" />
      <rect x="10" y="44" width="10" height="10" fill="#fff" />
      <rect x="13" y="47" width="4" height="4" fill="#0f766e" />
      <rect x="29" y="8" width="6" height="6" fill="var(--lp-ink-qr)" />
      <rect x="29" y="20" width="6" height="10" fill="#0f766e" />
      <rect x="8" y="29" width="12" height="6" fill="var(--lp-ink-qr)" />
      <rect x="29" y="34" width="10" height="6" fill="var(--lp-ink-qr)" />
      <rect x="44" y="29" width="14" height="6" fill="var(--lp-ink-qr)" />
      <rect x="30" y="46" width="8" height="12" fill="#0f766e" />
      <rect x="44" y="42" width="14" height="14" fill="var(--lp-ink-qr)" />
    </svg>
  );
}

export function LandingPage(props: Props) {
  const [lang, setLang] = createSignal<Lang>(getInitialLang());
  const [shopName, setShopName] = createSignal('');
  const [shopCity, setShopCity] = createSignal('');
  const [shopType, setShopType] = createSignal<'retail' | 'hospital'>('hospital');
  const [openFaq, setOpenFaq] = createSignal<number | null>(0);

  const t = () => getLandingCopy(lang());
  const links = () =>
    buildContactLinks(CONTACT_WHATSAPP, CONTACT_EMAIL, 'UP Pharmacy Directory Inquiry');

  const previewName = () => shopName().trim() || t().preview.defaultName;
  const previewCity = () => shopCity().trim() || t().preview.defaultCity;
  const previewUrl = () => `pharmasoft.pages.dev/${makeSlug(shopName())}`;

  function toggleLang() {
    const next: Lang = lang() === 'en' ? 'hi' : 'en';
    setLang(next);
    saveLang(next);
  }

  return (
    <div class="lp">
      <header class="lp-nav">
        <div class="lp-wrap lp-nav-inner">
          <a href="#top" class="lp-brand">
            <span class="lp-mark" aria-hidden="true">Rx</span>
            <span class="lp-brand-name">{t().brand}</span>
          </a>

          <nav class="lp-nav-links" aria-label="Primary">
            <a href="#the-order">{t().nav.order}</a>
            <a href="#checklist">{t().nav.checklist}</a>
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
              class="lp-chip-btn"
              aria-label={props.theme === 'dark' ? t().nav.themeAriaLight : t().nav.themeAriaDark}
              onClick={() => props.onToggleTheme()}
            >
              {props.theme === 'dark' ? t().nav.themeLight : t().nav.themeDark}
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

      <section id="top" class="lp-hero">
        <div class="lp-wrap lp-hero-grid">
          <div class="lp-hero-copy">
            <div class="lp-order-badge">{t().hero.eyebrow}</div>
            <h1 class="lp-title">{t().hero.title}</h1>
            <p class="lp-sub">{t().hero.sub}</p>

            <Show when={props.errorMsg}>
              <div class="lp-alert lp-alert-error">{props.errorMsg}</div>
            </Show>
            <Show when={props.notice}>
              <div class="lp-alert lp-alert-ok">{props.notice}</div>
            </Show>

            <div class="lp-start-box">
              <div class="lp-start-head">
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
                <Show when={links().whatsappUrl}>
                  <span> · {t().hero.helpPrefix} </span>
                  <a class="lp-link" href={links().whatsappUrl} target="_blank" rel="noopener noreferrer">
                    {t().hero.whatsapp}
                  </a>
                </Show>
              </div>
              <div class="lp-legal-note">
                {t().hero.legalPrefix}{' '}
                <a class="lp-link" href="terms.html">{t().hero.termsLink}</a>{' '}
                {t().hero.and}{' '}
                <a class="lp-link" href="privacy.html">{t().hero.privacyLink}</a>.
              </div>
            </div>
          </div>

          <aside class="lp-preview-card" aria-label="Sample compliance page preview">
            <div class="lp-preview-top">
              <span class="lp-preview-badge">{t().preview.badge}</span>
              <span class="lp-preview-url">{previewUrl()}</span>
            </div>

            <div class="lp-preview-shop">
              <div>
                <div class="lp-preview-type">
                  {shopType() === 'hospital' ? t().preview.hospitalTag : t().preview.retailTag}
                </div>
                <h3>{previewName()}</h3>
                <p>{previewCity()}</p>
              </div>
              <div class="lp-mini-qr">
                <SampleQr size={60} />
                <span>{t().preview.qrCaption}</span>
              </div>
            </div>

            <div class="lp-preview-meta">
              <div>
                <span>{t().preview.licenceLabel}</span>
                <strong>{t().preview.licenceSample}</strong>
              </div>
              <div>
                <span>{t().preview.pharmacistLabel}</span>
                <strong>{t().preview.pharmacistSample}</strong>
              </div>
            </div>

            <div class="lp-preview-table-wrap">
              <div class="lp-preview-table-head">{t().preview.tableTitle}</div>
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
            <div class="lp-preview-foot">{t().preview.qrNote}</div>
          </aside>
        </div>
      </section>

      <section class="lp-mandate-bar">
        <div class="lp-wrap lp-mandate-grid">
          <For each={t().mandate.items}>
            {(item) => (
              <div class="lp-mandate-item">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            )}
          </For>
        </div>
      </section>

      <section id="the-order" class="lp-section">
        <div class="lp-wrap">
          <div class="lp-sec-head">
            <span class="lp-kicker">{t().order.kicker}</span>
            <h2>{t().order.title}</h2>
            <p>{t().order.sub}</p>
          </div>
          <div class="lp-order-grid">
            <div class="lp-facts-grid">
              <For each={t().order.facts}>
                {(f) => (
                  <div class="lp-fact-card">
                    <span>{f.label}</span>
                    <strong>{f.value}</strong>
                  </div>
                )}
              </For>
            </div>
            <div class="lp-not-card">
              <h3>{t().order.notTitle}</h3>
              <ul>
                <For each={t().order.notItems}>{(item) => <li>{item}</li>}</For>
              </ul>
              <a
                class="lp-inline-cta"
                href={CIRCULAR_PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t().order.pdfLabel} &rarr;
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="who" class="lp-section lp-surface-band">
        <div class="lp-wrap">
          <div class="lp-sec-head">
            <span class="lp-kicker">{t().who.kicker}</span>
            <h2>{t().who.title}</h2>
            <p>{t().who.sub}</p>
          </div>
          <div class="lp-grid-3">
            <For each={t().who.cards}>
              {(card) => (
                <article class="lp-card lp-card-alt">
                  <span class="lp-card-tag">{card.tag}</span>
                  <h3>{card.title}</h3>
                  <p>{card.desc}</p>
                </article>
              )}
            </For>
          </div>
        </div>
      </section>

      <section id="checklist" class="lp-section">
        <div class="lp-wrap">
          <div class="lp-sec-head">
            <span class="lp-kicker">{t().checklist.kicker}</span>
            <h2>{t().checklist.title}</h2>
            <p>{t().checklist.sub}</p>
          </div>
          <div class="lp-grid-3">
            <For each={t().checklist.items}>
              {(item) => (
                <article class="lp-check-card">
                  <span class="lp-check-num">{item.num}</span>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </article>
              )}
            </For>
          </div>
        </div>
      </section>

      <section id="qr-poster" class="lp-section lp-surface-band">
        <div class="lp-wrap lp-two-col">
          <div class="lp-poster-mock">
            <div class="lp-poster-mock-head">{t().qr.cardHead}</div>
            <h3>{t().qr.cardTitle}</h3>
            <p class="lp-poster-mock-lic">{t().qr.cardLic}</p>
            <div class="lp-poster-mock-qr">
              <SampleQr size={140} />
            </div>
            <p class="lp-poster-mock-scan">{t().qr.cardScan}</p>
            <div class="lp-poster-mock-url">pharmasoft.pages.dev/aarogya-medical</div>
          </div>
          <div>
            <div class="lp-sec-head lp-sec-tight">
              <span class="lp-kicker">{t().qr.kicker}</span>
              <h2>{t().qr.title}</h2>
              <p>{t().qr.sub}</p>
            </div>
            <div class="lp-specs-grid">
              <For each={t().qr.specs}>
                {(spec) => (
                  <div class="lp-spec-card">
                    <strong>{spec.title}</strong>
                    <span>{spec.desc}</span>
                  </div>
                )}
              </For>
            </div>
          </div>
        </div>
      </section>

      <section id="weekly-stock" class="lp-section">
        <div class="lp-wrap">
          <div class="lp-sec-head">
            <span class="lp-kicker">{t().stock.kicker}</span>
            <h2>{t().stock.title}</h2>
            <p>{t().stock.sub}</p>
          </div>
          <div class="lp-grid-3 lp-mb-24">
            <For each={t().stock.methods}>
              {(m) => (
                <article class="lp-card">
                  <div class="lp-step-num">{m.num}</div>
                  <h3>{m.title}</h3>
                  <p>{m.desc}</p>
                </article>
              )}
            </For>
          </div>
          <div class="lp-vis-box">
            <h3 class="lp-vis-title">{t().stock.visTitle}</h3>
            <div class="lp-vis-grid">
              <div class="lp-vis-col">
                <strong>{t().stock.visRetailHead}</strong>
                <ul>
                  <For each={t().stock.visRetailItems}>{(i) => <li>{i}</li>}</For>
                </ul>
              </div>
              <div class="lp-vis-col lp-vis-col-accent">
                <strong>{t().stock.visHospitalHead}</strong>
                <ul>
                  <For each={t().stock.visHospitalItems}>{(i) => <li>{i}</li>}</For>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="steps" class="lp-section lp-accent-band">
        <div class="lp-wrap">
          <div class="lp-sec-head">
            <span class="lp-kicker lp-kicker-amber">{t().steps.kicker}</span>
            <h2 class="lp-band-h2">{t().steps.title}</h2>
            <p class="lp-band-p">{t().steps.sub}</p>
          </div>
          <div class="lp-grid-3">
            <For each={t().steps.items}>
              {(item) => (
                <article class="lp-band-step">
                  <div class="lp-band-step-top">
                    <span class="lp-band-step-num">{item.num}</span>
                    <span class="lp-band-step-meta">{item.meta}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </article>
              )}
            </For>
          </div>
        </div>
      </section>

      <section id="compare" class="lp-section">
        <div class="lp-wrap">
          <div class="lp-sec-head">
            <span class="lp-kicker">{t().compare.kicker}</span>
            <h2>{t().compare.title}</h2>
            <p>{t().compare.sub}</p>
          </div>
          <div class="lp-compare-wrap">
            <table class="lp-compare-table">
              <thead>
                <tr>
                  <For each={t().compare.headers}>{(h) => <th>{h}</th>}</For>
                </tr>
              </thead>
              <tbody>
                <For each={t().compare.rows}>
                  {(row) => (
                    <tr>
                      <For each={row}>
                        {(cell, i) => <td class={i() === 1 ? 'lp-col-ours' : ''}>{cell}</td>}
                      </For>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="faq" class="lp-section lp-surface-band">
        <div class="lp-wrap lp-faq-wrap">
          <div class="lp-sec-head">
            <span class="lp-kicker">{t().faq.kicker}</span>
            <h2>{t().faq.title}</h2>
          </div>
          <div class="lp-faq-list">
            <For each={t().faq.items}>
              {(item, idx) => (
                <div class="lp-faq-item">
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

      <section class="lp-section lp-final-band">
        <div class="lp-wrap lp-final-inner">
          <h2>{t().finalCta.title}</h2>
          <p>{t().finalCta.sub}</p>
          <div class="lp-final-actions">
            <button
              type="button"
              class="lp-btn lp-btn-primary lp-btn-lg"
              disabled={props.busy}
              onClick={() => props.onSignIn()}
            >
              {props.busy ? t().finalCta.ctaBusy : t().finalCta.cta}
            </button>
            <Show when={links().whatsappUrl}>
              <a
                class="lp-btn lp-btn-outline lp-btn-lg"
                href={links().whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t().finalCta.whatsapp}
              </a>
            </Show>
          </div>
          <p class="lp-disclaimer">{t().finalCta.disclaimer}</p>
        </div>
      </section>

      <footer class="lp-footer">
        <div class="lp-wrap lp-footer-grid">
          <div>
            <div class="lp-brand lp-brand-foot">
              <span class="lp-mark" aria-hidden="true">Rx</span>
              <span class="lp-brand-name">{t().brand}</span>
            </div>
            <p class="lp-footer-desc">{t().footer.desc}</p>
            <p class="lp-footer-op">{t().footer.operator}</p>
          </div>
          <div>
            <h4>{t().footer.colPortal}</h4>
            <a href="#the-order">{t().nav.order}</a>
            <a href="#checklist">{t().nav.checklist}</a>
            <a href="#qr-poster">{t().nav.qr}</a>
            <a href="#weekly-stock">{t().nav.stock}</a>
            <a href="#compare">{t().nav.compare}</a>
            <a href="#faq">{t().nav.faq}</a>
          </div>
          <div>
            <h4>{t().footer.colCompliance}</h4>
            <a href={CIRCULAR_PDF_URL} target="_blank" rel="noopener noreferrer">
              {t().footer.circular}
            </a>
            <a href="#who">{t().footer.colCompliance}</a>
            <a href="privacy.html">{t().footer.privacy}</a>
            <a href="terms.html">{t().footer.terms}</a>
          </div>
          <div>
            <h4>{t().footer.colContact}</h4>
            <a href={`tel:+${CONTACT_WHATSAPP}`}>{t().footer.call}</a>
            <Show when={links().whatsappUrl}>
              <a href={links().whatsappUrl} target="_blank" rel="noopener noreferrer">
                WhatsApp {links().whatsappDisplay}
              </a>
            </Show>
            <Show when={links().emailUrl}>
              <a href={links().emailUrl}>{links().emailDisplay}</a>
            </Show>
            <button type="button" class="lp-footer-btn" onClick={() => props.onSignIn()}>
              {t().footer.signIn}
            </button>
          </div>
        </div>
        <div class="lp-wrap lp-footer-bottom">
          <span>{t().footer.copy}</span>
          <span>{t().footer.note}</span>
        </div>
      </footer>
    </div>
  );
}
