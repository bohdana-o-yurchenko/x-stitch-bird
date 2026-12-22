# Refactor audit — layers, repeated UI, sync, tests

Checked 2026-12-22 on `dev` at `f82694e` (v3.0.2 plus docs). The work that follows from it is in
[`refactor-plan.md`](refactor-plan.md).

**How to read it.** Every finding has an id (A = layers, B = repeated UI, C = sync, T = tests, L = live bug), the
evidence, what it costs, and a direction. **Confirmed** means the code was opened and says so; **reproduced** means it was
also made to happen by running it; **suspected** means the code allows it but it was not seen. Paths are under `src/`
unless they start with `docs/`, `tests/` or a config file. Line numbers are from `f82694e`.

**Contents:** 1 Summary · 2 What is good and must stay · 3 Findings · 4 Shared component catalogue · 5 Tests and baseline ·
6 Target architecture · 7 Decisions for you

---

## 1. Summary

- `core/`, `render/` and `persistence/` are in good shape. The records engine, the kit and the stitching side's
  hook → view split are the pattern to extend, not to replace.
- The designer side was never split. **485 editor, store or toast calls sit inside 64 `.tsx` files**; dialogs (87), side
  panels (70), stage (59), header (49) and the key form (47) hold most of them.
- The guards look only at the stitching side, and exempt its eight biggest dialogs.
- Three pickers, four info cards and two near-identical list pages do the same job in different code.
- Seven faults reach people today: one crash, four in sync that lose, delay or block changes, and two that repeat notes and
  toasts (§3.1).

| Measure (all of `ui/` except the kit) | Today |
|---|---|
| Editor / store / toast calls in `.tsx` ("logic") | 485 in 64 files |
| `*View.tsx` files that take more than props | 7 imports in 5 files |
| Direct writes to the editor's store from the ui | 21 in 9 files |
| CSS modules imported from another folder | 33 in 29 files |
| `eslint-disable` | 40 in 29 files |
| Files over 250 lines (text, art, worker script left out) | 15 files, 5,580 lines |

---

## 2. What is good and must stay

| What | Where | Why it stays |
|---|---|---|
| Pure rules with tests | `core/stash/views.ts`, `core/stash/shop.ts`, `core/projects/materials.ts`, `core/projects/plan.ts`, `core/checks/` | No React and no storage; every screen can use them |
| Named changes + `rebase` + outbox | `core/changes/`, `core/sync/`, `editor/sync/engine.ts` | The only merge there is; the fuzz test covers offline, lost answers, two tabs |
| Hook → view model → view | `ui/projects/useColourTable.ts` → `ColourTableView.tsx`; `useFabricCard.ts` → `FabricCardView.tsx`; `ui/stash/useOrdering.ts` → `OrderingView.tsx` | The target shape, already proven in this codebase |
| `useChange` | `ui/projects/changes.ts` | Shown at once, saved behind, toast with Undo, "Not saved" |
| The kit and its lint | `ui/kit/`, `eslint.config.mjs`, `ui/motion.test.ts` | Plain parts, one motion set |
| Shared parts that work | `ColourCell`, `ColourTable`, `Tiles`, `ListRow`, `ListHead`, `BrandField`, `ThreadList` + `useWindowed`, `PanelShell`, `MaterialsNavView`, `common/base/*` | Already used by several pages |
| `PatternUsesForm`'s two densities | `ui/threads/PatternUsesForm.tsx` | One form, two looks: how a shared part should vary |
| Storage-key registry | `core/storageKey.ts` | Every stored name has a class; lint keeps it so |
| Layout test | `tests/e2e/layout.spec.ts` | Measures shift on every page |
| No `/api` fetch and no zustand store in `ui/` | whole folder | Keep it that way |

---

## 3. Findings

### 3.1 High — people are affected now

#### L1. My designs ▸ New ▸ Blank design crashes — reproduced
- **Evidence.** `ui/dialogs/NewPatternDialog.tsx:46` calls `useEditor()` in `NewPatternForm`, only for the "preset saved"
  toast (`:112`). `ui/home/HomeApp.tsx:200` renders that form with no editor around it. On a production build of v3.0.2:
  `useEditor outside EditorContext`. In v3.0.0–3.0.2.
- **Cost.** A new blank design can't be started from the main page.
- **Direction.** An `onPresetSaved` prop: the editor passes its toast, the page passes `showToast`. An e2e for the path.

