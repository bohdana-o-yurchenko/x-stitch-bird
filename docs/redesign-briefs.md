# Redesign, phase 4 — the briefs

One brief per stage, the whole prompt of one `redesign-lane` agent (`.claude/agents/redesign-lane.md` has the rules that are the same for all). The keeper writes the next ones like these: the facts looked up once, here, instead of by every agent.
`MAIN` = `/Users/bohdanayurchenko/WebstormProjects/bohdana-stitch`. Board pictures: `MAIN/docs/redesign-pictures/canvas/<Board>[@row-column].png`; source: `MAIN/docs/redesign-canvas/<Board>.dc.html`.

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
