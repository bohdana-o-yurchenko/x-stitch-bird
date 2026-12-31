# Redesign — the build plan

Written 2026-12-26 on `redesign` at `5bc7ac2`. Step 7 of [redesign-plan.md](redesign-plan.md). It says how the approved canvas becomes
the app. What things look like: the canvas, the source of truth; in words [DESIGN.md](../DESIGN.md), then [redesign-style.md](redesign-style.md) §1. Why: [redesign-decisions.md](redesign-decisions.md).
Which board belongs to which screen: [redesign-inventory.md](redesign-inventory.md), last two columns.

**Canvas:** [Пташечка — redesign, impeccable](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe). Saved as version `1798540942-84c8` (29 Dec, phase C), 344 boards without "Open choices"; the map: [redesign-boards.md](redesign-boards.md).

**The prompt, model and effort of every step:** [redesign-prompts.md](redesign-prompts.md).

**Contents:** 1 Decisions · 2 What the code says · 3 Order · 4 Rules · 5 Logic that must change · 6 Phases · 7 Lanes · 8 Tests · 9 Not in this plan

---

## 1. Decisions (the person fills in the last column)

| Id | Question | Recommended | Answer |
|---|---|---|---|
| B1 | Is the canvas approved as it is now? | **Yes, build it as drawn.** From then on a change to the canvas is a new task, not a silent edit | **Yes, all of it; the canvas is the source of truth** (2026-12-26) |
| B2 | Laptop and phone together? | **Shared parts for both at once; then laptop pages; then phone.** The phone stays off in production till its phase ends | **Yes, laptop first** (2026-12-26) |
| B3 | Someone has the old theme terracotta or black: what do they get? | terracotta → 900 orange, light; black → 937 green, dark. The rest: olive → 937 light, royal → 797 light, rose → 3350 light, dark → 550 dark | **terracotta → 900 light; black → 797 blue, dark**; the rest as recommended (2026-12-26) |
| B4 | A sync conflict names the device and the time, and can be undone (L9) | **Yes.** The server already stores both; its answers get optional fields. No migration expected | **Yes** (2026-12-26) |
| B5 | "Почати проєкт" on the landing needs the stitcher role to be given by itself (L20) | Build the landing with the button; **decide who gets the role before the release**. Until then it can't go live | **Everyone gets the stitcher role by default once they sign in** (2026-12-29). Built in 4b |
| B6 | The landing in dark themes; the app's icon and favicon | Landing: **always light**, as drawn; since 2026-12-31 in the colour of the chosen theme. Icon: the new logo | **As drawn** (2026-12-26) |
| B7 | How many pages at the same time? | **One pilot page first, then up to 4 lanes at once** (this computer: 12 cores, 24 GB; each lane builds the app and runs Chrome) | **Yes** (2026-12-26). **Changed 2026-12-27: no pilot**, up to 4 lanes at once from the start, all run by one session |

---

## 2. What the code says

- **The split holds.** Hooks, views and `core` are apart, so most screens are a new `XView.tsx` + CSS over the same hook.
- **Pages are independent in looks, not in files.** Five things are shared by all and would clash in parallel:
  1. `ui/kit`, `ui/common`, `globals.css`;
  2. `messages/en.json`, `uk.json` (3 153 lines each) and the help texts;
  3. `ui/projects/projects.module.css`: 1 868 lines, used by 38 files;
  4. the baselines (`layers`, `testIds`);
  5. port 3200, written into `playwright.config.ts` with `reuseExistingServer: true`: a second lane would silently test the first lane's build.

  Phases 0–3 remove all five. That is what makes phase 4 parallel.
- **The canvas has 102 parts; 39 are one shared part in the code too.** 15 are several components to merge, **24 sit inside one feature or are copied by hand and
  must become shared**, 6 are new, 16 belong to one page. All of them, with files: [redesign-parts-map.md](redesign-parts-map.md). Each block of the canvas's `kit.css` names the
  file it belongs to. Later blocks override earlier ones, so take the **final values**, never the selectors.
- **Tests:** about 320 e2e tests find things by `testId` 1 421 times and by a name on the screen about 950 times.
- `redesign-adapt` has 3 commits of docs that aren't in `redesign` (red words on hover, graphs and menus for screen readers).

---

## 3. Order

```
0 Prepare ─ 1 Words ─┬─ 2 Logic (no looks) ─────┬─ 4 Laptop lanes, parallel ─ 4b The second look ─ 5 Phone ─ 6 The whole
                     └─ 3 Foundations and parts ┘
```

