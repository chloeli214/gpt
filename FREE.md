# RIIZING LAND · Free edition

[Open the park](https://chloeli214.github.io/gpt/)

This is the static fallback for RIIZING LAND. It is independent of Netlify. The free edition is published by GitHub Pages from the root of `gh-pages`. Do not deploy this edition over the original site. `riizing-free` contains the builder based on the RIIZING source. `riizing-static` is the verified static staging branch. The original production branch and its hosting settings are separate.

## Learning progress

Each browser and site address has a separate pass. Friends, hosted sync, live AI and new speech generation are disabled on this address. The built-in tutor, Korean course, park, local accounts and encrypted file backup are available. Settings offers an optional offline pack containing the base course and audio. Character recordings are cached on playback when storage allows.

Save an encrypted backup to Files before making changes on another device. Keep the backup phrase separate. Restore into a new pass. Restoring replaces the selected pass's progress and cannot merge two histories. Keep your original pass and its backups. Never commit learner data, backups, secrets or the local browser profile.

## Companion voices and dictionary

Park shortcuts open Messages and Study room directly. Old phone bookmarks return to the park. The pass schema, progress, backups and origin are unchanged.

This release includes 2,205 SHA-256 verified MP3s. Named dialogue uses the specified character. For unassigned practice, another character's take of the same Korean line can fill a gap. The 36 fixed Next Chat scenes have recordings for all 108 lines. Some alternate casts, the original 24 interaction thank-you takes and 25 extra café and fan-club lines have no recording. Companion interactions retain the written thanks and display the recorded reply. Local readings depend on the device. The static site cannot generate new recordings.

Settings → Korean voices → Save all voices downloads about 60 MB. Pausing keeps the finished files. Use the same button again to verify and resume. Playback and downloads share the same cache. Browsers may evict it when space runs low. Clearing the voice cache leaves progress alone.

The mascot checks the course first, then the fan-club vocabulary and learner dictionary. It only requests numbered files from this site. No user question is placed in a URL. The optional offline pack includes the dictionary. This is a word lookup tool with examples, not an open-ended model.

The dictionary data is adapted from the National Institute of Korean Language’s [Korean Learners’ Dictionary](https://krdict.korean.go.kr/) via [basickorean-vocab](https://github.com/basickorean/basickorean-vocab/tree/01516acf2c5c9796e3ccfe2b89b1d75a7536b5a1). The selection, converted Traditional Chinese glosses, indexes and lookup data are distributed under [CC BY-SA 2.0 KR](https://creativecommons.org/licenses/by-sa/2.0/kr/). Retain wordbook/NOTICE.txt when redistributing the derived data. The site includes no media from the dictionary.

## Rebuilding

1. Save the [pinned dictionary archive](https://codeload.github.com/basickorean/basickorean-vocab/zip/01516acf2c5c9796e3ccfe2b89b1d75a7536b5a1) to a local file outside the checkout, then run `python3 make-wordbook.py ../kr-learner.zip`. Python verifies the archive SHA-256 before reading any entries. The checked-in translation map makes the text conversion reproducible.
2. Run `node free.mjs` with Node 22 or later. The builder checks the original release and every public recording. No keys or speech generation are required. With the matching sibling course files and a verified copy of `public/clips`, use `node free.mjs --local --cached`. The wordbook must already be built.
3. Check for 49,484 headwords and 2,205 verified recordings. Run `node offline.mjs` and open [the local park](http://127.0.0.1:43875/). With Playwright and Chromium available, run `node tests/free.cjs`, `node tests/free-recordings.cjs`, `node tests/wordbook.cjs`, `node tests/phone.cjs`, `node tests/study.cjs` and `node tests/free-offline.cjs`.
4. Review the complete static diff against `gh-pages` including an empty `.nojekyll`. Verify the staged tree matches the tested public files before advancing Pages. A source commit on `riizing-free` does not publish the site. GitHub Pages has usage limits.
