import { createEffect, createSignal, Show } from 'solid-js';
import QRCode from 'qrcode';
import {
  buildWhatsAppShareUrl,
  buildWhatsAppVerifyUrl,
  checkRemoteVerificationStatus,
  DEFAULT_VERIFY_TTL_MS,
  generateVerifyCode,
  normalizeIndianMobile,
  startRemoteVerification,
  type VerificationRecord,
  type VerifyStatus,
} from './pharmacistVerify';

import { CONTACT_WHATSAPP } from './registry';

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
const WA_WEBHOOK_URL = (env.VITE_WA_WEBHOOK_URL ?? '').trim();
const WA_BUSINESS_NUMBER = (env.VITE_WA_BUSINESS_NUMBER ?? '').trim() || CONTACT_WHATSAPP;

export interface PharmacistVerifyState {
  code: string;
  status: VerifyStatus;
  verifiedAt?: number;
}

interface Props {
  pharmacyName: string;
  onStateChange?: (state: PharmacistVerifyState | null) => void;
  externalStatus?: PharmacistVerifyState | null;
}

export function PharmacistVerifyCard(props: Props) {
  const isLiveMode = () => Boolean(WA_WEBHOOK_URL);

  const [phone, setPhone] = createSignal('');
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  const [record, setRecord] = createSignal<VerificationRecord | null>(null);
  const [waVerifyUrl, setWaVerifyUrl] = createSignal('');
  const [waShareUrl, setWaShareUrl] = createSignal('');
  const [qrDataUrl, setQrDataUrl] = createSignal('');
  const [status, setStatus] = createSignal<VerifyStatus>('pending');
  const [copied, setCopied] = createSignal(false);

  // Sync result from one-shot verification check triggered on Save & Publish
  createEffect(() => {
    const ext = props.externalStatus;
    const rec = record();
    if (!ext || !rec || ext.code !== rec.code) return;
    setStatus(ext.status);
    if (ext.status === 'verified' && rec.status !== 'verified') {
      setRecord({ ...rec, status: 'verified', verifiedAt: ext.verifiedAt ?? Date.now() });
    }
  });

  createEffect(() => {
    const url = waVerifyUrl();
    if (!url) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(url, { width: 180, margin: 1 })
      .then((data) => setQrDataUrl(data))
      .catch(() => setQrDataUrl(''));
  });

  const handleGenerate = async () => {
    setError('');
    const normalized = normalizeIndianMobile(phone());
    if (!normalized) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setBusy(true);
    try {
      if (isLiveMode()) {
        const res = await startRemoteVerification(WA_WEBHOOK_URL, {
          pharmacistPhone: normalized,
          pharmacyName: props.pharmacyName,
        });
        setRecord({
          code: res.code,
          phone: normalized,
          pharmacyName: props.pharmacyName,
          status: 'pending',
          createdAt: Date.now(),
          expiresAt: res.expiresAt,
        });
        setWaVerifyUrl(res.waVerifyUrl);
        setWaShareUrl(res.waShareUrl);
        setStatus('pending');
        props.onStateChange?.({ code: res.code, status: 'pending' });
      } else {
        const code = generateVerifyCode();
        const verifyUrl = buildWhatsAppVerifyUrl(WA_BUSINESS_NUMBER, code);
        const shareUrl = buildWhatsAppShareUrl(normalized, props.pharmacyName, verifyUrl);
        const now = Date.now();
        setRecord({
          code,
          phone: normalized,
          pharmacyName: props.pharmacyName,
          status: 'pending',
          createdAt: now,
          expiresAt: now + DEFAULT_VERIFY_TTL_MS,
        });
        setWaVerifyUrl(verifyUrl);
        setWaShareUrl(shareUrl);
        setStatus('pending');
        props.onStateChange?.({ code, status: 'pending' });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start verification.');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckStatus = async () => {
    const rec = record();
    if (!rec) return;
    if (!isLiveMode()) {
      const next: VerifyStatus =
        rec.status === 'verified' ? 'verified' : Date.now() > rec.expiresAt ? 'expired' : 'pending';
      setStatus(next);
      props.onStateChange?.({ code: rec.code, status: next, verifiedAt: rec.verifiedAt });
      return;
    }
    try {
      const res = await checkRemoteVerificationStatus(WA_WEBHOOK_URL, rec.code);
      setStatus(res.status);
      props.onStateChange?.({ code: rec.code, status: res.status, verifiedAt: res.verifiedAt });
      if (res.status === 'verified') {
        setRecord({ ...rec, status: 'verified', verifiedAt: res.verifiedAt ?? Date.now() });
      }
    } catch {
      setError('Could not check verification status right now. Try again shortly.');
    }
  };

  const handleCopy = async () => {
    if (!waVerifyUrl()) return;
    try {
      await navigator.clipboard.writeText(waVerifyUrl());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <section class="card" style={{ 'margin-top': '16px' }}>
      <h3 class="section-title">Pharmacist Mobile Verification</h3>
      <p class="muted" style={{ margin: '0 0 12px' }}>
        {isLiveMode()
          ? 'Verify the appointed pharmacist’s mobile number via WhatsApp.'
          : 'Generate a verification code for the appointed pharmacist to confirm via WhatsApp.'}
      </p>

      <div class="row-inline" style={{ 'flex-wrap': 'wrap', gap: '8px', 'align-items': 'flex-end' }}>
        <div class="field" style={{ flex: '1 1 220px', margin: '0' }}>
          <label>Pharmacist Mobile Number (+91)</label>
          <input
            type="tel"
            placeholder="9876543210"
            value={phone()}
            onInput={(e) => setPhone(e.currentTarget.value)}
          />
        </div>
        <button type="button" class="btn primary" disabled={busy()} onClick={() => void handleGenerate()}>
          {busy() ? 'Generating…' : record() ? 'New Code' : 'Generate Verification Code'}
        </button>
      </div>

      <Show when={error()}>
        <div class="banner error" style={{ 'margin-top': '12px' }}>
          {error()}
        </div>
      </Show>

      <Show when={record()}>
        {(rec) => (
          <div style={{ 'margin-top': '16px', display: 'grid', gap: '12px' }}>
            <div
              class={`banner ${
                status() === 'verified' ? 'ok' : status() === 'expired' ? 'error' : 'warn'
              }`}
              style={{ margin: '0' }}
            >
              <strong>
                {status() === 'verified'
                  ? 'Pharmacist Verified'
                  : status() === 'expired'
                    ? 'Code Expired'
                    : 'Waiting for Pharmacist WhatsApp Message'}
              </strong>{' '}
              — Code: <code>{rec().code}</code>
            </div>

            <div class="row-inline" style={{ 'flex-wrap': 'wrap', gap: '16px', 'align-items': 'flex-start' }}>
              <Show when={qrDataUrl()}>
                <img
                  src={qrDataUrl()}
                  alt="WhatsApp verification QR code"
                  style={{ width: '160px', height: '160px', 'border-radius': '8px', background: '#fff', padding: '6px' }}
                />
              </Show>
              <div style={{ flex: '1 1 240px', display: 'grid', gap: '8px', 'min-width': '0' }}>
                <p class="muted" style={{ margin: '0' }}>
                  Forward this link to the pharmacist ({rec().phone}), or let them scan the QR on screen. They tap
                  <strong> Send</strong> on WhatsApp with <code>{rec().code}</code>. Status is checked automatically
                  when you click <strong>Save &amp; Publish</strong>.
                </p>
                <div class="row-inline" style={{ 'flex-wrap': 'wrap', gap: '8px' }}>
                  <a class="btn primary" href={waShareUrl()} target="_blank" rel="noopener noreferrer">
                    Share to Pharmacist on WhatsApp
                  </a>
                  <a class="btn" href={waVerifyUrl()} target="_blank" rel="noopener noreferrer">
                    Open wa.me Link
                  </a>
                  <button type="button" class="btn" onClick={() => void handleCopy()}>
                    {copied() ? 'Copied' : 'Copy Link'}
                  </button>
                  <Show when={isLiveMode() && status() === 'pending'}>
                    <button type="button" class="btn" onClick={() => void handleCheckStatus()}>
                      Check Status
                    </button>
                  </Show>
                </div>
              </div>
            </div>

          </div>
        )}
      </Show>
    </section>
  );
}
