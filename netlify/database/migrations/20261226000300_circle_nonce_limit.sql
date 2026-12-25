-- One short-lived serialization and overflow record per signing key.
CREATE TABLE rl_nonce_limits (
  owner TEXT PRIMARY KEY,
  blocked_through BIGINT NOT NULL,
  expires BIGINT NOT NULL
);
CREATE INDEX rl_limit_expiry ON rl_nonce_limits(expires);
