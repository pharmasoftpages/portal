import { createEffect, createSignal, onCleanup, Show } from 'solid-js';
import QRCode from 'qrcode';
import {
  buildTelegramShareUrl,
  buildTelegramVerifyUrl,
  buildWhatsAppShareUrl,
  buildWhatsAppVerifyUrl,
  checkRemoteVerificationStatus,
  DEFAULT_VERIFY_TTL_MS,
  generateVerifyCode,
  normalizeIndianMobile,
  normalizeTelegramBotUsername,
  startRemoteVerification,
  type VerificationRecord,
  type VerifyStatus,
} from './pharmacistVerify';

import { CONTACT_WHATSAPP } from './registry';
import { getAppCopy, type Lang } from './i18n';

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
const WA_WEBHOOK_URL = (env.VITE_WA_WEBHOOK_URL ?? '').trim();
const WA_BUSINESS_NUMBER = (env.VITE_WA_BUSINESS_NUMBER ?? '').trim() || CONTACT_WHATSAPP;
const TG_BOT_USERNAME = normalizeTelegramBotUsername(env.VITE_TG_BOT_USERNAME ?? '');

type VerifyChannel = 'whatsapp' | 'telegram';

export interface PharmacistVerifyState {
  code: string;
  phone?: string;
  status: VerifyStatus;
  verifiedAt?: number;
}

interface Props {
  lang?: Lang;
  pharmacyName: string;
  onStateChange?: (state: PharmacistVerifyState | null) => void;
  externalStatus?: PharmacistVerifyState | null;
}