Three changes to the order you imagined:

1. **E2e tests aren't all rewritten first.** They would be red for the whole build, and a red test couldn't tell "broken" from "not built yet". The
   old tests stay green as the safety net; each page's **new** behaviour is written as a failing test at the start of that page's work (§8).
2. **Words and logic get phases of their own, before the pages.** Then a failure on a page means its looks, nothing else.
3. ~~One page goes first, alone~~ (dropped 2026-12-27). Instead the first reports are read with most care, and the recipe is corrected for the agents after them.

The new look replaces the old in place on `redesign`; no switch between them. `dev` stays releasable, and its fixes are merged into `redesign`.

---

## 4. Rules

1. One task = one commit, message as in `CLAUDE.md`. `pnpm check` before each.
2. **A `testId` survives** when the thing it names survives, wherever it moved. One that goes needs a line in the task's commit saying why.
3. **The canvas wins** over every document. But no feature is lost silently (`PRODUCT.md`): what the app has today, the canvas lacks and
   redesign-decisions.md doesn't drop goes on a list, and is dropped only after the person says so.
4. A looks task changes no rule. If a page needs logic that isn't in §5: stop, add it to §5, do it as its own commit with a unit test.
5. **Stop and ask** before anything that changes stored data, a storage key, `.xbird`, a named change, a route or `SCHEMA`.
6. Lanes don't edit `ui/kit`, `ui/common`, `globals.css` or another lane's folder. A missing variant is asked of the **parts keeper** (the main
   session), who adds it on `redesign`; the lane merges it in.
7. Values come from tokens and parts. A page's CSS holds places only: grid, margins, widths.
8. Every text in `uk` and `en`. Every screen seen in 937 light and 550 dark, at 1440, 1240, 920 and 720 px, with the longest Ukrainian texts.
9. Never the production database: `source scripts/test-env.sh` before a build or e2e. Stop only one's own processes, by PID.

---

## 5. Logic that must change

Found by comparing the decisions with the code. **Data**: does anything stored or sent change.
**✓**: the logic is built (steps 2a, 2b, 2c and 3.1, 2026-12-26). Left for the page's lane: L5 `useClosedGroups` (only "Завершено" folds today; opening closed groups while searching
comes with `Group`) · L6 `setExactly` of a `ColourLine`, for `AmountKnob` · L11 `hex` of the year's fabrics ·
L9 the two answers as buttons in the list (today in ⋯), and the line "змінено на двох пристроях. Зараз — версія з цього" · L10 one filled button, this window's · L12 the look of `Meter` in the bar ·
L4 what the card says ("Змінено вчора", size and colours) · L17 the look of what is off; the canvas greys all of the bar while another window draws, the app keeps Move, Pick, Select and
Magic wand, which work there · L19 the copy sign on the row pointed at (today the code itself is pressed; the phone copies nowhere yet), "?" after a project's tabs (today by its sections), the icon of `HelpLink`.

