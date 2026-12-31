# Redesign, phase 4 — the briefs

One brief per stage, the whole prompt of one `redesign-lane` agent (`.claude/agents/redesign-lane.md` has the rules that are the same for all). The keeper writes the next ones like these: the facts looked up once, here, instead of by every agent.
`MAIN` = `/Users/bohdanayurchenko/WebstormProjects/bohdana-stitch`. Board pictures: `MAIN/docs/redesign-pictures/canvas/<Board>[@row-column].png`; source: `MAIN/docs/redesign-canvas/<Board>.dc.html`.

**Two kinds** (2026-12-28). *Page*: only the look changes → agent `redesign-page`, one per brief, one picture, its own spec. *Logic*: a rule, a gesture or stored data changes → agent `redesign-lane`, tests first.

**Round 1, side by side:** A2a, C2a, D3, E1. **Round 2:** A2b, C2b, each a fresh agent as soon as its first stage is checked. D is merged after D3, A after A2b; C and E go on with C3, E2.

## A2a · New project: tests and build
Folder `MAIN/.claude/worktrees/redesign-a`, branch `redesign-a`, port 3210. Nothing of A2 is begun.
- Boards: `S1-new-web-parts` (6 pieces: @1-1 … @3-2), `S1-new-web-dark`.
- Code: `src/ui/projects/` `NewProjectDialog.tsx`, `NewProjectView.tsx`, `NewProjectAboutView.tsx`, `useNewProject.ts`, `newProject.module.css` (24 KB in all: read these whole). A project's own page is lane B's.
- Drawn: type → pattern → the rest, three steps of one dialog, the main button always bottom right; floss, beads and fabric are lines of the dialog, not cards in it. A manufacturer field. "З набору / Із запасів" is `SourcePick`. The laptop types the colours of a design that isn't in the app here, as today.
- Built already: L8 in `common/PatternPicker` (search, "Спершу ті, що є в запасах", the stash line).
- Opens from Projects, from its empty list, and from the stats with "Завершено" chosen (testId `add-finished`): all three stay.
- First commit: `newProject.spec.ts` is short. What is saved for each way to begin gets a test, green on today's dialog. Then the red tests of the new look, then the build. At the end every field, choice and rule of today is there and saves the same: list them in the report.
- Specs: `newProject`, `projectList`. Pictures are A2b's: here only one look at 1440 light.

## A2b · New project: states, pictures, end of the lane
Same folder. First `git merge redesign`: `Choice` has `first` now (no line over it), give it to the Fabric line. The picker has no placeholder yet for nothing found ("Скинути фільтри"), loading and error (PL11 on the board). With the pictures check the from-a-file, finished, imported-progress and being-created states (PL12). States: waiting, no designs, nothing found, error, offline, long Ukrainian texts, many designs, 0 colours. `pictures-a2.spec.ts` and `notes.md`, compare, fix. At the end `newProject`, `projectList`, `projects`, `layout`.

## C2a · The stash's rows
Folder `MAIN/.claude/worktrees/redesign-c`, branch `redesign-c`, port 3212. Red tests of all of C2 are in f128f69 (what C2b builds stays red: name it). The rows are half built, uncommitted, in `src/ui/stash/`: `StockRow*`, `StockRows`, `useStockRows`, `useStashManager`, `useSitting`; `AmountField*` and `useAmountField` are deleted.
- Boards: `S3-floss-web` (the rows), `S3-stash-web-parts`: find the pieces with MT06 on the whole picture, then open only those of its 15.
- Rows from `stash/StockRow` with `stash/AmountKnob` instead of − / +. Press, slide, "…", keys: each does the same thing and has a test of what is saved. Read-only, own brand, a bead's amount, "Not done", the toasts.
- Built already: L6 `setExactly`, L19 `useCopyCode` (the copy sign on the row pointed at). A long list stays drawn in part (`useWindowed`). C3 (beads, fabrics) reuses these rows: no copies.
- What nothing uses any more goes. Specs: `stash`, `materials`. One look at 1440 light, 920 too: today's rows break there.

## C2b · Ordering, the designer's list, pictures
Same folder. Pieces with MT07 and "For a designer". Ordering (`OrderingView`, `useOrdering`, `useOrders`) from `common/Group`, its rows and the sum at the foot; codes copy there. The designer's "Стисло": the same rows without an amount and the stash, still able to duplicate. `pictures-c2.spec.ts`, `notes.md`. At the end `materials`, `stash`, `stashFile`, `catalogue`, `ownColours`, `pickers`, `layout`.

## D3 · Sync: states and pictures
Folder `MAIN/.claude/worktrees/redesign-d`, branch `redesign-d`, port 3213. Clean. The session's toast said once, and the look of RoomDialog, are done and merged.
- Board: `S5-sync-web-parts` (4 pieces).
- Built already in `src/ui/common/` (read only): `SyncStatusView`, `SyncPanelView`, `syncLines.ts`, `DeviceRow`, with L9: the two answers as buttons, the line "змінено на двох пристроях. Зараз — версія з цього", Undo. So first compare; most of the task is states, tests and pictures.
- Drawn: nothing is said while sync works, only the cloud with ✓. "Скопіювати подробиці" last in the list of actions; "Скинути цей пристрій…" last under a line, with its explanation; "Однаково вийти" a plain button; other devices with when each was synced and what waits there; the two "tabs" dialogs can't be closed.
- How sync works doesn't change. A state with no way to it in a test: say so, don't build one into the app.
- `pictures-d3.spec.ts`, `notes.md`; take D2's `session-ended` picture again (it still shows the toast twice). At the end, once: `signIn`, `sync`, `stashSync`, `accountSwitch`, `lastAccount`, `patternSync`, `patternDb`, `storage`, `room`, `offline`, `update`, `layout`.

