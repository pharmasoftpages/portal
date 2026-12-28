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
    <footer
      class="footer no-print"
      style={{ 'flex-wrap': 'wrap', gap: '8px 16px', 'align-items': 'center' }}
    >
      <div class="row-inline" style={{ 'flex-wrap': 'wrap', gap: '8px 14px' }}>
        <span>Contact us:</span>
        <Show
          when={links().whatsappUrl}
          fallback={<span class="muted">WhatsApp Business</span>}
        >
          <a class="link-btn" href={links().whatsappUrl} target="_blank" rel="noopener noreferrer">
            WhatsApp {links().whatsappDisplay}
          </a>
        </Show>
        <Show when={links().emailUrl} fallback={<span class="muted">Support email</span>}>
          <a class="link-btn" href={links().emailUrl}>
            {links().emailDisplay}
          </a>
        </Show>
        <Show when={props.onDispute}>
          <button type="button" class="link-btn" onClick={() => props.onDispute?.()}>
            Dispute this listing
          </button>
        </Show>
      </div>
      <Show when={props.rightSlot}>{props.rightSlot?.() as any}</Show>
    </footer>
  );
}
