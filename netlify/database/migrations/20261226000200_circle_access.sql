-- Existing v1 bearer identities are quarantined. No implicit bearer upgrade.
ALTER TABLE rl_people ADD COLUMN valid_until BIGINT;
ALTER TABLE rl_people ADD COLUMN revision INTEGER NOT NULL DEFAULT 0;
ALTER TABLE rl_people ADD COLUMN last_op TEXT;
ALTER TABLE rl_people ADD COLUMN last_digest TEXT;
ALTER TABLE rl_people ADD COLUMN quota_day TEXT;
ALTER TABLE rl_people ADD COLUMN invites INTEGER NOT NULL DEFAULT 0;
ALTER TABLE rl_links ADD COLUMN instance TEXT;
ALTER TABLE rl_links ADD COLUMN pending_until BIGINT;
CREATE INDEX rl_expiry ON rl_people(valid_until);
CREATE INDEX rl_pending ON rl_links(pending_until);
CREATE INDEX rl_mail_expiry ON rl_mail(day);
CREATE TABLE rl_nonces (
  owner TEXT NOT NULL, -- transient key fingerprint, includes pre-enrollment denials
  nonce TEXT NOT NULL,
  expires BIGINT NOT NULL,
  PRIMARY KEY(owner,nonce)
);
CREATE INDEX rl_nonce_expiry ON rl_nonces(expires);
-- Only a digest. Prevents retired keys from enrolling again.
CREATE TABLE rl_retired (digest TEXT PRIMARY KEY, erased INTEGER NOT NULL);
