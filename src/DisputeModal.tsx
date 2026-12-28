import { createSignal, Show } from 'solid-js';
import { buildContactLinks } from './compliance';
import { CONTACT_EMAIL, CONTACT_WHATSAPP, submitDispute } from './registry';

interface Props {
  username?: string;
  sheetId?: string;
  defaultLicenseNumber?: string;
  onClose: () => void;
}

export function DisputeModal(props: Props) {
  const [reason, setReason] = createSignal('Using my license');
  const [contact, setContact] = createSignal('');
  const [licenseNumber, setLicenseNumber] = createSignal(props.defaultLicenseNumber ?? '');
  const [note, setNote] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal('');
  const [sent, setSent] = createSignal(false);

  const links = () =>
    buildContactLinks(
      CONTACT_WHATSAPP,
      CONTACT_EMAIL,
      `Dispute: ${props.username || props.sheetId || 'pharmacy listing'}`,
    );

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res = await submitDispute({
      reason: reason(),
      username: props.username,
      sheetId: props.sheetId,
      licenseNumber: licenseNumber(),
      reporterContact: contact(),
      note: note(),
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setSent(true);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: '0',
        background: 'rgba(15, 23, 42, 0.55)',
        display: 'grid',
        'place-items': 'center',
        padding: '16px',
        'z-index': '100',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) props.onClose();
      }}
    >
      <div
        class="card"
        style={{ width: '100%', 'max-width': '460px', margin: '0', 'max-height': '90vh', 'overflow-y': 'auto' }}
      >
        <div class="row-inline" style={{ 'justify-content': 'space-between', 'margin-bottom': '10px' }}>
          <h3 class="section-title" style={{ margin: '0' }}>Dispute this listing</h3>
          <button type="button" class="btn" onClick={props.onClose}>Close</button>
        </div>

        <Show
          when={!sent()}
          fallback={
            <div style={{ display: 'grid', gap: '12px' }}>
              <div class="banner ok" style={{ margin: '0' }}>
                Dispute submitted. We will review it and follow up at <strong>{contact()}</strong>.
              </div>
              <button type="button" class="btn primary" onClick={props.onClose}>Done</button>
            </div>
          }
        >
          <form style={{ display: 'grid', gap: '10px' }} onSubmit={(e) => void handleSubmit(e)}>
            <div class="field">
              <label>Reason</label>
              <select value={reason()} onChange={(e) => setReason(e.currentTarget.value)}>
                <option value="Using my license">Using my license</option>
                <option value="Wrong pharmacist">Wrong pharmacist</option>
                <option value="Fake listing">Fake listing</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div class="field">
              <label>Drug License Number (optional)</label>
              <input
                type="text"
                placeholder="UP-LKO-2024-11982"
                value={licenseNumber()}
                onInput={(e) => setLicenseNumber(e.currentTarget.value)}
              />
            </div>
            <div class="field">
              <label>Your Phone or Email</label>
              <input
                type="text"
                required
                placeholder="9876543210 or name@example.com"
                value={contact()}
                onInput={(e) => setContact(e.currentTarget.value)}
              />
            </div>
            <div class="field">
              <label>Details</label>
              <input
                type="text"
                placeholder="Briefly describe the issue"
                value={note()}
                onInput={(e) => setNote(e.currentTarget.value)}
              />
            </div>
            <Show when={error()}>
              <div class="banner error" style={{ margin: '0' }}>{error()}</div>
            </Show>
            <div class="row-inline" style={{ 'flex-wrap': 'wrap', gap: '8px' }}>
              <button type="submit" class="btn primary" disabled={busy()}>
                {busy() ? 'Sending…' : 'Submit Dispute'}
              </button>
              <Show when={links().whatsappUrl}>
                <a class="btn" href={links().whatsappUrl} target="_blank" rel="noopener noreferrer">
                  WhatsApp Us
                </a>
              </Show>
              <Show when={links().emailUrl}>
                <a class="btn" href={links().emailUrl}>
                  Email Us
                </a>
              </Show>
            </div>
          </form>
        </Show>
      </div>
    </div>
  );
}
