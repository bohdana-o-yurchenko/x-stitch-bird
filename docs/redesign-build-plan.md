# Redesign — the build plan

Written 2026-12-26 on `redesign` at `5bc7ac2`. Step 7 of [redesign-plan.md](redesign-plan.md). It says how the approved canvas becomes
the app. What things look like: the canvas, the source of truth; in words [DESIGN.md](../DESIGN.md), then [redesign-style.md](redesign-style.md) §1. Why: [redesign-decisions.md](redesign-decisions.md).
Which board belongs to which screen: [redesign-inventory.md](redesign-inventory.md), last two columns.

**Canvas:** [Пташечка — redesign, impeccable](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe). Its version is written here when it is frozen (0.2).

**Contents:** 1 Decisions · 2 What the code says · 3 Order · 4 Rules · 5 Logic that must change · 6 Phases · 7 Lanes · 8 Tests · 9 Not in this plan

---

## 1. Decisions (the person fills in the last column)

| Id | Question | Recommended | Answer |
|---|---|---|---|
| B1 | Is the canvas approved as it is now? | **Yes, build it as drawn.** From then on a change to the canvas is a new task, not a silent edit | **Yes, all of it; the canvas is the source of truth** (2026-12-26) |
| B2 | Laptop and phone together? | **Shared parts for both at once; then laptop pages; then phone.** The phone stays off in production till its phase ends | |
| B3 | Someone has the old theme terracotta or black: what do they get? | terracotta → **900 orange, light**; black → **937 green, dark**. The rest: olive → 937 light, royal → 797 light, rose → 3350 light, dark → 550 dark | |
| B4 | A sync conflict names the device and the time, and can be undone (L9) | **Yes.** The server already stores both; its answers get optional fields. No migration expected | |
| B5 | "Почати проєкт" on the landing needs the stitcher role to be given by itself (L20) | Build the landing with the button; **decide who gets the role before the release**. Until then it can't go live | |
| B6 | The landing in dark themes; the app's icon and favicon | Landing: **always light**, as drawn. Icon: the new logo | **As drawn** (2026-12-26) |
| B7 | How many pages at the same time? | **One pilot page first, then up to 4 lanes at once** (this computer: 12 cores, 24 GB; each lane builds the app and runs Chrome) | |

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
- **The canvas has 102 parts** (95 with a board of their states); about 60 exist in the code in some form. Each block of its `kit.css` names the
  file it belongs to. Later blocks override earlier ones, so take the **final values**, never the selectors.
- **Tests:** about 320 e2e tests find things by `testId` 1 421 times and by a name on the screen about 950 times.
- `redesign-adapt` has 3 commits of docs that aren't in `redesign` (red words on hover, graphs and menus for screen readers).

---

## 3. Order

```
0 Prepare ─ 1 Words ─┬─ 2 Logic (no looks) ─────┬─ 4a Pilot: Projects ─ 4b Laptop lanes, parallel ─ 5 Phone ─ 6 The whole
                     └─ 3 Foundations and parts ┘
```

Three changes to the order you imagined:

1. **E2e tests aren't all rewritten first.** They would be red for the whole build, and a red test couldn't tell "broken" from "not built yet". The
   old tests stay green as the safety net; each page's **new** behaviour is written as a failing test at the start of that page's work (§8).
2. **Words and logic get phases of their own, before the pages.** Then a failure on a page means its looks, nothing else.
3. **One page goes first, alone.** A mistake in the recipe is then made once, not eight times.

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