#### C1. Designs changed offline don't go up on reconnect, and the status says "Synced" — reproduced
- **Evidence.** The upload (`catchUp`, `persistence/cloud/accountPatterns.ts:389`) is called only from the editor's
  `setAccount` (`editor/createEditor.ts:370`). The `online` listener (`accountPatterns.ts:336`) sends deletes only.
  `ui/common/useSync.ts:251,279` counts waiting patterns only while offline or "not synced".
- **Seen.** Renamed "Owl" offline on My designs, went online: 6 s later the account still had the old name and the button
  said "Synced · 21:21"; opening Projects changed nothing; only opening the editor uploaded it.
- **Cost.** The other device shows the old design while this one says all is well. **Sign-out asks only about
  `engine.pending()`** (`AccountButton.tsx:135`, `useSignOut.ts:37`), so it doesn't warn about them either. The waiting
  copy itself is kept (`trimCache` skips pending ones).
- **Direction.** One single-flight catch-up run after a sync cycle on any page; waiting patterns counted in the status, the
  panel and the sign-out question.

#### C2. Two offline devices don't exchange changes — root cause, reproduced
*BACKLOG: "two-device sync".*
- **Evidence.** `editor/sync/engine.ts` `sync()` runs `pullAll()` then `pushAll()` and stops. Two devices that come online
  together both pull before either has pushed. Run with two engines: after one cycle each has only its own colour
  (`["310"]` / `["321"]`), both say "synced", 0 waiting. A second cycle fixes it.
- **Why it seems stuck.** The next pull comes after `POLL_EVERY` = 60 s, only while the window is in view
  (`editor/sync/account.ts`, end). *Sync now* is shown only when something is stuck (`useSync.ts:302`,
  `SyncStatusView.tsx:137`). The number of waiting changes is sent only with a pull, so the other device also keeps reading
  "N waiting" after they arrived.
- **Direction.** Pull once more after a push that sent something; look again 5 s and 20 s after coming back online; show
  *Sync now* always. The extra pull alone helps only when both devices are equally fast: with one slower, the quick one still
  misses the other's change (tried).
- **The extra pull, tested in a scratch copy:** all 125 fuzz tests and the 64 other sync tests pass, once C3 is fixed first (this change
  re-orders the random histories and exposes C3 in seed 8919).

#### C3. A change can be dropped with nobody told — reproduced
- **Evidence.** `engine.ts` `keptNotices()` keeps dropped changes only for `deletedElsewhere`. When another device changed
  the same colour, a waiting "−1 skein" can empty it on the newer copy; a later "4 metres" then finds no item, is dropped,
  and Problems keeps only the first change.
- **Seen.** The existing fuzz test with 500 seeds instead of 25: 5 of 500 random histories lose a `stash.patch`.
- **Cost.** An amount typed in is gone, against the engine's own rule (B69 H2). Rare: it needs two devices changing one
  colour.
- **Direction.** Keep the dropped changes with the `overridden` notice too. The four-line fix is in the plan (task 2.1);
  with it 500 of 500 pass.

#### C4. One refused item blocks everything behind it — reproduced
- **Evidence.** `pushAll()` always takes the first waiting item, and a 5xx throws out of the whole cycle. `MAX_SAME_FAILURE`
  (`core/sync/classify.ts:49`, "set aside after this many") is used nowhere. With a permanent 500 on one item: 6 cycles,
  the next item never sent, 0 problems shown.
- **Cost.** One bad record stops the whole account's sync for good.
- **Direction.** Go on with the other items; set the item aside only when others got through in the same cycle.

#### C5. Tips and notes again on every new device — root cause, confirmed
*BACKLOG: "notes on every new device", "tips still do not get saved in my account".*
- **Evidence.** The "seen" marks are only in `localStorage`: the guide and feature tips (`ui/guide/Guide.tsx:60-73`), the
  queue intro (`ui/projects/useQueueIntro.ts`), What's new (`ui/dialogs/ChangelogDialog.tsx`), registered as class `seen` in
  `core/storageKey.ts`. Only Tip of the day has a synced record (`tips`).
- **Second half.** `Guide` opens the intro as soon as the editor is `ready`, before the account's first read, so even a
  synced mark would come too late. `TipsService.refresh()` doesn't wait for it either.
- **Direction.** Keep the marks in the existing `tips` record and wait for the first read when signed in. This adds to
  stored data → decision D2.

