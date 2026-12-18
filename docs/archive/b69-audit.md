# B69 — audit of the architecture after B68

Written 2026-12-10 on `offline-first` at `81e16f1`. Read-only: no code changed. Judged from the code and the running
app, not from `docs/b68-architecture-audit.md`'s claims.

**How each finding was checked** — marked on every finding:
- **code**: read in the code, the path traced by hand.
- **probe**: reproduced with a throw-away test against the real engine and the test server (`tests/support/syncServer.ts`),
  kept outside the repo.
- **ran**: seen in the running app (production build, e2e, perf).
- **not reproduced**: follows from the code and the platform's documented behaviour, but not seen happen.

What was run: `pnpm typecheck` ✓, `pnpm lint` ✓, `pnpm test` (1 693 pass, 1 flaky fail — T3), e2e `sync`, `offline`,
`stash`, `layout`, `storage`, `patternDb` (40/40 ✓), `pnpm test:perf load` (§ Speed). No database was touched: the
e2e answer the account in the test; `.env.local` points at the dev branch (`br-purple-cloud…`), not production.

---

## Verdict

**B68 is mostly built, and built well.** The records engine (one table, outbox, pull by `seq`, redo on 409, change
token, one transaction for item + entry) is small, readable and does what the plan says. Every kind the plan listed
is on it. The stash path is the best-tested code in the app. The service worker, the single app document and the
installed app's download work in the e2e.

**But the safety net around the engine has holes, and they are where the person is told about trouble.** The engine
keeps data; the UI that should hand it back doesn't always:
1. "Keep theirs", "Restore it" and "Undo delete" write the item into the **stash**, whatever its kind (H1).
2. A change dropped because the item was deleted on another device is kept **only as a toast**, and the toast is
   skipped when the tab is hidden — then the change is gone for good (H2).
3. Pattern deletes and pattern changes from other devices are sent in the pull but **nobody reads them** (H3).
4. The editor's own threads still go through the old `/api/threads` route, online only (H4).

None of these lose data that was in the account. All of them can lose or misplace a change the person made, or show
data that's no longer true. They are small fixes (S–M each). After them, the main risk left is the move out of the old
`stitchwork` database while an old tab is still open (M1), which matters once, at the release.

The code after B68 (steps E, F, Shopping hidden) follows the new architecture, with one exception: step F (one app
document) makes every app page blank until its scripts run (M5 — measured, see Speed).

---

## Findings, most severe first

Severity: **High** — a change the person made can be lost or misplaced, or data shown is wrong, in normal use.
**Medium** — the same in rarer cases, or a clear UX failure. **Low** — maintenance, small UX, dead code.

### H1. "Keep theirs" / "Restore it" / "Undo delete" always write a stash entry — High (code + probe)

- **Evidence:** `src/ui/common/SyncStatus.tsx:183` — the action is `engine.apply("stash", n.id, "stash.put", [item])`
  for every notice. `Notice` (`src/core/sync/notice.ts:10-18`) has no item kind, so the UI can't know it. `nameOf("stash", …)`
  at `:189` has the same assumption. The probe: a `want` deleted on device B while device A changed it → A's notice
  is `{ kind: "deletedElsewhere", id: "want:…", ours: {…} }` — no kind.
- **Impact:** 12 kinds are on the engine; the actions are right only for the stash. For a project, a want, a price, a
  progress day, own colours, specials…: **Restore it** doesn't restore — it pushes a project-shaped document as a stash
  entry, the server refuses it (`invalid`), and it lands in Problems as "something went wrong". **Keep theirs** after
  a two-device edit of a project's name does the same. The person who pressed the button to get their work back
  doesn't.
- **Fix:** put the item's kind on every `Notice` (`noticesFor` knows it from the entry), use `${kind}.put` in the
  actions, and name the item by kind (a project by its name, a colour by brand + code). One e2e per action on a
  non-stash kind.
- **Effort:** S.

### H2. A change dropped as "deleted elsewhere" lives only in a toast — lost if the tab is hidden — High (code + probe)

- **Evidence:** `src/editor/sync/engine.ts:435-440` — `merge` removes the dropped entries from the outbox; they are
  not written to `problems`. The only trace is the event. `src/ui/common/SyncStatus.tsx:186` drops every event while
  `document.visibilityState === "hidden"`. Only the tab holding the sync lock runs the cycle and emits events
  (`engine.ts:303-306`, `:600`), so the leader is often a tab in the background. The probe confirms: pending 0,
  problems 0, the item null, one event.
- **Impact:** B68 §13.2 says every problem "stays in Problems until dealt with — closing the toast doesn't lose it".
  Here: phone deletes a project; laptop has an unsent change to it in a background tab → the change is dropped with
  no toast and no Problems entry. Same for B2 (overridden — not a loss, but **Keep theirs** is never offered) and B4.
  This breaks I1 ("every change is on the server, in the outbox or in problems").
- **Fix:** write notices that need an answer (B2, B3, B4) to the `problems` store in the same transaction as the
  merge, with the item's copy; show them from there in every tab (the status already reads `problems`); the toast
  becomes a view of that entry, so hidden tabs and other tabs see it too. Add B3 and the hidden-tab case to the fuzz /
  engine tests.
- **Effort:** M.

### H3. Pattern deletes and changes from other devices are in the pull, but nothing reads them — High (code)

- **Evidence:** the server sends pattern headers and tombstones in every pull (`src/server/sync.ts:139-150`, the `patterns` of each page at `:149`). The
  engine reads only `page.records` (`src/editor/sync/engine.ts:381`); nothing in the browser reads `page.patterns`
  (`grep SyncPattern` → only `core/sync/records.ts` and the server). The test server always answers `patterns: []`
  (`tests/support/syncServer.ts:27`). Deleting a pattern on the server keeps its `rev` (`src/server/patterns.ts:171`),
  and a save over that rev clears `deleted_at` (`:131`).
