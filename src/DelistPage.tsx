import { createSignal, Show } from 'solid-js';
import { getAppCopy, localizeServerMessage, type Lang } from './i18n';

interface Props {
  lang?: Lang;
  username: string;
  busy: boolean;
  error?: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export function DelistPage(props: Props) {
  const t = () => getAppCopy(props.lang ?? 'en').delist;
  const [confirmed, setConfirmed] = createSignal(false);

  return (
    <main class="spa-page">
      <div class="spa-page-inner">
        <button type="button" class="btn spa-back-btn" onClick={props.onCancel}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
          </svg>
          <span>{t().back}</span>
        </button>

        <section class="card spa-card">
          <header class="spa-card-header">
            <h1 class="spa-title">{t().title(props.username)}</h1>
            <p class="muted" style={{ margin: '6px 0 0' }}>
              {t().sub}
            </p>
          </header>

          <ul class="spa-warning-list">
            <li>{t().warn1}</li>
            <li>{t().warn2Prefix} <strong>{t().warn2Bold}</strong>.</li>
            <li>{t().warn3}</li>
          </ul>

          <label class="spa-checkbox">
            <input
              type="checkbox"
              checked={confirmed()}
              onChange={(e) => setConfirmed(e.currentTarget.checked)}
            />
            <span>{t().confirmLabel}</span>
          </label>

          <Show when={props.error}>
            <div class="banner error" style={{ margin: '0' }}>{localizeServerMessage(props.error!, props.lang ?? 'en')}</div>
          </Show>

          <div class="spa-actions">
            <button
              type="button"
              class="btn danger"
              disabled={!confirmed() || props.busy}
              onClick={() => void props.onConfirm()}
            >
              {props.busy ? t().delisting : t().confirmBtn}
            </button>
            <button type="button" class="btn" disabled={props.busy} onClick={props.onCancel}>
              {t().cancel}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