| Id | What the design needs | Where | Data |
|---|---|---|---|
| L1 | A theme is two choices, light / dark and one of 5 colours: ten looks; old values read as new ones (B3) | `ui/theme/appTheme.ts`, the boot script, `ui/install/manifest.ts`, `platform/themeColours.ts` | browser key `theme`: new values, old ones still read |
| L2 | What to get (a frame, a charm) counts in the bar, "Усі", "Купити" and "бракує N" | `core/projects/readiness.ts` counts only floss, beads, fabric | no |
| ~~L3~~ | The order by readiness: `core/projects/queueGroups.ts` already has the one that was decided | nothing to do | no |
| L4 | My designs: **three** in focus, not one, and the list holds them too (Projects already does both) | `ui/home/useHomePage.ts` | no |
| L5 | A page remembers which groups were closed | `useChoice`; `core/storageKey.ts` | a new browser key |
| L6 | The stash amount: press, slide, let go = exactly N skeins, or metres | `stash.step` already takes a number, so only `useStockRows` + the part `AmountKnob` | no |
| L7 | Kit / stash for a whole group: a toast with Undo, which also brings back the sources set for single colours | `editor/projectEdits.ts`: one colour (`chooseSource`) has Undo, the group's change is a plain `save` | no |
| L8 | Link a design: search, "Спершу ті, що є в запасах", the stash line | `common/PatternPicker.tsx`, `usePatternPicker.ts`; the rule is in New project | no |
| L9 | A conflict: "Лишити з цього, 14:20" / "Узяти з Android, 13:52", then Undo | who changed it already comes with a record (`changedBy`, device names in the pull); **when** doesn't: `updated_at` is in the database, `SyncRecord` has no field for it. Undo of the choice is new | **an optional field in an answer** (B4) |
| L10 | "Змінено у двох місцях": when each side was changed | 409 of `api/patterns/[id]`; `server/patterns.ts` has the time | **an optional field in an answer** |
| L11 | A fabric's colour in the year's fabrics | `core/projects/stats.ts` gives name and count | no |
| L12 | Storage: yellow from 75 %, in the bar only from 75 % | `common/StorageMeter.tsx` says 80 %; put the rule in `core/access/room.ts` | no |
| L13 | Shared picture: the tick "Картинка", one layout for a finished project, no gradient, fills once | `render/share/`, `shareParts.ts` | no |
| L14 | "Готово!": any picture → 28 × 35 squares, its cloth, up to 5 threads, in the diary's order; a rain of paper | new pure functions in `core/projects/`; `confetti.ts` | no |
| L15 | Reference window: ✕ hides, deleting is in the panel's ⋯ with Undo. Also Redo (BACKLOG) | `editor/references/references.ts` has no "hidden" today | **maybe an optional field: ask before** |
| L16 | Key form: no blend finder; search first and focused; one brand → search only; a chosen symbol stays in its place; brand fields pick or create | `dialogs/key-entry/`; replaces part of SPEC §15.31 | no |
| L17 | Greyed tools are really off (`disabled`), and say why | `header/ToolBarView.tsx`, the live and picture-editing modes | no |
| L18 | Signing out → landing; signing in on a page the role lacks → home; app check only in the designer's menu | `useSignOut`, `staysAfterSignIn`, `core/nav/pages.ts` | no |
| L19 | Codes copy in Ordering, "Купити", "Усі"; "?" opens the question about the open tab or view | `useCopyCode`; the map is in redesign-decisions.md (26 Dec), each address must exist in the help | no |
| L20 | The stitcher role by itself for who comes from "Почати проєкт" | `server/access.ts`: "never stitching, which is only given by hand" | **roles: B5** |
| L21 | The start pattern is "Лелека" (112 × 126) | the sample pattern; a new fixture; old designs stay | no |

---

## 6. Phases

### Phase 0 — Prepare
- **0.1** Commit the open doc changes; merge `redesign-adapt`; fill in the rest of §1.
- **0.2** The canvas's sources into `docs/redesign-canvas/` (not in git), so every lane reads the same frozen files.
- **0.3** **You:** on the canvas, Share › Export › PNG for each page except "Open choices", into `docs/redesign-pictures/canvas/`. The boards can't
  be drawn outside the canvas, and these are what every screen is compared with.
- **0.4** e2e can run in several folders: `E2E_PORT`, and no reuse of a server when it is set.
- **0.5** All e2e green. BACKLOG "Must" 5 names three broken since v3.0; fix them now, or they hide real breaks.
- **0.6** Split the tests by page, moving only: `flows.spec` (33) and `editor.spec` (83) into the lanes' own files (§7).
- **0.7** Split `projects.module.css` by surface, moving only. Record `looks`, compare, no difference.
- **0.8** Rewrite `CLAUDE.md` "UI rules" to the new system (table of parts, tokens, waiting, motion). Lanes follow that file, and today it teaches the old one.

**Done when:** `pnpm check` and all e2e are green, and two folders run e2e at the same time.

