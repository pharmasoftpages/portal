-- Ephemeral Cloudflare D1 schema (zero long-term directory storage).
-- Long-term directory (`r/*.json`) and keyed HMAC dedup digests (`h/*.json`)
-- live on GitHub / Cloudflare Pages via conditional hourly sync.

CREATE TABLE IF NOT EXISTS verified_codes (
  code TEXT PRIMARY KEY,
  verified_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  message_id TEXT,
  phone_hash TEXT
);

CREATE INDEX IF NOT EXISTS idx_verified_codes_expires ON verified_codes(expires_at);

CREATE TABLE IF NOT EXISTS telegram_pending (
  chat_id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_telegram_pending_expires ON telegram_pending(expires_at);

-- Temporary append-only event buffer for changes since the last ACKed Git + Pages sync.
-- Rows are deleted ONLY after POST /api/registry/ack confirms push + deploy succeeded.
-- Never stores raw owner email, raw phone, or unkeyed hashes.
CREATE TABLE IF NOT EXISTS pending_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL CHECK (action IN ('add', 'delist')),
  username TEXT NOT NULL,
  sheet_id TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  owner_hmac TEXT NOT NULL DEFAULT '',
  license_hmac TEXT NOT NULL DEFAULT '',
  pharmacist_hmac TEXT NOT NULL DEFAULT '',
  phone_hmac TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pending_changes_username ON pending_changes(username);
CREATE INDEX IF NOT EXISTS idx_pending_changes_sheet_id ON pending_changes(sheet_id);

-- Dispute reports awaiting admin review.
CREATE TABLE IF NOT EXISTS disputes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  type TEXT NOT NULL,
  reason TEXT NOT NULL,
  username TEXT NOT NULL DEFAULT '',
  sheet_id TEXT NOT NULL DEFAULT '',
  license_hmac TEXT NOT NULL DEFAULT '',
  reporter_contact TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_disputes_created ON disputes(created_at);
