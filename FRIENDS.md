# RIIZING LAND · Park friends

RIIZING LAND publishes from riizing-production. Keep mallang-hk unchanged.
The verified baseline was chloeli214/gpt at 0e07e5f9e3b6a41e281b7799b3e26e4ec23af06b.
The release uses the original site address and on-device passes. The server stores
Friends data separately. The initial production release applied all three migrations
with enrollment disabled. Before activation, Netlify reported 11 successful hourly
circle_cleanup_committed runs with HTTP 204 over 11 hours. This verifies transaction
completion, without identifying users or indicating how many records expired.
Continue checking for missed runs. The local build verifies 1,850 base inputs.

## Local walkthrough

Use Node 22.13+ or Node 24 with built-in node:sqlite. From the project root run

```sh
node build.mjs --local
node --test tests/*.test.mjs
node server.mjs --local-friends
```

The local build needs the adjacent ../mallang-land/dist/client files verified
by release.json. The local server binds only to 127.0.0.1, uses an in-memory
SQLite database and disables the live voice and AI proxy. Use synthetic passes
in two separate browser profiles at http://127.0.0.1:4289/. For a persistent
synthetic database, set FRIENDS_LOCAL_FILE to a new private absolute SQLite
path outside the repository and public directory before starting the server.
Restarting the default in-memory server clears all friends data.

1. Open My Cottage → Park friends in both profiles. Create codes and exchange
   one code privately. Use Refresh to load incoming changes.
2. Send an invitation, decline it, resend and accept. Check that all three
   sharing settings start private.
3. Share a room, visit it from the second profile and leave one sticker.
   Stickers appear in Park friends. Refresh the first profile to see it.
4. Send a daily challenge, choose a meaning and check that only the recipient
   sees the answer. Challenges rotate weekly. Each direction permits one
   sticker and one challenge per Hong Kong calendar day.
5. Share a badge snapshot or streak independently. Update it manually after
   learning. Hide it and refresh the other profile. Hiding a room also
   prevents new stickers.
6. Under Manage friendship choose Remove or Block. Both clear the connection
   and mail. Unblocking does not restore friendship. Blocking is also available
   from a pending invitation.
7. Use Replace key to renew access and invalidate the previous key. Reload
   and check that the code stays the same. Leave and delete asks for
   confirmation and removes the Circle account without deleting the park pass.
   A new enrollment gets a new code with all three sharing options off.

For Safari on this Mac, open the loopback address in a new normal window and
a private window. Use different throwaway names and passwords. From the
setup screen select Park map, the profile picture in the upper right, then
Park friends. The preview binds only to this Mac. Never import personal
progress into the synthetic preview. Close the private window and remove
only the preview origin's local data after review if desired.

For the optional UI test use an existing Playwright and compatible Chromium.
Set PLAYWRIGHT_MODULE to its absolute module path if it is not resolvable,
and PLAYWRIGHT_BROWSERS_PATH to your installed browser folder if needed.
Run `node tests/circle-browser.cjs`. It starts its own isolated loopback server,
blocks nonlocal requests and discards its two browser profiles. ENGINE and
BROWSER_BINARY can select an existing compatible engine. No installer is run.

## Identity, recovery and privacy

Enrollment generates a P-256 signing key pair in the browser using WebCrypto.
The encrypted private key and pending transitions live on the pass record
in IndexedDB, outside game saves and exports. The server stores the public
key fingerprint. Pass names, passwords and private keys stay on the device.
The 16-digit hexadecimal friend code is only a lookup ID. Use HTTPS outside
loopback. Avoid logging headers and request bodies. A compromised unlocked
browser can operate the account.

Before the first join, the browser saves an encrypted pending enrollment.
A lost response retries the same key, even if no friend code was saved.
The server returns the original code without extending its lifetime.
If a pending enrollment expired, the server can confirm its retirement by
signature alone. An unknown key, a delayed join or a clock error cannot
authorize clearing an active enrollment.

The server enforces a 90-day lifetime. Renew before expiration. Rotation
requires signatures by both keys and retains the friend code. It revokes
the previous key. A pending transition is saved before transmission.
Reconnect finishes the same handoff, including after a lost response.
An old key that still works does not disprove a delayed rotation. Account
changes use versioned IndexedDB writes. Other tabs receive a change hint.
A stale confirmation cannot sign as a newly enrolled user even if the hint
is missed. Refresh and confirm again.

