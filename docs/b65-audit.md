# B65 — audit: never shifts, always the same

Written 2026-12-08 on `dev` after `ec7fc7e` (B64). Step 1 of B65: every place that loads, waits, fails, is empty or
moves; what it does today; what it becomes (sections 0–7, reviewed), then built the same day — **As built** and the
**Summary** at the end.

Three rules: (1) the layout never shifts; (2) one look per thing; (3) every async moment handled one way.

## 0. Where we start — layout shift measured

Production build, 1360×860, signed out, CLS over the first 3 s (`PerformanceObserver("layout-shift")`):

| Page | CLS | Why |
|---|---|---|
| `/en` (landing) | 0 | static |
| `/en/start` | **0.79** | the start page decides where to go, then the editor replaces the splash |
| `/en/editor` | **0.79** | `PageLoading` splash (logo in the middle) → the whole editor; header, toolbar and panel appear at once |
| `/en/stitches`, `/en/help`, `/en/check`, 404 | 0 | |

Signed-in pages (My designs, Floss / Beads / Fabrics, Shopping, Projects, a project, Stats, Account) can't be reached
in tests without an account. The reader-check e2e already fakes it (`page.route("**/api/auth/get-session*")` +
`**/api/**`); the CLS test will do the same with fixture data, and a delay on the data so the loading state is seen.
Expected today: shifts on every one of them — a "Loading…" line, then the list (§1).

## 1. Loading — what's on the screen while data comes

Today: a `Loading` line (spinner + "Loading…", B64) in a place of its own, replaced by the content — the page grows.

