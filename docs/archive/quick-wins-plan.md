# Quick wins — implementation plan

> From `BACKLOG.md` §2 "Quick wins" (2026-12-14). Written for an agent that implements all of it, one item at a time,
> **easiest first**. Branch: `offline-first`. Line numbers are from `541ebe2`; find code again by name if it moved.
> If the code does something other than what an item says, stop and say so — don't fix what isn't true any more.

## Status (2026-12-14)

Implemented, not committed. Checks: `pnpm typecheck`, `pnpm lint`, `pnpm test` (1789 passed), e2e `offline`, `sync`,
`stash`, `patternSync`, `patternDb`, `update`, `layout`, `storage`, `prices`, `editor`, `flows`, `room` (new),
`readerCheck` — 182 passed.

| Item | State |
|---|---|
| QW1 offline toast | ✓ done — `ui/common/syncMoments.ts` (said once per tab, only on a seen online → offline) |
| QW2 order anything | ✓ done — `orderable()` in `ShopControls.tsx`: one step of the unit when nothing's needed |
| QW3 picture formats | ✓ done — `platform/pictures.ts` (formats by their bytes; TIFF/HEIC to PNG where the browser reads them) and `platform/tiff.ts` (`utif2`, D1 approved 2026-12-14, the only file that imports it) for TIFF elsewhere; HEIC outside Safari is said to be unreadable |
| QW4 pattern not on device | ✓ done — the list checks before opening offline (`lib.openable`); the editor goes back to the list instead of showing the demo (`Arrival.back`) |
| QW5 limits everywhere, offline | ✓ done — `core/access/room.ts` (rule, 5 MB overshoot), `editor/room.ts` (room on the device), `persistence/cloud/roomLedger.ts`, `ui/common/RoomDialog.tsx`; SPEC §15.35 rewritten |
| QW6 install from the page | ✓ done — **This device** at the foot of the sync panel (`DeviceSection` in `install/InstallApp.tsx`; moved from the Account page, 2026-12-14). The sync button is now a round badge (kit `IconButton kind="badge"`), the storage pill's height and line |
| QW7 save / update progress | ✓ done — the worker saves 6 at a time, tries a file 3 times, tells every window; bar + toasts in the sync status |
| QW8 Vercel offline bug | ✓ resolved (2026-12-14, said by the person) |
| QW9 mobile | → `docs/mobile-plan.md` (and `docs/premobile-plan.md` before it) |

Deviations from the plan, on purpose:
- QW7: every file stays required (no "optional" help pages / fonts): the fonts are needed for PDFs offline, and the
  existing test "doesn't take a version it couldn't save whole" keeps its promise. Retries make it robust instead.
- QW5: a new project's pattern file that doesn't fit is said inside the New project dialog with the room dialog's words
  (a dialog over a dialog avoided). Unused texts `patternsFull`, `fileFull`, `photoFull`, `photoRoomTitle/Body` removed.
- QW5: the e2e "delete offline, then New → allowed" was dropped — see Found while implementing.
- QW6: the `install.internet` text now says the installed app opens without the internet (it does since B68).

## Guardrails (read first, they apply to every item)

**Read before coding**
- `CLAUDE.md` (UI rules §1–§6) and `AGENTS.md`: this Next.js (16.4) differs from what you know — read
  `node_modules/next/dist/docs/` before touching routes, layouts, route handlers or rendering.
- `docs/archive/b69-audit.md` → "Guardrails for the agent implementing this plan" and "Offline and the installed app". Those
  rules hold here too (no second data path, no `eslint-disable`, no `.only`/skip, no raised time budgets, frozen
  fixtures stay frozen, never edit `index.html`).
- SPEC sections cited per item. When an item changes behaviour, update its SPEC section in the same commit.

**Stop and ask the person before**
- Any change to stored data shape: `.xbird`, IndexedDB stores / `VERSION`, `user_items` records, `SCHEMA`,
  `XBIRD_VERSION`. A **new** localStorage/sessionStorage key is allowed only through `src/core/storageKey.ts` (named,
  documented, cleared by `forgetAccountKeys` if it's the account's) — say so in the commit.
- Any SQL migration or script that writes to a database or bucket. Local work: Neon **dev** branch only
  (`.env.local` names `br-purple-cloud…`, never `br-soft-king…`).
- A new runtime dependency (item 3 needs one — see D1).
- Deploying anything to Vercel production. Preview deploys of `offline-first` are fine for item 8.
- Anything outside the items below: write it under "Found while implementing" at the end of this file instead.

**Never**
- Kill processes by name (`pkill -f`). Stop only servers you started, by PID. The person's `next dev` runs on :3000;
  e2e use :3200.
- Commit unasked, or commit files that aren't the item's (`docs/BACKLOG.md` has the person's uncommitted edits —
  leave it alone). One commit per item, message `QW<n>: …`.

**How to build**
- UI: kit parts only (`src/ui/kit/index.ts`), `Async` for anything that comes later, busy → toast for actions,
  nothing shifts, kit motion only. Every new text in `messages/en.json` **and** `messages/uk.json`, short.
- Every bug fix starts with a test that fails on the current code (unit, engine test, or e2e), then the fix. Name the
  test in the commit.
- Each item done = `pnpm typecheck`, `pnpm lint`, `pnpm test`, plus the e2e specs listed in the item (always
  `layout.spec.ts` when a page, list, or loading state changed). Report what ran, what didn't, and any red output.
- When an item is done: mark it ✓ here with the commit hash.