#### C6. "Works offline" and "new version" toasts repeat — root cause, confirmed
*BACKLOG: "false new-version toast".* Three separate causes:
1. `ui/install/offline.ts` `startOffline()`: `updating = !!sw.controller` is already true with the tiny `/sw.js`. When the
   full worker takes over for the first time, that counts as an update.
2. The worker's `update` flag only means "the full worker was active before", and the page drops the `version` the worker
   sends (`heard()`). The page has no build id to compare (`next.config.ts` exposes only the app version). So every deploy
   announces itself, whether or not this page already runs it.
3. "Works offline" is two toasts from two sources: `appSaved` (the app's files) and `backfillDone` (the account's data).
- **Suspected.** `uninstalled()` and the full worker can undo each other when the browser keeps offering to install.
- **Direction.** A build id in the page, compared with the worker's `version`; one toast per real version; one "works
  offline" toast when both parts are ready.

### 3.2 Medium — costs work on every change, or a smaller fault

#### C7. A failed local write leaves the sync silent — reproduced
A store write that throws inside a cycle (disk full) rejects `sync()`; it's called as `void this.sync()`, so nothing is
caught, nothing is scheduled, and the status stays "synced" with 1 waiting. Direction: treat it as a transient failure with
its own word in the status.

#### C8. Signing out exists twice — confirmed
`AccountButton.tsx` `AccountMenu.signOut` and `useSignOut.ts` hold the same steps in different code; the editor adds
`prepareSignOut`. A step added to one is missed in the other, and C1's missing question is in both. Direction: one
`useSignOut({ before, after })`.

#### C9. Account switching — mostly sound, two gaps
- Confirmed: the engine closes on a switch and later store access throws, so nothing is mixed on this device.
- Suspected: a woken tab can pull or push with the new account's cookie before its own session check; the server is not told
  whom the tab thinks it is. An extra header would close it → D9.
- Suspected: `HomeApp`'s list refresh has no cancellation (a late answer after a switch), and `ui/stash/sitting.ts` keeps its
  undo stack in the module across accounts.
- No e2e does A → out → B → out → A (BACKLOG asks for it).

#### C10. Patterns can stop the records — confirmed
A throw in `onPatterns` / `onPatternsFull` ends the pull as a transient failure, so nothing is pushed that cycle either. The
cursor is right to stay; the push should still run. Suspected: a follower tab waits for a suspended leader (Safari).

#### C11. A later toast replaces an answerable one — confirmed
`ui/common/PageToast.tsx` holds one toast. "Keep theirs" disappears when any other message comes. It stays in Problems, so
nothing is lost. Direction: leave it; the redesign can decide on stacking.

#### A1. The designer side has no logic layer — confirmed
Biggest: `KeyEntryForm.tsx` 32 calls, `Stage.tsx` 31, `TipOfTheDay.tsx` 28, `Header.tsx` 25, `EditorApp.tsx` 25,
`ChartCanvas.tsx` 24, `ReferenceWindow.tsx` 20, `simpleDialogs.tsx` 18, `ToolBar.tsx` 17, `CurrentTool.tsx` 15.
- **Cost.** None of it can be tested without a browser, and the mobile editor screens would have to copy it.
- **Direction.** One hook and one view for each (§6). Rules inside them go to `core/`:

| Rule | Where it is now |
|---|---|
| What a key entry becomes, its clamps | `ui/dialogs/key-entry/KeyEntryForm.tsx:186-277` |
| Own colour: copy, code taken, series | `ui/dialogs/key-entry/ColourPicker.tsx`, `ui/threads/ThreadForm.tsx:17-31`, `ui/threads/ThreadDialog.tsx` |
| PDF chart steps, cuts, nearest colour | `ui/dialogs/PdfChartDialog.tsx:96-284` |
| Convex corners, photo ↔ screen | `ui/dialogs/StraightenDialog.tsx:19-93` |
| First page of each chart | `ui/dialogs/PrintDialog.tsx:69-73` |
| What a design uses, its locks, its brands | `ui/threads/PatternUsesForm.tsx` (`usesOf`, `locksOf`, `brandChoices`) |
| Drawing the share picture (about 620 lines) | `ui/projects/Share.tsx` |

#### A2. Two near-twin god hooks behind the list pages — confirmed
`ui/threads/useInventoryList.ts` returns 66 fields and `ui/fabrics/useFabricList.ts` 62: loading, filters, sorting, counts,
stash, notes and shopping. `ThreadsApp` spreads three hooks into one `inv` and hands all of it to `ThreadsAppView`, which is
a container under a view's name (`FabricsAppView` too). Cost: any new filter is written twice, and every keystroke redraws
the page. Direction: data / filters / stock split, one generic list hook, page sections.