- **Impact:**
  - A pattern deleted on the phone stays on the laptop. It drops out of the account list, so the laptop now lists it as
    "only in this browser"; a tab never trims it (`trimCache` only removes what the account still has). The installed
    app keeps every pattern, so it keeps this one forever.
  - Opening and editing that copy **silently brings the deleted pattern back** into the account (the save matches the
    old `rev`). No notice on either device.
  - A pattern changed on another device isn't marked stale here (B68 §15.10 "a header newer than the local document
    marks it stale"); the installed app finds out only at the next full download run.
- **Fix:** in the engine (or a small `patterns` consumer next to it), apply `page.patterns`: a tombstone removes the
  local copy unless it has unsent changes (then the pattern-conflict dialog, "deleted on another device — keep it?"); a
  newer `rev` marks the local copy stale. Server: bump `rev` on delete, so a save over the pre-delete rev gets 409. Give
  `SyncServer.pull` pattern rows so the tests can cover it.
- **Effort:** M.

### H4. The editor's own threads still use the old `/api/threads` route — online only, around the engine — High (code)

- **Evidence:** `src/editor/threads/inventory.ts:40, 81, 90` (`accountThreadApi.list` / `save`) and
  `src/editor/library.ts:449-450` (Move to account). The Floss and Beads pages use the engine (`library.threads()` →
  `readKinds`), the editor doesn't. The old route writes through `changeItems` with no base rev and no change token
  (`src/server/threads.ts:33-40`), cleaning with `prev: null`.
- **Impact:**
  - **Offline (installed app):** the editor has no own threads at all — `list()` returns null, so the inventory stays
    empty, though this device has them all.
  - A thread added or changed in the editor while offline isn't kept in the inventory (only in the pattern's copy),
    and nothing says so.
  - Two paths write the same rows: a write through the old route looks like "another device" to the engine (no
    `changed_by`), so a pending change here can raise a false "changed on another device" notice; and the old route's
    clean drops fields a newer app added (I6).
- **Fix:** move `ThreadInventory` and `moveToAccount` onto `readKinds(["floss","bead"])` / `putItem` (as
  `library.saveThread` already is). Then `accountThreadApi` and its route have no browser caller.
- **Effort:** S–M.

### M1. The old `stitchwork` database is deleted under an old tab still writing to it — Medium (code, not reproduced)

- **Evidence:** `src/persistence/local/patternDb.ts:159` copies `stitchwork` once (then records `MOVED_KEY` and never
  copies again) and `:170` calls `deleteDatabase`. v2.5.1's `openDb` has no `onversionchange` handler
  (`git show v2.5.1:src/persistence/local/indexedDb.ts`), so the delete waits until that tab closes — and that tab
  keeps saving into `stitchwork` meanwhile. The R2 key move has the same shape: `stitchwork.current` (the draft) is
  not copied over an existing `xbird.current` (B68 §8.1 R2).
- **Impact:** once, at the release: someone with a v2.5.1 tab open opens the new version in another tab. Everything
  drawn in the old tab after that moment — the draft and the library copy — is deleted when the old tab closes.
  Signed in, the account has the pattern; **signed out (a guest), it's gone.**