**Architecture: third-party libraries sit behind our own API**
- A library is imported in exactly **one** module of ours (an adapter), which exposes the app's own small API in the
  app's own types. Everything else calls that API, never the library. Swapping the library = rewriting one file.
- Adapters live by what they touch: browser/file/decoding → `src/platform/` (e.g. `src/platform/tiff.ts` for QW3),
  server → `src/server/`. No library types leak out of the adapter (no `import type … from "utif"` elsewhere).
- Heavy libraries load lazily **inside** the adapter (`await import(…)`), so callers stay synchronous-looking and the
  main bundle stays small.
- The adapter has its own unit test against our API (not the library's), so a replacement must pass the same test.
- Record each library in `NOTICE.md` (name, licence, which adapter uses it). Existing libraries already follow this
  where they're used (`pdfjs-dist` behind `src/platform/pdf.ts`) — keep it that way; don't add a second import site.

## Decisions for the person (ask before the item that needs it)

- **D1 (item 3) — approved 2026-12-14: `utif2`.** TIFF decoder dependency. Proposed: `utif` (MIT, no deps, ~50 KB, lazy-loaded only for TIFF).
  Alternative: `tiff` (MIT, larger). HEIC is **out of scope** (needs a ~1 MB wasm decoder; Safari opens HEIC natively).
- **D2 (item 9)** — mobile: separate component set vs. mobile layouts of the same pages; what the phone shows
  (proposed: Patterns read-only, Projects + progress tracking, Stash/Shopping; no editor); the "blackout" offline look.
  Item 9 is not a quick win: only its Step 0 (a written design) belongs in this round unless the person says otherwise.
- **D3 (QW5) — decided 2026-12-14: soft space limit, capped.** An upload is allowed while `used < max` **and**
  `used + size <= max + 5 MB` (`OVERSHOOT`, in `core/`). So the last upload may go over by at most 5 MB; a 200 MB file
  at 149 of 150 MB is refused. Once `used >= max`, every new upload is refused. Patterns stay hard: 20 means 20.
- **D4 (QW5) — decided 2026-12-14: classic, built from what exists.** One modal, the shape of today's
  `PhotoRoomDialog`: title "No room for this …", one body line with used / max (and the size) and what to remove,
  buttons **OK** (primary, closes) and **Manage patterns** (→ My patterns). Reword the existing texts rather than
  inventing new tone; a Pro mention only as the existing plan card on the Account page, not in the dialog.

---

## QW1 — "You're offline" toast after every navigation · XS

**Cause (verify):** `useSyncToasts` in `src/ui/common/SyncStatus.tsx:281` keeps "already said offline" in a `useRef`
(`net`, line 285). `SyncStatus` remounts with each page's header, the ref starts at `offline: false`, the first status
is `offline` → the toast again (line 312–314). Full-document pages (landing, help) reset it too.

**Fix**
- Move the `net` state out of the component: a module-level `WeakMap<SyncEngine, …>` like `said` (already used for
  problems, line 288).
- Toast only on an **observed transition** online → offline during this document's life. Starting offline (a reload,
  a server page) gets no toast — the bar's "Offline" word already says it.
- Keep "back online" toast (line 317) working with the module state.

**Files:** `src/ui/common/SyncStatus.tsx`. Texts unchanged (`sync.wentOffline`, `sync.wentOfflineTab`).
**Test:** e2e in `tests/e2e/offline.spec.ts`: go offline, navigate between 3 app pages → exactly one toast. Unit test
if the logic is pulled into a pure helper.
**Checks:** `offline.spec.ts`, `sync.spec.ts`.

## QW2 — Shopping view: order anything · XS–S

**Wanted:** the view (Gallery / Stash / Shopping) decides the **controls**; the side filters decide **what's listed**.
Switching to Shopping still turns on "To buy" once (keep that), the person can turn it off and **order any colour**.

**Cause:** filters already toggle (`ThreadsApp.tsx:270`, `FabricsApp.tsx:191`). The blocker is the Order button:
`ToBuyButtons` → `GetButtons disabled={b.n <= 0}` (`src/ui/stash/ShopControls.tsx:109`); `n` comes from
`useToBuy` (line ~80): the shopping list's amount, else `need` — 0 for a colour nothing needs and not on the list.

**Fix**
- In `useToBuy`, when nothing is listed and `need` is 0, the amount to order is one step: `WANT_STEP[unit]`
  (`src/core/stash/wants.ts`). Show it in the `Stepper` as the value used (not only a placeholder), so what Order will
  record is visible. Changing the stepper still puts it on the list (existing behaviour).
- Ordering a colour that isn't on the list must **not** add it to the list (`getColour` in `src/editor/orders.ts:85`
  already only clears listed ones — confirm).
- Same for beads (all bead units: skeins/packs/loose/grams via `needIn`, `ShopControls.tsx:204`) and check Fabrics:
  `FabricShopRow` / `FabricToBuy` (`ShopControls.tsx:240`, `:~155`) — a fabric with no project need should still
  offer a size (the usual cuts, `cutsFor`) and Ordered.
- Don't change the view → filter auto-apply (`ThreadsApp.tsx:290`, `FabricsApp.tsx:213`).