#### A3. Rules written more than once — confirmed

| Rule | Copies |
|---|---|
| "Is started" | `useProjectPage.ts:20`, `useDaysDialog.ts:14`, `NewProjectDialog.tsx:39` |
| A piece is big enough | `core/projects/fabric.ts:24`, `core/projects/plan.ts:316`, `ui/stash/useStockRows.ts:142` |
| Megabytes in words | 8 places, 4 roundings: `HomeApp:179`, `StorageMeter:10`, `UsageCardsView:11`, `RoomDialog:18`, `NewProjectDialog:145`, `createEditor.ts:55`, `SyncStatusView:150` (and `AccountButton:127`) |
| Show a colour's name only when it isn't its code | 8 places |
| Read / write a small JSON setting | `KeyPanel`, `ChecksPanel`, `Section`, `CheckApp`, `toolbarPrefs`, `editor/panelSections`, `editor/printOptions`; `Stage` and `Guide` for a plain string |
| The photo is being edited | `visible && !behind` in `Stage:76`, `ToolBar:37`, `StatusBar:81`, `UnderlayService:65`; `!behind` alone in `Stage:169`, `UnderlayPanel:35` |
| A long key needs a search | 10 in `KeyPanel.tsx:23`, 8 in `ReplaceKeyDialog.tsx:20` ("as the key does") |

#### A4. Gaps in the guards — confirmed
- `eslint.config.mjs`, block for `src/ui/**/*.tsx`: it re-defines `no-restricted-syntax` without `...oldName`, so the ban on
  the app's old name is off exactly in the components. Adding it back gives no new error today.
- The `*View.tsx` block replaces the general persistence rule (it repeats the ban, but allows types).
- A view may import `../hooks/editor`, `../account/mode`, `RoomDialog`, `@/platform/*`, or a connected `*Section`, `*App`,
  `*Dialog`: 7 such imports exist.
- Nothing limits hooks, store writes from the ui (21), file length, or CSS borrowed from another folder (33).
- `ui/thin.test.ts` covers four folders and three files. Exempt: `PatternUsesForm` (out of scope) and the eight "smart
  dialogs". It doesn't see `useEditor`, `useEditorState`, `useCommand`, `ed.` or `fetch`.
- `ui/mobile/boundary.test.ts` allows any `*Dialog`, `parts`, `Progress`, `UsageCards`, and isn't transitive.
- `pnpm check` fails on a clean checkout: `RouteContext` is generated by Next. `next typegen` (0.2 s) fixes it.
- There is no CI.

#### A5. `common/widgets.tsx` pulls the editor into every page — confirmed
It holds `KeyIcon` and the editor's `Toasts`, so it imports `hooks/editor` and `render/keyIcon`. Every page that uses
`Modal` or `cx` takes them along. Direction: `common/KeyIcon.tsx` and `common/EditorToasts.tsx`.

#### A6. Rules without React that live in `ui/` — confirmed
`projects/projectEdits.ts`, `projects/queueGroups.ts`, `projects/statsMonths.ts`, `projects/needs.ts`,
`threads/inventoryView.ts`, `countBy` in `threads/MaterialsNavView.tsx:88`, the pure half of `stash/stashFilters.ts`, and
`stash/sitting.ts`. `useChoice` (any stored choice) lives in `threads/`. Cost: a second screen imports from another page's
folder.

#### A7. CSS shared by importing another page's file — confirmed
19 files import `home/home.module.css`; `StitchesApp` imports `threads.module.css`, `threadList.module.css` and
`colourPanel.module.css`. Cost: a change on My designs moves the admin page. The redesign can't restyle one page at a time
until this ends.

### 3.3 Low

- **A8.** `editor/store/editorStore.ts` mixes about 55 fields: the document, tools, dialogs, menus, guide, panels. Splitting
  it is high risk for little gain now → D8.
- **A9.** `editor/library.ts` (512 lines) is created 10 times (`HomeApp:44`, `useInventoryList:39`, `useFabricList:40`,
  `StitchesApp:43`, …), and `setSignedIn` is called from 7 places. The caches are module-level, so it works; one shared
  instance is simpler.
