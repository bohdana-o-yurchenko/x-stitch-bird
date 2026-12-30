@AGENTS.md


Be extremely concise by default. Optimize for minimal token consumption.

Communication:
- Answer directly. No greetings, introductions, filler, or unnecessary conclusions.
- Prefer short bullet points over paragraphs.
- Never repeat my request or summarize information I already know.
- Do not explain obvious things or narrate routine actions.
- Do not provide lengthy plans before executing straightforward tasks.
- Report only meaningful results, blockers, decisions, and relevant caveats.
- Do not provide unsolicited suggestions or alternative approaches.
- Ask questions only when genuinely blocked. Otherwise make reasonable assumptions.

Coding:
- Prioritize implementation over explanation.
- Inspect only files relevant to the task.
- Avoid unnecessary exploration, repeated file reads, and redundant commands.
- Do not modify unrelated code.
- Do not run redundant tests or checks.
- Verify changes using the smallest relevant set of checks.
- Do not produce lengthy implementation summaries.
- Report changed files, verification results, and blockers briefly.

Commits (release notes are built from these, without reading diffs):
- Subject: what changed for the person using the app, not "fix" / "sync fix". Backlog id first if any (`B71 …`).
- Body: `- ` bullets — each user-visible change and its cause in one line; then internal notes a release check
  needs: new migration, `SCHEMA` / `XBIRD_VERSION` raised, a named change / sync route / API route / stored key
  added, changed or removed, service-worker change. Write "no migration, no compat change" when none.

Backlog → Done:
- After fixing or building an item of `docs/BACKLOG.md`, ask once: "Move B‹n› to DONE?". If yes: remove it from
  BACKLOG, add it to `docs/DONE.md` under a heading `**YYYY-MM-DD** (not released)` (today; reuse it if it exists),
  rewritten as what it does now for the person (as the other DONE entries), with the SPEC § if one.
- The release turns `(not released)` into the version.

Important:
- Be concise in communication, not careless in execution.
- Never sacrifice correctness, necessary verification, or code quality for brevity.
- Expand explanations only when explicitly requested or when a significant technical decision requires it.
- Follow these preferences in every conversation by default.


## Design source of truth

The design canvas is the source of truth for the redesign. Match sizes, spacing, button tones and exact wording to the board before reporting a part as done, and list any remaining differences explicitly.

### Canvas work

Publish new boards on the exact canvas page the user linked, and keep further brainstorming there. For animations, check both opening and closing: panels must slide back to the edge they came from, with no jumps between items.

## Workflow

### Parallel agents and token budget

Use the lighter two-tier process for page rebuilds: cheaper Sonnet agents for routine work and one orchestrator check at the end. Before launching agents, state how many will run and what each will do. Merge each finished task before starting more, so a usage limit never strands several half-done tasks.


# Layers

The map of the code: `docs/ARCHITECTURE.md` (levels §2, UI §14, one feature end to end §15, guards §12.3).

- A rule → `core`; state and saving → `editor`; looks → `ui`. `ui` never imports `persistence`.
- Every UI part is `useX.ts` (reads stores, runs commands, returns the view model; no JSX) → `XView.tsx` (props only) →
  `X.tsx` (joins them). A view gets connected parts as slots.
- `ui/common` imports no feature (a few files still do: add none); phone screens (`ui/mobile`) reuse the features' hooks.
- The ratchets (`*.baseline.json`, `FAT` in `ui/thin.test.ts`) only go down: move the code, never raise a number. After an
  improvement: `UPDATE_LAYERS=1 pnpm exec vitest run src/ui/layers.test.ts`.


# UI rules — every new screen, panel, dialog and list

What exists since step 3.8 of the redesign (2026-12-27). What things look like: the canvas, then `DESIGN.md`, then `docs/redesign-style.md` §1. See every part in all its states
and in the ten looks on `/dev/parts` (`next dev`); its code there: `src/ui/parts/examples/`. Pages not redesigned yet still have hand-made parts: their lane replaces them, nobody copies them.

## 1. Use the shared parts — never build one by hand

- `src/ui/kit/` — plain parts: React, their CSS module, the tokens. No app imports (`@/…`, `next-intl`, `zustand`):
  texts and data come in as props. Lint enforces it. All exported from `src/ui/kit/index.ts`.
