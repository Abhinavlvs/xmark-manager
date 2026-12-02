# Project status

Snapshot of 2026-12-02 on branch `main` (one squashed commit). Work is paused here; this page is the hand-over. Rules and conventions: [CLAUDE.md](../CLAUDE.md). Version 0.1.0 is APPROVED and live on Firefox Add-ons (https://addons.mozilla.org/en-US/firefox/addon/xmark-manager/); the repository (https://github.com/Abhinavlvs/xmark-manager) is public. Version 0.1.1 (themes, snippet on by default for new installs, folder-scoped tag row on the Saved page) is prepared in `src/manifest.json`, `package.json`, `package-lock.json` and `CHANGELOG.md` (`## [0.1.1] - 2026-12-02`) but is NOT yet uploaded to AMO. No release tag exists (neither `v0.1.0` nor `v0.1.1`). Chrome and Safari are not submitted.

## What is built and how it was verified

| Area                                                                                                                                                                                     | Verified by                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Core (model, merge, import/export, post identity, search, view helpers), platform adapters, storage with unreadable-data copies, background guard and handlers                           | 910 unit tests (`npm test`, Node 20 and 22+), linkedom DOM tests                                                                                                                                  |
| Popup (Save and Saved tabs, undo), Options (Saved, Folders, Data, Privacy with snippet length, Permissions, Appearance, About), light and dark themes, shared UI, XM monogram, gear icon | Unit tests; dev harness (`npm run dev`); the owner's manual looks                                                                                                                                 |
| On-page XM button and top-level panel host, "Add folder…" opening Options                                                                                                                | Unit tests; real Firefox e2e and real Chromium e2e on a LOCAL copy of the fixture (trusted click, never real x.com); the owner's manual checks on real x.com so far                               |
| Firefox bundle (140+)                                                                                                                                                                    | Real headless Firefox: `npm run e2e:firefox` and `npm run e2e:persistence` (library survives restarts, uninstall/reinstall, a corrupt library)                                                    |
| Chrome bundle (98+ declared)                                                                                                                                                             | Real Chrome for Testing 158 (macOS arm64, headless): `npm run e2e:chrome`, `npm run e2e:chrome:persistence`, plus mutation runs proving the checks have power                                     |
| Safari bundle (18.0+ declared)                                                                                                                                                           | Build only: `npm run safari:convert` and `npm run safari:build` produce and compile an unsigned project (Xcode 26.6). Never run in Safari                                                         |
| Cross-browser build, deterministic zips, version floor table                                                                                                                             | `tests/build.test.js`, `tests/manifest-transform.test.js`, `tests/browser-floor.test.js`, `tests/package.test.js`, `npm run release:dry-run`                                                      |
| Release and deploy workflows (ci, release, deploy-firefox, deploy-chrome, deploy-safari, codeql, dependency-review, scorecard)                                                           | Static tests (`tests/workflows.test.js`, `tests/release.test.js`, `tests/scripts/`). On GitHub, ci, codeql, scorecard and dependency-review have run; release and the deploy workflows never have |

## What is NOT verified

- Real x.com markup beyond the owner's manual checks so far.
- The on-page light and dark styles on real x.com (X Default, Dim, Lights out; `docs/MANUAL_QA.md` D12a): only the dev fixture (`/dev/x-fixture.html?xtheme=light|dim`) and unit tests were run. The probe reads `getComputedStyle(document.body).backgroundColor`; that X paints the body is an assumption from X's current pages, and an unreadable or transparent value falls back to the dark style.
- The light theme, Appearance switching, the header sun / moon toggle and System following the OS in a real browser (`docs/MANUAL_QA.md` item 22); screenshots were taken in headless Chrome over the dev harness only. `docs/MANUAL_QA.md` Part D is the script; selectors live only in `src/content/selectors.js`.
- Branded Google Chrome (it ignores the command-line load switch the e2e uses; use "Load unpacked", `docs/MANUAL_QA.md` Part B), a Chrome Web Store install, and the Chrome 98 floor on a real Chrome 98 (the floor is derived from compatibility data, not run).
- Safari at runtime: module background, private-window flags (`sender.tab.incognito`, popup `tabs.query` `incognito`), site-access flow, toolbar icon tinting, storage persistence. `docs/SAFARI.md` "First check on a Mac" comes first.
- Windows and Linux (everything was run on macOS).
- GitHub workflows: CI, CodeQL and Scorecard run green on pushes to `main`. Dependency review FAILED on the Dependabot pull request #1 (GitHub Actions minor and patch updates, 2026-11-28), which was closed without merging; the cause is unchecked. One scheduled Scorecard run (2026-11-25) also failed. `release.yml` and the three deploy workflows have never run (no tag has been pushed). Environments, secrets and rulesets do not exist, and `main` has no branch protection.
- Reproducibility of the zips across Node versions is UNCONFIRMED (fixed timestamps and sorted entries; compare `release:dry-run` checksums on Node 20 and 22+).
- The `--experimental-websocket` flag on Node 22+ for the Chromium e2e is expected to be a harmless no-op but was only run on Node 20.

## Known limitations

- The 16 px toolbar icon is hard to read.
- Tag chip counts on the Saved page cover the selected folder (the whole library when none is selected), not the search text.
- Unreadable-library copies can race across contexts (several pages writing at once); identity checks (`{n, id}`, `copy_changed`) make a wrong action refuse, but a stale list can still be shown until refresh.
- Page scripts on X can observe keystrokes typed into the panel and can see our host elements (documented in PRIVACY.md).
- Purging a tombstone older than 90 days can resurrect an older live copy held by a peer that never saw the deletion (inherent; matters for Phase 2).
- Safari asks users to grant website access to x.com and twitter.com; Firefox MV3 does not grant it at install either (Options > Permissions > Enable on X).
- `Add folder…` needs a round trip: create the folder in Options, then reopen Save on X. Typed panel input is not kept.

## Decisions made by the owner

- Phase 1 is local-only; no network requests at all.
- No injection into X's own menus: the XM button goes in the post's action bar.
- "Add folder…" in the panel opens Options; folders are never created from x.com.
- The XM monogram is the logo everywhere (button, popup, options, icons). Nothing derived from X's logo.
- Avoid anything that could affect Firefox Add-ons approval; minimal dependence on X's markup.
- Permissions stay `storage`, `activeTab`, `x.com`, `twitter.com`.

## Release path

Mechanics and per-store field values: `docs/RELEASING.md`, `docs/RELEASE_CHECKLIST.md`, `docs/AMO_SUBMISSION.md`, `docs/STORE_LISTING_CHROME.md`, `docs/STORE_LISTING_SAFARI.md`. The release workflow only creates a DRAFT GitHub Release; every store upload is a manual, reviewer-gated run that is a dry run by default.

### Firefox (first target): 0.1.0 published, 0.1.1 next

- Done: public privacy policy URL (`PRIVACY.md` on GitHub), homepage and support URLs (the repository and its issues), an AMO developer account (the owner already publishes another add-on), all screenshots 1280x800 (`docs/SCREENSHOTS.md`), and the approved 0.1.0 listing.
- Next for 0.1.1: update the live listing description and run the open items of the submission checklist in `docs/AMO_SUBMISSION.md`, upload `dist/zips/xmark-manager-0.1.1-firefox.zip`, then tag `v0.1.1` (the tag triggers `release.yml`, which only creates a draft GitHub Release; a version with a `-` suffix is marked pre-release).
- Open: the repository protections in `docs/RELEASE_CHECKLIST.md` are not set (needed before any store secret is added), and no manual QA results (Parts A and D) are recorded.

### Chrome and Safari

- Chrome Web Store: developer account with a one-time fee (amount UNCONFIRMED; check the dashboard), the first upload by hand, a privacy policy URL, the same listing assets, branded-Chrome QA.
- Safari: Apple Developer Program (USD 99 per year, as documented), Apple Team ID, a final bundle id ending in `.xmark-manager` (current default is a placeholder), a real 1024 px app icon (the generated one is upscaled from 128 px), a macOS host app screen, App Store screenshots, and the Mac runtime checks. Several App Store details are UNCONFIRMED in `docs/STORE_LISTING_SAFARI.md`.

## Backlog in priority order

1. Staff Security Engineer hardening pass over everything: the panel host (z-index, event isolation, placement), `OPEN_FOLDER_SETTINGS` and its rate limit, the guard allow-list, the import path, and the workflows (`actionlint`, zizmor, pinned actions, environment gating).
2. Senior Staff code review pass over the whole code base (file sizes, duplication between `src/content` and `src/ui`, error handling, test gaps).
3. Dependency review failure on the Dependabot pull request #1 (closed without merging): find out why it failed, then let Dependabot reopen the GitHub Actions update or apply it by hand (the pins in `docs/RELEASING.md` must move with it).
4. Repository protections from `docs/RELEASE_CHECKLIST.md` (environments, tag and branch rulesets, Actions settings): none are set yet; mandatory before any store secret is added or the deploy workflows are used.
5. Chrome Web Store and Safari submissions (`docs/STORE_LISTING_CHROME.md`, `docs/STORE_LISTING_SAFARI.md`; see Release path above).
6. Deferred (owner decision; 0.1.0 is now approved, which was the stated precondition): an owner-switchable option to use the extension in private windows. Today `incognito` is `not_allowed` in the manifest, the guard refuses private tabs and the privacy copy says nothing is saved from private windows (Mozilla policy 6.3.2: data from private browsing sessions must not be stored). Design when it is picked up: manifest `spanning` (Firefox shows its own Run in Private Windows switch, off by default) plus an in-extension setting the guard honours; update the privacy copy, review `data_collection_permissions`, the tests and the `incognito-spanning` e2e control.
7. Remove stale local worktrees and branches once their content is confirmed merged or dropped: 12 worktrees under `.claude/worktrees/` (11 on `worktree-agent-*` branches, one on `screenshots-main`), 12 `worktree-agent-*` branches (including the old unfinished theme attempt `worktree-agent-a4dc7317f9436721c`, superseded by the theme work on `main`), `screenshots-main`, `wip/snippet-length` (obsolete: its history is unrelated to `main`; its code was reviewed and finished here) and the stale remote-tracking ref `origin/dependabot/github_actions/actions-minor-and-patch-e174a0ad77` (the remote branch is gone; `git fetch --prune`). Keep `feat/initial-implementation` local (see below).
8. Phase 2, Google Drive sync (not started; no design doc beyond the notes in `README.md` and `PRIVACY.md`): `drive.file` scope only (the extension sees only files it created), one JSON file, off by default, an explicit consent screen before the first connect, controls to disconnect and delete the Drive copy, and PRIVACY.md updated before it ships. Risks to design for: OAuth redirect handling and the redirect URI differ per browser (UNVERIFIED how each browser's identity API behaves; test all three), a new network permission and host, token storage, and the merge semantics above (tombstone resurrection, clock skew clamp). It would break the "makes no network requests" claims in README, PRIVACY, SECURITY, the store listings and the AMO `data_collection_permissions`, which must change with it.

### Done recently

- Done: the public history starts from one squashed commit, so the early X-derived logo is not in the published repository. The pre-squash history exists only in the local `feat/initial-implementation` branch; never push it.
- Done: configurable snippet length, 35 to 280 characters (Options > Privacy > Snippet length; `src/core/snippet.js`, `src/options/components/snippet-length.js`). From 0.1.1 (owner request) the snippet is ON by default for new installs with a default length of 140. Installs updated from 0.1.0 keep their setting: `runtime.onInstalled` (`src/background/on-installed.js`, `src/core/settings-migration.js`) writes the old values (off, 280) where nothing valid is stored and never overwrites an explicit value. Unit tested only; the real update path (`docs/MANUAL_QA.md` item 14a) has not been run in a browser. `data_collection_permissions` stays `none` (nothing leaves the device).
- Done in 0.1.1: light and dark themes. Options > Appearance (System, the default, Light, Dark) and a sun / moon toggle in the options header, sharing one state, for the popup and options page (`src/options/theme-state.js`, `src/options/components/theme-toggle.js`, `src/ui/theme.css`, `src/ui/theme.js`, `src/options/sections/appearance.js`), and the on-page button and panel follow X's own look from the page background colour (`src/content/dom-util.js` `pageTheme`, `src/content/styles.js` palettes). Unit tested (contrast ratios included); not yet checked on real x.com or in Safari (see What is NOT verified).

## Picking up in a fresh session

1. Read this page and `CLAUDE.md`. Run `npm ci && npm test && npm run lint` (expect green, 910 tests).
2. For anything touching X's page, use `npm run dev` and `/dev/x-fixture.html`; never script real x.com.
3. To ship 0.1.1 on Firefox: run `docs/MANUAL_QA.md` Parts A and D, then the "Next for 0.1.1" steps under Release path and `docs/RELEASE_CHECKLIST.md`.