- **Fix:** while `stitchwork` still exists, copy again on each load and let the newer copy win (patternMeta's
  `updatedAt`, the draft's time) — not "what the new database has wins"; delete only when the copy found nothing newer.
  Same rule for `stitchwork.current` vs `xbird.current`. The e2e in `patternDb.spec.ts` gets a second step: write to
  the old database after the move, reload, the newer copy is there.
- **Effort:** S.

### M2. A session that ends without "Sign out" moves the account's patterns to whoever uses the browser next — Medium (code)

- **Evidence:** `src/ui/account/accountHint.ts:41` → `setPatternOwner(null, was)` → `moveBetween` copies every
  pattern store (account copies included) from `xbird-u-<A>` to `xbird-guest` (`patternDb.ts:174-186`). The account's
  copies are removed only by `forgetAccountHere`, which runs only on the Sign out button (`src/ui/home/PagesShell.tsx:73`,
  `createEditor.ts:378`). A session that expires, or is ended on another device, skips it. The next person to sign in
  gets them moved into their own database (`setPatternOwner(B, was = null)`).
- **Impact:** on a shared computer, A's account patterns show up for the next signed-out visitor and then for B, as
  "this browser's" patterns, which B can move into B's account. This was true with the one shared database before B68
  too, but B68 §7.1 promised "nothing is mixed", and the records now keep that promise while patterns don't.
- **Fix:** when the owner changes without Sign out, move only patterns **not** in the account (`accountRevs` has no
  rev for them) — the account's copies stay in A's database, which is just closed. That is what `forgetAccountHere`
  decides, done at the move instead.
- **Effort:** S–M.

### M3. "Read-only offline in a browser tab" applies to the stash only — Medium (code) — needs a decision (D1)

**✓ Done 2026-12-10** (D1: drop the lock — `B69 M3` commit).

- **Evidence:** `locked` is computed for every record store (`src/editor/sync/recordStore.ts:36`), but only
  `src/ui/stash/StashControls.tsx:31` and `AmountField.tsx:28` use it. Projects, progress, wants, prices, own colours,
  fabrics, specials, presets stay editable offline in a tab.
- **Impact:** inconsistent rules: offline in a tab, you can't add a skein but you can log progress or edit a project.
  Nothing is lost either way (the outbox is in IndexedDB), which is the reason to choose rather than to spread.
- **Fix:** decide D1. If "keep the rule": one place (`useLocked()` from the account sync) read by every page's
  controls, plus an e2e per page. If "drop it": remove `locked` (3 files) and the "install the app" word.
- **Effort:** S (drop) / M (apply everywhere).

### M4. The installed app's "Reload" for an update can reload into the same old version — Medium (code, not reproduced)

- **Evidence:** `src/ui/install/offline.ts:80-86` — with no waiting service worker, `applyUpdate` just reloads; the full
  service worker serves pages and build files from its cache first (`serviceWorker.ts`, `page()` / `file()`), so the
  reload gets the same build. The sync engine stops on a record newer than it knows (`engine.ts:384`, `update_app`)
  and its only way out is this Reload.
- **Impact:** at the first `SCHEMA` raise, an installed app that hasn't fetched the new service worker yet shows
  "Update the app", the Reload doesn't update, and **sync stays stopped** until the hourly check or a refocus happens to
  find the new version. Also: a ready update is shown only inside the popover; the status icon gives no sign (`:89`).
- **Fix:** `applyUpdate`: if nothing waits, `registration.update()`, wait for the new worker to install (with a
  spinner on the button), then skip-waiting. Show a ready update as the status word ("Update"), like the other states.
- **Effort:** S.

### M10. No written rules for a release that old installed apps will meet — Medium (code)

After a release, an installed app opens on its cached old build and **sends its waiting changes with the old code
first**; the new version runs only after Reload or once every window has closed. A tab that reloads sends them with the
new code. Either order happens, so both must work. The engine already gets the incompatible case right: it pulls before
it pushes (`engine.ts` `sync()`), so an old app that meets a newer item stops before sending anything, and the new
version sends those changes after the update. What's missing are the rules that keep the compatible case safe:

- **`SCHEMA` is to be raised "whenever any kind's shape changes"** (B68 §7.5; `src/core/sync/schema.ts` comment).
  Every write stamps `v = SCHEMA`, and an old app stops all sync on a newer `v`. Followed as written, adding one optional
  field would stop every installed app until it updates. Records don't need it: every cleaner keeps unknown fields
  (`core/items/unknown.ts`).
- **Pattern files drop unknown fields.** `parsePattern` builds the model and `serializePattern` writes only what the
  model has, so an old app that edits a pattern saves it without a newer app's field; the server has no version check
  on patterns. Raising `XBIRD_VERSION` instead makes old apps refuse to open the file. Either way an optional pattern
  field costs something.
- **Named changes have no guard.** The outbox keeps a change's name and arguments; a new app redoes an old app's waiting
  entries by name (`core/changes/registry.ts`). A renamed or removed change breaks them (they'd be set aside as broken).
- **The sync routes have no contract tests** for old clients (the old routes do: `oldRoutes.contract.sql.test.ts`).
  A changed request or answer shape would break installed apps quietly.
- **Not verified:** whether Vercel Skew Protection is on. Without it, a tab left open across a deploy may fail to load a
  page's lazily loaded script (the editor, a page) once the old build's files are gone.

- **Impact:** today nothing breaks; the first release that adds a field can stop sync on every installed app (`SCHEMA`)
  or lose a pattern field (old app saves).
- **Fix — the actions:**
  1. The `SCHEMA` rule, in `schema.ts`'s comment and `.claude/skills/release/RELEASING.md`: raise it only when old apps would read the
     data wrongly; an optional field never raises it.
  2. Pattern files keep unknown fields through read and save (top level, and inside key entries and layers if any are
     added later); a test like I6: a file with an unknown field opens, is edited, is saved, and the field is still there.
  3. The same rule for `XBIRD_VERSION`, in `serialize.ts`'s comment and `RELEASING.md`: raise it only when old apps would
     draw the pattern wrong.
  4. A guard on named changes: a test with the list of every change name that fails when one disappears (like
     `shippedIds.test.ts` for catalogue ids).
  5. Contract tests for the sync routes: a record from the previous app (without the new optional field) is accepted;
     the pull's answer keeps its shape.
  6. Check Skew Protection on the Vercel project; turn it on if it's off.
  (The update path itself is M4.)
- **Effort:** S each.

### M5. App pages paint nothing until their scripts run (step F) — Medium (ran)

- **Evidence:** `src/ui/app/AppRoot.tsx:60-62` returns `null` on the server and until hydration; the server's document
  for every app page is the same empty shell (`src/app/[locale]/(app)/[...path]/page.tsx`). The header, the tabs and
  the skeletons are inside it, so they come only after ~0.5 MB of script has loaded and run.
- **Impact:** measured (Speed below): first paint ~1.1 s before F → ~3.4 s now, on every app page. On a phone on mobile data, a
  blank page for seconds. CLS stays 0 (nothing was there to shift), so `layout.spec.ts` doesn't see it.
- **Fix:** render the shell on the server: the bar (from the boot marks it already uses — `data-account`, mode) and a
  neutral page skeleton, with `AppPages` mounting inside it. The document stays the same for every address, so the
  service worker's one copy still works.
- **Effort:** M.

### M6. Big patterns can't be saved to the account on Vercel — Medium (code; Vercel limit, not reproduced)

- **Evidence:** `src/server/patterns.ts:42` allows a document up to 20 MB; the browser sends it whole as a `PUT` body
  (`src/persistence/cloud/accountPatterns.ts:178`). Vercel caps a function's **request** body at 4.5 MB (the download
  side was fixed by streaming, `src/app/api/patterns/[id]/route.ts:12-22`; the upload side wasn't).
- **Impact:** a pattern over 4.5 MB as JSON is refused before it reaches the code. The browser marks it pending and
  retries on every open, forever, with only the editor's "not saved to the account". The installed app's other
  devices never get it.
- **Fix:** measure the biggest real `.xbird` first. If any approach 4.5 MB: upload the document to the bucket with a
  signed URL (as pictures already go) and `PUT` only the header and the object key; or gzip the body (`.xbird` text
  compresses ~4×) and accept `Content-Encoding: gzip` in the route. Until then, a clear "too big for the account" when
  the body is over 4 MB, instead of endless retries.
- **Effort:** S (limit + message) / M (signed upload).

### M7. The engine's guarantees are tested for the stash only — Medium (code)

- **Evidence:** the fuzz test runs `kinds: ["stash"]` (`src/editor/sync/sync.fuzz.test.ts:25`); no two engines share
  one store (two tabs); no deletes with children (a project and its days); no `*.patch` changes. B68 §16.2 required
  "I1 and I2 run with that kind in the fuzz mix" for every kind before it moved.
- **Impact:** H1–H2 slipped through because of it. The generic `patch` (every kind but stash and tips) is the code
  most likely to meet two devices (projects).
- **Fix:** add `project` (with `patch` and `remove` + progress children) and `want` to the fuzz mix; one fuzz mode with
  two engines on one `MemoryStore` and the leader switching (two tabs); an invariant that every dropped entry is in
  `problems`.
- **Effort:** M.

### M8. The installed app downloads every picture without asking or checking space — Medium (code)

- **Evidence:** `src/editor/sync/backfill.ts:175-181` downloads all pictures; no `navigator.storage.estimate()`, no
  question above ~200 MB or on a metered connection (B68 §15.3 P4, §15.5). An iPhone home-screen app counts as
  installed (`account.ts`, `isInstalled`).
- **Impact:** an account with hundreds of MB of photos fills a phone's storage on the first open, on mobile data;
  when the quota runs out, writes fail (records too).
- **Fix:** before P4: `estimate()`; over ~200 MB or `navigator.connection.saveData` / cellular → ask (Now / On Wi-Fi /
  Only when opened), per B68 §15.3. Download what fits, in order.
- **Effort:** S–M.

### L1. Leftovers of the old paths — Low (code)

- Dead browser clients: `src/persistence/cloud/accountSpecials.ts`, `accountPresets.ts` (imported by nothing),
  `accountChecks.ts`, `accountTips.ts`, `accountItems.ts` (exported from `persistence/index.ts`, used by no page).
  After H4, `accountThreads.ts` too.
- No-op functions kept for old callers: `forgetAccountSpecials`, `forgetAccountPresets`
  (`src/editor/specialsLibrary.ts:51`, `presetsLibrary.ts:50`), `forgetProgress` (`src/editor/progress.ts:92`).
- `src/editor/stash.ts` is a hand copy of `recordStore` (written before it); its `put` / `remove` drop the result
  (`:73-74`), so a failed write here (storage full, B68 E1) is silent.
- The global `account.signedIn` flag (B68 §4.5) still drives the pattern and picture clients; the backfill sets it as a
  side effect (`backfill.ts:87`).
- `deleteOwnerDb` is never called: deleting the account leaves `xbird-u-<id>` (stash, projects…) in the browser (B68
  §13.1 D3).
- The old routes `/api/threads|specials|presets|checks|tips` and their tables: wrappers over records, kept until 019.
- **Fix:** delete the dead clients and no-ops now; `stash.ts` onto `recordStore` (+ its named changes); call
  `deleteOwnerDb` after account deletion; `account.signedIn` replaced by the account sync's `user` when 019 lands.
- **Effort:** S.

### L2. IndexedDB upgrades in another tab: no message, writes fail quietly — Low now, Medium at the next version (code)

- **Evidence:** `src/persistence/local/ownerDb.ts:38` — `onblocked` does nothing (B68 E4 "close the other tabs" not
  built); `:41` — another tab's upgrade closes this connection, after which every write here throws.
- **Impact:** today nothing (version 2, unreleased). At the next `VERSION` raise: an old tab's changes fail with "Not
  saved" toasts and no reason; a new tab blocked by an old one waits with skeletons.
- **Fix:** on `versionchange`, close and show "A new version is open in another tab — reload"; on `blocked`, say
  "Close the other tabs to finish updating".
- **Effort:** S.

### L3. Smaller things — Low (code)

- Deleting a project tombstones its progress days in a second statement, not in the same transaction
  (`src/server/sync.ts:74-75`). A failure between leaves orphan days (harmless; the device removes them too).
- Online-only mode (IndexedDB unavailable, B68 E3) is never said (`account.ts:49` sets `onlineOnly`; no UI reads it);
  changes then live in memory until pushed.
- Special stitches / presets: a failed local write removes the item from the list without a word
  (`src/editor/sync/open.ts`, `overlaid().put` → `applyWhenOpen` → `false`, not shown).
- Arrays in a project (`events`) are patched as a whole: two devices adding an event on the same item → the last one
  wins, told as B2. Acceptable, but with H1 the "Keep theirs" is broken there too.

---

## What B68 promised and what the code does

| B68 step | State | Notes |
|---|---|---|
| 0a–0d | ✓ | ids, unknown fields kept (`keepUnknown`), text limits |
| R1–R5 | ✓ | lint forbids `stitchwork` outside `brand.ts` / `storageKey.ts`; old files open (`frozenFixtures.test.ts`) — but see M1 |
| 015–018 | ✓ | per-user counter by trigger, tombstones, token, `picture_uses` |
| A (server) | ✓ mostly | pull, push over rev, codes, manifest, batch, streaming download. Missing: upload over 4.5 MB (M6), pattern `rev` on delete (H3) |
| B (engine, all kinds) | ✓ with gaps | every kind moved; notices (H1, H2); editor threads (H4); tab read-only on stash only (M3); fuzz stash only (M7) |
| C (service worker) | ✓ | update path (M4) |
| D (patterns into per-owner DB) | ✓ with gaps | M1, M2; pattern headers from the pull unused (H3) |
| 019 (drop old tables) | not done | as planned (asked first) |
| §15 first pull P3/P4 | partly | no space check, no question (M8) |
| §13.1 D3, E2, E3, E4 | not built | L1, L2, L3 |
| §20 storage roles | ✓ | registry + lint + I13 e2e |

## The changes after B68 (steps E, F, Shopping hidden)

- **E (installed app downloads everything):** follows the model — records through the engine's first pull, patterns and
  pictures through their own protocols, resumable. Gaps: M8, and it has no unit test (only the e2e).
- **F (one app document):** follows the model (nothing asked of the server between pages; works offline). Cost: M5.
  The client router is a small wrapper over next-intl's and only changes `Link` / `useRouter` inside the app.
- **Shopping hidden:** a nav flag; the page stays reachable by address and in `AppRoot`. Fine.

## Data: storage, sync, conflicts, migrations

Fine:
- One transaction for the item and its outbox entry (`ownerDb.ts:87-115`, tested with a failing write).
- Per-user counter taken in the write's transaction (trigger, 015): a pull can't skip a row.
- Lost answers are applied once (`recent_changes`, the last 50 change ids per row; `src/server/push.sql.test.ts`).
- Server copy wins on refusal; refused changes kept in Problems with Retry / Discard.
- `.xbird`: old files frozen in tests; readers take both names; `XBIRD_VERSION` unchanged.
- Schema guard both ways (`x-schema` on push; `v > SCHEMA` on pull).

Not fine: H1, H2, H3, M1, M2, M6 above. Multiple tabs: correct by design (lock + shared outbox), but a write in
another tab between the leader's outbox read and its write can briefly hide that change until the next push (it is
kept and pushed; seen as a flicker) — code, not reproduced; not worth a fix before M7's two-tab fuzz shows it.

## Offline and the installed app

Fine (ran): never installed → one "install the app" page offline; installed → the whole app opens offline, every
page, both languages; the editor stays editable in a tab; stash changes kept through a reload offline and sent when
back; the status slot never moves.

Not fine: M3, M4, M8, and H4 (no own threads in the editor offline).

## Boundaries — what adding a feature touches

**A new record kind** (say "kits"): `core/items/items.ts` (one line + a `clean` in core), `ENGINE_KINDS` in
`editor/sync/account.ts` (a second list of the same kinds — could be derived from `ITEM_KINDS`), a store
(`recordStore("kit")`, one line), its page, `sync.kinds.kit` in both message files. The server needs nothing. That is
good. The traps: the notice actions (H1) and `nameOf` in `SyncStatus.tsx` assume stash; the fuzz test won't cover it
(M7).

**A new page**: `core/nav/pages.ts`, a line in `AppRoot`'s `PAGE`, `ui/app/titles.ts`, the service worker picks it up
from `PAGES`. Plus its `layout.spec.ts` entry. Fine.

**A new field on a project**: `cleanProject` + the UI; unknown fields survive older apps. Fine.

Module sizes: `engine.ts` 672 lines is the largest new module and still reads as one thing; `createEditor.ts` and
`library.ts` (464) mix the editor with account plumbing (`setAccount`, `forgetAccountHere`, `moveToAccount`) — they
would shrink with H4 and L1. No rewrite is needed.

## Speed

`pnpm test:perf load` on `81e16f1`, production build, the same set-up as B68 §19.3 (Apple M4 Pro, Chrome, CPU 4×
slower, slow 4G), **3 runs** (B68 used 5). ms from the start of navigation; "first paint" is FCP.

| Page | first paint (B68 baseline 1 000–1 300) | content cold 0 / 1.5 s | content warm 0 / 1.5 s | B68 after stash: warm 0 / 1.5 s |
|---|---|---|---|---|
| Projects | 3 328–3 656 | 5 189 / 9 364 | 4 129 / **4 111** | 4 224 / 7 045 |
| A project's page | 3 328–3 672 | 5 583 / 11 314 | 4 637 / **7 527** | 4 876 / 8 949 |
| Floss (stash) | 3 340–3 676 | 5 605 / 9 883 | 4 534 / 5 412 | 4 588 / 7 202 |
| Patterns | 3 332–3 656 | 4 038 / 7 097 | 3 734 / **6 733** | 4 141 / 6 936 |
| Ordering | 3 336–3 552 | 5 203 / 9 433 | 4 250 / **4 233** | 4 694 / 8 609 |
| Editor 500 × 650 | 3 340–3 520 | 6 544 / 8 086 | 5 300 / 5 296 | 5 391 / 5 435 |

What it says:
- **The local-first promise holds where the data is records:** warm Projects and Ordering show the same content with a
  server answering at once or in 1.5 s (I12). Floss is close (+0.9 s).
- **First paint went from ~1.1 s to ~3.4 s on every app page** — the cost of M5. Content times barely moved, so the
  person waits about as long, but looks at a blank page for most of it instead of the bar and skeletons.
- **M9 (Medium, ran): the pattern list still waits for the server on every open.** Warm, Patterns is 3.0 s slower and a
  project's page 2.9 s slower when the server is slow. `withAccount.list()` asks the account each time
  (`src/persistence/cloud/accountPatterns.ts`, `list`), and the pull's pattern headers (H3) aren't kept locally. Fix:
  keep the account's pattern headers in the owner database from the pull (the same work as H3) and list from there;
  the account list becomes a background check. Effort M, after H3.
- Cold opens with a slow server are still 9–11 s: the session and the first pull in a row (B68 W7). Not new.

## Tests — what's uncovered or flaky

- **T1** (M7): engine fuzz covers only the stash; no two-tab fuzz; no patch / delete-with-children.
- **T2**: no test for H1 (notice actions on a non-stash kind), H2 (hidden tab), H3 (pattern rows in the pull — the
  test server always sends none), M1 (writes to `stitchwork` after the move), M2 (owner change without Sign out).
- **T3 (flaky)**: `src/editor/perfBudget.test.ts:69` ("what to buy … confetti sweep") failed in the full `pnpm test`
  (810 ms vs 600 ms budget) and passed alone (1 run each). A time budget in the parallel suite: move the budget tests
  to their own run (`pnpm test:perf`) or run that file with `--no-file-parallelism`.
- **T4**: `backfill.ts` has no unit test (only `offline.spec.ts`); resume after a failed batch and the "pending here"
  guard aren't covered.
- **T5**: `layout.spec.ts` measures shift, not blank time — it can't see M5. Add a first-paint check (the bar visible
  before scripts run) once M5 is fixed.