**Files:** `src/ui/stash/ShopControls.tsx`, maybe `src/ui/threads/ThreadsApp.tsx`, `src/ui/fabrics/FabricsApp.tsx`.
SPEC: B61 shopping section (search SPEC for "Shopping view").
**Test:** e2e in `tests/e2e/stash.spec.ts`: Floss → Shopping → turn "To buy" off → a colour with no need → Ordered →
🚚 shows, toast with Undo; same for a bead. Unit for the amount rule if extracted.
**Checks:** `stash.spec.ts`, `prices.spec.ts`, `layout.spec.ts` (row controls must not change height when the button
becomes enabled).

## QW3 — More picture formats, TIFF included · S (needs D1)

**Today:** pickers take `image/*` (`src/ui/home/HomeApp.tsx:237`, `src/editor/commands/registry.ts:111`, `PICTURES`
at `:197`, `src/ui/projects/parts.tsx:65`), and decode through the browser: `loadImage` (`src/platform/images.ts:5`,
`new Image()`), `createImageBitmap` (`src/workers/straightenImage.ts:14`, `src/ui/projects/Share.tsx:72`,
`src/ui/dialogs/PdfChartDialog.tsx:62`). Chrome/Firefox can't decode TIFF → the import fails. `isImageFile`
(`src/platform/files.ts:36`) trusts `file.type`, which is empty for `.tif` on some systems.

**Fix**
- `src/platform/images.ts`: one entry `decodablePicture(file: Blob & { name?: string }): Promise<Blob>` — TIFF
  (by type `image/tiff`, extension `.tif/.tiff`, or magic bytes `II*\0` / `MM\0*`) is decoded with the D1 library
  (dynamic `import()`, first page, any bit depth → RGBA8) onto a canvas → PNG blob; any other picture is returned as is.
- Route **every** picture entry through it before decoding: image → pattern (`openImageDialog`,
  `src/editor/actions/importExport.ts:286`), drop/paste (`importExport.ts:297`, `pastedImage` in `files.ts`),
  references and underlay (`addReferenceFromFile`, `src/editor/createEditor.ts:456`; `addFromFile`,
  `src/editor/underlay/UnderlayService.ts:153`), the project photo (`parts.tsx:65`).
- `isImageFile`: also true for known picture extensions when `type` is empty (`tif, tiff, webp, avif, gif, bmp`).
- Pickers' `accept`: keep `image/*` and add `.tif,.tiff` explicitly (some OS pickers hide them otherwise).
- A picture the browser still can't decode (HEIC in Chrome, a broken file): a clear error toast naming the format
  (new text, e.g. `toasts.pictureFormat` "Can't open this picture format (HEIC). Save it as JPG or PNG."), never a
  silent failure.
- NOTICE.md: credit the library and its licence. Offline: the lazy chunk lives in `.next/static`, so the installed
  app saves it (no SW change needed — verify in `buildAssets`).

**Files:** `src/platform/images.ts`, `src/platform/files.ts`, `src/editor/actions/importExport.ts`,
`src/editor/commands/registry.ts`, `src/ui/home/HomeApp.tsx`, `src/ui/projects/parts.tsx`,
`src/editor/createEditor.ts`, `src/editor/underlay/UnderlayService.ts`, `messages/*.json`, `NOTICE.md`, `package.json`.
**Test:** unit for format sniffing and TIFF → PNG (a tiny 2×2 TIFF fixture under `tests/fixtures/`, not in `legacy/`);
e2e in `editor.spec.ts` or `flows.spec.ts`: import a `.tif` → the image dialog opens with it.
**Checks:** `editor.spec.ts`, `flows.spec.ts`.

## QW4 — A pattern not on this device, offline: error, stay on the list · S

**Today:** tiles link straight to the editor (`openHref`, `src/ui/home/HomeApp.tsx:290`; also
`src/ui/projects/parts.tsx:114`, `src/ui/projects/ProjectFiles.tsx:66`). In the editor `openFirst`
(`src/editor/createEditor.ts:230`) fails to load → `toasts.openFailed` → returns false → `showDraft` shows the draft
or the **demo bird** (`createEditor.ts:212`). So the person lands in the editor on the wrong pattern.