- **A10.** `core/tips/tips.ts` names DOM targets, and `editor/panelSections.ts` knows the side panel's sections. Leave them.
- **A11.** Re-export shims left by Stage 0: `projects/{parts,Progress,Diary,ProjectFiles,QueueIntro,StatsMonth,ProjectGroups}.tsx`,
  `threads/{ColourPanel,MaterialsNav}.tsx`, `fabrics/FabricPanel.tsx`, `account/UsageCards.tsx`. `common/CopyButton.tsx` is
  imported by nobody.
- **A12.** Dead code: the timer in `readerCheck/CheckApp.tsx:102-123` is only ever cleared; `Header.tsx:95` picks "openHint",
  which can't show (`canOpen` is `signedIn`).

### 3.4 Smaller live bugs found on the way

| Id | What | Evidence | State |
|---|---|---|---|
| L2 | Enter right after clicking into a − / + field can put the old number back | `ui/stash/ShopControlsView.tsx:28`, `ui/kit/Stepper.tsx:54`: `requestAnimationFrame(() => el.select())` refocuses a field already left | reproduced (the flaky e2e, T3) |
| L3 | Phone, Preciosa beads to buy: beads shown as grams | `ui/mobile/StashScreen.tsx:140`, against `shopCount` in `core/stash/shop.ts` | confirmed, hidden while `MOBILE_SCREENS` is off |
| L4 | Phone, Fabrics: raw filter ids on the chips, a missing text key for Close, "−" can take a piece that is set aside, orders the exact size instead of a cut | `ui/mobile/FabricsScreen.tsx` | confirmed, hidden |
| L5 | Fabric picker: English names in Ukrainian; silently stops at 300; a failed read of one's own fabrics isn't said | `ui/fabrics/FabricPickDialog.tsx:52-90` | confirmed |
| L6 | PDF chart: "closest" measured in RGB, the rest of the app uses CIEDE2000; list stops at 80 | `ui/dialogs/PdfChartDialog.tsx:275-284` | confirmed |
| L7 | PDF chart: Next / Open can be pressed while the chart is read again | `PdfChartDialog.tsx:96-104` | suspected |
| L8 | A stitch's panel doesn't close on Escape and has a hand-written loading state | `ui/stitches/StitchesApp.tsx:185-244` | confirmed |
| L9 | Versions are read again on every stroke | `ui/side/VersionsPanel.tsx:28-34` | confirmed |
| L10 | A colour of one's own can take the organizer's reserved name in one form, not in the other | `ThreadForm.tsx:59` checks, `ThreadDialog.tsx` doesn't | confirmed |

---

## 4. Shared component catalogue

"Intended" says whether the difference between the copies is on purpose. New parts go to `ui/common/`; pure rules to
`core/`. **Props are complete enough to build from; the plan's tasks name the steps.**

### 4.1 Fabric picker — build first (small, three users)
- **Where:** one dialog, `fabrics/FabricPickDialog.tsx`, with data, filter and looks in one file. Users: `side/FabricPanel`,
  `projects/FabricCardView` (`BaseDialog`), `projects/NewProjectDialog`.
- **Proposed:** `core/fabrics/pick.ts` `pickFabrics(fabrics, { maker, type, query, count, locale? })` ·
  `fabrics/useFabricPick.ts` `({ count, onPick })` · `common/FabricPicker.tsx`
  `{ items, more, makers, maker, onMaker, types, type, onType, query, onQuery, picked, current, onPicked, over, onOver }`.
- **Also used by:** the phone's project screen, later.

### 4.2 Floss / bead picker
| Copy | Differs in | Intended? |
|---|---|---|
| `projects/SubDialog.tsx` `ColourPickDialog` + `useColourPick.ts` | nearest first, amounts free, closest four | yes, options of one part |
| `key-entry/ColourPicker.tsx` | the design's brands as tabs, organizer, own-colour form, Enter picks | tabs and form yes; Enter rule should be the same everywhere |
| `PdfChartDialog.tsx` `ThreadSearch` | RGB distance, 80 rows | no (L6) |

- **Proposed:** `core/catalog/pick.ts` (catalogue + own, nearest, filter, `topPick(query)`) · `common/useColourCatalogue.ts`
  `({ kind, own, brands?, near?, keep? })` · `common/ColourPickList.tsx`
  `{ kind, items, brands, brand, onBrand, series, onSeries, query, onQuery, picked, onPick, onOpen, rowNote?, rowActions?, header?, empty }`.
- **Don't merge:** `BlendFinder` (searches pairs), the PDF organizer form.
- **Trap:** `key-entry/keyEntry.module.css` defines `.picker` twice (lines 1 and 493).

