CREATE TABLE IF NOT EXISTS verified_codes (
  code TEXT PRIMARY KEY,
  verified_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  message_id TEXT
);

CREATE INDEX IF NOT EXISTS idx_verified_codes_expires ON verified_codes(expires_at);