## E1 · The editor's bars: finish
Folder `MAIN/.claude/worktrees/redesign-e`, branch `redesign-e`, port 3214. Tests in 8bf34bc; the build is there, uncommitted (38 files changed, 6 new), 56 pictures and `notes.md` taken. Don't start over and don't open the eight boards again.
1. Types, lint, unit tests, `editor.spec`; commit in sensible steps. Merge `redesign` (6 commits behind before this round).
2. Left: `waitForTimeout` out of `pictures-e1.spec.ts`; the special stitch really shown as chosen there; states waiting, empty, signed out, long Ukrainian name, account full, offline, another window drawing. `parts.spec` for `ToolBar` and `Shortcuts`.
3. Keep: the chart is instant and its colours don't change; only the view glides, when a button moved it, and a ring closes in on the cell one is taken to. Move, Pick, Select and Magic wand stay on while another window draws.
4. Changed tests to explain in the commit: in `editor.spec` the "⚑" gone from the text, the role `group` → `button` of Partial stitches, the width 1240 → 1340; in `files.spec` (lane H's file) the same role. If one hides a loss, put it back and fix the page.
5. One sheet of the pictures taken again. At the end `editor`, `keyForm`, `keyPicker`, `files`, `parts`, `layout`.

---

**Round 3, side by side:** B1a, C3, E2a, G1, all *page*. **Then:** B1b (*page*), E2b (*logic*). C3 starts once C2 is merged. New worktrees (B, G): from `redesign`, `pnpm install --frozen-lockfile`.

**Parts to do once in this round** (the keeper): `common/GetRow` takes the row's `data-ref` and view-transition name and has a layout under 720 px (then `OrderingView` and `ordering.module.css` drop theirs); "Try again" in the toast of `projects/changes.ts` when a save failed.

## B1a · A project's page: panel, progress, diary (page)
Folder `MAIN/.claude/worktrees/redesign-b`, branch `redesign-b`, port 3211.
- Boards: `S2-project-web`, `S2-project-web-diary`; of `S2-project-web-parts` (10 pieces) only those with "not started" and "finished".
- Code, `src/ui/projects/`: `ProjectPage`, `ProjectHeadView`, `ProjectInfoView`, `ProgressCardView`, `InProgressView`, `FinishedCardView`, `StitchesPlanView`, `DiaryView`, `projectPage.module.css`, `diary.module.css`. Sibling: `src/ui/account/AccountView.tsx` (a page with a `SidePanel`).
- Drawn: on the left the project's panel (picture, status, facts, prices, thin lines between, down to 312 wide, scrolls by itself); right after the name the tabs Прогрес, Матеріали, Щоденник, Файли, what belongs to a tab stands on their line at the right. The last three days under the chart; the diary's days under their month, its bar the whole project with that day's part green. Own part: `DayRow`.
- Not started: no Прогрес tab, Матеріали first. Finished: full bar, no forecast. One forecast only: in the facts until something is logged. Without a design: no Файли unless there is a file.
- Матеріали and Файли keep today's content in their tabs: B1b. Spec: `projects`, `projectDays`.

## B1b · A project's page: materials, files (page)
Same folder, after B1a. Boards: `S2-project-web-kitted`, the pieces of `S2-project-web-parts` with PJ08, PJ09, PJ13–PJ15.
- Code: `MaterialsView`, `ColourTableView` (replaced by `common/ColourTable`), `ExtrasView` (`common/GetRow`), `FabricCardView`, `BuyToolsView`, `ProjectFilesView`. Own part: `FileCard`. Built already: L2 (what to get counts in the numbers), L7 (kit / stash for a group, with Undo).
- "Позначити зібраним", then in the same place "Почати вишивати". Want to stitch: "бракувало б". The attached file and one's own design are two sections. Spec: `projects`, `projectTable`, `colourSwap`, `prices`.

## C3 · Beads and fabrics (page)
Folder `MAIN/.claude/worktrees/redesign-c`, branch `redesign-c`, port 3212.
- Boards: `S3-beads-web`, `S3-fabrics-web`.
- Code: beads are Floss's page already, so only compare. Fabrics, `src/ui/fabrics/`: `FabricsApp`, `FabricHeadView`, `FabricListView`, `FabricPanelView`, `FabricFiltersSection`. Sibling: `src/ui/threads/MaterialsPage.tsx` and `InventoryListView.tsx`. Rows: `FabricStockRow` of `stash/StockRow`; panel: `common/MaterialPanel`, `OwnStock`, `UsesList`.
- Fabrics have pieces, not an amount: a piece opens the fabric, a bin there takes it out, with Undo; one set aside has ✓ and no bin, and the row says for which project. The cloth shows in the sample.
- Then delete the old path: `controls` / `note` of `ThreadList`, the `FabricStockRowView` in `stash/StockRowView.tsx`. Spec: `materials`, `stash`.

## E2a · The editor's side panel: its look (page)
Folder `MAIN/.claude/worktrees/redesign-e`, branch `redesign-e`, port 3214.
- Boards: `S8-side-short` first (2 pieces: the whole panel), then by section `S8-side-key` (2), `S8-side-info` (4), `S8-side-material` (4), `S8-side-refs` (4).
- Code, `src/ui/side/`: `SidePanelView`, `Section`, `CurrentToolView` (own part `NowTool`), `KeyPanelView` and the eight panels' `…View.tsx`, `side.module.css`. Sibling: `common/SidePanel` with `PanelPart`.
- Drawn: one look for all eight: the name and "?", what the section tells, each group under its bold name, lines "what — control on the right", the main button last. Green only on the section's sign, the chosen, the switches, the main button. A colour's copy, edit, delete stand in the place of its count when pointed at; the first nine show their number key. An empty chart: "Нічого купувати". Versions by day, with pictures.
- Left as today: what ✕ of a reference window does (E2b), the key's form (E3). `Table` stays in the totals. Spec: `editor`, `keyPicker`.

## E2b · A reference window hidden, not deleted (logic)
Same folder, after E2a. L15 as redesign-build-plan.md §5 says it, the only stored change that is agreed: `hidden?: boolean` in `RefWindowData`, written only when true, no `XBIRD_VERSION`, no migration.
- ✕ hides; the row in Референси has "Показати" / "Сховати"; deleting is in its ⋯ with Undo, which brings back marks, place and PDF page; the question "delete?" goes. Redo of the marks beside Undo.
- Code: `src/editor/references/references.ts`, `src/persistence/ports.ts`, `src/ui/references/`, `src/ui/side/ReferencesPanelView.tsx`. Unit tests first: it survives the save, the account and a `.xbird`; an old file without it opens as before.

## G1 · My designs (page)
Folder `MAIN/.claude/worktrees/redesign-g`, branch `redesign-g`, port 3216.
- Boards: `P-designs-laptop`; of `S6-designs-web-parts` (6 pieces) those with MD02–MD06 (menu and dialogs).
- Code, `src/ui/home/`: `HomeApp`, `HomeView`, `DesignCard`, `DesignMenu`, `useHomePage`, `useDesignMenu`, `dialogs/`, `home.module.css`. Sibling: `src/ui/projects/ProjectGroupsView.tsx` and `ProjectsApp.tsx`: the same page with projects.
- Drawn: three last worked on in focus (`TopCards`; L4 is built, the list holds them too), the list's head with search, order, Галерея / Список, + Новий; groups that fold; it opens on the list. "Лише в цьому браузері" is one line over the list with its button, and red under each design. ⋯: "Відкрити" first, "Видалити…" last. The delete dialog offers the .xbird first; after it Undo. Spec: `home`.

---

**Round 4, side by side:** B2, C4, G2 (*page*), E3a (*logic*). **Then:** B3a (*logic*), C5 (*page*), E3b (*logic*): their briefs are written when round 4 is checked. B2 starts from B1 merged. G2 goes on in the folder of G1.

## B2 · A project's dialogs (page)
Folder `MAIN/.claude/worktrees/redesign-b`, branch `redesign-b`, port 3211.
- Board: `S2-project-web-dialogs` (10 pieces). PJ17 (sharing) is B3's; the menus of PJ08, PJ09, PJ13 are done in B1b: only compare.
- Code, `src/ui/projects/`: `LogDialogView`, `DaysDialogView` (PJ04, PJ05), `SubDialog` (PJ11), `LeftoversDialog`, the dialogs of `MaterialsView` and `FabricCardView` (PJ09, PJ10, PJ12), `LinkDesignDialog`, `FocusFullDialog`; `src/ui/prices/PricesView` (PJ16). Sibling: `NewProjectAboutView`.
- Built already: `Modal` (widths 400 / 520 / 640 / 820 / 960), `common/DateField`, `common/ColourPickList`, `common/AmountRow`, `common/FabricPicker`, `MatchMeter`. The dialogs' ways of saving stay.
- Drawn: a wrong or empty answer is said in the dialog, the main button off; while saving the button spins. Several days: how many days and crosses it makes, and which are left as they are.
- Spec: `projectDays`, `colourSwap`, `prices`, `projects`.

## C4 · The materials' dialogs (page)
Folder `MAIN/.claude/worktrees/redesign-c`, branch `redesign-c`, port 3212.
- Board: `S3-stash-web-dialogs` (8 pieces). MT06, MT07 are done: only compare.
- Code: `src/ui/threads/` `PresetsView`, `PatternUsesForm` (MT03; the editor's Materials section shows it too), `ThreadDialogView`, `ThreadForm` (MT09), `ColourDialogsSection` (MT11); `src/ui/fabrics/` `FabricDialogView` (MT10), `FabricPickDialog` (MT08); `src/ui/stash/StashFileView` (MT12). Sibling: `src/ui/stash/StockRowView.tsx` (a small dialog).
- Built already: `common/BrandField`, `common/FabricPicker`, `Check tile`, `Choice`. What a file couldn't be read says row by row, as today.
- Spec: `ownColours`, `pickers`, `stashFile`, `materials`, `keyPicker`.

## G2 · App check (page)
Folder `MAIN/.claude/worktrees/redesign-g`, branch `redesign-g`, port 3216.
- Boards: `S6-check-web-marks` first (the whole page), then `S6-check-web-parts` (4 pieces).
- Code: `src/ui/readerCheck/` whole (`CheckView`, `CheckChart`, `CheckList`, `CheckResults`, `check.module.css`). Sibling: `src/ui/threads/MaterialsPage.tsx` (a panel on each side).
- By hand on purpose: the chart and the steps. `common/Zoom` for its size; kit `Tabs look="page"`. The chart's colours and numbers don't change: they are the test.
- Drawn: the steps stand open until something is marked, then behind "?". Signed out: one check a file, with "Увійдіть".
- Spec: `readerCheck`.

## E3a · The key form: tests and build (logic)
Folder `MAIN/.claude/worktrees/redesign-e`, branch `redesign-e`, port 3214. The hardest task: two rounds failed, the keeper builds it.
- Boards: `P-key-kinds` (3 pieces) first, then `S8-key-more` (4). `S8-key-draw` and `SpecialEditor` are E3b's.
- Code, `src/ui/dialogs/key-entry/` (88 KB): `KeyEntryForm`, `KeyEntryView`, `useKeyEntryForm`, `KeyColourPickerView`, `useKeyColourPicker`, `SymbolPicker`, `LineInkPicker`, `IconChoice`; the rules are in `src/core/pattern/keyEntryDraft.ts`. Own parts: `KeyForm`, `SymbolPick`.
- L16 (redesign-decisions.md, 26 Dec, lines 389–402): search first and focused, when the form opens and when another kind or thread is being chosen; a pattern with one brand has only the search, which names the brand, and no + of one's own, but Duplicate stays; the numbered organizer keeps "+ Номер". A symbol pressed in the short row stays in its place and the ring goes to it; one taken from "Усі…" comes first. "Усі…" is one dialog over its row: a press picks and closes.
- It stands in the side panel, not in a dialog; its look is E2a's: names over groups, `Choice` lines, the main button last.
- What an entry is saved as doesn't change: first a test of it for each kind (cross, blend, backstitch, knot, bead, bead + floss, special), green on today's form. Spec: `keyForm`, `keyPicker`, `editor`.

---

**Round 5, side by side:** B3a (*logic*), C5 (*page*), E3b (*logic*), F1 (*page*). **Then:** B3b (*logic*), and F2 once B3a is merged.

## B3a · The picture to share (logic)
Folder `MAIN/.claude/worktrees/redesign-b`, branch `redesign-b`, port 3211. L13. "Готово!" and the leftovers are B3b's.
- Boards: `S2-finish-web-parts` (4 pieces: only PJ17, @2-1); of `S2-project-web-dialogs` the last row, PJ17 (@5-1, @5-2); `ShareCard-states`. How it fills: redesign-style.md, "A picture to share fills" (grep).
- Code: the dialog `src/ui/projects/` `ShareView`, `useShare`, `shareParts.ts`, `shareTexts.ts`, `sharePictures.ts`, `share.module.css`; the drawing `src/render/share/` `project.ts`, `sheet.ts`, `charts.ts`, `types.ts` (a canvas, not React). `month.ts` and `year.ts` draw on the same `sheet.ts`: they are F2's and must come out as they do today.
- Drawn: a new tick "Картинка", first and on; without it the picture's place goes and the rest moves up. One layout for a project in work and a finished one, no gradient. On the right two grounds, "Розмір" and "Показати"; what there is nothing for is off, with why under it; what doesn't fit says "не вміщається". While it is made: a spinner in a box of the final size.
- It fills once, 260 ms after opening: the line 640 ms, each dot when the line gets to it, the ground from 60 % on. Another size or tick doesn't play it again. "Зберегти картинку" and "Поділитися" give the whole picture at any moment: a test for that. Reduced motion: whole at once.
- `shareDrawing.spec` compares pictures: a project's will differ, its pictures are not recorded again (the person's yes comes at the end of the phase); a month's and a year's must stay the same. Tests first: the tick, and what is saved while it fills. Spec: `projects`, `shareDrawing` (the month and the year).

## B3b · "Готово!" and the leftovers (logic)
Same folder, after B3a. L14: redesign-decisions.md 429–437 and redesign-style.md, the line "**"Готово!"**".
- Boards: `S4-celebrate-web`, `S2-finish-web-parts` (PL13, PL14); how it moves: the script in `MAIN/docs/redesign-canvas/S4-celebrate-web.dc.html`.
- Code, `src/ui/projects/`: `Celebration`, `CelebrationView`, `useCelebration`, `confetti.ts`, `LeftoversDialog`, `finishing.module.css`. New pure functions in `src/core/projects/`, unit tests first: any picture → 28 × 35 squares, its cloth by its colour, up to five threads (light first, the rarest last), in the order of the diary's days (a big day a longer breath); no diary: one even pace; no picture: only the seal and the rain.
- 2.3 s, then the seal, its tick and the rain (about 480 pieces, 8 colours, gone in 8–9 s); a press anywhere goes to the end. It opens over the project. Reduced motion: the finished picture, no rain.
- Leftovers: `common/AmountRow` with a `Stepper`; nothing over 0: the main button off. Spec: `projects`.

## C5 · Special stitches (page)
Folder `MAIN/.claude/worktrees/redesign-c`, branch `redesign-c`, port 3212.
- Boards: `S6-stitches-web` first (the whole page), then of `S6-stitches-web-parts` (9 pieces) the rows 1 and 2. ED29 there (row 3, drawing one's own) is E3b's.
- Code: `src/ui/stitches/` whole (14 KB). Sibling: `src/ui/threads/MaterialsPage.tsx`. In use already: `ListHead`, `QuickFilters`, `MaterialTile`, `SpecialDiagram`, `Tree`.
- Drawn: the panel on the right with the big drawing, the name, ⋯ (one's own: change, duplicate, delete with Undo) or "Зробити свій з нього" (a built-in one), "Порядок вишивання" on a ground with "Показати", then "У моїх дизайнах" with their pictures. The filters' ground on the left with the two notes under it.
- Today "none of mine", "none in my designs" and "being read" are grey lines: through `Async` and `Placeholder`, "Нічого не знайдено" too.
- Spec: `catalogue`, `materials` (`-g stitch`), `layout`.

## E3b · The key form: its look, drawing one's own (logic)
Folder `MAIN/.claude/worktrees/redesign-e`, branch `redesign-e`, port 3214. E3a is merged: the form, `BrandMenu`, `KeyOpts`, `SymbolPicker` in `src/ui/dialogs/key-entry/`, its CSS `keyForm.module.css`. What entries are saved as is tested (`keyForm.spec`, "what each kind is saved as"): it stays green and unchanged.
1. *The form beside `P-key-kinds` (3 pieces) and `S8-key-more` (4).* Still different: the group names "Колір", "Стібок", "Символ" are bold ink; the foot says "Black, 2 нитки, повний хрестик" (commas, no "·"); the brand's button is a plain `soft` one, not tinted; in its menu ✕ on a brand not in the key, a line before "Додати бренд" with its example; a special stitch's size without "клітинок"; "+ Намалювати свій" is a tile among one's own, outlined. The list has its columns already (`PickList columns`). Series and order (not on the boards, kept) stand in line with the search, from its left edge.
2. *A thread or a bead of one's own* (`P-key-kinds`, the third row): the fields straight on the panel, no ground round them, "необов'язково" at the label's end; what it will be and "Скасувати" / "Додати" at the panel's foot as in the form; the number missing is said under it. The colour has its #hex beside the swatch. Code: `src/ui/threads/ThreadForm.tsx`, used only here.
3. *`SymbolDrawer`*: `S8-key-draw` (one picture, 4 states). *`SpecialEditor`*: `S6-stitches-web-parts`, row 3 (@3-1 … @3-3), used on the Stitches page too (its page is C5's). Dialogs of `Modal`; drawing, dragging the rows, Esc and right click work as today: a test of each before the change if there is none.
4. `KeyForm` and `SymbolPick` "built" in `src/ui/parts.json`, an example on `/dev/parts`, a test in `parts.spec`. `pictures-e3.spec.ts`, `notes.md`.
- Specs: `keyForm`, `keyPicker`; at the end `editor`, `files`, `catalogue`, `parts`, `layout`. The picture specs `looks` and `shareDrawing` are not run: their pictures are old since 3.1.

## F1 · My stats (page)
Folder `MAIN/.claude/worktrees/redesign-f`, branch `redesign-f`, port 3215. The page at `/projects/stats` (`…/2026`, `…/2026-12`, `…/all`); `src/ui/stats/` is the admin's usage page: I2's, not this.
- Boards: `S4-stats-web` (a year), `S4-stats-web-month`, then `S4-stats-web-parts` (6 pieces: the panel's states, all time, an empty month and year, error).
- Code, `src/ui/projects/`: `StatsPage`, `StatsSection`, `StatsSections`, `StatsYearView`, `StatsMonthPageView`, `StatsMonthView`, `StatsViewSwitchView`, `StatsFiguresView`, `InProgressView`, `FinishedCardView`, `stats.module.css`; the hook `useStatsPage.ts` has all the data and stays as it is for `ui/mobile/StatsScreen`. Sibling with a panel on the left: `src/ui/account/AccountView.tsx`, `AccountPanel.tsx`.
- Not yours: `Share*.ts(x)`, `share*.ts`, `src/render/share/` (B3a works there now). `ShareDialog` is used as it is, and `shareTexts.ts` imports `monthName` and `monthWeeks` from `StatsMonthView`: they stay there under these names.
- Own parts: `StatsPanel` = `common/SidePanel` (`stack`) with `PanelPart`: `PeriodBar`, then `common/Figures look="list"` with its signs, then a month's finished projects. `PeriodBar`: `tabsClass()` links Місяць / Рік / Увесь час, under them ‹ the year in a `Select` (it goes to that year's address) or the month's name ›; an arrow with nowhere to go stands there `disabled`; all time has no second line. `MonthPictures`: today's calendar without cells' frames. All three "built" in `src/ui/parts.json`, their folder said there; no example on `/dev/parts` needed.
- Built already: `Bars` (its legend too), `NowRow` (`common/ListRow`), `Tiles`, `Card section` (+ `icon`), `Card`, `Swatch`, `HelpLink`. The year's fabrics have `hex` (L11): a swatch before the name, an empty one without it.
- Drawn: beside the title only "Поділитися…", off while loading; the graph on a ground; "Вишиваю зараз" with its count; "Завершено" with "Найшвидше: …" and "Додати завершений проєкт…" on its line; colours on a ground with "41 моток загалом" at the right, fabrics on a ground beside it. In a month: "День за днем", its projects' number at the right, today's number in a filled circle, ✓ at a day something was finished.
- Loading keeps the panel with its period and the title in place; a failed load of projects or of days: `Async` with "Спробувати ще раз" (today there is only waiting for ever: check what `useProjectsPage` and `useProgress` give). Signed out: as the other pages do it.
- Stay: `data-testid`s `stats-page`, `stats-view`, `stats-view-month`, `stats-view-year`, `stats-prev-month`, `stats-next-month`, `stats-month-calendar`, `stats-day`, `share-year`, `share-month`, `add-finished`; the help links; every address.
- Spec: `layout` (`-g stats`), `helpPlaces`; new, `tests/e2e/stats.spec.ts`: the period changes the address and the numbers (month, year by the list, all time, arrows), and a failed load with Try again.

## F2 · Sharing a month, a year (logic)
Folder `MAIN/.claude/worktrees/redesign-f`, branch `redesign-f` (B3a and F1 are merged there), port 3215. Only the drawing: the dialog (`ShareView`, `useShare`) and how it fills are B3a's.
- Boards: `S4-share-web-parts` (2 pieces), `ShareCard-states`; sizes and places: the source `ShareCard.dc.html` (9 KB). How it fills: redesign-style.md, the lines after "**A picture to share fills**" (grep).
- Code: `src/render/share/` `year.ts`, `month.ts`, `charts.ts`, `sheet.ts`, `drawShare.ts`, `bird.ts`. Do it as `project.ts` does: the board's own units (300 × 533, 420 × 420) scaled to the picture, plain ground, the foot with the app's name, the day over the address. What both need (foot, `ease`, `FILL`) goes from `project.ts` to `sheet.ts`; what nobody uses then (weave, running stitch, serif title, `middle`) is deleted, texts too.
- Year: title, the number, facts in two columns (three in a square), months as bars with one letter, up to three finished pictures in a row, colours as dots without codes. "All time": the last two years of months at most, as now. Under two days of anything the stork stands in the free place: the app's own (`Bird` / the start pattern's drawing), not a new one.
- Month: a story has the numbers over the calendar, a square beside it; a day is its number, its pictures, its crosses, no frames. Up to four pictures a day, as on the page: `dayTiles` of `src/core/projects/dayPictures.ts`; `dayProjects` / `daySlots` go if nobody uses them. ✓ on a day something was finished and the days to come paler stay, as today.
- What doesn't fit is `dropped` and said under its tick, off, as a project's (the board's year square shows such ticks on: a slip).
- Fills once: the year's months from the bottom, January first, 280 ms each, 38 ms apart; a month's days with crosses from the 1st, 240 ms each, 70 ms apart; the rest is there from the start. `elapsedNow` in `useShare.ts` lets only a project fill: let all, each with its own end. Saved is always whole; less motion: whole at once.
- `shareDrawing.spec` compares pictures: a project's must stay as it is on `redesign`, a month's, a year's and all time's will differ and aren't recorded again. Tests first: a year fills once and is saved whole; a month too; what doesn't fit in a square year says so. Spec: `shareDrawing`, `stats`. Pictures: story and square of each, light, 1440, and one with little to show, into `phase4/F2/`.

---

**Round 6, side by side:** E4, I1, I2, H1a (all *page*). Done 2026-12-29. New worktrees (H, I): from `redesign`, `pnpm install --frozen-lockfile`.

## E4 · Tips and the guide (page)
Folder `MAIN/.claude/worktrees/redesign-e`, branch `redesign-e` (first `git merge --ff-only redesign`), port 3214.
- Board: `S8-tips-web` (2 pieces: AP15 the tip of the day, AP16 the guide).
- Code: `src/ui/tips/` (`TipCardView`, `tips.module.css`), `src/ui/guide/` (`GuideTourView`, `guide.module.css`, `CARD_W`). The hooks (`useTipOfTheDay`, `useGuide`, `useFirstTours`) and where the card stands stay.
- Drawn: a tinted round sign beside the title, as a `Modal`'s; "Крок 4 з 12" in the accent colour over the title; "Пропустити" a `soft` button at the left, "Назад" and the main one at the right; the tip on a soft ground; a key as a small tag. "Показувати пораду щодня" is a `Check`; none left: "Зараз порад немає — ви знаєте все!". The ring round what is meant, and the shade with holes.
- The shade's and the holes' colours are written out today: tokens or `color-mix` of them, seen in a dark look too. The first tours (`single`, "tipLabel") have the same card.
- Spec: `editor` (`-g "tip|guide|tour"`), `readerCheck`, `motion`.

## I1 · Help, support, privacy (page)
Folder `MAIN/.claude/worktrees/redesign-i` (new), branch `redesign-i`, port 3218.
- Boards: `S7-help-web` (4 pieces: @1-1 is enough), `S7-help-web-page`, `S7-help-web-parts` (3 pieces), `S7-support-web`, `S7-privacy-web` (@1-1).
- Code: `src/ui/help/` `HelpPages`, `HelpSearch`, `HelpToc`, `help.module.css` (`content.*.ts` and `help.ts` are the texts: only read them); `src/ui/support/`; `src/ui/privacy/`; signed out at Start: `src/ui/nav/StartPage.tsx`. Sibling: `src/ui/account/AccountView.tsx`; panels `common/SidePanel` on both sides of a help page.
- These pages are rendered on the server and read without an account: they stay so (a client part only where there is one today: search, contents).
- Drawn: help's index has the pages' list at the left and two columns of grounds, a sign, a line of what it is about and its questions in each; a page: "Дизайн, 1 з 9" over its title, "На цій сторінці" at the right with the read question tinted, "Далі: …" at the end; what is found: the question, its page under it; nothing: "Написати нам". Support: the words on the chosen tint with the stork (`Bird`), what helps with ticks, the terms on a ground. Privacy: contents at the left, the first words on a tint.
- **Every address stays**: `/help`, `/help/<page>`, every `#question` (the "?" of the app lead there), `/support`, `/privacy`; so do the page's `<title>` and description. A link to a question still scrolls to it under the bar.
- Spec: `helpPlaces`, `siteLinks`, `layout`; unit `help.test`.

## I2 · Usage and Access, the admin's (page)
Folder `MAIN/.claude/worktrees/redesign-g`, branch `redesign-g` (first `git merge --ff-only redesign`), port 3216.
- Boards: `S7-usage-web`, `S7-access-web`, `S7-admin-web-parts`.
- Code: `src/ui/stats/` (`StatsView`, `stats.module.css`: the usage page, not My stats), `src/ui/admin/` (`AccessView`, `AccountRow`, `access.module.css`). The hooks stay; nothing about who may what, plans or roles changes.
- Built already: `common/Figures look="grid"`, `Table` (stays here), `Tabs` / `Chip`, `common/DateField`, `common/SearchField`, `Meter split` or today's own bar in the last column, `Check`, `Placeholder size="sm"`.
- Drawn: usage: the number of all on the chosen tint, three more beside it; the last column's head is its legend. Access: a row is two lines, the person at the left, plan, date and note, then roles and "Зберегти", which is off until something changed, spins while it saves, and says in red beside it when it wasn't saved.
- Spec: `layout` (`-g stats`); `redesign.spec` has the screens "usage" and "access" with their made-up answers: take those for the picture. No spec tests Access today: write one test, a plan and a role changed and saved, and one that wasn't.

## H1a · The dialogs of the grid and a new design (page)
Folder `MAIN/.claude/worktrees/redesign-h` (new), branch `redesign-h`, port 3217.
- Boards: `S9-new-web` (2 pieces), `S9-size-web`. `S9-files-web`, `S9-picture-web`, `S9-straighten-web` are H1b's.
- Code, `src/ui/dialogs/`: `NewPatternView` (`newPattern.module.css`; its right half is `PatternUsesForm`, done in C4), `ReplaceKeyView` (`replaceKey.module.css`), `simple/` `ResizeDialog`, `ExtendCanvasDialog`, `MirrorFromCentreDialog`, `GoToCellDialog`, `DeleteEntryDialog`. Sibling: `src/ui/projects/SubDialog` (two lists beside each other), `common/AmountRow`.
- Built already: `Modal` (400 / 520 / 640 / 820 / 960), `NumberField`, `Check tile` (the sets, the mirror's choices), `PickList`, `ConfirmDelete`, `Notice size="sm"`, `common/KeyRow` / `KeyIcon`.
- Drawn: what is wrong is said under the field ("Такої клітинки немає в дизайні"), what gets cut or replaced in a `Notice`; replacing: "Замінити" and "На" side by side with their counts, and what becomes what at the foot. The switches of stitches in a new design show the key's drawings (question 11: `PatternUsesForm`, shared with the editor's side panel: change it there, both get it).
- What each does to the design doesn't change: size, anchor, undo. `NewPattern`, `MirrorFrom` "built" in `src/ui/parts.json` with an example each on `/dev/parts` (its test asks for one).
- Spec: `dialogs`, `home` (`-g new`), `editor` (`-g "size|replace|mirror|cell"`), `materials` (what a design uses), `parts` (`-g "NewPattern|MirrorFrom"`).

---

**Round 7, side by side:** H1b, H2a, H2b (two worktrees more: from `redesign`, `pnpm install --frozen-lockfile`). They share `dialogs/`: each touches only the files its brief names, and adds its texts beside its own. Done 2026-12-29.

**Round 8:** H1c alone (it changes what nearly every e2e opens). Done 2026-12-29. `looks.spec` has 18 stale tests from earlier rounds (`side-*`, `replace-colour`): the end of the phase. **Round 9:** I3, the very last. All e2e in three shards, each in its own worktree (`--shard=1/3 --workers=3`, own port): 5 minutes. Known picture failures till the person's yes: `shareDrawing` (10) and 37 of `parts` (28 pictures never recorded, 9 changed in earlier rounds).

## H1b · The files' and the pictures' dialogs (logic)
Folder `MAIN/.claude/worktrees/redesign-h`, branch `redesign-h` (first `git merge --ff-only redesign`), port 3217. One stage.
- Boards: `S9-files-web` (4 pieces), `S9-picture-web` (2), `S9-straighten-web` (@1-1, @2-1); the two toasts of ED35 and ED11 on `S9-size-web`, `S9-files-web`.
- Code, `src/ui/dialogs/`: `simple/fileQuestions`, `simple/pdfNotices` (only `TextFallbackDialog`, `PatternKeeperDialog`: the two about a PDF chart are H2a's), `KeepPatternView`, `LiveConflictView`, `ImageImportView`, `StraightenView`; hooks beside them; `src/editor/commands/registry.ts` `key.requestDelete`.
- Built already: `Choices` (as `DropChoiceDialog` has it), `Modal tone="warn"`, `Card block`, `KeyIconView` with the samples of `threads/PatternUsesForm`, `Preview`, `Waiting`, `Button busy`; when each side was changed (L10).
- What a person does differently, test first: the colours of no brand and "Зберегти цей дизайн?" are chosen by rows, not by buttons in the foot (there only "Скасувати"); "Замінити без збереження" is the last row, red, under a line; a key colour that isn't on the chart is deleted at once, with a toast "‹name› видалено з ключа" and Undo (one that is asks as today; `keyEntries.test`, `actions.test` expect the question with `count: 0`: the design drops it).
- Drawn: "Робочий файл чи .oxs?": the two files on grounds; Pattern Keeper: what is left out with the key's drawings; two versions: one filled button, this window's; a picture into a design: its fields at the left, the picture at the right in a box of its own size (its place stays while it is counted), Create off till then; straightening: the numbers on one ground under the photo, "Скинути кути" at its end, what is wrong at the left of the buttons, "Вирівняти" spins. "Скасувати" there is called "Залишити як є": the photo stays.
- The straightening isn't a `Modal` (it is as large as the window): so it stays; its canvas and its blue lines are data. Esc, Enter and the arrows as today.
- Check first whether deleting a reference and clearing its marks still ask (E2b): if they don't, ED11 is done.
- Spec: `dialogs`, `files`, `liveConflict`, `pdfPrint` (`-g "Pattern Keeper"`), `editor` (`-g "delete|reference"`).

## H2a · A chart from a PDF (logic)
Folder `MAIN/.claude/worktrees/redesign-h2` (new), branch `redesign-h2`, port 3219. Two stages if the first passes 40 turns: tests and the key's step; the rest.
- Boards: `S9-pdf-web` (2 pieces), `S9-pdf-chart-web` (6: row 1 the small steps, row 2 the key).
- Code: `src/ui/dialogs/` `PdfChartDialog`, `pdf-chart/` (all), `PdfPageView`, `PdfViewer`, their hooks and CSS; `simple/pdfNotices` (`PdfPatternIntro`, `PdfUnreadableDialog`). What is read from a PDF (`core/formats/pdf`) doesn't change.
- Built already: `Modal max`, `Choices`, `Check tile`, `common/Zoom`, `Tabs`, `common/SearchField`, `PickList plain`, `common/ColourPickList`, `Chip`, `Swatch`, `Notice size="sm"`, `common/HuePicker`.
- What a person does differently, test first: a PDF that couldn't be read offers the two ways on as rows (behind the chart, a floating window), as a dropped PDF does (`useDropChoice`), not only words.
- Drawn: the grids found with their page pictures, a left-out one dashed and pale; the faded cells as two tiles; the key: the PDF or the design at the left with its pages and zoom, at the right a row to each symbol, "Змінити" on it, the one not settled on a ground with the sign ! and "Вибрати…"; choosing opens inside the row; "Далі" is off till all are settled. The page to begin with: the chosen one in an accent frame; without pictures: buttons.
- Must stay: the PDF stays where it's put (another symbol, the other tab and back), the window doesn't change its height, a clicked row stays in place: `pdfPrint` tests each.
- Spec: `pdfPrint` (`-g "PDF chart|the key|behind"`), `pdfPicker`, `files` (`-g "PDF"`), `dialogs` (`-g "dropped"`).

## H2b · Print (page)
Folder `MAIN/.claude/worktrees/redesign-h3` (new), branch `redesign-h3`, port 3220.
- Board: `S9-print-web` (6 pieces: @1-1 first).
- Code: `src/ui/dialogs/PrintView`, `print.module.css`; `usePrint` stays. **What is printed doesn't change**, nor what is remembered.
- Built already: `Modal full`, `Card block`, `Choice`, `Tabs size="sm"` (an option has an `icon`; a small drawing in it: see its props, and if it can't, say it), `Check`, `Meter progress`, `Button icon="plus"`, `common/Async`.
- Drawn: at the left "Готові набори" and "Папір" on one ground, at the top (today the paper is last); "Вигляди" with "Додати вигляд"; a chart on its ground, its name and pages, four signs; open: its choices under a line, each kind of crosses and lines with its small drawing; "Також у файлі" on a ground. At the right the count of pages and ‹ ›, the page on a dotted ground; while the PDF is made, a small card over it with the bar and "Зупинити"; what can't be drawn: "Спробувати ще раз" (today there is none: the hook draws again when anything changes; if that needs new logic, say it). Nothing to print: said in the page's place.
- The head of a chart is on the list "by hand" of raw `<button>`s: only fewer.
- Spec: `pdfPrint` (`-g "Print|print"`), `layout` if it names the dialog.

## H1c · The start design is "Лелека" (logic)
Folder `redesign-h` (first `git merge --ff-only redesign`), port 3217, alone. L21: build-plan §5.
- `src/core/pattern/demo.ts` (112 × 126, from the canvas: board `Idea-start-pattern`); a design already begun stays what it is; nothing stored changes.
- Nearly every e2e opens the demo and counts on it ("451 full", 60 × 60, DMC 798): keep today's one as a fixture that `openEditor` loads, so that the tests stay as they are; one new test opens the real start design.

**Round 9:** I3 alone, built by the keeper (one task; most of it a drawing engine, no page of parts). Done 2026-12-29. The great tit moved to `tests/support/`. Drawn whole at 1440 × 8100 it is the board's picture but for the editor's window, which is made of the app's real parts. **Not to be released before B5 is answered** (who gets the stitcher role from "Почати проєкт"). Left of phase 4: its end (contact sheets, the stale `looks.spec` tests, the person's look).