### Phase 1 — Words
One session, one commit per bullet; tests change in the same commit.
- "схема / pattern" → "дизайн / design" in both languages, the help too; names of files, code and help addresses stay.
- "Повернути" for undo, "Скасувати" only closes; "Цього не повернути"; "із запасів"; "Free" and "Pro"; "+ Муліне", "+ Бісер", "+ Тканина", "+ Стібок";
  "Уже замовлено"; "Дублювати". The list: redesign-decisions.md and redesign-style.md §1.3.

**Done when:** a search for the old words finds only the allowed names, and all e2e are green.

### Phase 2 — Logic
§5, one commit each, unit test first, today's look. **L2, L4–L8, L10–L12, L17–L19** can start at once, beside phase 3. **L9** after B4. **L1** goes with 3.1;
**L13, L14, L16, L21** with their pages; **L15, L20** wait for an answer. Also here: the blend finder goes (BACKLOG "Must").

**Done when:** each has its test, and the old screens still work.

### Phase 3 — Foundations and parts
In order; laptop and touch, all states, with motion. **One session at a time**: parts build on each other.
- **3.1 Tokens**: ten looks, type by role, spacing, corners, shadows, icon sizes, Fixel (made as in redesign-style.md §1.5), the page's gradient. L1.
  A test that text is at least 4.5 : 1 in every look.
- **3.2 Motion**: the table of redesign-style.md §1.7 in `motion.module.css` and `kit/motion.ts`; new: the corner of a pop, side, the gliding tint, one thing after
  another. `motion.js` of the canvas isn't ported. Reduced motion becomes fades of 80 / 60 ms.
- **3.3 A page of parts** `/dev/parts`, only in development and tests: each part in the states of its `…-states` board, in all ten looks. A picture test per part.
- **3.4 Kit, controls**: Button, IconButton, one frame for all fields, Field, Check, Tabs, Choice, Choices, Chip, Tag, Stepper, Calendar, PickList, Swatch, Spinner.
- **3.5 Kit, containers**: Menu, MoreMenu, Popover, Tooltip (0.1 s, with the key), Dialog, Sheet, Card with `block`, Disclosure, Tree, Table, Toast, Notice, Placeholder,
  Preview, Meter, StockMeter, MatchMeter, SourceChip.
- **3.6 Touch**: gestures, swiped rows and tabs, pull to sync, TopBar, BottomNav (mobile-parity-plan.md P1).
- **3.7 Shared by several pages**: Icon, Logo, Bird, HelpLink, AppBrand, PageBar, AppMenu, SidePanel, ListHead, Group, ListRow, ProjectLine, TopCard, FocusRow, Tile,
  MaterialTile, ColourCell, ColourTable, AmountRow, BrandField, InlineName, InlineText, HuePicker, QuickFilters, MaterialPanel, UsesList, OwnStock, StockRow, NoteSign,
  BuyButtons, OrderButton, StatusSign, StatusSelect, LogToday, SourcePick, ReadinessStrip, StateCell, Facts, Figures, Graph, LinkRow, DeviceRow, SyncBadge, SyncPanel, ThemePick,
  Zoom, SpecialDiagram, KeyIcon, KeyRow.
- Parts of one page only are built by that page's lane: ShareCard, StatsPanel, PeriodBar, MonthPictures, AccountPanel, PlanCard, DayRow, FileCard, GetRow, ProjectHead,
  Shortcuts, ToolBar, NowTool, KeyForm, SymbolPick, NewPattern, MirrorFrom.

→ **You look** after 3.4 and after 3.7, on `/dev/parts`, beside the canvas. From here pages look half new until their lane is done. That is expected.

**Done when:** every part on the canvas is on `/dev/parts` or named in a lane, and all e2e are green.

### Phase 4 — Laptop pages
- **4a Pilot:** lane A alone. → **You look.** The recipe in §7 is corrected by what it taught.
- **4b** The other lanes, up to 4 at a time (B7). → **You look** at each before it is merged.

### Phase 5 — Phone and tablet
Shell first (P4 of mobile-parity-plan.md), then lanes in parallel: projects · a project · stash · stats · Я, sync, received, texts. The old `ui/mobile` screens are
deleted, not restyled. Then the gestures (P6) and **your real-phone checks**.

### Phase 6 — The whole
- Delete what nothing uses: old parts, skeletons, tokens, fonts, texts. Ratchets lowered.
- Every screen beside the canvas once more; `layout.spec` for every page; ten looks; 720 px and 200 % zoom; keyboard and screen reader; `pnpm test:perf`.
- Help pictures taken again; `SPEC`, `ARCHITECTURE` §14, `DONE`; a fresh session looks for faults (`/impeccable critique`), then `/release`.

