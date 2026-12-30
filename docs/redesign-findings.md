# Redesign — the second look: what to fix

The list for phase 4b of [redesign-prompts.md](redesign-prompts.md). Part 1 is the person's; part 2 comes from `redesign-pictures/phase4/questions.md` (not in git); part 3 is filled in by step 4b.1.

## 1. The person's findings

One line each, in any words: **where** (page, theme; phone and tablet pages are phase 5) · **what is wrong** · a screenshot if it helps (put it in `docs/redesign-pictures/phase4b/`).
Not sure where it belongs: put it anywhere, 4b.1 sorts it.

**Global** (the same thing on many pages)
i want new design for animations 
where animations are currently added : need it smoother and more fluid. let's go away from the standard bullshit. let's make the animations visible to the user. just not slow anought for them to irritate. 
The other global ones (hints, page width, dropdowns, "Куплено", the list of checks) and the canvas comments of 29 Dec: part 3.



- 

**Bugs** (doesn't work)
- 

**Missing** (was there, or is drawn, and isn't)
- 

**Tiny** (a gap, a colour, a word)
- 

**To redesign** (built as drawn, but I want it different)
- 

## 2. Answers to the questions of phase 4 (2026-12-29)

**To do**

| № | What | Task |
|---|---|---|
| 1 | Everyone gets the stitcher role by default once they sign in (B5, L20). A change of `server/access.ts`: unit test first; say what happens to accounts that exist and have no role | I3 |
| 2 | "Too many attempts" at sign-in: a sentence of our own, uk and en; add it to the canvas | D2 |
| 3 | Drop "in your stash: …" in a colour's panel while designing | C1 |
| 3 | Drop the maker under a tile in Projects, gallery by status | A1 |
| 5 | New project from a file, the account is full: as drawn, the project is created without the file, and the person is told | A2 |
| 6 | A stash amount slid to a number counts the same as a typed one in a conflict | C2 |
| 8 | The key's button says "+ Додати" | E2, E3 |
| 11 | What a design uses: the switches of stitches show the key's drawings. Check whether H1 already did it | C4 |
| 12 | **Redesign.** The key form: no sorting; the filter by series stays, perhaps inside the brand dropdown. On the canvas first | E3 |
| 16 | Drop the tip about a star cut out of a circle | E3 |
| 21 | Privacy policy: the first words as drawn, a new date, both languages | I1 |
| 29 | Pattern Keeper shows quarter stitches by a half stitch: find out if it is a bug (wrong file) or only the drawing in the dialog. A bug: into BACKLOG | H1b |
| 30 | Print: the switches look different from the others; no border | H2b |

**Answered later:** 9, app check, how a problem looks in the file: always in view in the card, without a fold (R1).

**Stays as built:** 3 ("≈ N днів" in Projects), 4, 7, 10, 13, 14, 15, 17, 18, 19, 20, 22, 23, 24, 25, 26, 27, 28, 30 (the arrows).

## 3. The whole list, sorted (step 4b.1)

**Begun 2026-12-29**: the person's five global points and their 20 canvas comments of 29 Dec, each checked in the code and, unless it says otherwise, seen in the app (`next dev`, commit d05993a).
**Finished 2026-12-29** (4b.1): part 2, B5 / L20 and the canvas's older threads are sorted in; what was marked "not seen" was looked at in the app. Pictures: `docs/redesign-pictures/phase4b/` (not in git), named by the line's number.
Marks: **canvas** = drawn and approved first (4b.2) · **code** = built at once (4b.3) · **canvas only** = the app is right, the board isn't.

### State (where a new session goes on)

`—` not begun · a commit = built · **canvas** = waits for the person's yes to the board · **D** = built after that yes.

| Line | What | Kind | Commit |
|---|---|---|---|
| G1 | One frame for the bar and the pages | canvas | 484e363; one column (S1-projects-web-wide) |
| G2 | When a hint shows | code | 7a56825 |
| G3 | The new motion set | canvas | 60f6b1d, 4dc781f; **approved 30 Dec**. “Hand over” comes with R1 |
| G4 | Rows that vanish or jump | D, after G3 | 77a4591; a project’s materials, its things to get, colours typed by hand, the side panel’s sections, the key and its form, Print’s charts; a dialog grows with what is in it |
| G5 | Our own dropdown | canvas | 49398cc |
| G6 | The side panel's top edge | code | af07205 |
| G7 | "+ ‹thing›" on every add button | code + canvas only | f935e54; the canvas’s words drawn 29 Dec |
| G8 | The transparent cloth and its tick | canvas | 19afe03 |
| B1 | A hint out of the window | code | 7a56825 |
| B2 | Dragging: the wrong status lights up | code | 2ab772f |
| B3 | The tint under a row is cut | code | c2f0282 |
| B4 | A square design is small in its square | code | 3946c61, 023c10c |
| B5 | ⇅ with its word | code | 82e8525, 802889d |
| B6 | Everyone gets the stitcher role | code, a rule | 355b250 |
| B7 | A stash amount slid to a number = typed | code, a rule | 57e499f |
| M1 | Switches on a soft ground | code | 757691f |
| M2 | "Готую PDF…" can be seen | code | 9bf1eb3 |
| M3 | App check: the cloth follows the theme (`--chart-cloth`) | code (G8 uses the same token) | 1e959b9 |
| M4 | A stitch's "Дублювати" sign | code | df0e9cb |
| M5 | "Too many attempts" at sign-in | code + canvas only | c38ac79; the board drawn 29 Dec |
| M6 | New project from a file, the account is full | code | b939e31 |
| M7 | Pattern Keeper: quarter stitches' sign | code | de30ef7 |
| M8 | Print: the preview says it is being made again | canvas | 6323109 |
| T1 | The key's row: no double click, no hint | code | 035d84f |
| T2 | App check: "Перевірити інший застосунок" | code | 1e959b9 |
| T3 | The editor's bottom bar | canvas | e71ae9d |
| T4 | Straightening: no numbers at the corners | canvas only | drawn 29 Dec (S9-straighten-web) |
| T5 | "≈ N днів" on projects not being stitched | canvas only | drawn 29 Dec (S1-projects-web, -parts) |
| T6 | A colour's panel while designing: no stash line | code | df0e9cb |
| T7 | Gallery by status: no maker | code | df0e9cb |
| T8 | Drawing a symbol: no star tip | code | 035d84f |
| T9 | Privacy policy: the first words, the date | code | 035d84f |
| R1 | App check: the card in its row | canvas | 9b352aa, with “Hand over”; the guide has no list to go through, so nothing there |
| R2 | Brands with their series | canvas | 0d31c0a |

**2026-12-30: D is built, every line has its commit; the person looks at `docs/redesign-pictures/phase4b/index.html`.** Laptop e2e 888 passed, what failed are the saved pictures (`parts`, `looks`, `shareDrawing`:
record them after the person's yes); phone and tablet 100 passed, 2 failed as before (the account page's shift, phase 5).

**Stopped here on 2026-12-29, as the person asked: B is built, tested and committed; C is drawn and approved, on the canvas since version `1798540942-84c8`.** The motion raised and looked at the same day (canvas version `1798543117-00e3`). Next: D, a new session: 4b.3, the lines without a commit.
- Checked at the end of B: `pnpm check`; laptop e2e with offline 586 passed (without the pictures: `parts`, `looks`, `shareDrawing`); phone and tablet 100 passed, 2 failed: the account page's shift
  (0.017, 0.029), the same on the code from before B (phase 5, M5).
- The saved pictures of `parts.spec.ts` are older than the code for some parts (Meter, Figures, PickList…): record them after the person's look, with the others.
- To say with C: B6 gives stitching to every account that exists, on its next visit. T6 took away with the stash's line the note of one's own that stood in it (while designing only).
- Pictures before and after: `docs/redesign-pictures/phase4b/before`, `after` (`pictures-4b.spec.ts`).

### Global

**G1. The bar and the pages have different widths** · canvas, then code
- Seen: right at 1440 (every board is 1440 wide), wrong on anything wider. Where things start on a 1920 window:

| | the bar's logo | the content |
|---|---|---|
| Projects, Designs, "Щось не так?" | 288 | 288 (a column of 1344 in the middle) |
| Floss, Beads, Fabrics, Stitches, app check, a project, Stats, account, help | 288 | the side panel at **0**, its words at 48; the right panel ends at 1920, the bar at 1632 |

- Cause: `common/pageBar.module.css` `.bar` and `list.module.css`, `home.module.css`, `stats.module.css`, `access.module.css` each write `max-width: calc(1344px + 2 * var(--page-margin))`; pages with a
  `SidePanel` have no limit at all. Two layouts, one bar.
- Fix: one frame for the bar and every page, as one token, not five copies. Suggest: **the bar and the panels both go to the window's edges** (margins 48), and pages without a panel use the same margins, up to a
  limit still to be drawn. The other way (everything, panels too, held in the middle) leaves panels floating away from the window's side.
- To draw: Projects, Floss and a project at **1440 and 1920** side by side; Projects needs its own answer for a wide window (its columns, not only longer lines). From now on a page's board says what happens past 1440.
- Test: `layout.spec.ts` at 1920: the logo and the first word of the page stand on one line, and so do the account button and the page's right edge.
- Comments: "aspect ratio… must be unified" (S1-projects-web), "toolbar is much more narrow and NOT aligned with the side panel" (S3-floss-web-dark).

**G2. When a hint shows** · code · answered (1)
- Now: one number for everything, `DELAY_MS = 100` in `common/Tooltips.tsx`. Too fast on pages: crossing a list opens hint after hint.
- Fix: two times, both in that one file: **500 ms** for the whole app, **350 ms** (150 at first: too quick, distracting, said on 29 Dec) in the editor's top toolbar, its side panel and the bottom bar of signs. Not a prop on every button: each of the three marks
  itself once (e.g. `data-hints="quick"`) and `Tooltips` looks for it with `closest`. By keyboard: at once, as now.
- Touches: `editor.spec.ts:547` ("tooltips appear quickly"), `parts.spec.ts` 569–603 and 992, DESIGN.md (the step "fast… a hint").

**G3. Animations: visible, polished, snappy, fun** · canvas, then code
- This **replaces** rule 10 of redesign-style.md ("Motion you don't notice"), its "no effect that draws attention to itself", and DESIGN.md's "felt rather than noticed" and "no bounce".
  Change them with the boards, or the next lane builds the old rule.
- The idea to draw from: **thread**. A thing is pulled into place and settles, like a stitch drawn tight. One idea for all of it, not a new effect per page. Fun comes from things the person already sees moving with
  character (the row, its sample, the sign, the number), never from added decoration.
- What to set:
  - Press: answers in 100–150 ms and can be felt (the button gives a little, then springs back).
  - Menus, lists, pop-ups: 180–240 ms, from their button, a clear start (today .96 and a fade: almost nothing to see).
  - Dialogs, panels, rows changing places: 280–400 ms, a longer way than today's 12 px.
  - **A small overshoot (2–4 %) that settles: yes** for what is pressed and for rows; never for dialogs, never on the chart (answered, 2).
  - Several rows at once: one after another, 20–30 ms apart, 200 ms in all at most.
  - Leaving stays faster than arriving; a second press halfway goes on from where it is.
  - One moment per page that is really its own: "Куплено", a cross count going up, a project changing its status, a check marked. The three long moments ("Готово!", "Позначити зібраним", sharing) stay.
- What stays: on the chart everything is there at once; typing and dragging never wait; nothing performs when a page opens; only `transform` and `opacity` (heights by `unfold`, `useGrowing`); reduced motion keeps the fades.
- **Hover never moves the thing pointed at or its neighbours**: only something inside it moves.
- To draw: the board `F-motion` anew, live, old beside new, two strengths to choose from (calmer, livelier). Then the parts, not page by page: `globals.css` `--dur-*`, `--ease-*`, `kit/motion.module.css`, `kit/motion.ts`
  (its `DUR` and `EASE_OUT` are copies of the tokens: change both). `motion.test.ts`, `motion.spec.ts`.
- Check with filmstrips (normal and reduced motion), not by one screenshot.

**G4. Places with no animation at all** · code, with G3's set (the person adds more places here)
- **"Куплено" in a project's materials — the most wanted.** Seen: 3 rows, one frame later 2; the row is gone and the ones below jump up 60 px. The toast is the only sign (`G3-buy-*.png`).
  - Cause: `useChange().run` slides rows only with `{ smooth: true }`, and only projects' status, order and finishing pass it (`useProjectGroups`, `useProjectPage`, `useFinish`). Nothing in materials does; `ColourTableView` gives `GetRow`
    no `slideAs`, so even then nothing would be known by name.
  - Wanted: the row answers the press (its state becomes "Куплено"), then: it leaves the list → it goes out and the rest close up; it goes to another place ("Готові кольори", "В дорозі") → it travels there; that group is
    folded → towards its line, whose count changes. Undo brings it back the same way.
  - The same in: "Уже замовлено", "Прийшло", the fabric (`FabricCardView`), "Що роздобути" (`ExtrasView`), changing Kit / Stash, `ColourRows`. "Замовлення" already slides (`OrderingView`, `useSlidingList`): use its way; not watched in the app yet.
- **Built but used nowhere**: `useGrowing` (a ground with more or less in it), `motion.after` (one text in place of another). `useLeavingList` serves only toasts; `sideIn` only the materials' panel. So 1.7's table is half built: grounds,
  rows and swapped texts still jump.
- Found on the way: opening a section in the editor's side panel (`SidePanelView`), opening and moving a chart in Print (`PrintView`: `isOpen &&`), deleting a colour of the key, the card of a check (R1), every native dropdown (G5).
- From the person: …

**G5. The dropdown is the browser's own** · canvas, then code
- Now: `kit/Select.tsx` is a native `<select>`: the field is ours, the list that opens is the system's grey one, with no animation and no way to style it. It is in about 25 places (sorting, grouping, maker, type, page, size, years, currency, print…).
- Fix: inside `Select` only, so every page gets it at once and its props stay: our own list in what floats (`--float`, `--shadow-float`, `popIn` from the field, as wide as the field at least), the chosen one tinted with ✓. The look is there:
  `Menu match`, as in `StatusSelect`. **On a phone and a tablet too** (answered, 3): a sheet there, as menus do.
- Must keep: arrows, Home / End, typing the first letters, Enter, Esc, Tab; a long list scrolls to the chosen one; `role="combobox"` + `listbox` (lint allows them only in the kit); groups and disabled options; children `<option>`s
  still work or are all moved to `options`.
- Cost to mind: e2e use Playwright's `selectOption` in 19 spec files, which works only on a native select: one helper in `helpers.ts` first.
- To draw: `Select-states`: closed, open, pointed at, chosen, long, near the window's bottom, sm / md / lg, the phone's sheet, light and dark. CLAUDE.md's "`Select` (native)" changes with it.

**G6. The side panel has no top edge** · code · `B4-panel-top-app.png`, `-board.png`
- Seen on Floss; the same part on every page with a `SidePanel`: the soft line goes down the side and stops at the corner; on the board it runs along the top too.
- Cause: the line is a 1 px ring outside the panel (`--shadow-panel`), and the panel stands at the very top of `.scroller` (`page.module.css`, `overflow-y: auto`), which cuts everything above it.
- Fix: the line inside the panel, or the panel 1 px lower. Once, in `sidePanel.module.css`. Comment: "misses the top border OR it gets overflown": the second.

**G7. "+ ‹thing›" on every add button** · code
- "+ Новий проєкт" → **"+ Проєкт"** (`projectsPage.add`; the dialog's title stays "Новий проєкт", `newTitle`). The same fault on Designs: "+ Новий" → **"+ Дизайн"** (`home.new`, `NewMenu.tsx`; its items "Порожній дизайн", … stay).
- Right already: Муліне, Бісер, Тканина, Стібок. The key's button: part 2, № 8. Both languages; the canvas too; `add` is also the phone's `aria-label`; specs that find the buttons by name.

**G8. A new design's cloth is transparent: it follows the theme** · canvas, then code · answered (4) · **a new optional field in the design**
- The person's rule: a new design has no real fabric, only an abstract cloth of N count. So every new design starts **transparent**: the cloth takes the theme's tone. A colour set by hand, or a real fabric: that colour, always.
- **A colour is a colour**: designs made before keep their cream cloth in every theme. Nothing is guessed from the colour; only the new field says "transparent".
- The field: optional, only ever `true` (e.g. `clearCloth`), in the `.xbird` and the account's copy. Without it: the design's own colour. `fabric` still holds `#F7F4EC` beside it, so older versions of the app show cream and nothing breaks.
  An optional field raises neither `XBIRD_VERSION` nor `SCHEMA`, no migration (SPEC and the commit's notes name it).
- Where it is turned on: in the **actions that start a design** (`newPattern`, `emptyPattern`, `startDesign`), also with "Like this pattern" and a preset. **Never in `createPattern`**: `parsePattern` starts from it, so every old file would turn transparent.
- It goes off with a colour set by hand or a real fabric (`setPatternSettings`). Mind: an older app keeps the field it doesn't know (`Pattern.extra`) while its person changes the colour. So it counts only while there is no `fabricRef` and
  `fabric` is still `#F7F4EC`; turning it on puts that colour back.
- **Where the person sets it: only the side panel, "Тканина" → "Загальна"**: a tick "Прозора" by "Колір" (`Check`), on in a new design. Ticked: the colour field is disabled, its place stays. Unticked: cream, and the colour can be chosen.
  With "З каталогу" there is no tick. **New design's dialog: nothing is added.**
- The tone: light in dark themes too, or black thread, symbols and the grid are lost; `S6-check-web-dark` has it already (pale violet on 550), `S6-check-web-marks` on 937. One token for each theme, the same for the app check (M3).
  Check in all ten looks: the grid, DMC 310, DMC B5200 and the symbols can be told from the cloth.
- Where it shows: the editor's chart (`render/chart.ts:71`, and 111, a darker tone of the cloth) and the key's icons (`KeyIcon.tsx`).
- Where it doesn't: PDF, PNG, .oxs and shared or saved pictures use `#F7F4EC`: a file can't depend on the theme of whoever made it. Our own .oxs carries the field in `xbird_fabric`, as it does the real fabric.
- To check when building: designs made from a photo, a PDF or another app's file. Suggest: a file that says its cloth's colour keeps it; a photo or a PDF says none, so transparent.
- To draw: `S8-side-material` (its "Тканина") with the tick on and off; the editor in 937 and 550.
- Tests: an old file without the field → cream in every theme; a new design → the theme's tone; colour by hand, a real fabric → stay; the tick there and back, undo; saved, synced and opened again → kept; exports as before.
- Comment: "canvas color must be also dependent on the theme" (S8-editor-themes).

### Bugs

**B1. A hint at the very top, half of it cut off** · code · `B1-hint-cut.png`
- Seen in the editor: the pointer on the edge of the side panel (the handle that changes its width): the hint stands at y = −13 over the toolbar.
- Cause: `Tooltips.tsx` puts a hint above its element when there is no room below, and never checks the top. The handle is as tall as the window, so there is no room on either side.
- Fix: keep the hint inside the window at the top too; for something taller than the window, by the pointer. The section's handle in the same panel has the same kind of hint. Unit or e2e test: no hint's box leaves the window.

**B2. Dragging a project: the wrong status lights up** · code · `B2-drag-names.png`
- Seen with 21 projects: the names of all the statuses come to the window's edge, 46 px apart. On a name the right one is tinted. **On the quiet line under it the next status is** ("першими отримують матеріали" of "Вишиваю" →
  "На паузі"), and a drop there would go to that one. The tint also cuts through the quiet line.
- Cause: in `group.module.css` `.beside > .head` has 21 px of empty room at its top (`padding-top`), and the names are stacked 46 px apart (`NAME` in `useDragNames.ts`): each name's empty room lies over the line of the one above.
- Fix: while dragging, a name's target is what is tinted (name + its line), none over another; the tint round both lines. Test: every name and every line under it gives its own status, also with empty ones.
- If the person meant something else by "the appearing list of all the states is broken when I start hovering": the status menu on a project's page was tried as well and is fine.

**B3. The tint under a row is cut at both sides** · code · `B3-row-hover-cut.png`
- Seen in a project's Materials (fabric, floss): square corners, the sample stands right on the edge. On the board the tint goes past the words and is round.
- Cause: the rows go out of the column on purpose (`materials.module.css` `.table` −20 px, `.list` −12 px), but they are in a `Group`, and the fold cuts what sticks out (`motion.module.css` `.unfold > * { overflow: hidden }`).
- Fix in the fold, not in the table: cut only while it moves, or cut with room at the sides (`overflow: clip` + `overflow-clip-margin`). Then look at every `Group` and `Disclosure` with rows in it.

**B4. A square design is small in its square on a project's page** · code · not seen, worked out from the code
- Cause: the account's picture of a design is about 240 px on its long side in whole pixels per cell (`uploadPreview`, `importExport.ts`), so a design of 121–240 cells is drawn 1 px per cell: 125 × 125 is a picture of 125 px. The frame is
  about 316 px, and `ProjectHeadView.tsx:46` shows it at its own size (`fit="contain"` without `grow`).
- Fix: `grow` there. The same without `grow`: `LinkRow.tsx:34`, `ProjectFilesView.tsx:44`. Lists and tiles use `cover` and are fine. If a design has much empty cloth round it, that stays: it is the design.
- Test: a 125 × 125 design's picture fills the frame.

**B5. ⇅: the word doesn't press, only the sign** · code · `common/PageBar.tsx`, `AppBrand.tsx`
- Cause: "вишивальниця" is inside the link to the main page and hidden from screen readers; the switch is a separate `IconButton` beside it. So a press on the word leads home.
- Fix: one button = the word + ⇅, with one hover and one name ("Перейти в режим…"); the link home is the stork + "пташечка-". Mind: the word's width changes while it rolls; under 1040 px the name hides and only ⇅ is left.

**B6. Everyone gets the stitcher role** · code · **a rule** · answered (part 2, № 1; B5, L20)
- Now: `whoIs` (`server/access.ts`) gives an account without a role designing, "never stitching"; so "Почати проєкт" on the landing leads a new person to a page that isn't theirs.
- Fix: the first time an account is seen without a word about stitching, it is given it, as a row, the way designing is. No migration: the row is written at sign-in, one account at a time.
- Accounts that exist: the same, the next time they are open. They keep designing and get ⇅ beside the name; they stay where they were (designing) until they press it. Stitching taken away by an admin **from now on** stays taken:
  it is written down as ended, where the row was deleted before. Taken away before this: can't be told from "never had", so it is given.
- Tests: `access.sql.test.ts` (red first).

**B7. A stash amount slid to a number loses to nobody** · code · **a rule** · answered (part 2, № 6)
- Now: slid = steps, so two devices add up (3 and 5 can become 7); typed = that number, and a conflict is said. Fix: slid the same as typed (`useStockRows.ts`, `onSet`). Pressing for one more stays a step.
- Same cause elsewhere: none, the knob is the only control that slides.

### Missing

**M1. Print: the switches** · code · `M1-print-switches.png` · the same as part 2, № 30
- On the board the switches on a soft ground have no line, only the page's colour; in the app they have a line and no ground. All of them: presets, paper, direction, crosses, backstitch, shared rows.
- Cause: the look exists (`Tabs soft`), Print doesn't ask for it. Suggest: `Card block` gives it by itself, as it does for fields and buttons, so nobody can forget. Then look at the other `Tabs` in a `Card block` or a `Notice`.

**M2. Print: "Готую PDF…"** · code · `M2-print-making.png`
- It is built and matches the board, but on an 18-page chart it was there for **0.2 s**, so it can't be seen; its bar is slower than the pages (12 of 18 said, a sixth filled).
- Fix: once shown, it stays at least about 0.6 s and ends full, then the dialog closes; or, when the file is quick, the button only spins. Suggest the first. "Зупинити" is a soft button on the board, as in the app: nothing to change (looked again, 4b.2).

**M3. App check: the chart's cloth follows the theme** · code · `R1-check-*.png`
- On the board it is a tone of the theme, in the app beige in every theme: `CheckChart.tsx` draws with `defaultCanvasTheme` and the test design's own fabric. Asked on 25 Dec, drawn, never built. Only on screen: the files stay as they are.
- The same token as G8.

**M4. A stitch's "Дублювати" has the copy sign** · code · tiny
- `StitchCard.tsx:40` still has `icon: "copy"`; floss, beads and fabrics have `duplicate`. Left from the open thread of 26 Dec.

**M5. "Too many attempts" at sign-in** · code · canvas only · answered (part 2, № 2)
- Now every failure of a code is "Код не підійшов", also when the service refuses to try any more (429): asking for another code doesn't help then. Words: "Забагато спроб. Зачекайте кілька хвилин і спробуйте ще раз." /
  "Too many attempts. Wait a few minutes and try again." In the same place as the other errors, for sending, the code and Google. Added to `S5-signin-web-parts`.

**M6. New project from a file, the account is full** · code · answered (part 2, № 5)
- Now nothing is created and the dialog says why. As drawn (`S1-new-web-parts`): the project is created without the file, with its colours counted from it, and a notice says the file isn't there and why.

**M7. Pattern Keeper: quarter stitches have a half stitch's sign** · code · part 2, № 29 · **not a bug of the file**
- The file is right: quarter, three-quarter and petite stitches aren't in it at all, only counted on its last page (`patternKeeper.ts`, tests there). Only the dialog's little picture is wrong: `pdfNotices.tsx` draws `halfb`.
- The same cause: the switch "Частинки хрестика" in New design and in "Що є в цьому дизайні" draws a half stitch too. Fix both with the chart's own drawing of a quarter stitch.
- Part 2, № 11 (the switches show the key's drawings) is **built**, by H1a, in both places: seen.

**M8. Print: the preview says it is being made again** · canvas (C), then code (D) · asked on 29 Dec, after B
- Now: after a setting is changed nothing says that the preview is being made again. The old page stays, only paler (`.stale`, 55 %), and that begins 0.3 s later, when the pages are planned (`WAIT`, `usePrint.ts`);
  till then the old page and the old "18 сторінок" look like the answer. The spinner (`Waiting`) is there only for the first page: later ones have `image`, so `Async` never waits.
- To draw: the preview while it is made again, after a setting and after ‹ ›: quick (no flash), slow (a big chart), failed; the count of pages meanwhile. Laptop and touch, 937 light and 550 dark.
- Suggest: the old page stays in its place, paler from the moment of the change, with the kit's `Spinner` over it once it takes longer than a moment; the count is paler too. Nothing moves, no new element. Not the
  "Готую PDF…" card: that one is for the file.
- Test: a slow page: the sign comes, the old page keeps its place and size, and both go when the new one is in; a quick one shows no sign.

### Tiny

**T1. The key's row: no double click, no hint** · code · `T1-key-hint.png`
- Remove `onOpen` and `hint` from `KeyRow` as `KeyPanelView.tsx:19` passes them, and `rowTitle` in both languages. The hint also covers the next colour. Editing stays: the pencil on the row, the pencil by "Чим малюю".
- Keep the other hint of that place ("not used by Autofill"), it explains a pale row. Look at `ReplaceKeyView`, help and tips for the words "double click". Four tests in `editor.spec.ts` open the form by `dblclick` (950, 1035, 1083, 1114).

**T2. App check: "Перевірити інший застосунок" is as wide as the rows over it** · code
- Now 208 px (48–256), the rows' tint 232 px (36–268), and the words almost touch its sides. Fix: the button goes out by `--block-out` as the tint does; the longest Ukrainian words must have their padding.

**T3. The editor's bottom bar of signs, thinner** · canvas (small) · answered (5): the whole bar
- `side.module.css` `.rail`: 43 px high (signs 34 + 4 + 4). Suggest signs of 30 (`sm`) and the bar about 36.

**T4. Straightening a photo: no numbers at the corners** · canvas only
- The app draws none. Remove 1 2 3 4 from `S9-straighten-web`.

**T5. "≈ N днів" on projects that aren't being stitched** · canvas only
- The app shows it already: planned, paused and wished-for (seen: "≈ 8 днів"), whenever the number of crosses is known. `S1-projects-web` and its parts show it only while stitching: add it. Agrees with part 2, № 3 ("stays").

**T6. A colour's panel while designing: no "У запасах: …"** · code · answered (part 2, № 3) · beads and fabrics have the same line: seen, dropped there too.

**T7. Projects, gallery by status: no maker under a tile** · code · answered (part 2, № 3). `ProjectCardView.tsx`. By maker and by readiness as before.

**T8. Drawing a symbol: the tip about a star cut out of a circle goes** · code · answered (part 2, № 16). The examples show it.

**T9. Privacy policy: the first words as drawn, a new date** · code · answered (part 2, № 21). Both languages.

### To redesign

**R1. App check: the card opens at the check itself** · canvas, then code
- Seen: the card stands over the list and changes its height, so the list's top jumps: 134 px (none picked) → 288 (picked) → 418 (a problem) → 308 (another picked).
- Wanted, as it was before: the picked row **becomes** the card in its own place in the list, the top stays still (the sum and its bar).
- To draw: the row unfolds into the card (number and words stay where they are, the rest unfolds under them); "Усе добре" → this one folds with its ✓, the next one unfolds; the pressed place stays under the pointer as far as
  possible; "Є проблеми" → the note unfolds in the card; picked on the chart → the list scrolls to it. Two cards never stand open.
- Layout: the card is the only strong thing in the panel; the marked rows are quieter than the ones left. "Подробиці" (how it looks in the file) is always in view in the card, one quiet line without a fold (answered, 6; closes part 2, № 9).
- Code: `CheckList.tsx` (the `picked` block over the list goes), `check.module.css` `.picked`; the scroll effect; `readerCheck.spec.ts`. No rule and no stored data change. Boards: `S6-check-web-marks`, `-dark`, `-parts`.

**R2. The key form: the brand's list has its series** · canvas, then code · with part 2, № 12
- Now: a button with the brand (`BrandMenu.tsx`, a flat list), and a second row under the search: a native dropdown of series and the button "За номером / За кольором" (`KeyColourPickerView.tsx`).
- Wanted: one control. The list is the tree of the Floss and Beads pages (`Tree`, as in `MaterialsNavView`): brands with their counts, the open brand's series under it, each with its count.
  - A press on a brand chooses all of it and unfolds its series; the list stays open. A press on a series chooses it and closes. The series is optional; a press on the brand again takes it off.
  - The button says what is on: "DMC", "DMC · Étoile" (a long one ends in "…", the whole name in the hint).
  - Stays in it: "в ключі" beside a brand, ✕ for a brand the key doesn't use, the field that adds a brand. Preciosa's "finishes" are its series.
  - The second row goes, sorting with it: always by number.
- Code: `useKeyColourPicker` has it all already (`branches`, `series`, `setSeries`). The two stay in one hook; `BrandMenu` gets the tree. `keyPicker.spec.ts`, `keyForm.spec.ts`. No stored data.
- To draw: closed, open, a brand with many series, beads; a design with one brand: no button if the brand has one series, else the button with its series only (answered, 7; changes the decision of 25 Dec).
- Settled already: the search is first and has the focus (25 Dec).

### Answered by the person (2026-12-29)

| № | Answer | Line |
|---|---|---|
| 1 | Hints: 500 ms everywhere; 350 ms in the editor's top toolbar, side panel and bottom bar (150 was tried: distracting) | G2 |
| 2 | A small overshoot for what is pressed and for rows; never for dialogs or on the chart | G3 |
| 3 | Our own dropdown on a phone and a tablet too | G5 |
| 4 | Every new design starts "transparent": the cloth follows the theme. A new optional field, a tick in the side panel's "Тканина", nothing in New design's dialog. Designs made before keep their colour; so do a colour set by hand and a real fabric | G8 |
| 5 | The editor's whole bottom bar gets thinner | T3 |
| 6 | App check: "Подробиці" always in view in the card | R1 |
| 7 | The key form with one brand: the button is there if the brand has several series | R2 |

### The canvas's older open threads (25–26 Dec)

All were answered on the canvas then. Compared with the code now:
- Built: the row of statuses is gone and names come to the edge (its bug: B2); the designer's panel for beads and fabrics; the editor's zoom in the app check; one padding for all side panels; the key form slides when its kind changes.
- Not all built: copy and duplicate have two signs (M4).
- Compared on 2026-12-29, all built: the ground of "Порядок вишивання" is as wide as the drawing over it and the words stand on one edge; notices stand on the theme's own soft ground with amber only in the sign, and without a
  ground in dialogs and panels; the pop-up with all the symbols opens from the form, its signs have no ground, only the chosen one is tinted; the rows of Designs are as on the board (the "broken" ones were the canvas's own loading bars).
  "Too much" in the app check: drawn in three columns and built; what is left of it is R1.

### Notes for phase 5 (seen only on the phone's or the tablet's pages)

- M2: on a tablet the toast after finishing covers the buttons of "Готово!". M5: the account page still shifts a little while it loads (0.017). Both from questions.md; written beside those tasks in redesign-prompts.md, phase 5.

## 4. After phase 4b (2026-12-30)

Marks as in part 3. **Approved by the person on 30 Dec, all three as drawn**; the boards below are the design now, the options are off the canvas. Built 30 Dec by step 4b.4 of redesign-prompts.md; the saved pictures of the 23 editor views and of MonthPictures were recorded anew after the person's yes.

| Line | What | Board | Commit |
|---|---|---|---|
| N1 | A month: every week has one height, an empty day is bare cloth | `S4-stats-web-month`, `S4-stats-web-parts`, `MonthPictures-states` | `5994bb1` |
| N2 | The editor's bar on the pages' lines | `P-editor-laptop`, `S8-editor-states` | `1c0b071` |
| N3 | The editor on the pages' ground | `P-editor-laptop`, `S8-editor-dark`, `S8-editor-themes` | `019d176` |

**N1. The month** · **replaced later on 30 Dec** by the page with bars by day (redesign-decisions.md), built the same day by step 4b.6: the calendar is only in the picture to share, the weeks below are gone · canvas only for the panel (the app has the finished projects there already), code for the weeks
- `StatsMonthView.tsx` `DayCell`: a day without pictures gets the empty square (`aria-hidden`) and the line of the count, so all weeks are equal. Days to come: the same, half as strong.
- `stats.module.css`: `.mdayBare`, the dots of `share.module.css` without a ground; ≤ 640 px dots 6 px apart, 4 px in from the square's edge. The dots are written out in six files already: one class in `common/`, used here first.
- The picture to share stays as it is (`src/render/share`): no room there.
- Tests: `stats.spec.ts`, a month with an empty week: all rows equal; `layout.spec.ts`; the example `MonthPictures` on `/dev/parts`, then its saved picture.

**N2. The bar** · code
- `layout.module.css` `.topBar`: 56 high, `padding: 0 var(--page-margin)`. `EditorFrame` uses the same class, so the waiting frame follows.
- `HeaderView.tsx`: the order is keyboard, sync, ☰, account (as `PagesBar`). The panel's button stands in the right margin, 7 px from the edge; under 920 px (margin 24) in the row, as now.
- `useStacked.ts`: the button in the margin is out of the row's sum. Measured in the app, 1440, uk, signed in: 12–15 px to spare, 14 more are needed. So `data-min` of the name 140 → 124, `min-width` in `header.module.css` too.
- Rejected: 48 on both sides with the button inside (56 px, the tools fall to a second row at 1440); the pages to 24 (every page changes for one); an animation (it would show the jump, not remove it).
- Tests: `editor.spec.ts`: logo, sync, ☰ and account at the same x and y on `/patterns` and `/editor`, 1440 and 1240; "toolbar is in the top row at once" stays green, also in uk.

**N3. The ground** · code, after N2
- `layout.module.css`: `.app` `background: var(--page-ground)`, `.stage` transparent. The side panel stays `--panel`, flat.
- `ChartRenderer.ts`: the canvas becomes see-through round the cloth. `paint` clears its area instead of filling it; `draw` clears before the cached image; `drawRulers` clears its two strips and the corner (painted over, they show as flat bands: seen on the canvas).
- `themeColours.ts`: `rulerBackground` goes; `stage` stays for the reference window (`referenceRenderer.ts`), which keeps its flat ground. `looks.test.ts` follows.
- Export, print and previews draw on their own: no change.
- Tests: `ChartRenderer.layers.test.ts` (no fill round the cloth; panning leaves no trail), `pnpm test:perf` (pan and zoom not slower), `looks.spec.ts` pictures again after the person's yes.
- Documents: `DESIGN.md` (355 "Only the editor has no margins", 384 "It isn't in the editor"), `redesign-style.md` §1. The canvas's own notes are changed already.

**Order**: N1, N2, N3, one commit each. No stored data, no migration, no compat change.
