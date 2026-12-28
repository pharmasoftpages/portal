import { createSignal, Show } from 'solid-js';
import { buildContactLinks } from './compliance';
import { CONTACT_EMAIL, CONTACT_WHATSAPP, submitDispute } from './registry';

export interface DisputeTarget {
  username?: string;
  sheetId?: string;
  licenseNumber?: string;
}

export function buildDisputeHash(target: DisputeTarget): string {
  const params = new URLSearchParams();
  if (target.username) params.set('u', target.username);
  if (target.sheetId) params.set('sheetId', target.sheetId);
  if (target.licenseNumber) params.set('license', target.licenseNumber);
  const qs = params.toString();
  return qs ? `#dispute?${qs}` : '#dispute';
}

export function parseDisputeHash(hash: string): DisputeTarget | null {
  const raw = hash.replace(/^#/, '');
  if (raw !== 'dispute' && !raw.startsWith('dispute?')) return null;
  const qIndex = raw.indexOf('?');
  const params = new URLSearchParams(qIndex >= 0 ? raw.slice(qIndex + 1) : '');
  return {
    username: params.get('u') || undefined,
    sheetId: params.get('sheetId') || undefined,
    licenseNumber: params.get('license') || undefined,
  };
}

interface Props {
  username?: string;
  sheetId?: string;
  defaultLicenseNumber?: string;
  onBack: () => void;
}

export function DisputePage(props: Props) {
  const [reason, setReason] = createSignal('Using my license');
  const [contact, setContact] = createSignal('');
  const [licenseNumber, setLicenseNumber] = createSignal(props.defaultLicenseNumber ?? '');
  const [note, setNote] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal('');
  const [sent, setSent] = createSignal(false);

  const listingLabel = () => props.username || props.sheetId || '';
  const links = () =>
    buildContactLinks(
      CONTACT_WHATSAPP,
      CONTACT_EMAIL,
      `Dispute: ${listingLabel() || 'pharmacy listing'}`,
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
    <main class="spa-page">
      <div class="spa-page-inner">
        <button type="button" class="btn spa-back-btn" onClick={props.onBack}>
          &larr; Back
        </button>

        <section class="card spa-card">
          <header class="spa-card-header">
            <h1 class="spa-title">Dispute this listing</h1>
            <p class="muted" style={{ margin: '6px 0 0' }}>
              Report unauthorized use of your drug license, pharmacist details, or an inaccurate listing.
            </p>
            <Show when={listingLabel() || props.defaultLicenseNumber}>
              <div class="spa-target-meta">
                <Show when={listingLabel()}>
                  <span><strong>Listing:</strong> {listingLabel()}</span>
                </Show>
                <Show when={props.defaultLicenseNumber}>
                  <span><strong>License:</strong> {props.defaultLicenseNumber}</span>
                </Show>
              </div>
            </Show>
          </header>

          <Show
            when={!sent()}
            fallback={
              <div class="spa-stack">
                <div class="banner ok" style={{ margin: '0' }}>
                  Dispute submitted. We will review it and follow up at <strong>{contact()}</strong>.
                </div>
                <div class="spa-actions">
                  <button type="button" class="btn primary" onClick={props.onBack}>
                    Return to listing
                  </button>
                </div>
              </div>
            }
          >
            <form class="spa-stack" onSubmit={(e) => void handleSubmit(e)}>
              <div class="field">
                <label for="dispute-reason">Reason</label>
                <select
                  id="dispute-reason"
                  value={reason()}
                  onChange={(e) => setReason(e.currentTarget.value)}
                >
                  <option value="Using my license">Using my license</option>
                  <option value="Wrong pharmacist">Wrong pharmacist</option>
                  <option value="Fake listing">Fake listing</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div class="field">
                <label for="dispute-license">Drug License Number (optional)</label>
                <input
                  id="dispute-license"
                  type="text"
                  placeholder="UP-LKO-2024-11982"
                  value={licenseNumber()}
                  onInput={(e) => setLicenseNumber(e.currentTarget.value)}
                />
              </div>

              <div class="field">
                <label for="dispute-contact">Your Phone or Email</label>
                <input
                  id="dispute-contact"
                  type="text"
                  required
                  placeholder="9876543210 or name@example.com"
                  value={contact()}
                  onInput={(e) => setContact(e.currentTarget.value)}
                />
              </div>

              <div class="field">
                <label for="dispute-note">Details</label>
                <textarea
                  id="dispute-note"
                  rows={4}
                  placeholder="Briefly describe the issue"
                  value={note()}
                  onInput={(e) => setNote(e.currentTarget.value)}
                />
              </div>

              <Show when={error()}>
                <div class="banner error" style={{ margin: '0' }}>{error()}</div>
              </Show>

              <div class="spa-actions">
                <button type="submit" class="btn primary" disabled={busy()}>
                  {busy() ? 'Sending…' : 'Submit Dispute'}
                </button>
                <div class="spa-actions-secondary">
                  <Show when={links().whatsappUrl}>
                    <a
                      class="btn"
                      href={links().whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      WhatsApp Us
                    </a>
                  </Show>
                  <Show when={links().emailUrl}>
                    <a class="btn" href={links().emailUrl}>
                      Email Us
                    </a>
                  </Show>
                </div>
              </div>
            </form>
          </Show>
        </section>
      </div>
    </main>
  );
}