---

## Staged plan

Each stage ends with its checks green, plus `pnpm typecheck`, `pnpm lint`, `pnpm test` and the e2e that cover it. The
guardrails below apply to every stage; each stage adds its own.

### Guardrails for the agent implementing this plan

**Before starting**
- Read this file's finding for each item of the stage, then the code it cites. The line numbers are from `81e16f1`;
  find the code again by name if it moved. If what the code does differs from the finding, stop and say so — don't fix
  a finding that isn't true any more.
- Read `CLAUDE.md` (the UI rules) and `AGENTS.md` (this Next.js differs from what you know: read
  `node_modules/next/dist/docs/` before touching routes, layouts or rendering — Stage 6's server-drawn shell above all).
- One stage at a time, in order. Stage 1 before anything else. Don't start a stage while the last one's checks are red.

**Stop and ask the person before**
- Anything that changes the shape of stored data — records in `user_items`, the local databases' stores or `VERSION`,
  `.xbird` files, localStorage keys — beyond what the stage's "What breaks stored data" line says. Raising `SCHEMA` or
  `XBIRD_VERSION` is always asked.
- Any SQL migration, and any script that writes to a database or the bucket. Local work uses the Neon **dev** branch
  only: check `.env.local` names `br-purple-cloud…`, never `br-soft-king…` (production). Production is touched only at
  release, with the person (`.claude/skills/release/RELEASING.md`).
- Removing a route, a table, a named change, or a localStorage key that old apps read. Stage 7 (019) is asked as a
  whole.
- A decision listed under "Decisions for you" that hasn't been made (D1 before M3, D2 before H3's conflict case, D3
  before M6, D4 before M8). Build the part that doesn't depend on it; leave the rest.
