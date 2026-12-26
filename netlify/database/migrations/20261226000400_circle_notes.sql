-- Only fixed choices may travel between friends. Never store free text or pictures.
CREATE TABLE rl_notes (
 sender TEXT NOT NULL REFERENCES rl_people(code),
 recipient TEXT NOT NULL REFERENCES rl_people(code),
 day TEXT NOT NULL,
 kind TEXT NOT NULL CHECK (kind IN ('gift','card','guest','pose','together','words','ear')),
 item INTEGER CHECK(item BETWEEN 0 AND 11),
 PRIMARY KEY(sender,recipient,day,kind), CHECK(sender<>recipient)
);
CREATE INDEX rl_notes_inbox ON rl_notes(recipient,day);
CREATE INDEX rl_notes_age ON rl_notes(day);