If reconnection fails, check automatic date and time and retry. Keep both
keys until recovery resolves. Paired authentication failures alone never
authorize discarding keys. The retirement check requires proof of both
keys for a pending rotation. It takes locks, rules out either key still
being active and requires the original key to have been retired. It can
retire expired rows before scheduled cleanup. Only then is Forget local
access offered. Confirming clears local access and allows fresh enrollment.
A clock error, missing server history or a server outage cannot establish
retirement. Keep the database across restarts when testing recovery.
There is no cross-device restoration from a learning backup.

Leave and delete revokes access and deletes the account, shared snapshots,
relationships, blocks, requests and both directions of mail transactionally.
A lost deletion response can be retried. The browser clears its encrypted
Circle credentials on confirmation. Learning data stays intact. The server
retains revoked key digests and a deletion flag to prevent re-enrollment
under retired keys and acknowledge a lost deletion response. Replay records
expire separately. Copies already viewed by another person cannot be recalled.
Deleting browser data alone does not delete the server account.

All sharing is off by default. Manual snapshots go to all current and future
accepted friends until hidden. Only allowlisted badge IDs, streak count,
wallpaper and furniture IDs with positions can be shared. No diary, photos,
residents, text, dyes or rotations are included. Local progress is self-reported.
Blocking applies to that Circle identity. Refresh to see changes. Responses
are private and uncached. The service worker ignores POST requests.

## Request handling and retention

- Signatures bind the public key, origin, method, path, timestamp, random
  128-bit nonce and exact body. The server accepts up to 60 seconds of
  clock skew. Signed requests that pass initial format and freshness checks
  reserve a nonce before authorization. A savepoint preserves the reservation
  on policy denials, including missing peers and revision conflicts. A
  transaction failure can roll everything back.
- At most 256 nonce rows per signing key and one short-lived limit row.
  Overflow sets a timestamp cutoff covering even the furthest acceptable
  future stamp. It rejects further packets through that cutoff without
  storing each one. Wait for a fresh timestamp and retry. The cutoff
  remains until covered packets have aged out. Cleanup removes idle rows.
- Normal mutations bind an actor revision and operation ID. Actions on an
  existing relationship also bind its current instance. A transport retry
  signs the same operation with a new nonce. A matching most recent operation
  returns a fresh authorized list without applying it again. Stale or
  conflicting requests require a refresh. Deletion and key transitions
  use the separate reconciliation described above.
- At most 20 combined pending requests, 20 invitations sent per Hong Kong
  day, 40 accepted friends and 80 mail items sent plus received per day
  per account. Per-pair daily limits also apply. Removal clears content
  but preserves daily limits until midnight. Invitations expire in seven
  days. Challenges and answers expire at midnight. Stickers cover seven
  calendar days. The configured hourly sweep, when enabled, expires idle mail, pending requests,
  replay records and up to 25 expired accounts per run. Access checks enforce
  expiry even if cleanup lags. Local SQLite does not run a background timer.
- PostgreSQL takes row locks for the actor and peer in code order. Nonce
  admission serializes per fingerprint. Lock timeout is 1.5 seconds, statement
  timeout 3.5 seconds and idle transaction timeout 5 seconds. The adapter
  checks an 8.5-second deadline between service queries. Transient failures
  surface as unavailable. No global advisory lock is required.

## Release gates and dependency plan

The release remains on hold pending separate hosting review. The candidate
matches the tested manifest for all 37 source, configuration and test files.
The local database validation used synthetic data only.

1. Compare the target with the latest reviewed production revision.
   Isolate this site from other sites following mallang-hk. Runtime switches
   do not prevent automatic migration detection. Keep the branch untouched.
2. Use the included package-lock.json with Node 22.22.0 and npm 10.9.4.
   The isolated build verified the registry tarball URLs and SHA-512
   integrity metadata for pg 8.16.3 and 13 dependencies, then repeated
   `npm ci --offline --ignore-scripts --no-audit --no-fund` from the
   temporary verified cache. A fresh environment needs approved access to
   those exact dependencies. Do not regenerate the lock during a release.
3. The clean Node 22 build and 34 tests passed. Three consecutive final
   runs of `node tests/postgres.mjs` passed on disposable PostgreSQL 17.12
   clusters. They exercised all three migrations, legacy data isolation,
   real two-session lock contention, nonce and invitation limits, key
   rotation and retirement, rollback and persistence after restart.
   The local Unix socket tests do not establish hosted TLS or scheduling.
   The PostgreSQL harness needs local initdb and pg_ctl plus the locked pg
   driver. No database URL or production data is needed.
4. Review the timestamped files in netlify/database/migrations in order.
   The first creates the original schema, the second adds access control
   and the third adds bounded nonce admission. Old v1 bearer rows remain
   quarantined with no signing-key lifetime. They cannot be claimed using
   an old bearer. If any such records exist, establish an approved recovery
   or disposal policy before release. No automatic data transfer is attempted.
   Have Netlify apply reviewed migrations through its normal release process.
