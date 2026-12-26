# Mallang Land for Hong Kong

Build with Node.js 22 using `node build.mjs` and run `node server.mjs`. The release manifest pins the public client assets. An updated park release requires a new manifest and matching index. The web service serves the full client locally, including audio ranges for Safari. Set RENDER_EXTERNAL_HOSTNAME and PORT in production. Only learner requests reach the shared AI and audio backend. Owner controls stay on the original site. These instructions describe the original web server. The separate RIIZING LAND friends functions store social data in PostgreSQL. See [FRIENDS.md](FRIENDS.md#production-isolation) for the release hold, independent API and cleanup switches, and shutdown procedure.

## Study sync

In Settings → Study sync, start once on the pass with progress. Copy the
private code and pair on each other device after opening a local pass.
The code gives full access. Never send it to friends or post it in chat.
If exposed, delete the online copy and start again with a new code.
Disconnecting just one browser preserves the other copies. Deleting online
does not remove progress already downloaded on any device.

Sync is off until the learner opts in. While the site is open it checks
after local saves, roughly once a minute, on login, foreground and reconnect.
Wait for Synced before switching devices. Don't expect background activity
when iOS suspends the browser. Use a consistent browser or installed app.
The local password and pairing code are separate. The code and signing
key are encrypted with the local pass key and excluded from portable exports.
Keep an encrypted file backup as a recovery option.

Only the study subset in updates/sync.js is encrypted and transferred.
Sessions in progress, diary text, chat transcripts, custom notes, photos,
coins, purchases, Friends and cottage state stay local. Completion IDs
are unioned. For overlapping day counters and identical attempts the
larger value wins. Mutable course reviews use the previous common snapshot.
Simultaneous edits to a single card can require another review. No monetary
balance is calculated from synced XP. Active lesson screens update on navigation.

The production-only study-sync function requires the existing site pin,
managed database and RIIZING_SYNC=enabled. The hourly cleanup job also
uses this flag. Keep cleanup enabled or arrange retention separately.
The new migration only creates rl_sync and its expiry index. Stored blobs
are AES-GCM encrypted in the browser, with version and lookup as associated
data. A separate P-256 key signs versioned writes. The server sees a random
lookup digest, ciphertext size, public verification key, version and expiry.
Requests are rate limited. Maximum 1,000 slots, 800,000 encoded characters
per slot. Expiry is 180 days from upload or refresh. Active clients refresh
after 30 days. Deletion clears the blob immediately. A short tombstone
outlives the signed request window. Keep deploy previews isolated.
Run node --test tests/*.test.mjs and node tests/sync-browser.cjs with the
same Playwright setup as the other local browser tests.