### 4.3 Info cards: floss, bead, fabric, stitch
- **Where:** `threads/ColourPanelView`, `fabrics/FabricPanelView`, `StitchPanel` in `stitches/StitchesApp.tsx`, the pairs in
  `stash/StashSectionView`.
- **Differs in:** facts and actions (intended); the frame, the uses list and loading (not intended: L8).
- **Proposed:** `common/MaterialPanel.tsx` = today's `PanelShell` plus slots
  `{ sheet, label, bodyKey, onClose, testId, swatch, title, facts, actions, stash?, more?, uses? }`, and
  `common/UsesList.tsx` `{ title, items, empty, preview, testId }`. `ColourCard`, `FabricCard`, `StitchCard` fill the slots.
- **Used by:** Floss, Beads, Fabrics, Special stitches; the phone's stash screen.

### 4.4 Colour rows and swatches
- **Where:** `common/ColourCell`; hand-made swatches in about 10 places (`SubDialog` `.big` / `.dot`, `FabricPickDialog`,
  `ColourPickList` rows, …) and `widgets.Swatch`.
- **Proposed:** `core/labels/colourLabel.ts` `colourLabel(entry) → { label, name?, hex, round }`; kit `Swatch`
  `{ hex, size: 12 | 16 | 18 | 22 | 26 | 34 | 44, round?, unknown?, parts? }`. Each place keeps its size.

### 4.5 List pages (Floss, Beads, Fabrics)
- **Proposed:** `common/useMaterialList.ts` — generic over the item: brand, series, query, family, quick filters, sort,
  counts. `threads/useInventoryList` and `fabrics/useFabricList` keep only data and stock. Sections:
  `InventoryHeadSection`, `FiltersSection`, `InventoryListSection`, `ColourPanelSection`, `FabricPanelSection`.
- **Used by:** the three pages, `StashScreen`, `FabricsScreen`.

### 4.6 Amounts and buying
- **Where:** `StepperView` in `stash/ShopControlsView.tsx` (boxed) beside the kit's `Stepper`; Bought / Ordered / On the
  list buttons in `ShopControlsView`, `ColourTableView`, `FabricCardView`, `OrderingView`, `mobile/StashScreen`.
- **Proposed:** kit `Stepper` gets `look: "plain" | "boxed"`; `common/BuyButtons.tsx`
  `{ onBought, onOrdered, onList?, disabled, testIds }`; `common/CutSelect.tsx` `{ value, choices, onChange, testId }`.
- **Don't merge:** `AmountField` (typing with Enter, Go to and the sitting's undo).

### 4.7 Key rows in the editor
- **Where:** `side/KeyPanel`, `dialogs/ReplaceKeyDialog` (`EntryList`), `side/CurrentTool`, `status/StatusBar`,
  `KeyEntryForm`'s preview.
- **Proposed:** `common/KeyRow.tsx` `{ slot, title, sub, on, onPick, actions?, amount?, size }`, `common/KeyGroupHead.tsx`,
  over `core/pattern/keyView.ts`.

### 4.8 Patterns and projects
- **Pattern picker:** `NewProjectDialog`, `LinkPatternDialogView`, `mobile/ReceivedScreen` over `usePatternPicker` →
  `common/PatternPicker.tsx` `{ items, query, onQuery, picked, onPick, preview, empty }`.
- **Cards and rows:** the tiles' CSS moves from `home/home.module.css` to `common/tiles.module.css`. Two different components
  are both called `PatternRow` (`threads/PanelParts.tsx:72`, `home/HomeApp.tsx:497`): the first becomes `UsesList`'s row.

### 4.9 Special stitches
Share only the list with search (`SpecialPicker`, `StitchesApp`) and `common/specialName`. The drawing editor stays.

### 4.10 Typing a new brand
Three hand-written inputs (`key-entry/ColourPicker`, `PatternUsesForm`, `ThreadForm`) → `common/InlineName.tsx`
`{ label, onDone, onCancel }`. The same own-colour checks for `ThreadForm` and `ThreadDialog` in
`core/catalog/ownColour.ts` (L10).

### 4.11 Looks alike, leave apart
`ColourTableView`, `ColourRows`, `OrderingView` and `common/ColourTable` (different columns and jobs) · `readerCheck/CheckResults`
· the landing page's key · `SpecialEditor` and `SymbolDrawer` · `PricesDialog`.

---

## 5. Tests and baseline

