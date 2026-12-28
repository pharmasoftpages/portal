import { createSignal, Show } from 'solid-js';

interface Props {
  username: string;
  busy: boolean;
  error?: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export function DelistPage(props: Props) {
  const [confirmed, setConfirmed] = createSignal(false);

  return (
    <main class="spa-page">
      <div class="spa-page-inner">
        <button type="button" class="btn spa-back-btn" onClick={props.onCancel}>
          &larr; Back to dashboard
        </button>

        <section class="card spa-card">
          <header class="spa-card-header">
            <h1 class="spa-title">Delist “{props.username}”?</h1>
            <p class="muted" style={{ margin: '6px 0 0' }}>
              This removes your public listing and deletes your backing Google Sheet.
            </p>
          </header>

          <ul class="spa-warning-list">
            <li>Your public link will stop working within 1–2 minutes.</li>
            <li>Your listing status in the directory will be marked as <strong>delisted</strong>.</li>
            <li>Your Google Sheet will be permanently deleted from your Google Drive.</li>
          </ul>

          <label class="spa-checkbox">
            <input
              type="checkbox"
              checked={confirmed()}
              onChange={(e) => setConfirmed(e.currentTarget.checked)}
            />
            <span>I understand my Google Sheet will be permanently deleted.</span>
          </label>

          <Show when={props.error}>
            <div class="banner error" style={{ margin: '0' }}>{props.error}</div>
          </Show>

          <div class="spa-actions">
            <button
              type="button"
              class="btn danger"
              disabled={!confirmed() || props.busy}
              onClick={() => void props.onConfirm()}
            >
              {props.busy ? 'Delisting…' : 'Permanently Delist'}
            </button>
            <button type="button" class="btn" disabled={props.busy} onClick={props.onCancel}>
              Cancel
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