export function PharmacistVerifyCard(props: Props) {
  const t = () => getAppCopy(props.lang ?? 'en').verify;
  const isLiveMode = () => Boolean(WA_WEBHOOK_URL);

  const [phone, setPhone] = createSignal('');
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  const [record, setRecord] = createSignal<VerificationRecord | null>(null);
  const [waVerifyUrl, setWaVerifyUrl] = createSignal('');
  const [waShareUrl, setWaShareUrl] = createSignal('');
  const [tgVerifyUrl, setTgVerifyUrl] = createSignal('');
  const [tgShareUrl, setTgShareUrl] = createSignal('');
  const [channel, setChannel] = createSignal<VerifyChannel>('whatsapp');
  const [qrDataUrl, setQrDataUrl] = createSignal('');
  const [status, setStatus] = createSignal<VerifyStatus>('pending');
  const [copied, setCopied] = createSignal(false);
  const [cooldown, setCooldown] = createSignal(0);

  const activeVerifyUrl = () => (channel() === 'telegram' && tgVerifyUrl() ? tgVerifyUrl() : waVerifyUrl());
  const activeShareUrl = () => (channel() === 'telegram' && tgShareUrl() ? tgShareUrl() : waShareUrl());

  let cooldownTimer: number | undefined;

  const stopCooldown = () => {
    if (cooldownTimer !== undefined) {
      window.clearInterval(cooldownTimer);
      cooldownTimer = undefined;
    }
  };

  const startCooldown = (seconds = 60) => {
    stopCooldown();
    setCooldown(seconds);
    cooldownTimer = window.setInterval(() => {
      const next = cooldown() - 1;
      if (next <= 0) {
        setCooldown(0);
        stopCooldown();
      } else {
        setCooldown(next);
      }
    }, 1000);
  };

  onCleanup(stopCooldown);

  // Sync result from one-shot verification check triggered externally
  createEffect(() => {
    const ext = props.externalStatus;
    const rec = record();
    if (!ext || !rec || ext.code !== rec.code) return;
    setStatus(ext.status);
    if (ext.status === 'verified' && rec.status !== 'verified') {
      stopCooldown();
      setCooldown(0);
      setRecord({ ...rec, status: 'verified', verifiedAt: ext.verifiedAt ?? Date.now() });
    }
  });

  createEffect(() => {
    const url = activeVerifyUrl();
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
      setError(t().invalidMobile);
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
        const fallbackTg = TG_BOT_USERNAME ? buildTelegramVerifyUrl(TG_BOT_USERNAME, res.code) : '';
        const nextTgUrl = res.tgVerifyUrl || fallbackTg;
        const nextTgShare = res.tgShareUrl || (nextTgUrl ? buildTelegramShareUrl(props.pharmacyName, nextTgUrl) : '');
        setTgVerifyUrl(nextTgUrl);
        setTgShareUrl(nextTgShare);
        if (!nextTgUrl) setChannel('whatsapp');
        setStatus('pending');
        startCooldown(60);
        props.onStateChange?.({ code: res.code, phone: normalized, status: 'pending' });
      } else {
        const code = generateVerifyCode();
        const verifyUrl = buildWhatsAppVerifyUrl(WA_BUSINESS_NUMBER, code);
        const shareUrl = buildWhatsAppShareUrl(normalized, props.pharmacyName, verifyUrl);
        const nextTgUrl = TG_BOT_USERNAME ? buildTelegramVerifyUrl(TG_BOT_USERNAME, code) : '';
        const nextTgShare = nextTgUrl ? buildTelegramShareUrl(props.pharmacyName, nextTgUrl) : '';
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
        setTgVerifyUrl(nextTgUrl);
        setTgShareUrl(nextTgShare);
        if (!nextTgUrl) setChannel('whatsapp');
        setStatus('pending');
        startCooldown(60);
        props.onStateChange?.({ code, phone: normalized, status: 'pending' });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t().startFailed);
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
      props.onStateChange?.({ code: rec.code, phone: rec.phone, status: next, verifiedAt: rec.verifiedAt });
      return;
    }
    try {
      const res = await checkRemoteVerificationStatus(WA_WEBHOOK_URL, rec.code);
      setStatus(res.status);
      props.onStateChange?.({ code: rec.code, phone: rec.phone, status: res.status, verifiedAt: res.verifiedAt });
      if (res.status === 'verified') {
        setRecord({ ...rec, status: 'verified', verifiedAt: res.verifiedAt ?? Date.now() });
      }
    } catch {
      setError(t().checkFailed);
    }
  };

  const handleCopy = async () => {
    const url = activeVerifyUrl();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <section class="card" style={{ 'margin-top': '16px' }}>
      <h3 class="section-title">{t().title}</h3>
      <p class="muted" style={{ margin: '0 0 12px' }}>
        {isLiveMode() ? t().subLive : t().subLocal}
      </p>

      <div class="row-inline" style={{ 'flex-wrap': 'wrap', gap: '8px', 'align-items': 'flex-end' }}>
        <div class="field" style={{ flex: '1 1 220px', margin: '0' }}>
          <label>{t().mobileLabel}</label>
          <input
            type="tel"
            placeholder="9876543210"
            value={phone()}
            onInput={(e) => setPhone(e.currentTarget.value)}
          />
        </div>
        <button
          type="button"
          class="btn primary"
          disabled={busy() || (cooldown() > 0 && status() !== 'verified')}
          onClick={() => void handleGenerate()}
        >
          {busy()
            ? t().generating
            : cooldown() > 0 && status() !== 'verified'
              ? t().wait(cooldown())
              : record()
                ? t().newCode
                : t().generateCode}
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
            <Show when={tgVerifyUrl()}>
              <div class="row-inline" style={{ 'flex-wrap': 'wrap', gap: '8px' }}>
                <button
                  type="button"
                  class={`btn ${channel() === 'whatsapp' ? 'primary' : ''}`}
                  onClick={() => setChannel('whatsapp')}
                >
                  {t().channelWhatsApp}
                </button>
                <button
                  type="button"
                  class={`btn ${channel() === 'telegram' ? 'primary' : ''}`}
                  onClick={() => setChannel('telegram')}
                >
                  {t().channelTelegram}
                </button>
              </div>
            </Show>

            <div
              class={`banner ${
                status() === 'verified' ? 'ok' : status() === 'expired' ? 'error' : 'warn'
              }`}
              style={{ margin: '0' }}
            >
              <strong>
                {status() === 'verified'
                  ? t().statusVerified
                  : status() === 'expired'
                    ? t().statusExpired
                    : channel() === 'telegram' && tgVerifyUrl()
                      ? t().statusPendingTg
                      : t().statusPending}
              </strong>{' '}
              — {t().codeLabel} <code>{rec().code}</code>
            </div>

            <div class="row-inline" style={{ 'flex-wrap': 'wrap', gap: '16px', 'align-items': 'flex-start' }}>
              <Show when={qrDataUrl()}>
                <img
                  src={qrDataUrl()}
                  alt={channel() === 'telegram' && tgVerifyUrl() ? t().tgQrAlt : t().qrAlt}
                  style={{ width: '160px', height: '160px', 'border-radius': '8px', background: '#fff', padding: '6px' }}
                />
              </Show>
              <div style={{ flex: '1 1 240px', display: 'grid', gap: '8px', 'min-width': '0' }}>
                <Show
                  when={channel() === 'telegram' && tgVerifyUrl()}
                  fallback={
                    <p class="muted" style={{ margin: '0' }}>
                      {t().instructionsBefore(rec().phone)}{' '}
                      <strong>{t().sendBold}</strong> {t().instructionsMid} <code>{rec().code}</code>.{' '}
                      {t().instructionsAfter} <strong>{t().checkStatusBold}</strong>{' '}
                      <strong>{t().savePublishBold}</strong>
                      {t().instructionsEnd}
                    </p>
                  }
                >
                  <p class="muted" style={{ margin: '0' }}>
                    {t().tgInstructionsBefore(rec().phone)}{' '}
                    <strong>{t().tgInstructionsMid}</strong> <code>{rec().code}</code>.{' '}
                    {t().instructionsAfter} <strong>{t().checkStatusBold}</strong>{' '}
                    <strong>{t().savePublishBold}</strong>
                    {t().instructionsEnd}
                  </p>
                </Show>
                <div class="row-inline" style={{ 'flex-wrap': 'wrap', gap: '8px' }}>
                  <a class="btn primary" href={activeShareUrl()} target="_blank" rel="noopener noreferrer">
                    {channel() === 'telegram' && tgVerifyUrl() ? t().shareTg : t().shareWa}
                  </a>
                  <a class="btn" href={activeVerifyUrl()} target="_blank" rel="noopener noreferrer">
                    {channel() === 'telegram' && tgVerifyUrl() ? t().openTg : t().openWa}
                  </a>
                  <button type="button" class="btn" onClick={() => void handleCopy()}>
                    {copied() ? t().copied : t().copyLink}
                  </button>
                  <Show when={isLiveMode() && status() === 'pending'}>
                    <button
                      type="button"
                      class="btn primary"
                      disabled={cooldown() > 0}
                      onClick={() => void handleCheckStatus()}
                    >
                      {cooldown() > 0 ? t().checkStatusWait(cooldown()) : t().checkStatus}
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