5. With a pinned Netlify bundler, build both circle and circle-cleanup
   functions in isolation. netlify.toml marks pg external for each.
   Inspect the packaged artifacts and import them in a clean Node 22
   directory without the source node_modules. Confirm pg and its transitive
   dependencies resolve, disabled access fails closed, the rate limit is
   accepted and the hourly schedule is registered. Source import alone
   does not verify bundling.
6. Verify the published production handler context and the site ID pin
   described below. Check both entry points with the API off first.
   Set `RIIZING_FRIENDS_CLEANUP=enabled` independently and verify the
   scheduled transaction commits against approved test data. Only enable
   `RIIZING_FRIENDS=enabled` for normal use after verifying retention,
   preview isolation and shutdown. Neither switch bypasses the shared gate.
   Keep shared branches untouched. Repeat these checks when moving hosts or changing the database.

## Production isolation

The API and hourly cleanup share the gate in social/runtime.mjs. Both
require the handler's trusted Netlify context. The deploy must have
`context.deploy.context === 'production'` and
`context.deploy.published === true`. Missing or malformed signals,
unpublished production builds, branch deployments, previews and local dev
fail closed. The handler ignores build environment labels and caller-supplied deploy headers.
The API also requires the exact request URL and matching browser Origin.

Both functions require all of the following before opening a database pool.

- The site name is `riizing-land`. Both context.site.url and the runtime
  variable URL must equal https://riizing-land.netlify.app.
- The site ID in context.site.id and the read-only SITE_ID variable must
  both equal the independently pinned RIIZING_FRIENDS_SITE_ID. Set this to
  the verified production project ID only on the intended site.
- The managed NETLIFY_DB_URL must be present. Validate TLS and certificate
  verification with the approved provider configuration before release.
  The isolated socket harness does not exercise TLS.

Use production-context values only and restrict scope to Functions where
supported. No values were configured by this change. Enable each switch
with the exact string `enabled`. Missing switches default to off.

| RIIZING_FRIENDS | RIIZING_FRIENDS_CLEANUP | Behavior on verified published site |
| --- | --- | --- |
| enabled | enabled | API and scheduled sweep permitted |
| off | enabled | API returns 503. Scheduled sweep still permitted. |
| off | off | Both disabled. Retention needs another approved process. |
| enabled | off | API only. No scheduled sweep. Avoid for normal use. |

## Shutdown and retention

**Temporary pause.** Turn off `RIIZING_FRIENDS` and leave
`RIIZING_FRIENDS_CLEANUP=enabled`. Keep the published production job, site
pin and database access in place. Apply configuration changes through an
approved release. Check that the API returns 503 and verify a cleanup commit
independently. The schedule in `circle-cleanup.mjs` requests minute 55 of
each UTC hour. A failed gate silently skips cleanup, including manual preview
runs. A successful invocation alone cannot prove that rows were removed.
Database failures propagate to the scheduler. While paused, users cannot
renew or self-delete. Provide a monitored contact for erasure requests.

**Permanent shutdown.** Stop new access, inventory remaining records and
assign an operator to handle erasure requests. Normal expiry can take the
rest of a 90-day key lifetime plus queue time. Before disconnecting the site
or database, verify the queue has drained or arrange approved disposal with
an independent retention owner. Include active accounts, quarantined legacy
rows, retired fingerprints, database copies and backups. None of those are
fully covered by draining the expired-account queue. If both switches are
off, the scheduled function performs no retention work.

### Capacity and monitoring plan

These are proposed operating checks. No hosted schedule, alerts or deletion
deadline have been verified. Assign a release owner and an escalation contact
before accepting real data. Agree on a maximum overdue age for deletion.

- Each committed sweep selects at most 25 expired identities, ordered by
  friend code. The cap excludes mail, requests and replay records, which
  share the transaction. Timeouts or rollbacks can leave the entire batch
  pending. Expired credentials lose access independently of physical deletion.
- At one successful full sweep each hour the ceiling is 600 identities per
  day. With no new expirations, 101 overdue identities need at least five
  commits. At 20 new expirations per hour a backlog of 100 takes about
  20 full sweeps to drain. At 25 or more per hour there is no spare capacity.
  Code order permits starvation even when the total is shrinking.
- Sample before and after each scheduled window, for example at :50 and :05
  UTC. Use an approved read-only monitor. Bind `$1` to current UTC epoch
  milliseconds. Keep only aggregate results and timing, never codes, keys,
  snapshots or message bodies.