- Anything outside the stage's findings. Note it at the end of this file under a new "Found while implementing"
  heading instead of fixing it.

**Never**
- Lose or hide a change a person made to make a test pass. Every change is in the account, in the outbox, or in
  Problems (I1) — after your change too. If a fix seems to need dropping something, stop.
- Make a merge, a delete or a "newer wins" decision in only one place when there are two (the engine and the server, a
  tab and the installed app). Write it once in `core/`, used by both.
- Write a second path for the same data. A kind goes through the records engine; patterns through their own protocol.
  No direct `fetch` to `/api/items`, `/api/threads` or the old routes from new code.
- Edit `index.html`, the frozen fixtures (`tests/fixtures/legacy/*`, `xbird-v1*.xbird`, `1.oxs`, `1.json`) or the
  contract recordings in `src/server/__contracts__/` to make a test pass.
- `eslint-disable` a rule, loosen a lint rule, skip or `.only` a test, or raise a time budget to get green.
- Kill processes by name (`pkill -f …`): stop only the server you started, by its PID. The person's own `next dev`
  usually runs on :3000; e2e use :3200.
- Commit files that aren't the stage's, or commit without being asked. One commit per finding where it fits, its
  message naming the finding (`B69 H1: …`).

**How to build**
- Every UI change follows `CLAUDE.md`: kit parts only, `Async` for anything that comes later, busy → toast for actions,
  nothing shifts, motion from the kit. New texts in `messages/en.json` and `messages/uk.json`, short.
