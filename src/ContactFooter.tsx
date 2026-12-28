import { Show } from 'solid-js';
import { buildContactLinks } from './compliance';
import { getAppCopy, type Lang } from './i18n';
import { CONTACT_EMAIL, CONTACT_WHATSAPP } from './registry';

interface Props {
  lang?: Lang;
  onDispute?: () => void;
  rightSlot?: () => unknown;
  subject?: string;
}

export function ContactFooter(props: Props) {
  const t = () => getAppCopy(props.lang ?? 'en').footer;
  const links = () =>
    buildContactLinks(
      CONTACT_WHATSAPP,
      CONTACT_EMAIL,
      props.subject || 'UPFSDA Pharmacy Portal Support',
    );

  return (
    <footer class="lp-footer no-print" style={{ 'margin-top': '24px' }}>
      <div class="lp-wrap lp-footer-grid">
        <div>
          <div class="lp-brand lp-brand-foot">
            <span class="lp-mark" aria-hidden="true">Rx</span>
            <span class="lp-brand-name">PharmaSoft Pages</span>
          </div>
          <p class="lp-footer-desc">{t().desc}</p>
        </div>

        <div>
          <h4>{t().colPortal}</h4>
          <a href="./">{t().home}</a>
          <Show when={props.rightSlot}>
            <div style={{ 'margin-top': '2px' }}>{props.rightSlot?.() as any}</div>
          </Show>
        </div>

        <div>
          <h4>{t().colCompliance}</h4>
          <a href="privacy.html">{t().privacy}</a>
          <a href="terms.html">{t().terms}</a>
          <Show when={props.onDispute}>
            <button type="button" class="lp-footer-btn" onClick={() => props.onDispute?.()}>
              {t().dispute}
            </button>
          </Show>
        </div>

        <div>
          <h4>{t().colContact}</h4>
          <Show when={links().whatsappUrl}>
            <a href={links().whatsappUrl} target="_blank" rel="noopener noreferrer">
              {t().whatsapp(links().whatsappDisplay)}
            </a>
          </Show>
          <Show when={links().emailUrl}>
            <a href={links().emailUrl}>{links().emailDisplay}</a>
          </Show>
        </div>
      </div>

      <div class="lp-wrap lp-footer-bottom">
        <span>&copy; {new Date().getFullYear()} pharmasoft.pages</span>
        <span>{t().dataNote}</span>
      </div>
    </footer>
  );
}
