# RIIZING LAND · Free edition

This branch is a static fallback for the original website. It is independent of Netlify. Never deploy it over the original website.

- Run `node free.mjs` with Node 22 or later, then serve only `public/`. The build checks the original asset manifest and the SHA-256 of existing voice files. Its recording source only serves saved files. No speech generation, API keys, dependencies, databases or scheduled jobs are needed.
- On Render use a free Static Site, branch `riizing-free`, build command `node free.mjs`, publish directory `./public`, auto deploy off and `SKIP_INSTALL_DEPS=true`. A free workspace without a payment method can run out of bandwidth and pause. Do not attach billing for this fallback.
- For development with the existing sibling course assets and pre-copied recordings, run `node free.mjs --local --cached`. For a local server run `node offline.mjs`. Use `node tests/free.cjs` with Playwright available for the free edition browser checks.
- Progress is stored by this browser on this origin. Friends, hosted sync, automatic AI and live voice generation are disabled. The built-in tutor, Korean course, park, local pass, JSON export and encrypted file backup are available. The optional offline pack includes the base course and audio. The separate character recordings are cached on playback when storage allows.
- Save an encrypted backup to Files before making changes on another device. Restore into a new pass. Restoring replaces that pass's progress and cannot merge two different histories. Keep your original pass and its backups.