- Every bug fix starts with a test that fails on the code as it is (a unit, an engine test with `SyncServer`, or an e2e),
  then the fix. Say in the commit which test proves it.
- Teach `tests/support/syncServer.ts` whatever the real server does that a fix relies on (pattern rows in the pull,
  `rev` on delete): the tests must meet the same rules as `src/server/sync.ts`.
- Keep the old-client paths working until Stage 7: an older tab or installed app may write through them during the
  release.

**Before calling a stage done**
- Its checks (below) green, plus `pnpm typecheck`, `pnpm lint`, `pnpm test`, and the e2e specs that touch what
  changed — always `sync.spec.ts`, `stash.spec.ts`, `offline.spec.ts` and `layout.spec.ts` for anything in sync,
  storage, the status or a page. The full e2e stress run (`--repeat-each`) only before a release.
- Say what was checked and how, what wasn't, and any check that failed — with its output. Mark each finding done in
  this file (✓ and the commit), or say why it isn't.

### The stages

**Stage 1 — nothing a person did gets lost (H1, H2, M1).** Before any release of this branch.
**✓ Done 2026-12-10** — H1, H2 (`B69 H1, H2` commit), M1 (`B69 M1` commit). typecheck, lint, 1 700 unit, e2e sync /
stash / offline / layout / patternDb / storage (43) green. M1: `stitchwork` is now deleted only after 30 days with
nothing new in it (a blocked delete or version probe stays queued in Chrome and freezes every later open).
- Notices carry the item's kind; actions write that kind; B2–B4 kept in `problems` with the item's copy, shown in
  every tab; `stitchwork` re-copied while it exists, newer wins.
- Checks: e2e — a project deleted on device B while A changed it in a **hidden** tab → A's Problems shows it, Restore
  brings the project back on both devices; Keep theirs on a want restores the other device's value; fuzz invariant
  "every dropped entry is in problems" green over the fixed seeds; `patternDb.spec.ts` — write to `stitchwork` after the
  move, reload → the newer drawing is there.
- Guardrails:
  - Problems is a store of the local database: adding fields to its entries is fine; the stores themselves and
    `VERSION` stay as they are. If a new store seems needed, ask.
  - The `stitchwork` re-copy never deletes anything newer than what it copied, and deletes the old database only after
    the check that nothing newer is left. Test it with a guest (signed out) — that's where it loses data today.
  - Don't change what `merge` / `rebase` decide; only where their dropped entries go. The fuzz seeds must stay green
    unchanged.

