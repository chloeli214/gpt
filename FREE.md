# RIIZING LAND · Free edition

[Open the park](https://chloeli214.github.io/gpt/)

This is the static fallback for RIIZING LAND. It is independent of Netlify. The free edition is published by GitHub Pages from the root of `gh-pages`. Do not deploy this edition over the original site. `riizing-free` contains the builder based on the RIIZING source. `riizing-static` is the verified snapshot of the first release. The original production branch and its hosting settings are separate.

## Learning progress

Each browser and site address has a separate pass. Friends, hosted sync, live AI and new speech generation are disabled on this address. The built-in tutor, Korean course, park, local accounts and encrypted file backup are available. Settings offers an optional offline pack containing the base course and audio. Character recordings are cached on playback when storage allows.

Save an encrypted backup to Files before making changes on another device. Keep the backup phrase separate. Restore into a new pass. Restoring replaces the selected pass's progress and cannot merge two histories. Keep your original pass and its backups. Never commit learner data, backups, secrets or the local browser profile.

## Rebuilding

1. Run `node free.mjs` with Node 22 or later. It checks the original asset manifest and the SHA-256 of already published recordings. No speech generation, API keys, databases or scheduled jobs are needed. Public source availability is required for this build. For a local rebuild with the matching sibling course assets and existing recordings in `public/clips`, use `node free.mjs --local --cached`.
2. Check the verified counts. The initial release had 2,204 verified character recordings. Run `node offline.mjs` to serve the built directory at `http://127.0.0.1:43875/`. With Playwright available, run `node tests/free.cjs` for mobile layout, the park conversations, saved voices, privacy and backup controls.
3. To prepare another release, use a clean worktree of `gh-pages`, copy the tested public files at the root alongside an empty `.nojekyll`, and review the diff. Publish only static assets. A source commit on this branch does not update Pages. GitHub Pages requires a public repository on GitHub Free and has usage limits.