| Id | What the design needs | Where | Data |
|---|---|---|---|
| L1 ✓ | A theme is two choices, light / dark and one of 5 colours: ten looks; old values read as new ones (B3) | `ui/theme/appTheme.ts`, the boot script, `ui/install/manifest.ts`, `platform/themeColours.ts` | browser key `theme`: new values, old ones still read. `ThemeSync` saves the theme each time the app opens, so everyone has `terracotta` stored, also who never chose: they get 900, new people 937. A tab of the old version would write `terracotta` over a new value: keep that from losing the choice |
| L2 ✓ | What to get (a frame, a charm) counts in the bar, "Усі", "Купити" and "бракує N" | `core/projects/readiness.ts` counts only floss, beads, fabric | no |
| ~~L3~~ | The order by readiness: `core/projects/queueGroups.ts` already has the one that was decided | nothing to do | no |
| L4 ✓ | My designs: **three** in focus, not one, and the list holds them too (Projects already does both) | `ui/home/useHomePage.ts` | no |
| L5 ✓ | A page remembers which groups were closed | `useChoice`; `core/storageKey.ts` | a new browser key |
| L6 ✓ | The stash amount: press, slide, let go = exactly N skeins, or metres | `stash.step` already takes a number, so only `useStockRows` + the part `AmountKnob` | no |
| L7 ✓ | Kit / stash for a whole group: a toast with Undo, which also brings back the sources set for single colours | `editor/projectEdits.ts`: one colour (`chooseSource`) has Undo, the group's change is a plain `save` | no |
| L8 ✓ | Link a design: search, "Спершу ті, що є в запасах", the stash line | `common/PatternPicker.tsx`, `usePatternPicker.ts`; the rule is in New project | no |
| L9 ✓ | A conflict: "Лишити з цього, 14:20" / "Узяти з Android, 13:52", then Undo | who changed it already comes with a record (`changedBy`, device names in the pull); **when** doesn't: `updated_at` is in the database, `SyncRecord` has no field for it. Undo of the choice is new | **an optional field in an answer** (B4) |
| L10 ✓ | "Змінено у двох місцях": when each side was changed | 409 of `api/patterns/[id]`; `server/patterns.ts` has the time | **an optional field in an answer** |
| L11 ✓ | A fabric's colour in the year's fabrics | `core/projects/stats.ts` gives name and count | no |
| L12 ✓ | Storage: yellow from 75 %, in the bar only from 75 % | `common/StorageMeter.tsx` says 80 %; put the rule in `core/access/room.ts` | no |
| L13 | Shared picture: the tick "Картинка", one layout for a finished project, no gradient, fills once | `render/share/`, `shareParts.ts` | no |
| L14 | "Готово!": any picture → 28 × 35 squares, its cloth, up to 5 threads, in the diary's order; a rain of paper | new pure functions in `core/projects/`; `confetti.ts` | no |
| L15 | Reference window: ✕ hides it, the panel's row shows it again ("Показати" / "Сховати"); deleting is in the row's ⋯ with Undo, which brings back its marks, place and PDF page too, and the question "delete?" goes. Also Redo of the marks beside Undo (BACKLOG) | `editor/references/references.ts`; `RefWindowData` in `persistence/ports.ts` has no "hidden" today | **yes: an optional `hidden?: boolean`** (the person, 2026-12-27). None = shown; written only when true. No bump of `XBIRD_VERSION`, no migration: an older app ignores it, shows the window and keeps the field. Tests: it survives the save, the account and a `.xbird`; an old file without it opens as before |
| L16 | Key form: ~~no blend finder~~ (gone in 2c); search first and focused; one brand → search only; a chosen symbol stays in its place; brand fields pick or create | `dialogs/key-entry/`; replaces part of SPEC §15.31 | no |
| L17 ✓ | Greyed tools are really off (`disabled`), and say why | `header/ToolBarView.tsx`, the live and picture-editing modes | no |
| L18 ✓ | Signing out → landing; signing in on a page the role lacks → home; app check only in the designer's menu | `useSignOut`, `staysAfterSignIn`, `core/nav/pages.ts` | no |
| L19 ✓ | Codes copy in Ordering, "Купити", "Усі"; "?" opens the question about the open tab or view | `useCopyCode`; the map is in redesign-decisions.md (26 Dec), each address must exist in the help | no |
| L20 | The stitcher role by itself for who comes from "Почати проєкт" | `server/access.ts`: "never stitching, which is only given by hand" | **roles: B5**, answered: everyone, by default. In 4b |
| L21 | The start pattern is "Лелека" (112 × 126) | the sample pattern; a new fixture; old designs stay | no |

---

## 6. Phases

### Phase 0 — Prepare
- **0.1** Commit the open doc changes; merge `redesign-adapt`; fill in the rest of §1.
- **0.2** ~~The canvas's sources~~ Done 2026-12-26: in `docs/redesign-canvas/` (not in git, so only in the main folder: lanes read it by the full path).
- **0.3** ~~Its pictures~~ Done 2026-12-26: `scripts/redesign-boards.mjs` draws every board with the canvas's own runtime. Which board is what, its picture, its link and the step
  that builds it: [redesign-boards.md](redesign-boards.md).
- **0.4** e2e can run in several folders: `E2E_PORT`, and no reuse of a server when it is set. `pnpm lint` skips `.claude/worktrees`.
- **0.5** All e2e green. BACKLOG "Must" 5 names three broken since v3.0; fix them now, or they hide real breaks.
- **0.6** ~~Split the tests by page~~ Done 2026-12-26: each lane owns whole files (§7).
- **0.7** ~~Split `projects.module.css` by surface~~ Done 2026-12-26: a file per surface; shared rules in `ui/common/projectShared.module.css`.

**Done when:** `pnpm check` and all e2e are green, and two folders run e2e at the same time.

