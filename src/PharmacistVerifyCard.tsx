import { createEffect, createSignal, onCleanup, Show } from 'solid-js';
import QRCode from 'qrcode';
import {
  buildWhatsAppShareUrl,
  buildWhatsAppVerifyUrl,
  checkRemoteVerificationStatus,
  DEFAULT_VERIFY_TTL_MS,
  generateVerifyCode,
  normalizeIndianMobile,
  startRemoteVerification,
  verifyInboundWhatsAppMatch,
  type VerificationRecord,
  type VerifyStatus,
} from './pharmacistVerify';

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
const WA_WEBHOOK_URL = (env.VITE_WA_WEBHOOK_URL ?? '').trim();
const WA_BUSINESS_NUMBER = (env.VITE_WA_BUSINESS_NUMBER ?? '').trim();

interface Props {
  pharmacyName: string;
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
  const [simFrom, setSimFrom] = createSignal('');
  const [simMsg, setSimMsg] = createSignal('');
  const [simResult, setSimResult] = createSignal<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = createSignal(false);

  let pollTimer: number | undefined;

  const stopPolling = () => {
    if (pollTimer !== undefined) {
      window.clearInterval(pollTimer);
      pollTimer = undefined;
    }
  };

  onCleanup(stopPolling);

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
    setSimResult(null);
    stopPolling();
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
        pollTimer = window.setInterval(() => void handleCheckStatus(), 5000);
      } else {
        const code = generateVerifyCode();
        const biz = WA_BUSINESS_NUMBER || '919000000000';
        const verifyUrl = buildWhatsAppVerifyUrl(biz, code);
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
        setSimFrom(normalized.slice(2));
        setSimMsg(code);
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
      if (rec.status === 'verified') setStatus('verified');
      else if (Date.now() > rec.expiresAt) setStatus('expired');
      else setStatus('pending');
      return;
    }
    try {
      const res = await checkRemoteVerificationStatus(WA_WEBHOOK_URL, rec.code);
      setStatus(res.status);
      if (res.status === 'verified' || res.status === 'expired') {
        stopPolling();
        if (res.status === 'verified') {
          setRecord({ ...rec, status: 'verified', verifiedAt: res.verifiedAt ?? Date.now() });
        }
      }
    } catch {
      // silent retry on next poll
    }
  };

  const handleSimulateReply = () => {
    const rec = record();
    if (!rec) return;
    const match = verifyInboundWhatsAppMatch(rec, simFrom(), simMsg(), Date.now());
    if (match.ok) {
      setRecord(match.record);
      setStatus('verified');
      setSimResult({
        ok: true,
        text: `Webhook matched sender ${match.record.phone} and code ${match.record.code} -> status flipped to VERIFIED.`,
      });
    } else {
      setSimResult({
        ok: false,
        text: `Webhook rejected (${match.reason}): ${match.message}`,
      });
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
      <h3 class="section-title">Pharmacist WhatsApp Verification (Reverse OTP)</h3>
      <p class="muted" style={{ margin: '0 0 12px' }}>
        {isLiveMode()
          ? 'Live mode connected to WhatsApp Cloud API webhook.'
          : 'Demo mode (no Meta Business webhook configured yet). Generate a code and simulate the pharmacist reply below to see every step work.'}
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
                  <strong> Send</strong> on WhatsApp with <code>{rec().code}</code>.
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

            <Show when={!isLiveMode()}>
              <div
                style={{
                  'border-top': '1px solid var(--border, #d1d5db)',
                  'padding-top': '12px',
                  display: 'grid',
                  gap: '8px',
                }}
              >
                <strong style={{ 'font-size': '0.9rem' }}>Test Step 6–8: Simulate Incoming WhatsApp Webhook</strong>
                <div class="row-inline" style={{ 'flex-wrap': 'wrap', gap: '8px', 'align-items': 'flex-end' }}>
                  <div class="field" style={{ flex: '1 1 160px', margin: '0' }}>
                    <label>Sender Phone</label>
                    <input
                      type="tel"
                      value={simFrom()}
                      onInput={(e) => setSimFrom(e.currentTarget.value)}
                      placeholder="Try wrong number too"
                    />
                  </div>
                  <div class="field" style={{ flex: '1 1 180px', margin: '0' }}>
                    <label>Message Text</label>
                    <input
                      type="text"
                      value={simMsg()}
                      onInput={(e) => setSimMsg(e.currentTarget.value)}
                    />
                  </div>
                  <button type="button" class="btn" onClick={handleSimulateReply}>
                    Simulate Reply
                  </button>
                </div>
                <Show when={simResult()}>
                  {(res) => (
                    <div class={`banner ${res().ok ? 'ok' : 'error'}`} style={{ margin: '0' }}>
                      {res().text}
                    </div>
                  )}
                </Show>
              </div>
            </Show>
          </div>
        )}
      </Show>
    </section>
  );
}
