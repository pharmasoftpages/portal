import { Show } from 'solid-js';
import { buildContactLinks } from './compliance';
import { CONTACT_EMAIL, CONTACT_WHATSAPP } from './registry';

interface Props {
  onDispute?: () => void;
  rightSlot?: () => unknown;
  subject?: string;
}

export function ContactFooter(props: Props) {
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
          <p class="lp-footer-desc">
            UPFSDA pharmacy directory by pharmasoft.pages. Verified compliance, licence, pharmacist, and weekly stock portal.
          </p>
        </div>

        <div>
          <h4>Portal</h4>
          <a href="./">Home</a>
          <Show when={props.rightSlot}>
            <div style={{ 'margin-top': '2px' }}>{props.rightSlot?.() as any}</div>
          </Show>
        </div>

        <div>
          <h4>Compliance</h4>
          <a href="privacy.html">Privacy Policy</a>
          <a href="terms.html">Terms of Service</a>
          <Show when={props.onDispute}>
            <button type="button" class="lp-footer-btn" onClick={() => props.onDispute?.()}>
              Dispute this listing
            </button>
          </Show>
        </div>

        <div>
          <h4>Contact</h4>
          <Show when={links().whatsappUrl}>
            <a href={links().whatsappUrl} target="_blank" rel="noopener noreferrer">
              WhatsApp {links().whatsappDisplay}
            </a>
          </Show>
          <Show when={links().emailUrl}>
            <a href={links().emailUrl}>{links().emailDisplay}</a>
          </Show>
        </div>
      </div>

      <div class="lp-wrap lp-footer-bottom">
        <span>&copy; {new Date().getFullYear()} pharmasoft.pages</span>
        <span>Data provided by the respective licensed pharmacy</span>
      </div>
    </footer>
  );
}