### 5.1 Baseline at `f82694e`
Run on a scratch copy with invented addresses for the database and storage, so nothing real could be reached.

| Run | Result |
|---|---|
| Typecheck, lint | pass (typecheck only after a build or `next typegen`) |
| Unit | 1,956 passed, 1 skipped (205 files) |
| e2e, desktop | 216 passed, 27 skipped, **3 failed** (1.6 min) |
| e2e, phone + tablet with `MOBILE_SCREENS = true` | 90 passed, 10 skipped (31 s) |

| Id | Failing test | Kind | Cause |
|---|---|---|---|
| T1 | `flows.spec.ts:246` Floss catalogue | existing, 3 of 3 | The list now draws only the rows in view; the test counts rows on the page. **Test outdated** |
| T2 | `flows.spec.ts:358` Fabrics, In my designs | existing, 3 of 3 | Same: the fabric it clicks isn't drawn yet. **Test outdated** |
| T3 | `sync.spec.ts:276` Keep theirs | flaky | A real, very small fault in the app: L2 |

### 5.2 Holes in the net — confirmed
- `playwright.config.ts` gives phone and tablet the pattern `/^$/` while `MOBILE_SCREENS` is off: 17 mobile tests and the
  layout test on both sizes never run → D4.
- Vitest runs only `*.test.ts` in Node: there are no component tests. Views are protected by e2e alone.
- Nothing checks looks. A refactor that must not change them needs pictures → D5.
- Playwright reuses a server left on port 3200, so it can test an old build.
- Fixed waits instead of conditions: `editor.spec.ts` 208, 313, 324, 582.

### 5.3 Behaviour the refactor touches that no test protects
**Before anything moves (Phase 0):** the live-conflict dialog's buttons and Escape · importing a stash file (found, skipped,
replace) · the Stash view's undo (`sitting.ts`) · My designs: delete with Undo, duplicate, move, continue · New ▸ Blank
design (L1) · a project made by hand, and one already finished · logging a day and the diary · saving an own fabric or
colour.

**At the start of the phase that touches it:** Replace dialog with a long key · colour picker's organizer, series, sort ·
Blend finder · key form · special editor · resize, extend, mirror, go to · fabric picker · checks panel · image import ·
straighten · PDF chart key step · print · projects list grouping · Ordering's copy list · project files · share · the sync
panel's waiting list.

**Pure code that can have unit tests today:** `threads/inventoryView`, `stash/stashFilters`, `stash/sitting`,
`projects/queueGroups`, `projects/statsMonths`, `projects/needs`, `projects/progressFile`, `account/accountHint`,
`header/toolbarPrefs`, `common/useSync` (`nameOf`, `lineOf`).

**Well covered already:** symbol drawer, own floss and beads, special picker, totals, materials, versions, photo under the
chart, reader check, prices, replacing a colour in a project, pieces, checklist, finishing, keep-this-pattern.

---

## 6. Target architecture

### 6.1 Folders and what each may import

```
core/         rules and types. No React, no storage, no DOM.            → core
render/       drawing on a canvas (chart, symbols, share picture).      → core
persistence/  IndexedDB, the account's API.                             → core
editor/       stores, commands, sync, services. No React.               → core, render, persistence, platform, workers
ui/kit/       plain parts.                                              → React, its own CSS
ui/hooks/     hooks any page uses (editor, stored choice, form factor). → core, editor
ui/common/    parts that know the app's words: views and their hooks.   → kit, core, hooks; editor only in use*.ts
ui/<feature>/ useX.ts · XView.tsx · X.tsx                               → common, kit, hooks, core; editor only in use*.ts
ui/mobile/    the same sections and hooks, laid out for a thumb.        → as a feature
app/          routes.                                                   → ui
```

| File | Does | May not |
|---|---|---|
| `useX.ts` | Reads stores, runs commands, builds the view model `XVM` | Return JSX; hold a business rule (that goes to core) |
| `XView.tsx` | Draws `XVM`; keeps only looks-state (a menu open, a tip hovered) | Import `editor/`, `persistence/`, `platform/`, `hooks/editor`, a hook that reads a store, or a connected part |
| `X.tsx` | `const vm = useX(); return <XView {...vm} />` | Anything else |

A view that needs a connected part gets it as a slot (`children`, `footer`). Another feature's CSS is never imported: the
look moves into a common part.

### 6.2 One feature, before and after: choosing a fabric

**Before** — `fabrics/FabricPickDialog.tsx`, one component:

