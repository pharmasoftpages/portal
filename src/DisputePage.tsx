import { createSignal, Show } from 'solid-js';
import { buildContactLinks } from './compliance';
import { getAppCopy, localizeServerMessage, type Lang } from './i18n';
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
  lang?: Lang;
  username?: string;
  sheetId?: string;
  defaultLicenseNumber?: string;
  onBack: () => void;
}

export function DisputePage(props: Props) {
  const t = () => getAppCopy(props.lang ?? 'en').dispute;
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
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
          </svg>
          <span>{t().back}</span>
        </button>

        <section class="card spa-card">
          <header class="spa-card-header">
            <h1 class="spa-title">{t().title}</h1>
            <p class="muted" style={{ margin: '6px 0 0' }}>
              {t().sub}
            </p>
            <Show when={listingLabel() || props.defaultLicenseNumber}>
              <div class="spa-target-meta">
                <Show when={listingLabel()}>
                  <span><strong>{t().listing}</strong> {listingLabel()}</span>
                </Show>
                <Show when={props.defaultLicenseNumber}>
                  <span><strong>{t().license}</strong> {props.defaultLicenseNumber}</span>
                </Show>
              </div>
            </Show>
          </header>

          <Show
            when={!sent()}
            fallback={
              <div class="spa-stack">
                <div class="banner ok" style={{ margin: '0' }}>
                  {t().submittedPrefix} <strong>{contact()}</strong>.
                </div>
                <div class="spa-actions">
                  <button type="button" class="btn primary" onClick={props.onBack}>
                    {t().returnToListing}
                  </button>
                </div>
              </div>
            }
          >
            <form class="spa-stack" onSubmit={(e) => void handleSubmit(e)}>
              <div class="field">
                <label for="dispute-reason">{t().reason}</label>
                <select
                  id="dispute-reason"
                  value={reason()}
                  onChange={(e) => setReason(e.currentTarget.value)}
                >
                  <option value="Using my license">{t().reasons.usingMyLicense}</option>
                  <option value="Wrong pharmacist">{t().reasons.wrongPharmacist}</option>
                  <option value="Fake listing">{t().reasons.fakeListing}</option>
                  <option value="Other">{t().reasons.other}</option>
                </select>
              </div>

              <div class="field">
                <label for="dispute-license">{t().licenseLabel}</label>
                <input
                  id="dispute-license"
                  type="text"
                  placeholder="UP-LKO-2024-11982"
                  value={licenseNumber()}
                  onInput={(e) => setLicenseNumber(e.currentTarget.value)}
                />
              </div>

              <div class="field">
                <label for="dispute-contact">{t().contactLabel}</label>
                <input
                  id="dispute-contact"
                  type="text"
                  required
                  placeholder={t().contactPh}
                  value={contact()}
                  onInput={(e) => setContact(e.currentTarget.value)}
                />
              </div>

              <div class="field">
                <label for="dispute-note">{t().detailsLabel}</label>
                <textarea
                  id="dispute-note"
                  rows={4}
                  placeholder={t().detailsPh}
                  value={note()}
                  onInput={(e) => setNote(e.currentTarget.value)}
                />
              </div>

              <Show when={error()}>
                <div class="banner error" style={{ margin: '0' }}>{localizeServerMessage(error(), props.lang ?? 'en')}</div>
              </Show>

              <div class="spa-actions">
                <button type="submit" class="btn primary" disabled={busy()}>
                  {busy() ? t().sending : t().submit}
                </button>
                <div class="spa-actions-secondary">
                  <Show when={links().whatsappUrl}>
                    <a
                      class="btn"
                      href={links().whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t().waUs}
                    </a>
                  </Show>
                  <Show when={links().emailUrl}>
                    <a class="btn" href={links().emailUrl}>
                      {t().emailUs}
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