**Stage 2 — patterns follow other devices (H3, M2, M9).**
**✓ Done 2026-12-10** — H3, M2, M9 (`B69 H3, M2, M9` commit). D2: keep the edit — no dialog; the pattern comes back
with a notice. typecheck, lint, 1 706 unit (the T3 time budget failed once in the full run, passed alone), e2e 164 ✓.
`load.perf.ts` (3 runs, warm at server 0 / 1.5 s): Patterns 3 717 / 3 702 ✓. A project's page 4 655 / 6 149 ✗ — only
its preview picture: without that condition 4 276 / 4 281. The test's mocked routes bypass the HTTP cache the preview
route relies on (versioned, cached for good), so it isn't measurable there.
- The pull's pattern rows applied and kept as local headers (the pattern lists read them); `rev` bumped on delete;
  owner change without Sign out keeps account copies in their owner's database.
- Checks: SQL test — a save over the pre-delete rev gets 409; engine / e2e — a pattern deleted on B disappears from A's
  list, and from the installed app, unless it has unsent changes (then the dialog); `load.perf.ts` — warm Patterns and
  a project's page within 100 ms at server 0 and 1.5 s (I12); e2e — session ends (pull answers
  401, session null), another account signs in → none of the first account's patterns in its list.
- Guardrails:
  - Needs D2. A pattern with changes not sent yet is **never** removed by a pull — it goes to the conflict dialog.
  - Patterns keep their own protocol (whole document, `rev`, the conflict dialog, live editing). Don't move them into
    the records engine or its outbox; only read their rows from the same pull.
  - The `rev`-on-delete change is in `putPattern` / `deletePattern` and their SQL tests; no migration. If one seems
    needed, ask.
  - The owner move must never delete a pattern the account doesn't have (`accountRevs` without a rev): those stay with
    whoever is here, as today.

**Stage 3 — one path per kind (H4, L1).**
**✓ Done 2026-12-10** — H4, L1 (`B69 H4, L1` commit). typecheck, lint, 1 701 unit, e2e 165 ✓; no `accountThreadApi`
left in `src`; `persistence/cloud` has patterns, pictures, access, usage, sync only. `account.signedIn` stays until 019.
`pnpm test:coverage` is below its minimums for `src/editor` and `src/persistence` — as already on `81e16f1`.
- Editor inventory and Move to account on the engine; dead clients and no-ops removed; `stash.ts` on `recordStore`;
  `deleteOwnerDb` after account deletion.
- Checks: `grep -r accountThreadApi src` → nothing outside the old route's own test; e2e — installed, offline, the
  editor's key offers own threads; a thread added in the editor offline appears on the Floss page after reconnecting;
  `src/persistence/cloud` has only patterns, pictures, access, usage, sync.
- Guardrails:
  - Delete only browser code. The old **routes** and **tables** stay (Stage 7); their contract tests stay green.
  - `stash.ts` on `recordStore` keeps the stash's named changes (`stash.step` and the rest) — never replaced by
    `patch`, or two devices' −1 skein stop adding up. The stash e2e and fuzz stay green unchanged.
  - Before deleting a "dead" file, `grep` for it in `src`, `tests` and `scripts`; delete its tests with it, and check
    the coverage minimums (`pnpm test:coverage`) still pass.

**Stage 4 — a new release can't hurt old installed apps (M10).** Before the first release that adds a field.
**✓ Done 2026-12-10, but one check can't pass** — M10 (`B69 M10` commit). typecheck, lint, 1 715 unit, e2e 165 ✓.
**Skew Protection is off** and the Vercel team is on the Hobby plan, which doesn't include it: not changed.
- The `SCHEMA` and `XBIRD_VERSION` rules written down; pattern files keep unknown fields; the guard on change names;
  contract tests for the sync routes; Skew Protection checked.
- Checks: `RELEASING.md` has both rules; a test — a `.xbird` with an unknown top-level field opens, is edited and saved
  through the editor's path, and the field is in the saved file (and in the account's copy); the change-names test fails
  when an entry is removed from the registry; the sync contract tests pass against a record without a newer optional
  field and a pull page of the current shape; the Vercel project shows Skew Protection on.
- Guardrails:
  - Don't raise `SCHEMA` or `XBIRD_VERSION` here: this stage writes the rules, it doesn't use them.
  - Keeping unknown pattern fields must not change how known fields are read or written: every existing format test,
    the frozen fixtures and the `.oxs` round trips stay green unchanged.
  - Skew Protection is a Vercel project setting: look, report, and ask before changing it.

**Stage 5 — the installed app updates and downloads sensibly (M4, M8, L2).**
**✓ Done 2026-12-10** — M4, M8, L2 (`B69 M4, M8, L2` commit). D4: ask over 200 MB, on Save-Data or cellular. The answer
is kept in the owner database's `meta` (a new `pictureChoice` entry). typecheck, lint, 1 718 unit, e2e 169 ✓. The
download question and the no-room stop have a unit test for the decision only, not an e2e.
- Reload that really updates; a ready update in the status; space check and the big-download question; the two
  IndexedDB tab messages.
- Checks: e2e — a new build deployed under a running installed app → the status says Update → one click → new version
  (served by the new worker); unit — over 200 MB → asks, under → doesn't; e2e — two tabs, one on a raised `VERSION` →
  the other says reload.
- Guardrails:
  - Needs D4 for the threshold.
  - The service worker never takes over a running window by itself: a new version waits for Reload or every window
    closing, as today. Never cache `/api` answers other than the thumbnails it already keeps.
  - The e2e with a raised `VERSION` raises it in the test only; the real `VERSION` stays 2.

**Stage 6 — speed and tests (M5, M6, M7, T3–T5).**
**✓ Done 2026-12-10, with the gaps below** — M5 + T5, M6, M7, T3, T4 (a commit each). typecheck, lint, e2e 170 ✓;
10 full `pnpm test` runs, 1 766 ✓ each.
- M6 (D3): the biggest pattern in the dev branch is 30 KB, a 500 × 500 chart about 1 MB → a limit and message, no
  signed upload. Checked by a unit test, **not on a preview deployment**.