```sql
SELECT COUNT(CASE WHEN valid_until <= $1 THEN 1 END) AS overdue,
       MIN(CASE WHEN valid_until <= $1 THEN valid_until END) AS oldest_due_ms,
       COUNT(CASE WHEN valid_until IS NULL THEN 1 END) AS legacy
FROM rl_people
```

- Subtract the oldest due timestamp from sample time to measure age.
  A null minimum means no overdue identities. Track run duration, failed
  or skipped windows and committed row counts if available. The current
  handler logs circle_cleanup_committed after a successful transaction. Check this
  evidence before release. Count changes alone include new expirations and
  user deletions. Check expired mail, pending invitations and replay rows
  separately against their respective cutoffs.
- Suggested initial warnings are more than 25 overdue after a sweep, oldest
  age over two hours, or any missing or failed run. Escalate immediately if
  two windows show no progress, age approaches the agreed limit, or the
  forecast drain time exceeds it. Use earlier thresholds for tighter targets.
  Review the daily trend and track legacy and backup disposal separately.
- Check the published-site gate, cleanup switch, scheduler, lock waits and
  timeouts. Keep cleanup on during an API pause. If capacity is inadequate,
  request an approved catch-up run or test a higher cadence, oldest-first
  ordering and bounded batches under realistic load in isolation. Recheck
  the oldest age and counts after recovery. Document the incident and
  verify deletion before closing outstanding erasure requests.

## Database copies and shared publishing

Netlify Database can copy production data into a new Deploy Preview branch.
These functions check access when invoked. They cannot prevent infrastructure
from creating a copy, running migrations, or other code reading that copy.
Production deletion does not ensure deletion from earlier copies. Before
enabling real user data, isolate the production release from other sites
that track mallang-hk. Confirm preview and agent-run policy, including any
existing copies. Prevent unapproved preview creation or use a separate
synthetic-only testing project with no path to production data. Require
operator approval for data copying, access and retention on each branch.
A runtime feature flag alone cannot enforce that isolation.

Official references include Netlify's [Functions API](https://docs.netlify.com/build/functions/api/),
[Functions environment variables](https://docs.netlify.com/build/functions/environment-variables/),
[Scheduled Functions](https://docs.netlify.com/build/functions/scheduled-functions/),
[database branching](https://docs.netlify.com/build/data-and-storage/netlify-database/)
and [database drivers](https://docs.netlify.com/build/data-and-storage/netlify-database/tooling/).

## Pocket phone and social activities

The fourth migration adds rl_notes. Every row holds only two codes, a Hong Kong
calendar date, an allowed kind and a small choice number. The existing signed
authorization, block, friendship instance, revision and daily 80-message limit
also cover notes. Guestbook entries require a shared cottage. Duels are
asynchronous and reveal choices to the other player only after both answer.
Check-ins are voluntary and do not certify skill or award coins. Weekly bond
counts distinct interaction days. Together counts consecutive mutual check-ins
in the seven-day window. Removing or blocking clears the choices immediately.
The daily send-limit markers expire at midnight. Notes use the same rolling
seven-day retention and account deletion as stickers. Include rl_notes in
retention monitoring. Keep this cleanup-capable backend when rolling back a UI.

Phone settings, rooms, birthdays, photos and practice replies stay on the
device. Bestie photos use selected game art, with no profile data on the PNG.
The app does not publish a photo to a friend. Both players explicitly choose
a character before a shared composition becomes available.

### Encrypted files

Choose My phone → Backup. Leave the file picker empty, enter the same long
unique phrase twice and prepare the encrypted copy. On iPhone use Share →
Save to Files → iCloud Drive, or download and move the file to a cloud folder.
Confirm it exists there. Keep the phrase separately. Forgotten phrases cannot
be recovered. Never send your file or phrase to other players.

To restore, create or open a local pass, choose the file and enter its phrase.
Check the displayed profile, count and balance before approving replacement.
This replaces the local learning record and keeps an undo snapshot. There is
no record merging or transfer of Friends credentials. Export unsynced edits
first. The app does not store files on the park server. Cloud replication
depends on the user’s drive provider. On supported desktop browsers, select
a synced directory for optional new encrypted copies every ten minutes after
changes while this page remains open. Older files remain until manually removed.
A local success message does not confirm that the provider completed upload.

The new screens ship inside the existing core and main script paths. Rebuild
with node build.mjs --local before running tests/phone.cjs, tests/phone-offline.cjs
or tests/circle-browser.cjs with Playwright. These tests use isolated profiles
and synthetic data. The folder test uses an in-memory picker.
