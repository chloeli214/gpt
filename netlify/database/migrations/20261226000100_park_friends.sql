CREATE TABLE rl_people (
  code TEXT PRIMARY KEY,
  auth_hash TEXT UNIQUE NOT NULL,
  room TEXT, badges TEXT, streak INTEGER
);
CREATE TABLE rl_links (
  sender TEXT NOT NULL REFERENCES rl_people(code),
  recipient TEXT NOT NULL REFERENCES rl_people(code),
  state TEXT NOT NULL CHECK (state IN ('pending','friends','blocked')),
  PRIMARY KEY (sender,recipient), CHECK (sender <> recipient)
);
CREATE INDEX rl_incoming ON rl_links(recipient);
CREATE TABLE rl_mail (
  sender TEXT NOT NULL REFERENCES rl_people(code),
  recipient TEXT NOT NULL REFERENCES rl_people(code),
  day TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('challenge','sticker')),
  item INTEGER, answer INTEGER,
  PRIMARY KEY (sender,recipient,day,kind)
);
CREATE INDEX rl_inbox ON rl_mail(recipient,day);