| Where | Today | Becomes (AsyncView + skeleton) |
|---|---|---|
| `home/HomeApp.tsx:158` My designs grid | Loading line | tile-grid skeleton (`Tile` shape, 8) |
| `home/HomeApp.tsx:418` photos / references list | Loading line | list-row skeleton (thumb + 2 lines) |
| `threads/ThreadsApp.tsx:311` Floss / Beads | Loading line (and `failed` banner apart) | swatch-grid skeleton; brands column skeleton (`Tree` rows) |
| `fabrics/FabricsApp.tsx` | `failed` banner; list appears | tile/row skeleton per view (Gallery · Stash · Shopping) |
| `threads/ColourPanel.tsx:120` colour panel | Loading line | panel skeleton (swatch, 3 lines, pattern rows) |
| `stash/StashSection.tsx:59, 220` | Loading / error | table-row skeleton (`ColourTable` sm) |
| `projects/ProjectsApp.tsx:143` | Loading / error / no match | tile-grid skeleton + top cards skeleton |
| `projects/ProjectPage.tsx:79, 99` | Loading / gone / error; "reading the pattern…" hint | page skeleton: head, tabs, card + table rows |
| `projects/BuyPage.tsx:49` | Loading / error | tree column + table skeleton |
| `projects/StatsPage.tsx:38` | whole page = Loading line | figures card + chart + tiles skeleton |
| `stats/StatsApp.tsx:129` (admin) | Loading / failed | table skeleton |
| `admin/AccessApp.tsx:59` | Loading | row skeleton |
| `account/AccountApp.tsx` | cards appear when usage comes | card skeletons (usage, plan) |
| `side/VersionsPanel.tsx:37` | Loading line | version-row skeleton (thumb + 2 lines) |
| `projects/Share.tsx:223` | Loading in the preview box | `Preview` loading (box of the picture's size) |
| `dialogs/PdfViewer.tsx:108`, `PdfPageDialog`, `PdfChartDialog` | spinner in the page box | `Preview` loading at the page's aspect ratio |
| `dialogs/StraightenDialog.tsx:234` | Loading over the dark area | stays (a full-screen work area; the area is already sized) |
| `EditorEntry.tsx` `PageLoading` | logo splash → editor | **editor shell skeleton**: header, toolbar, stage, side panel at their real sizes; the chart fades in |
| `account/AccountButton.tsx` | `AccountSkeleton` (already sized) | keeps; on the kit `Skeleton` (done in B64) |
| `nav/StartPage.tsx` | nothing → redirect | the target's shell skeleton (it knows where it goes) |

Session checks (`useSignedInOnly`, `PageGuard`, `isPending` in 10 files) render nothing or the guard while pending:
they become the page's own skeleton, so a signed-in visit never shows a flash of "Sign in".

## 2. Errors

| Where | Today | Becomes |
|---|---|---|
| Lists that can't load (Floss, Fabrics, Stash, Projects, Shopping, a project, Stats) | `Placeholder kind="error"` sm, **no Retry** | AsyncView error: Placeholder + **Retry** (calls the loader again) |
| `projects/changes.ts` `useChange` (12 users) | the change shows at once; if the save fails: toast "not saved" | the one action rule (§4) — already close; it becomes the base |
| Stash amounts (`AmountField`), QuickPiece | toast on a bad value | stays (field-level: also `aria-invalid` on the field) |
| Editor (`ed.toast`, 72 calls in `src/editor`) | toasts by message key | stays the editor's channel; same `Toast` look (B64) |
| `catch {}` / `void promise` without a word: **77** in `src/ui` | silent | each one checked: a user-started action that can fail → error toast; background work (preview urls, warm-up) → stays silent, with a comment why |
| `alert()` / `confirm()` | none (only the PWA's `prompt()` API) | — |

## 3. Empty

Already one part (B64 `Placeholder` / `EmptyState`): My designs, Projects, Floss/Fabrics shop, no-match searches. To
check: empty panels and lists that still say it in their own words — `threads/EmptyPanel.tsx` (keeps its shape on
purpose: becomes a `Placeholder sm` inside the same box), Versions with none, Stash with none, a project with no
colours, Diary with no entries.

## 4. Actions — create, save, delete, wait

The rule: **the control is busy while it runs** (`Button busy`, inputs `aria-busy`), **then a toast** — what it did,
Undo where it can be undone; on failure an error toast that says what failed. The change shows at once when it can
(optimistic), as `useChange` already does.

Today:
- Dialog buttons: busy + spinner (B64 `Modal` buttons) ✓.
- `useChange` (projects, stash, orders): optimistic + toast + Undo + "not saved" ✓ — the model for the rest.
- Following it now (built): account delete (busy button through the dialog's Promise, the failure said in the
  dialog), sign-in (busy buttons), pattern save / open / import / export (the editor's toasts say each result and each
  failure — `editor/actions/importExport.ts`), fabric / thread dialogs (busy; a failed save or delete now a toast),
  presets and own special stitches (saved in the browser at once, synced behind — nothing to wait for; now a toast says
  each was saved; a full preset list disables Save with the reason), StashFile import (toast with Undo).

## 5. Motion — what moves today

17 CSS files outside the kit have `transition`/`animation` (16 `@keyframes`), each its own duration and easing:
`projects.module.css` (16: flash, celebrate, rows), `home.module.css` (9: tile hover, picked), `colourPanel` (6:
fadeIn, slideUp/Down), `stashControls` / `stashManager` (changed, saved pulses), `keyEntry` (picker slideIn/Back),
`stage` (tipPop, liveNudge), `tips` (rise, pulse), `guide` (pulse), `print`, `side`, `threads`, `check`, `landing`,
`specialDiagram`, `colourCell`, `accountPage`. Plus `changes.ts` `startViewTransition` (rows sliding to new places).

The kit (B64) already uses the tokens in: Switch, Disclosure section chevron, Tree fold, Toast rise, FoldCard mark,
Skeleton pulse.

**The set** (kit `motion.module.css` + a few helpers; tokens `--dur-fast 120 / base 200 / slow 320`, `--ease-out`,
`--ease-in-out`; opacity + transform only, heights only on reserved / grid-rows folds):

| Name | Used for |
|---|---|
| `pop` (opacity + scale .98 → 1, fast) | Menu, Popover, Combobox list, tooltip |
| `rise` (opacity + translateY 8 → 0, base) | Modal (+ backdrop fade), Toast, the tip card |
| `fold` (grid-rows 0fr → 1fr + opacity, base) | Disclosure, FoldCard, Tree branches, panel sections |
| `fade` (opacity, fast) | skeleton → content, tab panels, view switches |
| `flash` (background tint, slow) | a row / chip that changed (projects, stash) — one, not three |
| `slide` (translateX, base) | the key form ↔ special picker |
| list add / remove / reorder | `startViewTransition` (as `changes.ts`), one helper `smoothly()` in the kit, used by every list that changes in place |

Exit animations: Menu / Popover / Modal / Toast close with the reverse (a `closing` state for `--dur-fast`), so things
don't vanish while others slide.

`prefers-reduced-motion`: the tokens are 1 ms (B64) — every animation in the set reads them; `startViewTransition`
skipped (as now).

## 6. Layout-shift sources beyond loading

- **Images**: 16 `<img>` without width/height or aspect-ratio (tile pictures, colour panel, celebration, help) →
  `Preview` / an aspect ratio.
- **Banners that push**: the project page's notices, `home.banner`, LiveBar, the "account full" banner in reader check,
  `failed` banners above lists → a reserved slot or an overlay.
- **Fonts**: `next/font` with `adjustFontFallback` (check it's on for both families).
- **Scrollbars**: pages that grow a scrollbar shift sideways → `scrollbar-gutter: stable` on the page scroller.
- **Counts that change width** ("Floss 124" → "1 024"): `tabular-nums` + min-width where they sit in a bar.

## 7. Plan

1. Kit: `AsyncView` (loading → skeleton, error → Placeholder + Retry, empty → Placeholder, data), skeleton shapes
   (`TileGridSkeleton`, `RowsSkeleton`, `TableSkeleton`, `CardSkeleton`, `PanelSkeleton`, `EditorShellSkeleton` in
   common), the motion set (§5), `smoothly()`; an action helper on top of `useChange`'s pattern for the rest.
2. Pages in order: Home, Floss / Beads / Fabrics, Shopping, Projects + project page, Stats, Stitches, Account, Help,
   then the editor (shell, side panel, dialogs, PDF pages, versions).
3. Remove every ad-hoc `@keyframes` / `transition` outside the kit (exceptions: the landing's art, the celebration's
   confetti, the canvas — each in the list at the end); a stylelint-free check: a unit test that greps the CSS
   modules outside `src/ui/kit` for `@keyframes` / `transition` / `animation` and fails on new ones.
4. The CLS e2e (`tests/e2e/layout.spec.ts`): every page above, signed out and faked signed in (route mocks, data
   delayed 600 ms), plus opening a dialog, a menu and a toast: CLS 0 (≤ 0.01 only for a font swap, listed).

## Questions for review

- **The editor's first paint** is the biggest shift (0.79). The shell skeleton means drawing header / toolbar / panel
  before the editor code arrives (server-rendered, static) — a bigger change to `EditorEntry`. OK to do it in B65?
- **Exit animations** add a short delay before a menu / dialog is gone from the DOM (120–200 ms). The e2e tests wait for
  things to disappear, so they'll be fine; but is the small delay OK for you (it's what makes it feel smooth)?
- **Retry** on every load error: one button, "Try again". OK?

## Answers (review)

The editor's first paint in B65 — yes; exits animate — yes; Try again on every load error — yes.

## As built — where it went otherwise than planned

- **The editor's 0.79 wasn't the splash.** The header measured whether the toolbar fits on one row in a
  ResizeObserver — after the first paint — so its second row came a frame late and pushed the whole editor down. It
  now measures before the first paint (`useStacked` in `header/Header.tsx`): 0.79 → 0.005. The last 0.005 was the
  shopping list arriving from the worker under a note; its place is now a table skeleton of the key's size: **0**.
  The logo splash is replaced by an **editor shell skeleton** (`layout/EditorShellSkeleton.tsx`): the bar with the
  toolbar's place, the stage with the chart's, the side panel's sections, the status bar — on the editor's own grid.
- **Dialog exits**: a closing dialog tells its owner at once and leaves an inert, unnamed copy playing the exit — a
  delayed close had closed the *next* confirm dialog when the app reused the same dialog (caught by the e2e suite).
  Menus, popovers and toasts keep themselves for their exit (`usePresence`, `useLeavingList`), hidden from screen
  readers and tests while going.
- **Esc order**: a menu or popover over a dialog takes Esc first (`openPopovers` count in the kit).
- **PDF page pictures** (viewer, page picker, chart reading): a skeleton filling the page's box (it already has the
  page's aspect ratio). "Reading your patterns…" on Floss / Beads: Loading + row skeletons.
- **The reader check's account notice** ("can't be reached", "full") is an overlay under the app bar — it pushes
  nothing — with Try again when the account can't be reached.
- **Actions**: dialog buttons are busy while they run (kit Modal); sign-in's buttons too (`Button busy`); project,
  stash and order changes follow `useChange` (optimistic, toast, Undo, "not saved"); own floss / beads / fabrics now
  say a failed save or delete. Local-first actions (presets, own special stitches, the editor's pattern changes) save in
  the browser at once and sync behind — nothing to wait for; the editor's file actions (save, open, import, export)
  say their result in the editor's toasts; account delete says its failure in its dialog.
- **Silent failures**: of the 77 `catch` blocks in `src/ui`, almost all guard browser storage (rightly silent). Fixed:
  My designs listed as empty when the list failed (now an error with Try again); own floss / beads / fabrics saves,
  deletes, brand renames and deletes that failed silently (now a toast); "Copied" said when the copy failed.
- **Motion guard** is a unit test (`src/ui/motion.test.ts`), not lint: stylesheets aren't linted. Allowed outside the
  kit: `animation: none`, and the finished project's celebration (its own bounce — `celebrateIn`, `celebratePop`).
- **Scrollbar**: `html { scrollbar-gutter: stable }` — the test can't see it (headless scrollbars overlay), so it's a
  rule, not a measurement.

## Summary

**Built** (kit): `AsyncView` + common `Async` (skeleton → error with Try again → empty → content fading in);
skeleton shapes `TileGridSkeleton`, `RowsSkeleton`, `TableSkeleton`, `CardSkeleton`; the motion set (popIn/Out,
riseIn/Out, fadeIn/Out, flash, slideIn/Back, pulse, nudge, done) on the tokens, with `usePresence`, `useLeavingList`,
`smoothly`; exits for Menu, Popover, Modal (ghost copy), Toast; fold content fades in; `reload()` on the projects,
stash and wants stores; texts `common.tryAgain`, `common.notSaved`, `home.listFailed` (en + uk).

**Every load through AsyncView** (a search for a hand-written loading branch outside the kit finds only the LiveBar's
spinner — an action running, not data coming). **Pages migrated**: My designs (grid / rows, photos list), Floss / Beads, Fabrics, the colour panel, the stash panel,
Shopping, Projects, a project (page, materials), the year's stats, Share, Stats (admin), Access, Account (cards),
Versions, the stash panel and a colour's projects, a project's materials, Account's cards, Share, Straighten, the
reader check (account notice), PDF pages (viewer, picker, chart reading), the editor (shell skeleton, header before
first paint, the shopping list's place).

**Motion moved into the set**: 14 page `@keyframes` (guide and tip pulses, project flash, the button spinner, stash
changed / saved, colour sheet slide / fade, tip rise, decline-tip pop, live-bar nudge, key-form slides) now `composes`
the kit's; 30 transitions on the tokens.

**Measured**: layout shift 0 on all 17 pages tested — signed out `/`, start, editor, Stitches, Help, App check, 404;
signed in (faked, answers 600 ms late) My designs, Floss, Beads, Fabrics, Shopping, Projects, a year's stats,
Account, Stats, Access — and a menu and a dialog opening and closing over the editor. Before: 0.79 on the editor and
start.

**The search** (`grep` over `src/ui/**/*.tsx` outside the kit, after the last change): no failure flag and no loading
word or skeleton is rendered by hand — every one goes through `AsyncView`. Where the content still shows when it fails
(Floss / Fabrics: the catalogue without one's own colours; the reader check: this browser's checks; the PDF picker: the
pages by number), `AsyncView`'s `fallback` shows the error with Try again and the content under it. The only spinner
outside a skeleton is the LiveBar's (taking over — an action running, not data coming). Action failures that were
inline (finishing a project, importing progress, a stash save, account delete) are error toasts; saving a preset or an
own special stitch says so in a toast (they save in the browser at once — nothing to wait for).

**Checks**: tsc, lint, 1406 unit tests (with the motion guard), full Playwright run (132, incl. 18 layout tests).

**Left**: nothing of B65. Worth doing later: a skeleton for the reference windows' PDF pages if they ever load slowly.

## Checked against the criteria (2026-12-08)
- **Busy → toast**: every action that waits shows busy, then a toast. Saving a preset (`savePreset`, `ui/threads/Presets.tsx`)
  and an own special stitch (`saveOwnSpecial`, `editor/actions/specials.ts`) are synchronous — nothing to wait for — so
  they go straight to the toast. A preset is kept in this browser at once and goes to the account in the background
  (`upload` → `syncPresets` sends any not yet synced again), as patterns do: nothing the stitcher waits for.
- **AsyncView**: Floss and Fabrics load through `AsyncView` (`ThreadsApp.tsx:318`, `FabricsApp.tsx:245`), its `fallback`
  mode: the error with Try again above the built-in catalogue. The LiveBar spinner isn't a load: it's the busy state of
  *Take over* (an action).
- **No shift**: `tests/e2e/layout.spec.ts` — every page while it loads, and nothing in a list's head moves at all.
- **One thing per kind**: the list head, the list row, the storage meter, the search wording (SPEC §15.99).