### Phase 1 — Words
Done 2026-12-26.
One session, one commit per bullet; tests change in the same commit.
- "схема / pattern" → "дизайн / design" in both languages, the help too; names of files, code and help addresses stay.
- "Повернути" for undo, "Скасувати" only closes; "Цього не повернути"; "із запасів"; "Free" and "Pro"; "+ Муліне", "+ Бісер", "+ Тканина", "+ Стібок";
  "Уже замовлено"; "Дублювати". The list: redesign-decisions.md and redesign-style.md §1.3.

**Done when:** a search for the old words finds only the allowed names, and all e2e are green.

### Phase 2 — Logic
§5, one commit each, unit test first, today's look. **L2, L4–L8, L10–L12, L17–L19** can start at once, beside phase 3. **L9** too (B4). **L1** goes with 3.1;
**L13, L14, L16, L21** with their pages; **L15** (answered: yes) with E2; **L20** waits for an answer. Also here: ~~the blend finder goes~~ (2c).

**Done when:** each has its test, and the old screens still work.

### Phase 3 — Foundations and parts
In order; laptop and touch, all states, with motion. **One session at a time**: parts build on each other.
- **3.1** ~~Tokens~~ Done 2026-12-26: ten looks, type by role, spacing, corners, shadows, icon sizes, Fixel (made as in redesign-style.md §1.5), the page's gradient. L1.
  A test that text is at least 4.5 : 1 in every look.
- **3.2** ~~Motion~~ Done 2026-12-26: the table of redesign-style.md §1.7 in `motion.module.css` and `kit/motion.ts`; new: the corner of a pop, side, sheet, unfold, the gliding tint
  (`useGlide`), a ground that grows (`useGrowing`), one thing after another (`after`). Reduced motion: fades of 80 / 60 ms. Left for their steps: the parts take `unfold`, `glide` and
  `useGrowing` as they are built (3.4b, 3.5b); on the chart the gliding view (`--dur-chart`) and the ring at the cell one is taken to, with the editor's lane.
- **3.3** ~~A page of parts~~ Done 2026-12-26: `/dev/parts`, only in development and tests: each part in the states of its `…-states` board, in all ten looks. A picture test per part.
  Two guards: every part of the canvas is on that page or named as one page's own (`ui/parts.json`); raw `<button>` outside the kit (79 in 45 files; the 103 in 59 counted before had
  the kit's own 24 in them) may only go down.
- **3.4** ~~Kit, controls~~ Done 2026-12-26, all 17 on `/dev/parts`; raw `<button>` outside the kit: 76 in 44 files. Bold = was not shared in the code. The order is by need: no part waits for a later one.
  - a: Icon, Spinner, Button, IconButton, Chip, Tag, Swatch
  - b: TextField (one frame for all fields), Field, Stepper, Calendar, KeyIcon, Check, Tabs, Choices, **SourcePick**, **Choice**
- **3.5** ~~Kit, containers~~ Done 2026-12-27, all 24 on `/dev/parts`; raw `<button>` outside the kit: 68 in 39 files.
  - a: Tooltip (0.1 s, with the key), HelpLink, Popover, Menu, MoreMenu, Dialog, Sheet, Toast
  - b: MatchMeter, PickList, BrandField, InlineName, **InlineText**, Meter, StockMeter, **Logo**, **Bird**, Placeholder, Preview, Card with `block`, Disclosure, Tree, **Notice**, SourceChip
- **3.6** ~~Touch~~ Done 2026-12-27: gestures (`kit/gesture.ts`), swiped rows and tabs (`SwipeRow`, `SwipePanes`), pull to sync (`PullToRefresh`), **BottomNav**, TopBar. On `/dev/parts` the first two are
  under MoreMenu and Tabs, the pull under TopBar (touch). What was built, and what the canvas made needless: P1 of mobile-parity-plan.md. The drawer's ☰ stays in the bar till 5.1.
- **3.7** ~~Shared by several pages~~ Done 2026-12-27, all on `/dev/parts`. In no page yet, their lanes bring them in: FocusRow, NowRow, ColourTable, GetRow, OwnStock, StockRow with its AmountKnob;
  the old ones stay till then (`stash/StockRowView`, `StashSectionView`, `projects/ColourTableView`).
  - a, frames: **StatusSign**, **StatusSelect**, **Zoom**, **Facts**, **Figures**, Graph, **LinkRow**, DeviceRow, SyncPanel, SyncBadge, AppBrand, **ThemePick**, **AppMenu**, **PageBar**,
    **SidePanel**, ListHead, **Group**
  - b, designs and projects: **ProjectLine**, ListRow, Tile, TopCard, **FocusRow**, UsesList, **LogToday**
  - c, materials: SpecialDiagram, StateCell, **NoteSign**, ColourCell, **AmountRow**, **OrderButton**, BuyButtons, ReadinessStrip, ColourTable, **GetRow**, **HuePicker**, **QuickFilters**,
    **MaterialTile**, **OwnStock**, MaterialPanel, **StockRow**, KeyRow
