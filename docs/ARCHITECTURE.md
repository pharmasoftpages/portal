# UPFSDA Pharmacy Portal — Architecture

Single source of truth for how data, verification, signups, public reads, and deployments work.
Optimize for: **unlimited free public reads**, **zero long-term D1 storage**, **zero empty deploys**, and **zero bot damage to the 100k/day Worker quota**.

---

## 1. High-Level Flow

```mermaid
flowchart LR
  Customer["Customer browser"] -->|"1. Unlimited static CDN"| Pages["Cloudflare Pages: r/*.json + h/*.json"]
  Customer -->|"2. Miss only (<1h old shops)"| TempSheet["Temp GAS Sheet (gviz)"]
  Customer -->|"3. Live stock, prices, template"| OwnerSheet["Owner's Google Sheet (gviz)"]

  Owner["Pharmacy owner"] -->|"WA / TG OTP + Register / Delist"| Worker["Cloudflare Worker"]
  Worker -->|"Read static shards (dedup)"| Pages
  Worker -->|"1h buffer only (HMAC digests)"| D1["D1: pending_changes + OTPs"]
  Worker -->|"Best-effort append / batch clear"| TempSheet

  Cron["Worker Cron (0 * * * *)"] -->|"COUNT(*) > 0 only"| Actions["GitHub Actions: sync-registry.yml"]
  Actions -->|"GET /api/registry/pending"| Worker
  Actions -->|"Commit + push registry-data/ & Direct Upload"| Pages
  Actions -->|"POST /api/registry/ack (after push + deploy succeed)"| Worker
```

---

## 2. Where Each Kind of Data Lives

| Data | Store | Lifetime | Public? |
|---|---|---|---|
| **App UI (SolidJS HTML/JS/CSS + 24 templates)** | GitHub → Cloudflare Pages (`pharmasoft.pages.dev`) | Permanent (rebuilds only on `git push` to `main`) | Yes |
| **Directory phonebook (`r/<2-char>.json`)** | `registry-data/r/` → Cloudflare Pages Direct Upload | Permanent (max **1,369 files**) | Yes (`username → { s: sheetId, st?: status }`) |
| **Dedup digest shards (`h/<2-hex>.json`)** | `registry-data/h/` → Cloudflare Pages Direct Upload | Permanent (max **256 files**) | Yes — **keyed HMAC-SHA256** only (uncrackable without `HMAC_SECRET`; never raw email/phone) |
| **Pending changes (`pending_changes`)** | Cloudflare D1 | **Temporary** (deleted by `POST /api/registry/ack` **only after** Git push + Pages deploy succeed) | No |
| **Hour-1 live lookup (`TempIndex` tab)** | Temp Google Sheet (Apps Script) | **Temporary** (batch-cleared on `ack` for `changeId <= lastId`) | Yes (`username, sheetId, status, createdAt, changeId`) |
| **Phone verification (`verified_codes`, `telegram_pending`)** | Cloudflare D1 | **Temporary** (auto-expired; cleaned on WA/TG webhooks & hourly cron) | No |
| **Dispute reports (`disputes`)** | Cloudflare D1 | Until reviewed by admin | No |
| **Pharmacy profile, stock, prices, `template_id`** | **Owner's own Google Sheet** | Owner-controlled (instant live `gviz` reads, zero deploy) | Yes (except owner-controlled edits) |
| **Owner email (`ownerEmail`)** | **Never stored in `r/*.json`, `h/*.json`, or `pending_changes`** | Used transiently in memory during request/dispute only | **Never** |

---

## 3. Core Invariants

1. **Public `/<slug>` visits NEVER call the Worker or D1.**
   - Step 1: Fetch static `r/<2-char-prefix>.json` (unlimited Cloudflare Pages reads).
   - Step 2 (only on miss): Fetch `TempIndex` tab of `VITE_TEMP_REGISTRY_SHEET_ID` via Google `gviz` (no published daily hard cap; temporary `429` only on heavy bursts).
   - Step 3: Fetch `Pharmacy_Info` (including `template_id`) and `Stock` directly from the owner's own Google Sheet via `gviz`.
   - Result: bots hitting fake `/random-slug` URLs consume **0 Worker requests** and **0 D1 reads/writes**.

2. **All dedup digests are domain-separated keyed HMAC-SHA256.**
   - Computed **only inside the Worker** using `env.HMAC_SECRET`:
     - `owner`: `HMAC-SHA256(HMAC_SECRET, "owner:" + googleSub)`
     - `license`: `HMAC-SHA256(HMAC_SECRET, "license:" + clientHashOrNorm)`
     - `pharmacist`: `HMAC-SHA256(HMAC_SECRET, "pharmacist:" + clientHashOrNorm)`
     - `phone`: `HMAC-SHA256(HMAC_SECRET, "phone:" + normalizedOrClientHash)`
   - Stored in `h/<first-2-hex>.json` as `{ "<hmacHex>": { "u": "<username>", "k": "o"|"l"|"p"|"m" } }`.
   - Even though `h/*.json` is publicly hosted, reversing phone numbers or IDs offline is infeasible without `HMAC_SECRET`.

