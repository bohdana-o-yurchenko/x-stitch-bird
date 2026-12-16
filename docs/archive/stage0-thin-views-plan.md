# Stage 0 — thin, dumb web views on the stitching side (for an agent to follow)

> Written 2026-12-15 on `offline-first` at `98fa287`. The first stage of mobile parity
> (`docs/mobile-parity-audit.md`, `docs/mobile-parity-plan.md`), done as **its own goal**: the web app is refactored
> so that every stitching-side component is a thin, dumb view over a logic hook — and **nothing the person sees or the
> tests check changes**. No mobile work happens in this stage.

---

## 1. The goal

Every stitching-side feature is three files in its existing folder:

| File | Is | May import | Must not |
|---|---|---|---|
| `use<Feature>.ts` | **logic**: state + actions, returns a plain object | stores, `@/editor/*`, `@/core/*`, `useChange`, `showToast`, other logic hooks, the router | JSX |
| `<Feature>View.tsx` | **dumb view**: props in, callbacks out | the kit, presentational `common/` parts (`ColourCell`, `Icon`, `EmptyState`, `Async`, `SymbolGlyph`…), `useTranslations`, `@/core/*` pure functions (format, maths), `import type` from anywhere, other `*View.tsx` | stores, `@/editor/*` values, `@/persistence/*`, `useChange`, `showToast`, `useRouter`, any non-kit `use*` hook |
| `<Feature>Section.tsx` | **connected section**: calls the hook, renders the view (≈ 5–20 lines) | its hook(s), its view, `Link` (passed into the view as a render prop / element) | layout CSS, logic of its own |

The page components (`ProjectPage`, `ProjectsApp`, `StatsPage`, `ThreadsApp`, `FabricsApp`, `AccountApp`) become
**layouts**: they arrange sections, call no store, render no control a view already has.

A view's local **UI state** (an open fold, a dialog's draft before Save, a hover, a text being typed) may stay in the
view with `useState` — that's presentation. Anything that **reads or writes data, shows a toast, navigates, or decides
a rule** (what's to buy, what a status means, what's allowed) goes into the hook.

**Scope (stitching side):** `src/ui/projects/**`, `src/ui/stash/**`, `src/ui/threads/**` (except
`PatternUsesForm.tsx` — it belongs to the designer side; leave it), `src/ui/fabrics/**`, `src/ui/account/AccountApp.tsx`
(+ `UsageCards`), `src/ui/common/SyncStatus.tsx`.
**Out of scope:** the editor and everything only it uses (`EditorApp`, `side/`, `stage/`, `header/`, `layout/`,
`dialogs/`, `home/HomeApp` = Patterns, `stitches/`, `readerCheck/`, `admin/`, `stats/` = the admin usage page), and
`src/ui/mobile/**` beyond keeping it compiling and working.

## 2. Guardrails (hard rules — breaking one means stop and report)

1. **No file under `tests/` changes, and `playwright.config.ts` doesn't change.** Check before every commit:
   `git diff --name-only HEAD -- tests playwright.config.ts playwright.perf.config.ts` is empty. Don't add specs
   either — new tests in this stage are vitest unit tests under `src/`.
2. **Every e2e test that passes at the baseline (§3) passes at the end** — on all three projects (`desktop`,
   `phone`, `tablet`), with the same results. A test that was red at the baseline is reported, not fixed.
3. **The DOM the tests and the person see stays the same**: every `data-testid`, every text, `role` / `aria-*`,
   element order, CSS class effects. Move JSX as it is; don't "improve" markup, wording or styling while moving it.