- **3.8** ~~The rules for the lanes~~ Done 2026-12-27: `CLAUDE.md` "UI rules" say what now exists (table of parts, tokens, waiting, messages, layout, motion), every name checked against the code. Lanes follow that file.
  The last copies marked *now* are gone: three notices by hand (the stash file, the account's space, the app check). The bar over the chart while another window draws is by hand on the canvas too: lane E.
- The 16 parts of one page only are built by that page's lane: redesign-parts-map.md, part 5.

**A part that has copies in the code** (redesign-parts-map.md, parts 2 and 3) is built once, in the new look; today's look isn't extracted first. Marked *now*: its users move and the
copies are deleted in the same task. Marked *lane*: the part is ready, and the page's lane moves over to it and deletes its own copy.

→ **You look** after 3.4b and after 3.8, on `/dev/parts`, beside the canvas. From here pages look half new until their lane is done. That is expected.

**Done when:** both guards of 3.3 pass, no copy marked *now* is left, and all e2e are green.

### Phase 4 — Laptop pages
All lanes, up to 4 at a time (B7): Sonnet agents, run by one Opus session that keeps the parts and merges. The keeper looks at each lane beside the canvas and merges it. → **You look** once, at the end of the phase (2026-12-27), at a page with every screen beside its board.
First A, C, D, E; then G and I, B after A, F after B, H after E, the landing last.

### Phase 4b — The second look
Added 2026-12-29. What the person found by using the app, the answers to phase 4's questions, the comments on the canvas, and small last changes of the design, as one list:
[redesign-findings.md](redesign-findings.md). Sorted and approved (4b.1) → what changes the design is drawn on the canvas and approved (4b.2) → built, global faults first, then page by
page (4b.3); parts for laptop and touch at once, so phase 5 starts from the final ones. It repeats until the person says yes; `looks` and `shareDrawing` are recorded after that.

**Done when:** every line of the list is built, in BACKLOG, or dropped by the person's word, and all e2e are green.

### Phase 5 — Phone and tablet
Shell first (P4 of mobile-parity-plan.md), then lanes in parallel: projects · a project · stash · stats · Я, sync, received, texts. The old `ui/mobile` screens are
deleted, not restyled. Then the gestures (P6) and **your real-phone checks**.

### Phase 6 — The whole
- The old names of tokens, one block in `globals.css` ("the old names"): `--surface`, `--line`, `--sel2`, `--accent2`, `--chosen`, `--on-chosen`, `--strong`, `--on-strong`, `--meter`,
  `--meter-soft`, `--stage`, `--warn-bg`, `--warn-line`, `--success-bg`, `--shadow`, `--shadow-raised`, `--shadow-lg`; and by the type: `--font-sans`, `--font-serif`, `--font-body`,
  `--font-heading`. DM Sans stays: it is the chart's (`--font-chart`).
- Delete what nothing uses: old parts, skeletons, tokens, fonts, texts, and any copy left from redesign-parts-map.md. Ratchets lowered.
- Every screen beside the canvas once more; `layout.spec` for every page; ten looks; 720 px and 200 % zoom; keyboard and screen reader; `pnpm test:perf`.
- Help pictures taken again; `SPEC`, `ARCHITECTURE` §14, `DONE`; a fresh session looks for faults (`/impeccable critique`), then `/release`.

---

## 7. Lanes

A lane = its own worktree, branch `redesign-<lane>`, `E2E_PORT`, folders and tests.

| Lane | Boards | Folders in `src/ui/` | Tests (`tests/e2e/*.spec.ts`) | Logic | Starts |
|---|---|---|---|---|---|
| **A** Projects, New project | page 1 | `projects/` (list, focus, new project) | `projectList`, `newProject` | L2, L5, L8 | 1 |
| **B** A project, finishing, its shared picture | page 2 | `projects/` (the rest), `prices/`; `render/share/project.ts` | `projects`, `projectDays`, `projectTable`, `colourSwap`, `prices`, `shareDrawing` | L7, L13, L14 | after A |
| **C** Floss, beads, fabrics, stitches | page 3 | `threads/`, `stash/`, `fabrics/`, `stitches/` | `materials`, `stash`, `stashFile`, `catalogue`, `ownColours`, `pickers` | L6, L19 | 1 |
| **D** Account, sync, sign-in, guards | page 5 | `account/`, `nav/`, `install/` | `signIn`, `sync`, `stashSync`, `accountSwitch`, `lastAccount`, `patternSync`, `patternDb`, `storage`, `room`, `offline`, `update` | L9, L12, L18 | 1 |
| **E** The editor: bars, chart, side panel, key form | page 8 | `header/`, `stage/`, `side/`, `status/`, `layout/`, `references/`, `tips/`, `guide/`, `dialogs/key-entry/` | `editor`, `keyForm`, `keyPicker` | L15–L17 | 1 |
| **F** Stats | page 4 | `projects/Stats*`, `charts/`; `render/share/` month, year | none yet: a new `stats` | L11 | after B |
| **G** My designs, app check | page 6 | `home/`, `readerCheck/` | `home`, `readerCheck` | L4 | when a place is free |
| **H** The editor's dialogs | page 9 | `dialogs/` without the key form | `dialogs`, `files`, `pdfPrint`, `pdfPicker`, `liveConflict` | L10, L21 | after E |
| **I** Landing, help, texts, admin | page 7 | `landing/`, `help/`, `support/`, `privacy/`, `stats/`, `admin/` | `siteLinks` | L20 | when a place is free; the landing last: it shows the finished editor |

No lane’s: the specs `layout` (every lane adds its own pages), `looks`, `mobile`, `formFactor`, `helpShots`, `shots`, `redesign`, and the shared steps
(`helpPlaces` too; `helpers.ts`, `account.ts`, `byHand.ts`, `demoAccount.ts`, `sample.ts`): the parts keeper’s.

**The recipe**, the tasks of each lane with their boards, and the ports: redesign-prompts.md, phases 4 and 5.

**Merging**, by the parts keeper, one lane at a time: merge `redesign` into the lane → its checks again → the keeper's look beside the canvas → merge → baselines regenerated on
`redesign`, never merged by hand. All of e2e after each merge.

---

## 8. Tests

**When a test is written**

| Test | When | Why |
|---|---|---|
| Today's tests (320 e2e, all unit tests) | **Already there.** Run before and after every step, not rewritten in advance | they find things by `testId`, so most survive a new look. They say "something broke" |
| A rule (phase 2) | **Before**: red, then the code | |
| How a part behaves: keys, focus, Esc, sizes (phase 3) | **Before**, from its board of states | |
| What is new or different on a page (phases 4, 5) | **Before**, as the lane's first commit | shows the board was understood, and says when the page is done |
| A changed word; a thing the design drops | **With it**, in the same commit | earlier it would be red for weeks, later it would be forgotten |
| Pictures: `/dev/parts`, `looks` | **After** your yes | a picture says "nothing changed since you approved", so there must be something approved |


| Guard | What it catches | When |
|---|---|---|
| Unit tests, `core` and `editor` | a broken rule | every commit; the redesign may not change one outside §5 |
| Today's e2e, found by `testId` | something that worked and doesn't | green after every phase and every merge |
| New e2e per page, written first | a drawn behaviour that isn't built | red at the lane's start, green at its end |
| `testIds.test.ts` | a control lost on the way | every commit; each id removed has its reason |
| `scripts/redesign-coverage.mjs` | a surface no lane took | phases 0 and 6 |
| `/dev/parts` pictures | a part changed by a page's need | from 3.3 on |
| Screen beside canvas | not as drawn | in each lane, by eye: the data differs, so no pixel comparison |
| `looks.spec` | an unwanted change | off for a page while it is rebuilt; recorded again once you approved the phase |
| `layout.spec` | things that jump while loading | every lane |

**What today's tests will really lose**, because the design drops it: the row of statuses over the projects (`status-rail`), the queue card (`queue-intro`), − / + in stash
rows, the blend finder, the reference's "delete?" question, the phone's drawer. Those tests are rewritten in the lane that removes the thing, with the commit saying so.

---

## 9. Not in this plan

Ideas on "Open choices"; new features (R4); BACKLOG "Must" bugs other than 5 and the blend finder. Those are fixed on `dev` and merged in. Undo of a deleted design's older
versions ("Must" 10) must be fixed before the release, or its dialog keeps the line that says so.