```tsx
export function FabricPickDialog({ count, current, onPick, onClose }) {
  const [own, setOwn] = useState<Fabric[]>([]);
  useEffect(() => { void ownFabrics.list().then((list) => list && setOwn(list)); }, []);   // storage; a failure is lost
  const fits = (f) => f.count === count || f.count === count * 2;                          // a rule
  const shown = all.filter(/* maker, type, words */).sort(/* fits first */);               // a rule
  return <Modal>…{shown.slice(0, 300).map(…)}…</Modal>;                                    // the looks
}
```

**After:**

```ts
// core/fabrics/pick.ts — tested without a browser
export function pickFabrics(all: readonly Fabric[], f: { maker: string; type: FabricType | ""; query: string; count: number }): Fabric[];
export const pickedCount = (f: Fabric, over: 1 | 2): number => (f.type === "aida" ? f.count : f.count / over);

// ui/fabrics/useFabricPick.ts — the only file that knows where one's own fabrics are kept
export function useFabricPick(o: { count: number; onPick: (p: PickedFabric) => void }): FabricPickerProps & { use: () => false | void };
```

```tsx
// ui/common/FabricPicker.tsx — props in, callbacks out: the dialog today, a phone's sheet later
export function FabricPicker({ items, makers, maker, onMaker, query, onQuery, picked, onPicked, over, onOver }: FabricPickerProps) { … }

// ui/fabrics/FabricPickDialog.tsx — the same name and props for its three users
export function FabricPickDialog({ count, current, onPick, onClose }: Props) {
  const { use, ...picker } = useFabricPick({ count, onPick });
  return <Modal … buttons={[…, { label: t("use"), primary: true, disabled: !picker.picked, onClick: use }]}><FabricPicker {...picker} current={current} /></Modal>;
}
```

### 6.3 How it stays that way
Two ratchet tests over the whole `ui/` folder (plan, task 0.4), with today's counts recorded in a file. A number may only go
down, and code moved to a new file brings its count along. The lint for views is tightened at the end, when the counts are 0.

---

## 7. Decisions for you

The plan has a table to fill in. A task that needs an answer says so and stops while the answer is blank.

| Id | Question | Options | Recommendation |
|---|---|---|---|
| **D1** | The Blank design crash (L1): when? | a) a hotfix release 3.0.3 now · b) with the next release | **a.** One prop and a test; it blocks a main button |
| **D2** | Where "seen" marks are kept (C5) | a) in the existing synced `tips` record, as extra ids · b) a new record kind · c) leave as is | **a.** Adds entries only; no migration; older versions keep and ignore them. It does add to stored data, so it needs your yes |
| **D3** | *Sync now* (C2) | a) always in the panel · b) only when stuck, as now | **a.** You asked for it in BACKLOG; the extra pull is made either way |
| **D4** | Mobile tests while the phone screens are hidden | a) an env variable turns them on in a test build · b) leave them off till release | **a.** 90 tests exist and pass; the shared parts will change those screens |
| **D5** | Proof that the looks don't change | a) screenshots kept on this computer, taken before each phase · b) screenshots in git · c) by eye | **a.** Pictures differ between computers, so git would add noise |
| **D6** | Order against B72 and the mobile plan | a) refactor phases 0–5 → mobile P0, P1, P4–P6 → phases 6–8 → 9 · b) the whole refactor first · c) mobile first | **a.** The phone needs the shared parts and list pages, not the editor's dialogs. A one-page `ARCHITECTURE.md` stub now, B72 in full at the end |
| **D7** | Copies that behave differently: make them the same? | Each on its own: closest colour by CIEDE2000 in the PDF chart (L6) · Enter picks the exact code, else the first · search in a key from 10 entries · one rounding for MB · fabric names in Ukrainian (L5) · reserved organizer name (L10) · the phone's beads to buy (L3) · the phone's Fabrics screen (L4) | **Yes to all.** Each is its own bug task, never inside a refactor |
| **D8** | Split the editor's store (A8)? | a) later · b) now | **a.** High risk; the hooks hide it meanwhile |
| **D9** | Tell the server whom a tab thinks is signed in (C9) | a) an optional header; the server refuses a mismatch · b) leave it | **b for now.** It changes the sync protocol for a fault nobody has seen; the account-switch e2e comes first |
| **D10** | One toast per real new version (C6) | a) a build id in the page, compared with the worker's · b) only fix the first-install case | **a.** Changes the service worker, so it needs a careful release |