- First paint **1.0–1.4 s** (was 3.3–3.7 s): ≤ 1.3 s on Projects, a project, Floss, the editor; **Patterns 1.39 s and
  Ordering 1.38 s are just over**. Warm Patterns' content is ~0.25 s later than before the shell.
- `layout.spec.ts`: the sync slot test now watches every frame from the first paint, with the "signed in last time"
  mark set (without it, a first-ever visit's bar still shifts once the session answers, as before).

`pnpm test:perf load`, 3 runs, ms (first paint · content cold 0 / 1.5 s · content warm 0 / 1.5 s):

| Page | before (stages 1–5) | after M5 |
|---|---|---|
| Projects | 3 676 · 5 244 / 9 293 · 4 151 / 4 165 | 1 028 · 5 012 / 9 388 · 4 224 / 4 263 |
| A project's page | 3 584 · 5 634 / 11 235 · 4 657 / 6 171 | 1 020 · 5 317 / 11 135 · 4 697 / 6 276 |
| Floss (stash) | 3 608 · 5 650 / 9 876 · 4 566 / 5 415 | 1 256 · 5 237 / 9 856 · 4 682 / 5 413 |
| Patterns | 3 704 · 4 161 / 7 164 · 3 681 / 3 684 | 1 388 · 4 280 / 6 995 · 3 961 / 3 922 |
| Ordering | 3 568 · 5 208 / 9 447 · 4 257 / 4 277 | 1 380 · 5 207 / 9 561 · 4 364 / 4 310 |
| Editor 500×650 | 3 544 · 6 576 / 8 192 · 5 326 / 5 309 | 1 260 · 6 605 / 8 066 · 5 366 / 5 364 |
- The app shell drawn on the server; the upload size handled; fuzz with projects, wants, two tabs; perf budgets out of
  `pnpm test`.
- Checks: `pnpm test:perf load` — first paint of app pages back to ≤ 1.3 s (as before F); a 6 MB pattern saves to the
  account on a preview deployment (or gets the clear "too big" message); 10 full `pnpm test` runs without a perf fail.
- Guardrails:
  - The server's shell is the same for every app address (the installed app serves one saved copy for all of them):
    nothing in it may depend on the address, the session or any data. `offline.spec.ts` stays green.
  - Needs D3 for the upload. A signed upload of pattern documents is a new path: ask before building it.
  - Run `load.perf.ts` before and after with the same set-up (B68 §19.3) and add both tables here.
  - Moving the time budgets out of `pnpm test` keeps every budget and its number; they still run in `pnpm test:perf`.

**Stage 7 — 019** (after a release with no old clients): drop the old tables and routes, asked first.
**Not started** (stopped after stage 6, as asked): it needs a release of this branch with no old clients first.
- Guardrails: ask first, with the evidence that no old clients are left (no writes through the old routes for a full
  release). The migration runs on the dev branch first; production only at release, with the person. A MAJOR note in
  the release.

---

## Decisions for you

- **D1 — offline in a browser tab: read-only, or not?** Today only the stash's buttons lock (M3). The outbox keeps
  everything, so locking protects only against long offline work in a tab that Safari may clear after 7 days.
  *Recommendation:* drop the lock (simpler, one rule: "it saves on this device and syncs when back"); keep the
  "install the app" hint in the offline toast.
- **D2 — a pattern edited on one device and deleted on another:** keep the edit (bring it back, with a notice) or keep
  the delete (the edit goes to Problems with Restore)? *Recommendation:* keep the edit and say so — losing drawing work
  is worse than an unwanted pattern coming back.
- **D3 — big patterns (M6):** check the largest real `.xbird` first. If none comes near 4.5 MB, a clear limit message is
  enough for now; else the signed upload.
- **D4 — downloading pictures on the installed app (M8):** the threshold to ask (B68 said ~200 MB), and whether a
  phone asks always.
- **D5 — when to release the branch:** Stage 1 is the minimum before a release; Stages 2–3 are strongly advised
  (H3, H4 are visible to anyone with two devices).

## What breaks stored data — separately

Nothing in Stages 1–6 changes the shape of stored data or `.xbird` files.
- **Stage 4 (M10)** changes what an old-to-new round trip keeps: pattern files keep fields this app doesn't know —
  nothing removed, files stay readable by every app since R4a; no `XBIRD_VERSION` raise.
- **Stage 2** changes the server's behaviour on deleted patterns (`rev` bumped on delete): additive, no migration;
  older tabs saving over a deleted pattern get 409 instead of silently restoring it — the intended change.
- **Stage 1 (M1)** changes how the `stitchwork` move decides which copy wins — browser data, read-both, nothing removed
  earlier than today.
- **Stage 7 (019)** drops five tables and their routes: breaks only browser tabs older than this branch. **Ask first**
  (memory rule), MAJOR note.
- Raising `SCHEMA` (not planned here) stops sync on older installed apps until they update — only for incompatible
  changes (M10), and fix M4 before the first raise.

---

## Found while implementing

- Stage 1: `stash.order` sets `orderedAt`, so two devices ordering the same colour raise B2 ("also changed — kept
  yours"), now kept in Problems too. Probably should be silent.
- Stage 1: Restore it brings back a deleted project, not its progress days (they are deleted with it).
- there is no restore oppotrunity for the projects in the first place 
- Stage 1: the installed app's panel can read "0 items couldn't be downloaded" (backfill `failed` with nothing failed).
- Stage 2: the sync toasts (notices, Problems) don't show in the editor — it has no `PageToast`; only the status word.
- Stage 2: a pattern tombstone purged after 90 days never reaches a device offline that long: its copy stays, listed as
  only on this device.
- Stage 3: `pnpm test:coverage` fails its minimums on `81e16f1` already (`src/editor/**` lines 84 % of 94 %, and more).
- `flows.spec.ts` "Floss: the whole catalogue…" fails now and then (the list counted before its rows are drawn):
  2 of 120 on `81e16f1` too.