---

## 7. Lanes

A lane = its own worktree, branch `redesign-<lane>`, `E2E_PORT`, folders and tests.

| Lane | Boards | Folders in `src/ui/` | Logic | Wave |
|---|---|---|---|---|
| **A** Projects, New project | page 1 | `projects/` (list, focus, new project) | L2, L5, L8 | pilot |
| **B** A project, finishing, its shared picture | page 2 | `projects/` (the rest), `prices/`; `render/share/project.ts` | L7, L13, L14 | 1 |
| **C** Floss, beads, fabrics, stitches | page 3 | `threads/`, `stash/`, `fabrics/`, `stitches/` | L6, L19 | 1 |
| **D** Account, sync, sign-in, guards | page 5 | `account/`, `nav/`, `install/` | L9, L12, L18 | 1 |
| **E** The editor: bars, chart, side panel, key form | page 8 | `header/`, `stage/`, `side/`, `status/`, `layout/`, `references/`, `tips/`, `guide/`, `dialogs/key-entry/` | L15–L17 | 1 |
| **F** Stats | page 4 | `projects/Stats*`, `charts/`; `render/share/` month, year | L11 | 2, after B |
| **G** My designs, app check | page 6 | `home/`, `readerCheck/` | L4 | 2 |
| **H** The editor's dialogs | page 9 | `dialogs/` without the key form | L10, L21 | 2, after E |
| **I** Landing, help, texts, admin | page 7 | `landing/`, `help/`, `support/`, `privacy/`, `stats/`, `admin/` | L20 | 2, the landing last: it shows the finished editor |

**The recipe** (the prompt of every lane):
```text
You build lane <X> of docs/redesign-build-plan.md in this worktree. Read §4, §7, §8 there, CLAUDE.md, DESIGN.md, and the inventory rows of your boards.
1. For each board read its source in docs/redesign-canvas/, its notes in canvas.json and its picture. List everything on it: control, state, text, what opens.
   Beside each: the hook that gives it today, or "missing". Missing logic that isn't in §5: stop and report.
   Then the other way: what today's screen has and the board lacks (§4, rule 3).
2. Write the e2e tests of what is new or different. See them fail.
3. Build: the view and its CSS from the shared parts. Hooks change only where §5 says.
4. Every state in the inventory row: loading, empty, error, read-only, signed out, long texts, many, offline.
5. Pictures of each board's screen at the board's size, beside the canvas's. List every difference; fix it or say why it stays.
6. pnpm check, your specs, layout.spec. Report: done, differences left, questions. Don't merge.
```

**Merging**, by the parts keeper, one lane at a time: merge `redesign` into the lane → its checks again → your look → merge → baselines regenerated on
`redesign`, never merged by hand. All of e2e after each merge.

---

## 8. Tests

| Guard | What it catches | When |
|---|---|---|
| Unit tests, `core` and `editor` | a broken rule | every commit; the redesign may not change one outside §5 |
| Today's e2e, found by `testId` | something that worked and doesn't | green after every phase and every merge |
| New e2e per page, written first | a drawn behaviour that isn't built | red at the lane's start, green at its end |
| `testIds.test.ts` | a control lost on the way | every commit; each id removed has its reason |
| `scripts/redesign-coverage.mjs` | a surface no lane took | phases 0 and 6 |
| `/dev/parts` pictures | a part changed by a page's need | from 3.3 on |
| Screen beside canvas | not as drawn | in each lane, by eye: the data differs, so no pixel comparison |
| `looks.spec` | an unwanted change | off for a page while it is rebuilt; recorded again once you approved it |
| `layout.spec` | things that jump while loading | every lane |

**What today's tests will really lose**, because the design drops it: the row of statuses over the projects (`status-rail`), the queue card (`queue-intro`), − / + in stash
rows, the blend finder, the reference's "delete?" question, the phone's drawer. Those tests are rewritten in the lane that removes the thing, with the commit saying so.

---

## 9. Not in this plan

Ideas on "Open choices"; new features (R4); BACKLOG "Must" bugs other than 5 and the blend finder. Those are fixed on `dev` and merged in. Undo of a deleted design's older
versions ("Must" 10) must be fixed before the release, or its dialog keeps the line that says so.