3. **Conditional hourly sync — NO empty pushes, ACK-before-wipe.**
   - Worker `scheduled` cron (`0 * * * *`):
     1. Cleans expired rows from `verified_codes` and `telegram_pending`.
     2. Checks `SELECT COUNT(*) FROM pending_changes`.
     3. If `0` → **stops** (zero GitHub Actions run, zero commit, zero deploy).
     4. If `>= 1` → dispatches `.github/workflows/sync-registry.yml`.
   - `sync-registry.yml` (`workflow_dispatch` only):
     1. Fetches `GET /api/registry/pending` (authenticated via `X-Export-Token`).
     2. Merges `add`/`delist` events in `id ASC` order into `registry-data/r/*.json` and `registry-data/h/*.json`.
     3. Commits & pushes **only** `registry-data/` when files actually changed (never force-pushes).
     4. Runs `wrangler pages deploy` (Direct Upload — skips `npm ci`, `npm test`, `vite build`, and does **not** count toward the 500/month Git build cap).
     5. **Only after** push **and** deploy exit `0`: calls `POST /api/registry/ack` with `{ lastId }`.
   - Worker `/api/registry/ack`:
     1. Deletes `WHERE id <= lastId` from D1 `pending_changes` (single SQL call; rows added mid-deploy have `id > lastId` and stay untouched).
     2. Sends `temp_clear` with `{ maxChangeId: lastId }` to the Temp GAS Sheet (single batch clear).
   - If push or deploy fails → `ack` never runs → nothing is wiped → retries automatically next hour.

4. **Phone verification is manual check-on-demand (no polling loop).**
   - `/api/verify/status` is called **only** when the user clicks "Check Status" or clicks "Register" — ~1–3 checks per signup.
   - The only timer loop in the frontend is `startPublishPoll`, which checks static `r/*.json` (0 Worker/D1 hits).

5. **Free-tier daily capacity:**
   - Public static reads (`dist/`, `r/*.json`, `h/*.json`): **Unlimited**.
   - Missed `/<slug>` lookups (Temp GAS Sheet) & owner stock/template reads: **No published daily hard cap** (temporary per-minute `429` only).
   - Complete registrations/day: **~10,000 – 16,000/day** (bound by D1 100k writes/day and Worker 100k req/day; bots excluded).
   - Static files per deploy: `<= 1,625` (`1,369` `r/` + `256` `h/`), vs 20,000 Cloudflare Pages limit.
   - D1 DB size: **<1 MB** steady state (vs 500 MB free cap).

---

## 4. Key Files & Responsibilities

| File | Role |
|---|---|
| `worker/schema.sql` | D1 schema: `verified_codes`, `telegram_pending`, `pending_changes` (1h buffer), `disputes` |
| `worker/wrangler.jsonc` | Worker config + `0 * * * *` cron trigger |
| `worker/whatsapp-webhook.ts` | WA/TG webhooks, HMAC dedup, `/api/registry/{me,register,delist,dispute,pending,ack}`, `scheduled` conditional cron |
| `scripts/sync-registry.ts` | Merges `pending_changes` into `registry-data/{r,h}/*.json` and writes `lastId` for ACK |
| `.github/workflows/sync-registry.yml` | Conditional data-only sync (no app rebuild, ACK only after push + deploy succeed) |
| `.github/workflows/deploy.yml` | App UI build & deploy on `push` to `main` (bundles `registry-data/{r,h}` into `dist/` if present) |
| `registry/Code.gs` | `TempIndex` handlers (`temp_append`, `temp_clear`) + hardened fallback registry actions (lock wraps Sheet R/W only) |
| `src/registry.ts` | Static `r/*.json` → Temp GAS Sheet fallback (`lookupRegistryByUsername`), shard/HMAC helpers, Worker mutation calls |
| `src/utils.ts` | Parses `Pharmacy_Info` (including live `template_id`) and `Stock` from owner `gviz` |
| `src/PolicyPage.tsx` | Privacy Policy disclosing keyed one-way verification digests in public index shards (never raw emails/phones) |

---

## 5. Required Secrets & Variables

- **Worker (`wrangler secret` / `vars`):**
  - `HMAC_SECRET` (required — keys both OTP codes and dedup digests)
  - `EXPORT_TOKEN` (protects `/api/registry/pending` and `/api/registry/ack`)
  - `REGISTRY_CDN_URL` (e.g. `https://pharmasoft-registry.pages.dev` or `https://pharmasoft.pages.dev`)
  - `GITHUB_TOKEN`, `GITHUB_REPO`, `GITHUB_SYNC_WORKFLOW` (default `sync-registry.yml`)
  - `TEMP_SHEET_WEBHOOK_URL`, `TEMP_SHEET_SECRET` (optional — enables hour-1 `TempIndex` append/clear)
- **GitHub Actions (repo vars/secrets):**
  - `VITE_WA_WEBHOOK_URL` (Worker URL)
  - `VITE_TEMP_REGISTRY_SHEET_ID` (Google Sheet ID containing `TempIndex` tab)
  - `EXPORT_TOKEN` (secret — must match Worker)
  - `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` (secrets)
  - `REGISTRY_PAGES_PROJECT` (required var — e.g. `pharmasoft-registry`; `sync-registry.yml` fails before ACK if unset so pending rows are never wiped before live upload)
- **Apps Script Properties (on Temp Sheet project):**
  - `TEMP_SHEET_SECRET` (must match Worker)