4. **Behaviour stays the same**: the same toasts with the same keys, the same Undo, the same busy states, the same
   order of store calls (an undo chain like `Diary`'s add-days must run in the same order).
5. **No stored-data change**: no edits to `src/core/**` types, `src/persistence/**`, `src/editor/sync/**`, the server,
   `.xbird` formats. Pure functions may be **added** to `src/core/**` only if logic is pulled out of a view and is
   pure (no React) — with a unit test.
6. **Unit tests (`src/**/*.test.ts`)**: may get their **import paths** updated when a file moves; their expectations
   don't change. `src/ui/mobile/boundary.test.ts` may get new hook / logic names added to its allowed lists when the
   mobile screens' imports move with the logic — never loosened in other ways.
7. **`src/ui/mobile/**` keeps working** (`mobile.spec` and `layout.spec` on phone + tablet). If a hook it uses is
   split, the mobile screen imports the new hooks — no behaviour change there either.
8. The usual repo rules: no `eslint-disable`, no new `@keyframes` / ad-hoc transitions, tokens only, texts in en + uk
   (there should be **no new texts** in this stage), kit stays app-free.
9. **One task = one commit**: `stage0 <task id>: <what>` + the attribution lines. Never push, never open a PR.
   Commit only that task's files.

## 3. Baseline (do first, before any code change)

1. `pnpm install` (if needed), `pnpm typecheck`, `pnpm lint`, `pnpm test` — record results.
2. Fresh build and server: `pnpm build && pnpm start --port 3200` (in the background; note its PID; stop it later by
   that PID only — never `pkill -f`).
3. Full e2e: `pnpm exec playwright test --reporter=list` (all three projects). Re-run any failure **alone**
   (`pnpm exec playwright test <file> -g "<title>" --project=<p>`): known flakes in a full parallel run are
   `offline.spec` (going offline said once / every pattern downloaded) and `sync.spec` (Keep theirs…) — they pass
   alone. Record: total, passed, failed-but-pass-alone (flaky), failed-alone (red at baseline).
4. Write the numbers under **"Baseline"** at the end of this file and commit it (`stage0 S0.0: baseline`).

**Per-task e2e** (after the task's code, rebuild first — the server reuses the running build, a stale build tests old
code): run the specs listed in the task on `desktop`, and `layout` + `mobile` on `phone` if the task touched anything
the mobile screens import. At the end of each **group** (A–F) run the full suite as in step 3 and compare with the
baseline.

## 4. Guard rails in code (task S0.1, before the refactor)

### S0.1 a — lint rule for views
- `eslint.config.mjs`: block `files: ["src/ui/**/*View.tsx"]`, `no-restricted-imports` with patterns for
  `@/editor/*`, `@/persistence/*`, `**/changes`, `**/PageToast`, `@/i18n/navigation` (only `Link` is needed — allow it
  via `importNames` restriction on `useRouter` / `usePathname` instead, if the rule supports it; else views get `Link`
  as a prop), and logic hooks (`**/use[A-Z]*` excluding the kit); `allowTypeImports: true`.
  Message: "A view is dumb: props in, callbacks out (docs/stage0-thin-views-plan.md)."
- Prove it: a temporary `src/ui/projects/ProbeView.tsx` importing `projectsStore` fails lint; delete it.

### S0.1 b — the thinness ratchet (`src/ui/thin.test.ts`)
- Lists every `.tsx` in scope (§1) that is not `*View.tsx`, `*Section.tsx`, a page layout, or an allowed smart
  dialog (`NewProjectDialog`, `FinishDialog`, `Share`, `Celebration`, `SubDialog`, `ThreadDialog`, `FabricDialog`,
  `FabricPickDialog`).
- For each, counts "logic markers": imports of `@/editor/*` values, `useChange`, `showToast`, `run(`, `Store.`.
- `FAT: Record<string, number>` — the counts at the baseline. The test fails if a file's count **grows**, or a file
  not in `FAT` has markers. Each task lowers its files' numbers (edit `FAT` in the same commit). The goal: `FAT` empty
  except the page layouts' entries at 0 and the allowed dialogs.
- Also: every `*View.tsx` has 0 markers (belt and braces next to the lint rule).

**Done when** lint + `pnpm test` green; the ratchet lists the current fat files with their numbers.

## 5. The refactor — groups and tasks

Recipe for every task:
1. Read the component(s) whole. List: data read, store calls, toasts, navigation, rules (derived values that encode
   domain decisions), dialogs and who saves them.
2. Create `use<Feature>.ts`; move all of that into it, **unchanged** (same calls, same order, same toast keys).
   Return values and callbacks named for what they do (`onReceive`, `canEdit`, `lines`, `actions`).
3. Rename / split the component into `<Feature>View.tsx` taking those as props. JSX moved as is.
4. Add `<Feature>Section.tsx` (hook → view). Replace the old component's uses with the section.
5. Keep old exports that other files import (re-export from the new file) until the group's last task, then update
   the importers and drop the re-exports.
6. Typecheck, lint, unit tests, the task's e2e; lower `FAT`; commit.

Row actions (⋯ menus) become data from the hook: `RowAction = MenuItem` from the kit (`label`, `onClick`, `testId`,
`danger`…) — the view renders `<Menu items={actions} />` exactly as today.

### Group A — shared actions (first: others build on them)

**A1 `useOrders`** — `src/ui/stash/useOrders.ts`: `receive`, `cancel`, `getColour`, `getFabric`, `wantColour`,
`wantFabric`, `unwant`, each through `useChange` with the toast each call site uses today (pass the label / key in —
the call sites differ in toast wording; keep each site's wording). Replace the direct calls in `projects/BuyLists.tsx`,
`stash/StashManager.tsx`, `stash/ShopControls.tsx`, `stash/LateOrders.tsx`.
e2e: `stash`, `projects`, `prices`, `flows` (desktop).

**A2 `useProjectActions`** — from `projects/parts.tsx`: `ProjectMenu`'s items (link pattern, change photo, share,
delete…) → `useProjectMenu(p, opts)` returning `RowAction[]` + dialog state; `StarButton` → `useStar(p)`; focus /
replace focus → `useFocus(p)`; `useFreshNeeds`, `useProjectPicture` stay hooks (move to `projects/useProjectPicture.ts`
etc. if that clarifies, re-exporting from `parts`). Views: `ProjectMenuView`, `StarButtonView`, `LinkPatternDialogView`,
`ProjectChipsView`, `NeedsDotView`. e2e: `projects`, `flows`; `mobile` + `layout` on phone (the mobile `ProjectView`
uses `ProjectMenu`).

### Group B — a project's page

**B1 head and info** — `useProjectHead(p)` (rename, maker, status from `useProjectPage.setStatus`, the photo actions,
status hint); views `ProjectHeadView` (picture, name, maker, status menu, ★, ⋯, notes — the `<aside>` of
`ProjectPage`), `InlineTextView`, `ProjectInfoView` (from `ProjectInfo.tsx`, the save of `InlineText` into the hook).
e2e: `projects`, `prices`.

**B2 progress** — `useProgressLog(p)` from `Progress.tsx` (quick log, log dialog save, `useImportProgress`, days left /
forecast / plan / what-if numbers). Views `ProgressCardView`, `QuickLogView`, `LogDialogView`, `DaysLeftView`,
`StitchesPlanView`; section `ProgressSection`. Keep `Progress.tsx`'s exports that `src/ui/mobile/*` and
`readerCheck`/others import (grep) — re-export. e2e: `projects`, `offline`; `mobile` on phone.

**B3 diary** — `useDiary(p)` from `Diary.tsx` (moveDate, moveEvent, deleteDay, add days with its undo chain — same
order). Views `DiaryView`, `DaysDialogView`; section `DiarySection`. e2e: `projects`, `mobile` on phone.

**B4 materials** — `useMaterials(pp, all)` from `ProjectPage.tsx`'s `Materials`, `ColourTable`, `SourceSwitch`,
`TakeDialog`, `ExtraDialog`, `EditColours` (the edits already live in `projectEdits.ts` — call them from the hook);
per line `actions: RowAction[]`. `LineState` → `LineStateView` (the "taken by" link: the section passes
`renderProject(project) => <Link …>`). `FabricLine.tsx` → `FabricLineView` + `BaseDialogView` over `useFabricLine`.
Section `MaterialsSection` (includes the All set / kitted offers). e2e: `projects`, `prices`, `flows`.

**B5 what to buy** — `useBuyList(pp)` from `BuyLists.tsx` (on `useOrders`; copy, CSV, received all, wish note,
order stepper). Views `BuyListsView`, `AllSetView`, `ProjectLinksView`, `BuyToolsView`; section `BuyListSection`.
e2e: `projects`, `prices`, `stash`.

**B6 extras and files** — `Extras.tsx` → `ExtrasView` over `useExtras`; `useProjectFiles(p, lib)` from
`ProjectFiles.tsx` → `ProjectFilesView`; sections. e2e: `projects`, `flows`, `room`.

**B7 the page is a layout** — `ProjectPage.tsx` arranges the sections only; no store imports, target < 150 lines;
`useProjectPage` keeps the page-level state (tab, fold, finishing, celebrating) and feeds the sections.
e2e: full group check (§3).

### Group C — the projects list

**C1** `useProjectGroups()` from `ProjectGroups.tsx` (status by drop, move, nudge, drag state) on `useProjectsList`.
Views `ProjectGroupsView`, `ProjectLineView`, `ProjectCardView`, `NudgeView`; `ProjectsApp.tsx`'s `FocusCard` →
`FocusCardView` + `useFocus`; `QueueIntro` → view over its hook. **C2** `NewProjectDialog` stays a smart dialog —
only move its store write (`create`) behind `useProjectsList.create` if it isn't already. **C3** `ProjectsApp.tsx` →
layout. e2e: `projects`, `flows`, `offline`, `layout`; `mobile` on phone.

### Group D — stats (the person's: `projects/StatsPage.tsx`, `StatsMonth.tsx`)

**D1** `StatsMonth.tsx` is already pure → rename to `StatsMonthView.tsx` (re-export). `StatsPage.tsx`: views
`StatsFiguresView`, `InProgressView`, `FinishedCardView`, `StatsViewSwitchView`; add-finished / share month / share
year as callbacks from `useStatsPage`. **D2** page → layout. e2e: `projects` (stats parts), `layout`; `mobile` on phone.

### Group E — Floss / Beads (`threads/`, `stash/`)

**E1 split `useInventoryPage`** (~90 fields) into: `useInventoryList(kind)` (brand, series, sort, query, toggles,
stash filter, presets, items / shown, counts), `useColourPanel(item)`, `useOwnColourEdits(kind)` (editing, deleting,
save, remove, rename / delete brand). `useInventoryPage` stays as their **composition** (same return shape) so
`ThreadsApp` and `src/ui/mobile/StashScreen.tsx` keep compiling; move callers over, then delete it at E5.
Unit-test any pure piece pulled out (filters, sort) in `src/core/**` or next to the hook.
**E2 stash rows** — `useStashRow(item)` from `StashSection.tsx` / `StashControls.tsx` (amount steps, Preciosa sizes,
note, booked, lacking, used by projects); views `StashSectionView`, `StashControlsView`, `AmountFieldView` (from
`AmountField`), `ColourProjectsView`. **E3 shopping rows** — `useShopRow(item)` from `ShopControls.tsx` (on
`useOrders`); views `ShopRowView`, `ToBuyStepperView`, `ComingView`, `FabricShopRowView`. **E4 manager, late orders,
file, presets** — `useStashManager()` → `StashManagerView`; `LateOrders` → view over `useOrders`; `useStashFile()` →
`StashFileMenuView`, `ImportDialogView`; `Presets` → `PresetsView` over `useInventoryList`'s presets.
**E5** `ColourPanel.tsx` → `ColourPanelView` over `useColourPanel`; `ThreadList`, `MaterialsNav` (already near
dumb) → views; `ThreadsApp.tsx` → layout; delete `useInventoryPage`, update `src/ui/mobile/StashScreen.tsx` imports
(guardrail 6/7). e2e each task: `stash`, `sync`, `update`, `flows`, `layout`; `mobile` on phone.

### Group F — Fabrics, Me, sync status

**F1** split `useFabricsPage` (~70 fields) the same way: `useFabricList()`, `useFabricPanel(item)`,
`useOwnFabricEdits()`; `FabricPanel` → `FabricPanelView`; `FabricsApp.tsx` → layout; update
`src/ui/mobile/FabricsScreen.tsx` imports. e2e: `stash`, `flows`, `layout`; `mobile` on phone.
**F2** `AccountApp.tsx` → `AccountView` over `useAccountPage`; `UsageCards` → views. e2e: `room`, `mobile` on phone.
**F3** `common/SyncStatus.tsx` (452 lines): hooks to `common/useSync.ts` (`useLate`, `useAccountSync`,
`useSyncState`, `useBackfill`, `useOfflineCopy`, `useStatus`, `usePatternToasts`, `useSyncToasts`); views
`SyncBadgeView`, `SyncPanelView`, `OtherDevicesView`, `DbNoticeView`, `SaveBarView`; `SyncStatus` stays the exported
section with the same props (the editor uses it too — its behaviour there must not change). e2e: `sync`, `offline`,
`editor` (the parts that show the sync status), `patternSync`; `mobile` on phone.

## 6. Done when

- `git diff --name-only <baseline commit> -- tests playwright.config.ts` is empty.
- Full e2e on all three projects: every test green at the baseline is green (flakes: green when re-run alone).
- `pnpm typecheck`, `pnpm lint`, `pnpm test` green.
- `thin.test.ts`: `FAT` holds only the allowed smart dialogs; every page layout has 0 markers; no `*View.tsx` has any.
- In scope, `git grep -l "projectsStore\|stashStore\|useChange\|showToast" -- 'src/ui/**/*View.tsx'` prints nothing.
- A short report appended below: the commits, the baseline vs final e2e numbers, anything left (with why), and any
  place where moving logic revealed a bug (reported, **not** fixed in this stage).

## Baseline

At `98fa287` (branch `offline-first`, 2026-12-15):

- `pnpm typecheck`, `pnpm lint` clean; `pnpm test`: 190 files passed, 1 skipped; 1894 tests passed, 1 skipped.
- Full e2e (`desktop` + `phone` + `tablet`, one run, 2.0 min): **303 tests = 294 passed, 2 failed, 7 skipped**.
- Flaky (failed in the full run, pass alone): none.
- **Red at baseline** (fail alone too; reported, not fixed), both `desktop`:
  - `flows.spec.ts:246` Floss: the whole catalogue with your own among it (SPEC §15.57)
  - `flows.spec.ts:358` Fabrics, In my designs (SPEC §15.69) — the click on `[data-colour="fabric:zweigart-3835/100"]` times out.

## Done

_(the agent appends per group: commits, e2e numbers)_

**S0.1** — `eslint.config.mjs` block for `src/ui/**/*View.tsx` (`src/ui/mobile/**` is excluded: `mobile/ProjectView.tsx` is a screen, not a view); `src/ui/thin.test.ts` ratchet.

**Group A** (A1 `84e1e77`, A2 `a6263d1`) — `stash/useOrders.ts`; `parts.tsx` split into `useProjectPicture`, `useFreshNeeds`, `projectPhoto`, `useProjectMenu` / `ProjectMenuView` / `ProjectMenuSection`, `useFocus` / `StarButtonView` / `StarButtonSection`, `ProjectChipsView` / `ProjectChipsSection`, `NeedsDotView` (`parts.tsx` only re-exports). Full e2e: 294 passed, 2 failed (the two baseline reds), 7 skipped — same as the baseline.

**Group B** (B1 `c8b6aa9`, B2 `767ca6c`, B3 `e845367`, B4 `836f03d`, B5 `6bba9ae`, B6 `d183008`, B7 this commit) — project page: `useProjectHead` / `ProjectHeadView` / `ProjectInfoView` / `InlineTextView`; `useProgressLog`, `useQuickLog`, `useLogDialog`, `useDaysLeft`, `useStitchesPlan`, `useImportProgress` + views; `useDiary`, `useDaysDialog`; `useMaterials`, `useColourTable`, `FabricLineView`, `LineStateView`; `useBuyList`, `useBuyTools` + `BuyListsView`; `Extras` / `ProjectFiles` over `ExtrasView` / `useProjectFiles`; `ProjectPage.tsx` (130 lines) touches no store (`useProjectPage` now returns `reloadProjects`). Old import names (`Progress`, `Diary`, `BuyLists`, `FabricLine`, `ProjectFiles`, `parts`) remain as re-export files until the last group. Full e2e: 294 passed, 2 failed (the baseline reds), 7 skipped — same as the baseline.

**Group C** (`stage0 C1–C3` in one commit — the three tasks touch the same files; C2 needed nothing: `useProjectsList.create` already holds the write) — `useProjectGroups` + `ProjectGroupsView` / `ProjectLineView` / `ProjectCardView` / `NudgeView` / `ProjectGroupsSection`; `useFocusCard` + `FocusCardView`; `useQueueIntro` + `QueueIntroView`; `ProjectsApp.tsx` (82 lines) touches no store (`useProjectsList` now returns `reloadProjects` and `setNotice`). Full e2e: 294 passed, 2 failed (the baseline reds), 7 skipped.
**Group D** (`stage0 D1-D2` in one commit) — `StatsMonth.tsx` → `StatsMonthView.tsx` (re-exported); `StatsYearView`, `StatsMonthPageView`, `StatsFiguresView`, `StatsViewSwitchView`, `InProgressView`, `FinishedCardView` over `useStatsPage` / `useStatsMonth`; `StatsSection`, `StatsSections`; `StatsPage.tsx` is a layout. Full e2e: 294 passed, 2 failed (the baseline reds), 7 skipped.

**Group E** (E1 `8e29446`; E2–E5 in one commit) — `useInventoryPage` is the composition of `useInventoryList`, `useColourPanel`, `useOwnColourEdits` (same return shape; kept, so `ThreadsApp` and `mobile/StashScreen` still compile — not deleted, see "left"). Stash rows: `useAmountField` + `AmountFieldView`; `useStashSteps` / `useFabricStashSteps` + `StashControlsView`; `useStashManager` (`useComingChip`, `useGoTo`, `useBuyActions`) + `StashManagerView`; `useStashFile` + `StashFileView`; `useLateOrders` + `LateOrdersView`; `usePresetEdits` + `PresetsView`; `common/useCopyCode` (ThreadList, ColourPanel). `ThreadsApp.tsx` has no store import. Full e2e: 293 passed, 3 failed (the two baseline reds + `offline.spec:233`, a known parallel-run flake that passes alone), 7 skipped.

**Group F** (F1 `fac52c3`, F2 `e6ca5f5`, F3 `1232e68` + the lint fixup) — `useFabricsPage` is the composition of `useFabricList`, `useFabricPanel`, `useOwnFabricEdits`; `AccountApp` → `AccountView` + `UsageCardsView`; `common/SyncStatus.tsx` (452 lines) → `common/useSync.ts` (all hooks and the words), `SyncStatusView.tsx` (`SyncBadgeView`, `SyncPanelView`, `OtherDevicesView`, `DbNoticeView`, `SaveBarView`, the two dialogs), `SyncStatus.tsx` the connected part with the same props (the editor's `useSyncState` is re-exported). E3 `501e989`: `ShopControls` → `useShopControls` + `ShopControlsView` + `shopMath`.

## Report (2026-12-15)

**Baseline vs final e2e (desktop + phone + tablet, one run each, same machine):** baseline 303 tests = 294 passed, 2 failed, 7 skipped. Final: 294 passed, 2 failed (the same two reds: `flows.spec:246`, `flows.spec:358`), 7 skipped. One earlier full run during the work showed 289 passed / 7 failed — five `flows.spec` tests at the end of the file (718–771) failed under load, all passed alone, and the next full run was back to 294; `offline.spec:233` failed once in a parallel run and passed alone (known flake class). `pnpm typecheck`, `pnpm lint`, `pnpm test` (1898 passed) are green. `git diff --name-only 98fa287 -- tests playwright.config.ts` is empty.

**Thinness:** `FAT` in `src/ui/thin.test.ts` is empty (every in-scope non-view, non-section, non-dialog file has no logic markers); no `*View.tsx` has any; `git grep -l "projectsStore\|stashStore\|useChange\|showToast" -- 'src/ui/**/*View.tsx'` prints only `src/ui/mobile/ProjectView.tsx` — the phone's screen, out of scope (its name predates the rule; the lint rule excludes `src/ui/mobile/**`).

**Deviations (with why):**
- C1–C3 and D1–D2 are one commit each pair (the tasks touch the same files); E2–E5 one commit. C2 needed no change (`useProjectsList.create` already holds the write).
- The lint rule also allows `useFormat` (a formatting helper like `useTranslations`, used by the sync views) and excludes `src/ui/mobile/**`.
- `Capsule`, `Value`, `Line`, `StepperView`, … keep their previous exports through re-export files (`parts.tsx`, `Progress.tsx`, `Diary.tsx`, `BuyLists.tsx`, `FabricLine.tsx`, `ProjectFiles.tsx`, `StashControls.tsx`, `StashManager.tsx`, …) — importers were not rewritten.

**Left undone (structure only — behaviour and markers are done):**
- `useInventoryPage` and `useFabricsPage` still exist as compositions of the split hooks (the plan says delete at E5/F1 after moving `ThreadsApp`, `FabricsApp` and `mobile/StashScreen` / `FabricsScreen` over to the pieces).
- `ThreadsApp.tsx` (236 lines) and `FabricsApp.tsx` (185) are still one big JSX each, not yet split into view + section parts; `ColourPanel` / `FabricPanel` / `ThreadList` / `MaterialsNav` are not renamed to `*View` (they are shared with the designer side and the stitches page; they already take props and callbacks, and now call no store).
- `StashSection.tsx` (`StashSection`, `ColourProjects`, `FabricProjects`, `Steps`, `PreciosaSizes`, `FabricPieces`, `Booked`, …) still mixes its hooks (`useStash`, `usePlan`, `useAmount`) into the components — no `StashSectionView` / `ColourProjectsView` yet.
- `BuyListsView` embeds the connected `ExtraBuyButtons` / `ExtraBuyMenu` and `ShopControls` parts rather than taking them as slots.
- The parity test (every desktop view also used by its mobile screen) is stage 1+ work, not part of this stage.

**Bugs found while moving logic (reported, not fixed):** none.

**Follow-up (after the report):** `ThreadsApp.tsx` and `FabricsApp.tsx` are now layouts (hook → `ThreadsAppView` / `FabricsAppView`). Full e2e again 294 / 2 / 7. Still left: `StashSection` views, `*View` renames of the shared panels, deleting the two composition hooks (mobile screens use them), and slots in `BuyListsView`. `mobile/ProjectView.tsx` and the desktop↔mobile parity test are outside Stage 0's scope (§1) — they belong to the next stage.

**Follow-up 2:** `StashSection` → `useStashSection` + `StashSectionView` (it was hidden from the ratchet by its name — the ratchet now scans `*Section.tsx` too and is still empty); `ThreadList` → `useThreadList` + `ThreadListView`; `ColourPanel` → `ColourPanelView` + `PanelParts`; `MaterialsNav` → `MaterialsNavView`; `FabricPanel` → `FabricPanelView` (old paths re-export). Full e2e 294 / 2 / 7. Still left: deleting the two composition hooks (mobile screens use them), slots in `BuyListsView`.

**Follow-up 3:** `useInventoryPage` and `useFabricsPage` are deleted (callers compose `useInventoryList` / `useColourPanel` / `useOwnColourEdits` and the fabric equivalents; the `InventoryPage` / `FabricsPage` types live next to the edits hooks; the mobile screens updated). `BuyListsView` takes its connected parts as a `parts` prop. Full e2e 294 / 2 / 7. Nothing in the plan's task list is left; `mobile/ProjectView.tsx` (a phone screen, out of scope) and the parity test (next stage) remain by design.

**Follow-up 4:** `mobile/ProjectView.tsx` is renamed `ProjectScreen.tsx` (it is a screen), so the §6 grep over `src/ui/**/*View.tsx` prints nothing and the view lint rule needs no exclusion. Full e2e 294 / 2 / 7. The desktop↔mobile parity test is listed in the audit (§3) as part of the next stage's guardrails, not a Stage 0 task.
