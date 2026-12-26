CREATE TABLE rl_sync (
  slot TEXT PRIMARY KEY,
  signer TEXT NOT NULL,
  version INTEGER NOT NULL,
  sealed TEXT,
  expires BIGINT NOT NULL,
  CHECK(version>0 AND length(slot)=64 AND length(signer)=130 AND length(sealed)<=800000)
);
CREATE INDEX rl_sync_expiry ON rl_sync(expires);
