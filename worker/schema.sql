CREATE TABLE IF NOT EXISTS verified_codes (
  code TEXT PRIMARY KEY,
  verified_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  message_id TEXT,
  phone_hash TEXT
);

CREATE INDEX IF NOT EXISTS idx_verified_codes_expires ON verified_codes(expires_at);

CREATE TABLE IF NOT EXISTS listings (
  username TEXT PRIMARY KEY,
  sheet_id TEXT NOT NULL UNIQUE,
  owner_hash TEXT NOT NULL,
  owner_email TEXT NOT NULL DEFAULT '',
  license_hash TEXT NOT NULL DEFAULT '',
  pharmacist_reg_hash TEXT NOT NULL DEFAULT '',
  phone_hash TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  verification_state TEXT NOT NULL DEFAULT 'unverified',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_listings_active_owner
  ON listings(owner_hash)
  WHERE status != 'delisted' AND owner_hash != '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_listings_active_license
  ON listings(license_hash)
  WHERE status != 'delisted' AND license_hash != '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_listings_active_pharmacist
  ON listings(pharmacist_reg_hash)
  WHERE status != 'delisted' AND pharmacist_reg_hash != '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_listings_active_phone
  ON listings(phone_hash)
  WHERE status != 'delisted' AND phone_hash != '';

CREATE TABLE IF NOT EXISTS disputes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  type TEXT NOT NULL,
  reason TEXT NOT NULL,
  username TEXT NOT NULL DEFAULT '',
  sheet_id TEXT NOT NULL DEFAULT '',
  license_hash TEXT NOT NULL DEFAULT '',
  reporter_contact TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_disputes_created ON disputes(created_at);