**Fix (both layers)**
1. **Before navigating** (the list): a pattern whose body isn't on this device while offline doesn't open. Add a
   cheap local check — e.g. `onDevice(id): Promise<boolean>` on the local pattern store (`src/persistence/local/
   patternDb.ts` / the browser library; expose through `src/persistence/ports.ts` as optional, like `catchUp`).
   `where === "account"` (`PatternSummary.where`, `ports.ts:19`) plus no local body plus offline (`navigator.onLine`
   false, or the engine's `offline` state) → click shows an error toast (new text, e.g. `home.notOnDevice` "This
   pattern isn't on this device yet — open it once online.") and stays. Use a click handler on the `Tile` link
   (`preventDefault`), not a disabled-looking tile that appears later (§4: no shift). Optional, if cheap and stable
   from first paint: a small "cloud only" mark on such tiles — only if it doesn't move anything.
2. **In the editor** (direct links, a stale tab): when the intent is `open` and loading fails, **don't** fall back to
   the draft/demo. Show the error toast and go back to the patterns page (`router.replace` to the patterns path, or
   `history.back()` when the previous entry is the app). Keep the draft untouched.
- Same rule for the project's "Open pattern" (`parts.tsx:114`) and `ProjectFiles.tsx:66`.

**Files:** `src/ui/home/HomeApp.tsx`, `src/ui/common/Tiles.tsx` (if the click hook goes there), `src/ui/projects/
parts.tsx`, `src/ui/projects/ProjectFiles.tsx`, `src/editor/createEditor.ts`, `src/editor/library.ts`,
`src/persistence/local/*`, `src/persistence/ports.ts`, `messages/*.json`. SPEC §15.37 (what the editor opens).
No stored-data change: it only reads.
**Test:** e2e (`patternSync.spec.ts` or `offline.spec.ts`): signed in, a pattern only in the account, go offline,
click it → toast, URL still the patterns page, editor not opened. Second e2e: `?open=<missing id>` offline → back on
the list, draft unchanged.
**Checks:** `patternSync.spec.ts`, `patternDb.spec.ts`, `offline.spec.ts`, `editor.spec.ts`, `layout.spec.ts`.

## QW5 — The account's limits: known and enforced everywhere, offline too · M

> Was "Account storage info offline". Widened (2026-12-14): the storage must keep being counted offline, and every
> way of adding a pattern or a picture must stop at the limit — from the editor, the patterns page or a project,
> online or offline. Effort M: it can be done after QW6 if the agent prefers to keep the order by effort.
> D3 and D4 are decided (see "Decisions for the person").

### What the code does today (assessed at `541ebe2`)

Limits (SPEC §15.35, `PLAN_LIMITS` in `src/core/access/access.ts:85`): free = **20 patterns**, **150 MB** of space
(pattern pictures + project photos and files, one pool — B62; SPEC still says 100 MB: fix the SPEC), pro = 500 /
2 GB. Signed out nothing is limited (everything stays in the browser) — keep that.

**The server is the only real check:**
- Patterns: `putPattern` (`src/server/patterns.ts:122–128`) refuses a pattern with an id the account doesn't have when
  `count >= max` → `403 { error: "patternLimit", max }` (`src/app/api/patterns/[id]/route.ts:41`). Changes to existing
  patterns always go.
- Space: `photoRoom` (`src/server/pictures.ts:107–112`) — `used + size <= max`, else `413 { used, max }`, checked on
  every upload (`pictures.ts:129`).

**The client mostly learns after the fact:**

| Where the person adds | Online today | Offline today |
|---|---|---|
| **A new pattern** — editor: New (`file.new` → `file.create`, `newPattern`), open a file / OXS / PDF chart / picture → pattern / drop (`loadFile`, `loadPdfPattern`, `openImageDialog`, `handleDrop` — `src/editor/commands/registry.ts:90–112`) | **Not stopped.** The pattern is made, edited; its first save is refused by the account → kept in this browser only, toast `toasts.patternLimit` once, status bar "account full" (`saveToLibrary`, `src/editor/actions/importExport.ts:331–345`) | Saved here; refused when the outbox reaches the account later |
| A new pattern — patterns page: New / From PDF / From OXS / From picture / Open .xbird (`src/ui/home/HomeApp.tsx:200–246`, `requestStart` → editor) | Navigates to the editor, then as above | Same |
| Duplicate (`lib.duplicate`, `src/editor/library.ts:259`; menu `HomeApp.tsx:333–350`) | Copy made browser-only, then the `accountFull` notice | Copy made, refused later |
| Project file → Open and edit (`src/ui/projects/ProjectFiles.tsx:36–45, 83`) | **Stopped** (button disabled with a title) — the only pre-check for patterns | Usage unreadable → `!room` → disabled for ever, no reason given |
| Project photo → pattern (`src/ui/projects/parts.tsx:107`) | As the editor | As the editor |
| **A picture** — editor: reference photo, underlay, PDF reference pages, PDF chart source, picture → pattern source (`photoFits` in `src/editor/images/photoRoom.ts`, called from `createEditor.ts:466`, `underlay/UnderlayService.ts:157`, `images/pdfPages.ts:40`, `actions/pdfChart.ts:58`, `actions/importExport.ts:322`) | **Stopped** before it's added: the `photoRoom` dialog | `photoFits` returns true (usage null): added, kept here, refused at upload → one toast `toasts.photosFull` (`createEditor.ts:196`) |
| A picture — projects: a new project with a pattern file (`NewProjectDialog.tsx:134` → `uploadProjectFile`), a project photo (`uploadProjectPhoto`, `src/editor/projects.ts:69–93`) | Refused by the server (413) → `fileFull` notice | The upload fails → "file not saved", no project (these need the network at all — see "Found while implementing") |
| Move to my account (`library.moveToAccount`, `library.ts:444`) | Stops when full (fine) | n/a |
| Reader check (`src/ui/readerCheck/CheckApp.tsx:56,108,201`) | Its own store and "full" | — out of scope, leave it |

**The numbers shown:** `/api/usage` (`src/app/api/usage/route.ts`) via `accountUsageApi` (`src/persistence/cloud/
accountPatterns.ts:154`, a 10 s in-memory cache) → `useAccountUsage` (`src/ui/common/usage.ts`, memory only) for the
header meter (`StorageMeter.tsx`), the account menu (`AccountButton.tsx:127`), the patterns page heading; the Account
page fetches on its own (`AccountApp.tsx:40–43`) and offline shows its skeleton for ever (§2 violation).

**So:** at 20 patterns the 21st is never stopped, from anywhere; it silently becomes "this browser only". Offline,
nothing is stopped and nothing is counted.

### What it should do

1. **One rule, written once** (`core/`), used by the server and the client.
2. **One "room" the client knows at all times**, online or offline: the last account reading + what this device added
   or removed since, kept on the device. Every meter and the Account page read it.
3. **One gate**, asked **before** anything is made or added, from every entry above. When it says no: nothing is
   made, nothing is navigated to, a dialog says why and what to do. Same dialog everywhere.
4. The server keeps checking (two devices offline can both add the 20th — the server refuses the later one, and the
   existing "kept in this browser, account full" path stays as the safety net).

### Steps

**Step 1 — the rule in `core/` (pure, unit-tested).** `src/core/access/room.ts`:
```ts
export interface Room { patterns: number; maxPatterns: number; bytes: number; maxBytes: number; at: number /* reading time */; exact: boolean /* false: offline estimate */ }
export type RoomCheck = { ok: true } | { ok: false; reason: "patterns" | "space"; used: number; max: number; size?: number };
export function canAddPattern(r: Room): RoomCheck;
export function canAddBytes(r: Room, size: number): RoomCheck;
```
The space rule is **D3**: `export const OVERSHOOT = 5 * 1024 * 1024;` —
`canAddBytes` is ok when `r.bytes < r.maxBytes && r.bytes + size <= r.maxBytes + OVERSHOOT`; the meter's share and
"full" use `bytes >= maxBytes` (a share over 100 % shows as 100 %, the text says the real MB). `canAddPattern` is ok when
`r.patterns < r.maxPatterns`. Use it in `putPattern` (`server/patterns.ts:127`) and `photoRoom` (`server/pictures.ts:
111`) — same answers, same status codes and bodies (old clients read them: don't change `403 patternLimit` / `413
{ used, max }`). Tests: `src/core/access/room.test.ts`; keep `patterns.sql.test.ts` / `pictures.sql.test.ts` green and
add the edges: 1 byte under max + a 5 MB file → ok; 1 byte under max + a 5 MB + 1 B file → refused;
exactly at max + a 1 B file → refused; 19 patterns → ok, 20 → refused. `photoRoom`'s 413 body keeps `{ used, max }`.

**Step 2 — the room on the device.** `src/editor/room.ts` (client, no React), replacing the in-memory pieces of
`src/ui/common/usage.ts`:
- **Base:** the last `/api/usage` answer, kept per account in the pattern database's books (`patternBooks`,
  `src/persistence/local/patternDb.ts`, already per owner — like `accountList`, `accountPatterns.ts:61`) with its time.
  Not localStorage: it belongs with the owner's data and goes with "Reset this device" / sign-out the same way. If you
  find it must be localStorage, use a named key in `src/core/storageKey.ts` cleared by `forgetAccountKeys` — and say so.
- **Since the base, on this device:**
  - patterns: `+1` per pattern of this owner saved here whose id isn't in the account list (`accountList`) — new,
    not yet up; `−1` per account pattern deleted here and not yet sent. Derive it from the owner's pattern store and
    `accountList`, don't keep a counter (counters drift).
  - bytes: the sizes of pictures waiting to go up (`pictureSync` state in `accountPictures.ts`, `dirty`) whose ids the
    account doesn't have (`accountPictureApi.has` — the same picture twice counts once); removed pictures don't free
    room until the account says so (the server's 1-hour "on its way" rule makes that safer).
- **Refresh:** online, re-read `/api/usage` on start, after each pattern/picture push and delete (the existing
  `changed()` / `usageRead.forget()` hooks), and when coming back online; the base is then replaced and the local
  deltas fall to what's still waiting.
- **API:** `room(): Room | null` (sync, null only before the first reading ever on this device), `subscribe(fn)`,
  `checkPattern(): Promise<RoomCheck>` and `checkBytes(size): Promise<RoomCheck>` (wait for the store to open, never
  for the network). Signed out: always `{ ok: true }`.
- **No reading ever on this device** (first sign-in while offline): `checkPattern` uses the count of the owner's
  patterns here and the plan's `PLAN_LIMITS` for the plan last seen (default free) — say "exact: false". Never block
  forever on a missing reading.
- Tests: `src/editor/room.test.ts` with `fake-indexeddb` — base + new pattern offline → 21 of 20 refused; delete
  offline → room again; the same picture twice counts once; refresh after push doesn't double count; another account
  on the same device starts from its own base.

**Step 3 — the gate, at every entry (before anything is made).** A single helper the UI calls:
`ensureRoom(kind: "pattern" | { bytes: number }): Promise<boolean>` — false → it opened the room dialog. Put it where
both the editor and the pages can use it (e.g. `src/ui/common/room.tsx` for pages with `showToast`-style access, and
the editor's `ed.openDialog` for the editor). Wire it at:
- Editor: `file.new` / `file.create` (`newPattern`), `file.load`, `file.loadPdf`, `image.open`, `file.drop`,
  `file.newFromOxs`, `file.pickToLoad`, `file.pickPdfPattern`, `image.pick` — **before** the picker opens where
  there is one. A file whose pattern id the account already has is a change, not a new pattern: check after reading
  the id, before loading it.
- Patterns page: every New / From… / Open button in `HomeApp.tsx:200–246` — check before `pickFile` and before
  `requestStart` + navigation; Duplicate (`HomeApp.tsx:333`) before `lib.duplicate`.
- Projects: `ProjectFiles.tsx` Open and edit (replace its own `lib.usage()` room with the store: enabled offline, the
  dialog on click instead of a disabled button with a title); `parts.tsx:107` (photo → pattern); the project's
  "Open pattern" is not new — no check.
- Pictures: `photoFits` (`src/editor/images/photoRoom.ts`) uses the room store, so it works offline; project file and
  photo uploads (`NewProjectDialog.tsx:134`, `uploadProjectPhoto` callers) check `ensureRoom({ bytes })` before
  uploading, so "full" is said as full, not as "not saved".
- **Safety net stays:** `saveToLibrary`'s `r.limit` path and `onFull` stay for the two-devices case.

**Step 4 — one dialog for "no room".** Generalise the existing `PhotoRoomDialog` (`src/ui/dialogs/simpleDialogs.tsx:146`,
hosted by `DialogHost.tsx:43`) into a `RoomDialog` (`Modal`, `narrow`) — classic (D4):
title, one body line, **OK** (primary) and **Manage patterns** (→ My patterns, `Link`/`buttonClass`). Two kinds:
patterns ("No room for a new pattern" — "Your account holds {max} patterns. Delete one to make room.", from the
existing `patternsFull`) and space ("No room for this file" — "Your account uses {used} of {max} MB, and this needs
{size} MB. Remove a reference or delete a pattern to make room.", from `photoRoomTitle` / `photoRoomBody` /
`fileFull`). Replace `PhotoRoomDialog` with it (`type: "photoRoom"` → `type: "room"`; keep the `photo-room` test id or
update its e2e). Offline estimate (`exact: false`): one line "Counted on this device — it's
checked again when you're back online." Used by the editor and the pages (the pages have no `ed.openDialog`: render
it from a small store, as `PageToast` does).

**Step 5 — the numbers everywhere, offline included.**
- `useAccountUsage` → reads the room store (same shape for its callers: `StorageMeter`, `AccountButton`, the patterns
  page heading, `ProjectFiles`).
- Account page (`AccountApp.tsx:40–43, 83`): use the store through `Async` — data from the first paint when a reading
  is kept; offline adds "Counted on this device · last checked {time}" (`tabular-nums`, slot present from first paint
  — §4); no reading at all and offline → `Placeholder kind="error"` + Try again (re-read). Same for the meter's title.
- Also say in the commit what else on the Account page works offline (the name/email from `useAccountUser`; plan).

**Step 6 — SPEC and texts.** Rewrite SPEC §15.35: the stop at every entry, offline counting, the safety net, 150 MB.
Texts (D4) in `messages/en.json` + `uk.json`: the dialog's from `patternsFull`, `photoRoomTitle`,
`photoRoomBody`, `fileFull` (reworded, not new styles); keep `toasts.patternLimit` / `photosFull` / `accountFull` for
the safety net; the only new ones: the two titles, "Manage patterns", the offline line. SPEC §15.35 states the 5 MB
overshoot.

### Guardrails specific to QW5
- **Never lose work to enforce a limit.** The gate stops *new* things before they exist. Anything already made (the
  two-devices case, patterns already browser-only) stays on the device as today — never delete or hide it.
- **Edits never blocked.** Changing a pattern the account already has, adding stitches, renaming, progress — never
  checked. Only "a new pattern in the account" and "new bytes in the account".
- **Signed out: no limits**, no dialog.
- **No new path for the data**: the room reads the existing stores (`patternBooks`, `accountList`, `pictureSync`) and
  `/api/usage`; no new routes, no direct `fetch` from UI code.
- **Server responses unchanged** (status, body) — old installed apps read them.
- Stored data: a new book in `patternBooks` (or a named localStorage key) is additive — fine; anything else
  (`VERSION`, stores) → ask.
- One rule in `core/` — never a second copy of "≥ max" in a component.

### Tests
- Unit: `core/access/room.test.ts`, `editor/room.test.ts` (Step 2 list), the gate helper (stops → dialog, ok → runs).
- Server: existing `patterns.sql.test.ts`, `pictures.sql.test.ts` + the edge cases (dev Neon branch only).
- E2E (`tests/e2e/storage.spec.ts`, signed-in helpers in `tests/e2e/account.ts`; make 20 patterns through the app's
  own `PUT /api/patterns/:id` in a loop — no test-only switches in production code):
  1. Free account with 20 → each entry (editor New, editor drop a file, patterns page New / From picture / Duplicate,
     project Open and edit) → the room dialog, no navigation, the pattern count still 20.
  2. Same with the network off (`context.setOffline(true)`), after one online visit.
  3. Offline: delete one, then New → allowed; back online → the account has 20.
  4. Space: free account near full (seed big pictures via the upload path) → add a reference photo offline →
     stopped; a project photo → stopped with "full", not "not saved". Online: at 149 of 150 MB a 4 MB picture goes
     (151 MB, meter at 100 %), then any picture is refused; a 6 MB one at 149 MB is refused.
  5. Account page offline after a reload → the numbers with "Counted on this device…"; `layout.spec.ts` entry for the
     Account page signed in + offline.
- **Checks:** `storage.spec.ts`, `offline.spec.ts`, `patternSync.spec.ts`, `editor.spec.ts`, `layout.spec.ts`,
  `sync.spec.ts`.

**Files:** `src/core/access/room.ts` (new), `src/server/patterns.ts`, `src/server/pictures.ts`, `src/editor/room.ts`
(new), `src/ui/common/usage.ts`, `src/ui/common/StorageMeter.tsx`, `src/ui/account/AccountApp.tsx`,
`src/ui/account/AccountButton.tsx`, `src/editor/images/photoRoom.ts`, `src/editor/commands/registry.ts`,
`src/editor/actions/importExport.ts`, `src/editor/actions/pdfChart.ts`, `src/editor/library.ts`,
`src/ui/home/HomeApp.tsx`, `src/ui/projects/ProjectFiles.tsx`, `src/ui/projects/parts.tsx`,
`src/ui/projects/NewProjectDialog.tsx`, `src/editor/projects.ts`, `src/persistence/cloud/accountPatterns.ts`,
`src/persistence/cloud/accountPictures.ts`, `src/ui/dialogs/simpleDialogs.tsx`, `src/ui/dialogs/DialogHost.tsx`, `messages/*.json`,
`docs/SPEC.md` §15.35.

## QW6 — Install the app from the page · S–M

**Today:** only ☰ ▸ Install the app… (`src/ui/install/InstallApp.tsx`, `useInstallApp`), laptops only
(`installWay`, `src/ui/install/install.ts:31`); a dialog with Chrome's prompt or text steps. SPEC §15.50.

**Fix**
- A **"This device"** card on the Account page (`AccountApp.tsx`, built from `Card`, `Button`): the app installed or
  not, and how to install it:
  - `prompt` → **Install** button (`promptInstall`, busy while the prompt is open, toast on `appinstalled`);
  - `chromium` → the browser's own button, short steps; `safari` → File ▸ Add to Dock;
  - not possible here (Firefox, phones) → one line why;
  - installed / in the app's window → "Installed" + the offline copy's state (filled by QW7: version, saved/saving).
- Signed out there's no Account page: also put the card's content where guests can reach it — reuse it in the ☰
  dialog (one component, two places) instead of duplicating text.
- Keep ☰ ▸ Install the app… (it opens the same content).
- `layout.spec.ts`: the Account page entry must still hold CLS 0 — the card renders at once (install way is known
  synchronously; the prompt may arrive later → the button is there, `disabled` until it does, never appearing late).

**Files:** `src/ui/install/InstallApp.tsx` (split out `InstallPanel`), `src/ui/install/install.ts`,
`src/ui/account/AccountApp.tsx`, `src/ui/account/accountPage.module.css`, `messages/*.json` (`install.*`).
SPEC §15.50.
**Test:** e2e (`offline.spec.ts` or a new `install.spec.ts` + its `layout.spec.ts` entry): the card shows the right
way per browser (Chromium in Playwright: `chromium`/`prompt` — dispatch a fake `beforeinstallprompt` to test
`prompt`).
**Checks:** `layout.spec.ts`, `offline.spec.ts`, `update.spec.ts`.

## QW7 — Progress while the app is saved for offline, and while an update downloads · M

**Today:** the full worker (`serviceWorkerScript`, `src/ui/install/serviceWorker.ts:85`) saves every page and build
file in one `Promise.all` in `install` (line ~108) — all at once, all-or-nothing, silently. The page side
(`src/ui/install/offline.ts`) only knows "an update is waiting" (`updateReady`, shown as the bar's "Update" word in
`SyncStatus.tsx`). Separately, the patterns' download (`backfill`) already has progress in the bar
(`SyncStatus.tsx:42–56`, `backfill-bar`).

**Fix**
- **Worker (`serviceWorker.ts`)**:
  - Download with a small pool (6 at a time) instead of hundreds in parallel; retry each file twice with a short
    back-off. Required files (the app shells `APPS`, the pages, scripts/styles) failing → install fails; optional
    ones (help pages, icons, fonts) → logged, not fatal. Keep the "reuse an already-saved `/_next/static/` file" step.
  - Report to every window (`clients.matchAll({ includeUncontrolled: true, type: "window" })`):
    `{ type: "sw-progress", version, done, total }` (throttled, e.g. every 10 files or 250 ms),
    `{ type: "sw-saved", version }`, `{ type: "sw-failed", version, url }`.
  - Keep the existing skip-waiting rules (first install takes over at once; an update waits for Reload — B69 M4).
- **Page (`offline.ts`)**: an external store `offlineCopy` — `{ phase: "none" | "saving" | "saved" | "failed",
  update: boolean, done, total, version? }`, fed by those messages and by the registration's state at start
  (`reg.active` = saved, `reg.installing` = saving). Export `retrySave()` (calls `reg.update()`, or re-registers
  `/sw-app.js`). Keep `updateReady`/`applyUpdate` as they are.
- **UI**:
  - Bar (`SyncStatus.tsx`): while saving, the same `Progress size="sm"` under the icon as the backfill (one bar: if
    both run, show the app's first). Label: "Saving the app for offline · {done} / {total}" or, for an update,
    "Downloading the new version · {done} / {total}". This must work **signed out too** (the guest branch at
    `SyncStatus.tsx:~112` renders no progress today).
  - Toasts: first save done → "The app works offline now."; update saved → the existing "Update" word + a toast with
    **Reload** (calls `applyUpdate`); failed → error toast with **Try again** (`retrySave`).
  - The QW6 "This device" card shows the same state (saved version, saving n/N, failed + Try again).
- Slot sizes fixed from first paint (§4): the progress bar's shell exists in the slot; counts in `tabular-nums`.

**Files:** `src/ui/install/serviceWorker.ts` (+ `serviceWorker.test.ts`), `src/ui/install/offline.ts`,
`src/ui/common/SyncStatus.tsx`, `src/ui/common/sync.module.css`, `src/ui/install/InstallApp.tsx` (card from QW6),
`messages/*.json` (`sync.*` / `install.*`). SPEC §15.53, B68 §14 notes in the file headers.
**Never:** change cache names (`CACHE_PREFIX`, `THUMBS_CACHE`) or the `/sw.js` / `/sw-app.js` addresses — installed
apps in the wild depend on them (B69 M10, `.claude/skills/release/RELEASING.md`).
**Test:** unit in `serviceWorker.test.ts` (pool limit, retry, optional vs required, messages sent — the tests already
run the script in a fake worker scope); e2e `update.spec.ts` (an update shows progress, then Reload) and
`offline.spec.ts` (first install shows progress, then works offline).
**Checks:** `offline.spec.ts`, `update.spec.ts`, `layout.spec.ts`, `sync.spec.ts`.

## QW8 — On Vercel: installed, offline → behaves as not installed · M (investigation first)

**Symptom:** `offline-first` deployed to Vercel, installed, went offline → the "install the app" page (the tiny
worker's offline page) or a broken app. Locally (`offline.spec.ts`, production build) it works.

**Step 1 — diagnose on the preview (don't guess):**
- `vercel curl https://<preview>/sw-app.js | head -5` (Deployment Protection: see the
  `vercel:access-protected-vercel-deployment` skill): is `version` the build id (not `"dev"`)? How many `ASSETS`
  (should be hundreds)? An empty list/`dev` = `buildAssets()` (`src/server/offlineAssets.ts`) ran where `.next/static`
  isn't there (the route wasn't prerendered at build — check `force-static` on this Next version in
  `node_modules/next/dist/docs/`, and the build log for `/sw-app.js` as static).
- In the installed window, DevTools → Application → Service workers: which script is active (`/sw.js` or
  `/sw-app.js`)? Its install errors (console of the worker)? Cache Storage: is `xbird-<version>` there and complete?
- Same origin? Installed from the branch alias (`…-git-offline-first-…vercel.app`) and opened from another URL (a
  deployment URL) = another origin, another worker. Note which URL was installed.
- Any asset/page 401/404/redirect on Vercel (Deployment Protection on pages, a help page that redirects, a file in
  `.next/static` not served by Vercel's CDN)? The current all-or-nothing install fails on any one.
- Too many parallel fetches from the worker (hundreds at once → `net::ERR_INSUFFICIENT_RESOURCES` / Vercel rate
  limits) → install fails. QW7's pool + retry addresses this.

**Step 2 — fix what Step 1 found**, with a regression test where possible (unit for `buildAssets` / the script; e2e
for behaviour). Likely candidates: asset list built at runtime (make it build-time — e.g. a build step writing the list
to a generated module, if the route can't be static), the all-or-nothing install (QW7), the installed origin (document
it in RELEASING.md: install from the production domain only).

**Step 3 — verify on a fresh preview deploy** (ask before deploying if it's not the `offline-first` preview):
install → wait for "works offline now" (QW7) → offline → every page opens, both languages, the editor edits.
Write the result in `docs/archive/b69-audit.md` "Found while implementing" and here.

**Files:** `src/app/sw-app.js/route.ts`, `src/server/offlineAssets.ts`, `src/ui/install/serviceWorker.ts`,
`src/ui/install/offline.ts`, `src/proxy.ts` (matcher already skips dotted paths — confirm), `next.config.*`,
`.claude/skills/release/RELEASING.md`.
**Checks:** `offline.spec.ts`, `update.spec.ts`, plus the manual Vercel run above (report it step by step).

## QW9 — Mobile · XL (not a quick win — Step 0 only unless the person says go)

**Wanted:** a real phone UI before the release: its own components (big touch targets), no editor on mobile,
patterns loaded on the phone so people edit on a laptop, sync, and track progress on the phone. The offline UI themed
around the blackout (relevant to Ukrainians, revealing to others).

**Today:** install is laptops only (`install.ts:28` `LAPTOP` media query); pages are desktop layouts.

**Step 0 — a design doc (`docs/mobile-plan.md`), for the person to approve (D2):**
- What the phone shows: proposed Projects (progress days, marks), Patterns (view + progress, no editing), Stash and
  Shopping; Account. What it never shows: the editor — a pattern opened on a phone shows a read-only chart with
  progress marking, or "Edit on a laptop".
- How: separate route-level components for phones (`src/ui/mobile/…`) sharing data hooks/stores (no second data
  path — same records engine, same pattern protocol), kit parts extended with a `size="lg"` touch size (≥ 44 px)
  rather than copies (CLAUDE.md §1 "Extending a part").
- Which device gets which: a media query decided before first paint (no layout flip — §4), not user-agent sniffing.
- Install on phones: `install.ts` `LAPTOP` gate changes; manifest (`src/ui/install/manifest.ts`) orientation/
  display; the full offline copy size on a phone (B69 M8 / D4: ask before downloading pictures).
- The blackout offline look: what changes in the bar/status when offline, the texts (uk/en), no new keyframes
  (kit motion only).
- `layout.spec.ts` entries for every mobile page; a mobile Playwright project (device emulation).
- Effort per step, and which steps must land before the release.

Then implement only what the person approves, in the steps the doc lists.

---

## Found while implementing

- (QW5) Deleting a pattern offline never reaches the account: `accountPatternApi.remove` calls the server once and,
  offline, nothing queues it (`withAccount.remove` → `src/persistence/cloud/accountPatterns.ts`). The local copy goes,
  the account keeps it — it may come back with the next list. Pre-existing; needs its own fix (an outbox for pattern
  deletes, like the records engine's).
- (planning, QW5) Project files and project photos need the network to be added at all (`uploadProjectFile` /
  `uploadProjectPhoto` upload at once; offline → "file not saved", no project). QW5 only makes "full" say full; an
  offline queue for them is separate work.