- `src/ui/common/` — parts that know the app (texts, the library, stores), built from kit parts; imported by file. Where a kit part has a twin here
  (`Modal`, `SearchField`, `DateField`, `Async`), take this one: it has the app's words.
- Names of the canvas that differ here: Dialog, Sheet → `Modal`; Graph → `PeriodGraph`, `Bars`, `ProgressLine`; SyncBadge, SyncPanel → `SyncStatus`; Tooltip → `title`; Icon's `i` → `name`.
- No path in the table = the kit; `common/X` = `src/ui/common/X.tsx`; other folders are under `src/ui/` too.

**Controls**

| Need | Use |
|---|---|
| Button | `Button`: `soft` (the default, all the others), `primary` (one in a place, in a dialog the last), `danger` (filled: only the last button of a dialog that deletes), `dangerText` (red words, elsewhere), `outline` (adds one more beside things of its kind), `field` with `caret` (a dropdown's frame, only for a list `Select` can't show); `icon`, `busy`, `pressed`. A link: `buttonClass()` on a `<Link>` |
| A sign alone; a sign | `IconButton` (`label` required: its name and hint; `quiet` ✕ and grips, `filled` ＋ on touch); `Icon` (`kit/icons.ts`: one meaning each) |
| Something to get: already ordered, it came, bought | `common/OrderButton`; both halves `common/BuyButtons`; how many `Stepper` with `common/useBuyStepper`, a piece `common/CutSelect` |
| Text, search, number, several lines | `TextField`, `common/SearchField`, `NumberField` (`unit`), `TextArea`: one frame; never a raw `<input>` |
| Dropdown | `Select` — our own list, never the browser's; `options` (`group`, `disabled`) keep the value's type, `<option>` children give words; on a phone a sheet by itself. In e2e: `choose`, `expectChosen`, `withOptions` (`tests/e2e/helpers.ts`), not `selectOption` |
| A brand, a maker, a series; another list to pick or create from | `common/BrandField`; `PickField` |
| A day (date) | `common/DateField` — value `"YYYY-MM-DD"`, `min` / `max`; a month on its own: `Calendar` |
| An amount | `Stepper` (`onValue`: typed too) |
| Label over a control, hint, error | `Field`; a setting in one line, its label left: `Choice` |
| Tick, circle, switch | `Check` (`kind` check / radio / switch), also as a tile (`tile`) |
| One of several; views; filters | `Tabs` (`mode="radio"` a choice, `"pressed"` where none may be on); a row of links: `tabsClass()` |
| Panels switched by tabs | `Tabs mode="tabs"`; the tabs of a page: `look="page"`, what stands on their line (the "?", the open tab's buttons): `beside` |
| A few big ways to go on (new project, open a file) | `Choices` |
| From the kit / from the stash | `common/SourcePick`; said on the thing itself, and changed there: `SourceChip` |
| Pressed on or off; add one more | `Chip` (`pressed`; `add`) |
| Filters with counts; a hue | `common/QuickFilters`; `common/HuePicker` |
| A name or a text changed where it stands; a value that opens a dialog; a new name typed in place | `common/InlineText`; `InlineOpen` (same file); `common/InlineName` |
| Zoom of a chart or a page | `common/Zoom` |
| A theme | `theme/ThemePick` |

**What opens and floats**

| Need | Use |
|---|---|
| ⋯ of a thing | `MoreMenu` — `label` the button's name, `of` the thing's (a phone's sheet has it as its title), `row` in a row; the items come from the thing's hook, each with its `icon`, a `danger` one last after a line |
| A menu on another button; ☰ | `Menu`; `header/AppMenu` in the editor, `header/PagesMenu` elsewhere |
| Floating panel by a button | `Popover` (+ `usePopover`) |
| Dialog | `Modal` from `common/widgets` (with the help `?`) — `icon` its sign, `tone`, a width `narrow` 400 / 520 / `mid` 640 / `wide` 820 / `max` 960, `buttons` (an `onClick` returning a Promise spins while it runs), `still` (needs an answer: no ✕), `locked`. "Delete?": `ConfirmDelete` there |
| On touch | menu, pop-up and dialog open as a sheet by themselves; a sheet on any screen: `Modal sheet` |
| A hint | `title` on the control (its key in brackets: "Draw (P)"); `common/Tooltips` shows it. Never a bubble by hand |
| "?" to the help | `common/HelpLink`, right after the title |
| A fold | `Disclosure` (`look`: `plain` More, `bold` a side panel's section, `big` a group on a page) |

**Pages, panels, lists**

| Need | Use |
|---|---|
| The bar of a page | `common/PageBar`, connected in `home/PagesBar`; its name `common/AppBrand`; the logo `Logo` |
| On touch: a page's head; the four places at the bottom | `TopBar` (`back`, `views`, `hidden`); `BottomNav` |
| A panel at the side | `common/SidePanel` (`side`, `size`, `over`, `stack` on top of the page under 920; in a `ListPage` `strip`, `row`) with `PanelParts` / `PanelPart` (same file) |
| A page of a list with its groups' names at the left and a few of it at the right (Projects, My designs) | `common/ListPage`: the list alone scrolls; the names `common/ListNav` (the kit's `GroupNav` with the one being read, `hooks/useReading`), each group in a box with `data-group`; at the right a `PanelPart` a card, the first with `PanelTitle`. What scrolls it: `hooks/listScroll`; dragged to its edge: `hooks/useEdgeScroll` |
| A main page's list head | `common/ListHead` (`page` where the list is the page; + `ViewSwitch`; `under` a second row: the search and the order, `listSearchClass`, `listOrderClass`); on touch `TouchListHead` — same file |
| A group of rows that folds | `common/Group` (`list` in a page's list: the rows right under the name); which are closed: `hooks/useClosedGroups` |
| A section of a page; a group on it; a group of settings in a dialog or a panel | `Card section` (+ `icon`, `tone="danger"` where it deletes); `Card`; `Card block` (+ `icon`) |
| A design or a project: row, tile, in focus | `common/ListRow`; `Tile` in `Tiles`, `TopCard` in the panel at the right, `size="lg"` on touch (`common/Tiles`); in focus on a phone `common/FocusRow`; beside a graph (its colour, pointed at): `Tile` with `mark`, `pointed` |
| The line under a project's name | `common/ProjectLine` |
| Brands → series; the help's questions | `Tree` (`menu` in a pop-up, with `note` and `drop` on a row); on the material pages `threads/MaterialsNavView` |
| A row that leads somewhere; a device | `common/LinkRow` (`PictureRow` there: with a picture and a button); `common/DeviceRow` |
| Names and values; big numbers | `common/Facts` (`boldNumbers` for a line); `common/Figures` |
| A graph | Crosses by day or month, stacked by project, with tiles that point at it: `charts/PeriodGraph`; small, in a panel or on a phone: `Bars`, `ProgressLine` (`charts/Charts`) |
| Table | `Table`: only for the admin's pages and the editor's totals; a project's materials are below |
| A long list; a remembered choice | `hooks/useWindowed`; `hooks/useChoice` |
| A look several folders share | `common/pageFrame`, `common/materialsStyles`, `common/projectStyles`, `common/sideStyles` — never another feature's `.module.css` |

**Materials, projects, the key**

| Need | Use |
|---|---|
| A colour's sample; with its code and name; a tile in the gallery | `Swatch`; `common/ColourCell`; `common/MaterialTile` |
| A code that copies itself; a note of one's own | `common/CopyCode`; `common/NoteSign` |
| Choose from a list (colours, fabrics, designs) | `PickList` (`plain` in a dialog or a sheet, `menu` in what floats, `match` in the material panel); a long one: `list` with `useWindowed`. Ready ones: `common/FabricPicker`, `common/ColourPickList` (+ `useColourCatalogue`), `common/PatternPicker` |
| How close a colour is | `MatchMeter` |
| What state a material is in (in the stash, on its way, missing) | `common/StateCell` |
| A project's floss, beads, fabric; what is to be got; a colour with a field and a bin | `common/ColourTable`; `common/GetRow`; `common/AmountRow` |
| How ready a project's materials are | `common/ReadinessStrip` |
| A row of the stash | `StockRow`, `FabricStockRow` (`stash/StockRow`), the amount in it `stash/AmountKnob` |
| A material page (Floss, Beads, Fabrics) | `common/useMaterialList` (filters, sorting, brands), `common/MaterialPanel` with `common/OwnStock` and `common/UsesList` |
| Any bar; stock against need | `Meter` (`limit` for what may get full, `split` with a legend, `wrong` the part that isn’t fine, `progress` a download); `StockMeter` |
| A project's status | `common/StatusSelect`; only its sign `common/StatusSign`, always beside its word |
| Today's crosses | `common/LogToday`, opened by `common/LogButton` |
| A picture, or the place to add one; of a design in a row | `Preview` (`add`); `common/ItemPicture` |
| A stitch's drawing; a key entry; its row; its symbol | `common/SpecialDiagram`; `common/KeyIcon`; `common/KeyRow`; `common/SymbolGlyph` |

**Words and states**

| Need | Use |
|---|---|
| A coloured word that isn't pressed | `Tag` |
| What one should know about this place, while it is so | `Notice` (`sm` in a panel, a dialog, a form; `alert` when something was refused) |
| After an action | a toast — see §4 |
| Empty / error / not found | `Placeholder`: a page's main place has a stork (by `kind`, or `art`), a panel, a dialog, a list `size="sm"` a sign (`icon`); a page that isn't: `common/NotFound`. `Bird` only through it |
| Loading | never by hand — see §3 |
| A date, a number, money | `common/useFormat`; outside React `formatDate`, `formatAgo`, `formatNumber`, `formatMoney` (kit) — never `Intl` or `toLocaleString` |
| Sync: the sign with its panel | `common/SyncStatus` |

**Built, in no page yet** — the page's lane brings it in and deletes the old one: `FocusRow`, `LinkRow`, `TouchListHead`; for touch (5.1, 5.2) `BottomNav`, `SwipeRow`, `SwipePanes`, `PullToRefresh`.

**One page's own** (`lane …` in `src/ui/parts.json`): in that feature's folder, e.g. `KeyForm`, `StatsPanel`, `DayRow`. Built → "built" there and an example on `/dev/parts`.

**On purpose by hand**, each once: the admin's usage table, the landing, the app check's chart and steps, the choices in the key, the fold rows of the PDF chart, the bar over the chart while another window draws.

**Gestures on touch**, always beside a button that does the same: `SwipeRow` (takes its actions from the row's ⋯ items, by `id`), `SwipePanes` (a page's tabs), `PullToRefresh`; one of its own:
`useDrag`, `useHoldRepeat`, `useSlide`, `useScrollAway` — never pointer events by hand.

Lint (`eslint.config.mjs`) rejects raw `<select>`, `<table>`, `<details>`, `<datalist>`, `<input type="checkbox|radio|search|number|date…">` and `role="switch|menu|tablist|tree|combobox"` outside the kit.
Don't `eslint-disable` it: extend the kit part. Raw `<button>`s outside the kit are counted (`rawButtons` in `layers.baseline.json`): only fewer.

**Extending a part.** Missing a variant? Is it on the canvas? Then add it to the part (a prop, a look), with its state in `src/ui/parts/examples/` and its test in `parts.spec.ts` — never a copy
with its own CSS. A new part also gets its place in `src/ui/parts/groups.ts` and a playground in `src/ui/parts/play/`; a new prop gets a knob there. In a lane of the redesign: don't, ask the parts keeper. API conventions: `size?: "sm" | "md" | "lg"` (sm 30: dense places, laptop only; md 34; lg 48: phones and tablets), controlled `value` +
`onChange(value)` (the value, not the event), `label` → name / `aria-label`, `testId` → `data-testid`, `disabled`, `error`; `className` for layout only (margin, width, grid place) — never colour, border or radius.
A part that changes its shape on touch asks `useDevice()` itself.

**Same wording for the same thing**: a search box says *Search ‹what's listed›* (`common.searchFor.*`; what can be typed goes in `title`); "Try again" is `common.tryAgain`; what wasn't saved
is `common.notSaved`. Every text in en **and** uk; the rest of the words: redesign-style.md §1.3.

## 2. Tokens (`src/app/globals.css`, from `DESIGN.md`)

A page's CSS holds places only: grid, margins, widths. Everything else is a part's, or a token:

- **Colour**: ground `--bg`, what floats `--float`, a side panel `--panel`; a soft ground `--fill`, a field `--field`, a soft button `--surface2`; chosen `--sel` (quiet words on it `--muted-on-sel`), under the pointer
  `--hover`; words `--ink`, `--muted`; `--accent` with `--on-accent`; `--danger`, `--success`, `--warn` (only a notice's sign and a bar that gets full); lines `--l1` between rows, `--mid` an outline, `--line2` the empty part of a bar, `--outline` an empty box.
  On a soft ground a field is `--bg` and a button a tone darker: `Card block` and `Notice` do it themselves; a ground of one's own takes `composes: onSoft from "../kit/ground.module.css"` (fields, buttons, switches, red words).
- **No pure white or black, no colour written out, no rule that names a theme.** A colour is a token; floss, beads and fabric are data. The page's gradient (`--page-ground`) is the page frame's.
- **Type by role**: `font: var(--type-…)` with its `letter-spacing: var(--track-…)` — `number` (one on a page), `page`, `chosen`, `section`, `dialog`, `group`, `name`, `body`, `control`, `note`, `caption`
  (tracks: the first six). Touch sizes come by themselves. Never a `font-size` in px.
- **The frame**: the bar and every page are as wide as the window, at most `--frame` 2560, then in the middle, panels too: `page.module.css` and the bar do it, a page never writes a `max-width` for itself (lines to read may: 72ch).
- **Space**: `--space-1` 4 … `--space-5` 24; a section `--section-before` 44, `--section-after` 12; `--page-margin`, `--panel-pad`; between touch targets `--space-touch`.
- **Corners**: `--radius-sm` 6 a sample · `--radius-btn-sm` 9 · `--radius` 10 fields · `--radius-btn` 11 · `--radius-float` 12 menus, notices · `--radius-ground` 14 grounds, touch controls · `--radius-lg` 16 pictures, dialogs ·
  `--radius-sheet` 20 · `--radius-pill`.
- **Heights** `--control-sm` 30 · `--control-md` 34 · `--control-lg` 48. **Signs** `--icon-sm` · `--icon` · `--icon-lg`.
- **Shadows** only for pictures and what floats: `--shadow-card`, `--shadow-lift`, `--shadow-float`, `--shadow-dialog`, `--shadow-panel`, `--shadow-panel-right`.
- **The old names** (the block "the old names" there: `--surface`, `--line`, `--sel2`, `--chosen`, `--strong`, `--warn-bg`, `--shadow`, `--font-sans`…) are for pages not redesigned yet: never in new code, and gone from a page once it is rebuilt.

## 3. Loading, errors and empty — always through `Async`

Anything that comes later (fetch, store load, worker result, image) renders through `common/Async` (the kit's `AsyncView` with the app's "Try again"):

```tsx
<Async data={items} failed={failed} onRetry={reload} errorTitle={t("listFailed")}
  waiting={<Waiting height={360} />}
  isEmpty={(l) => !l.length} empty={<Placeholder title={t("emptyTitle")} />}>
  {(items) => <List items={items} />}
</Async>
```

- **Loading** = no skeletons, no grey bars. The content's place is kept at its real size and stays empty for 1 second, then shows a spinner: `Waiting` (`height`; none: a list's) in the
  `waiting` prop. Never a "Loading…" line, never a place that is then replaced by something taller. In a control or a line: `Spinner size="sm"`.
- **Error** = `Placeholder kind="error"` with **Try again** calling the loader again (the stores have `reload()`). Never a grey hint, never shown as "empty". When something useful still shows
  without the data (the built-in catalogue, this browser's copies), pass `fallback` — the error with Try again above the content.
- **Empty** = `Placeholder`, through `isEmpty` + `empty`. "Nothing found" is small, without a stork, with "Clear filters" when a filter is on.
- No hand-written `loading ? … : failed ? … : …` branches outside the kit. A loader resets its `failed` flag in the retry handler, not in an effect.
- A `catch {}` that swallows an error is allowed only for background work (storage, warm-up, previews) — with a comment why. A failure of something the person started is always said (§4).

## 4. Actions — busy, then a toast

Every create, save, delete, import, copy:

1. **While it runs** the control is busy: `Button busy` / Modal buttons (they are busy while their Promise runs); its width stays, nothing else on the page moves.
2. **When it's done** a toast says what happened — with Undo when it can be undone. Pages: `showToast(text, undo?)` (`common/PageToast`); the editor: `ed.toast(key, values)`. It leaves by itself after 6 s. Project, stash and
   order changes go through `useChange` (`ui/projects/changes.ts`): shown at once, saved behind, toast + Undo, an error toast on failure.
3. **When it fails** an error toast says what failed (`common.notSaved` or a specific text): `showError(text, again?)` — red, it stays until ✕; the editor: a key in `src/editor/toasts.ts`.
   Never fail silently, never say "done" when it wasn't (check the result before the toast).

Local-first actions (saved in the browser at once, synced behind — presets, own special stitches, pattern edits) have nothing to wait for: straight to the toast. A word after an action is always a
toast, never a banner inserted above the content; something true for as long as it is so is a `Notice` in its place.

## 5. The layout never shifts

- Everything that arrives later has its **place from the first paint**: an empty place of the real size (§3); controls rendered at once and `disabled` until their data comes (never appearing
  later); a count in a slot with a min-width; a meter or a tag with its empty shell. (Digits are of equal width everywhere: `body`.)
- Never insert content **above** what's already shown after load: a page whose top depends on data waits for that data and renders all of it at once (see `ProjectsApp` `ready`); notices that depend on the
  list go inside the list's `Async`; one-off messages are toasts; account notices are overlays.
- Editing in place, a button that comes with the pointer and a hint never move or cover their neighbours.
- Pictures have a box of known size or aspect ratio (`Preview`, the tiles).
- Measure layout before the first paint (`useLayoutEffect`, as `header/useStacked.ts`), not in a ResizeObserver after it.
- `html { scrollbar-gutter: stable }` stays.
- `tests/e2e/layout.spec.ts` measures layout shift on every page (signed out, and signed in with the answers delayed): CLS 0 (≤ 0.01 only for a font swap), and nothing in a list's head may move at all.
  **A new page or a new list head gets an entry there.**

## 6. Motion — only the kit's set

- **What opens and floats moves by itself**: `Modal`, `Menu`, `Popover`, `PickField`, `SidePanel`, toasts, `Disclosure`, `Group`, `Tabs`, `Tree`, `Check`, the buttons. The ground first, then what is in it; closed, back into what opened it. What leaves is a
  still picture (`data-still`): the page is free at the press, an owner just stops drawing the thing, no `leaving` state and no timer. A new thing that opens: `useGround(kind)` on its box, `useUnfold` on a fold, `useSidePane` on a column.
- **A list whose rows change places**: `Moving` round it, `data-move` with a name of its own on each row (and on a group's line); rows keyed by id. It does the new one, the gone one, the order, a folded group, Undo. `by` the state of the list, `view` what is
  looked at (another view is simply there). Never a row that just disappears.
- **The rest**: `Roll` a number that changes where it stands; `Step` one step deeper or back, one month to another (the old one leaves too); `useGlide` the tint of the chosen one (`motion.glide` + `motion.tint`); `Room` a place in a column that is not always taken (a section, a chart's settings); `HandOver` a list gone through a card at a time (`data-hand` a row's fold, `data-keep` the buttons that go from card to card); `useGrowing` a ground with more or less in it (`Modal` has it); `useBecame` + `motion.signIn` a sign that became another.
- By a class, from `src/ui/kit/motion.module.css` via `composes: fadeIn from "../kit/motion.module.css";` (first line of the rule), in a script `motion.fadeIn`: `fadeIn` (content that has loaded), `signIn` (a small sign became another), `draw` (✓), `slideIn/Back`,
  `flash` (a row that changed), `nudge` (a new mistake), `after`, `pulse`, `done`. What each is for: the comments there.
- Transitions use the tokens (`var(--dur-fast) var(--ease-out)`); only `opacity` and `transform` (sizes only in the kit's own scripts). At rest nothing has a `transform`. What is small goes too far and back (`--ease-snap`), a ground never. Focus, Esc and typing never wait.
- **On the chart everything drawn, erased or changed is there at once**; a tool, a colour, typing, dragging too. Only the view glides, when a button moved it (`--dur-chart`). A page that opens performs nothing.
- No new `@keyframes`, `animation`, `.animate()` or ad-hoc `transition` outside the kit — `src/ui/motion.test.ts` fails on them. Reduce-motion is handled by the tokens (only short fades stay); don't add
  your own media query.

## 7. Before calling UI work done

`pnpm check`, and the e2e specs that cover the change (always `layout.spec.ts` when a page, a list or a loading state changed; `parts.spec.ts` when a part did). Texts in `messages/en.json` and `messages/uk.json`. Seen in
937 light and 550 dark, at 1440, 1240, 920 and 720 px, with the longest Ukrainian texts. The why and the history of these rules: `docs/archive/b64-audit.md`, `b65-audit.md`, SPEC §15.97–15.99.
