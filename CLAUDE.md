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


# Layers

The map of the code: `docs/ARCHITECTURE.md` (levels §2, UI §14, one feature end to end §15, guards §12.3).

- A rule → `core`; state and saving → `editor`; looks → `ui`. `ui` never imports `persistence`.
- Every UI part is `useX.ts` (reads stores, runs commands, returns the view model; no JSX) → `XView.tsx` (props only) →
  `X.tsx` (joins them). A view gets connected parts as slots.
- `ui/common` imports no feature (a few files still do: add none); phone screens (`ui/mobile`) reuse the features' hooks.
- The ratchets (`*.baseline.json`, `FAT` in `ui/thin.test.ts`) only go down: move the code, never raise a number. After an
  improvement: `UPDATE_LAYERS=1 pnpm exec vitest run src/ui/layers.test.ts`.


# UI rules — every new screen, panel, dialog and list

These come from `docs/archive/b64-audit.md` (one shared part per kind of thing) and `docs/archive/b65-audit.md` (never shifts, always the
same, every wait handled one way). Follow them in new code and when touching old code. The why and the history are in
those audits and SPEC §15.97–15.99.

## 1. Use the shared parts — never build one by hand

- `src/ui/kit/` — plain parts: React, their CSS module, the tokens. No app imports (`@/…`, `next-intl`, `zustand`):
  texts and data come in as props. Lint enforces it.
- `src/ui/common/` — parts that know the app (texts, the library, stores), built from kit parts.
- Everything is exported from `src/ui/kit/index.ts`; look there before writing any control, frame or state.

| Need | Use |
|---|---|
| Button, link styled as a button, icon button | `Button` (`variant`, `size`, `busy`), `IconButton` (`label` required), `buttonClass()` for a `<Link>` |
| Dropdown | `Select` (native) — `options` keep the value's type |
| Pick or create (brand, maker) | `common/BrandField`; another list: `PickField` |
| Choose from a list (colours, fabrics, designs) | `PickList` (`menu` in what floats, `plain` in a dialog or a sheet, `match` in the material panel); a long one: `list` with `useWindowed` |
| Text / search / number | `TextField`, `TextArea`, `common/SearchField`, `NumberField`: one frame; never a raw `<input>` |
| A day (date) | `common/DateField` (the kit's `DateField` with the app's texts) — value `"YYYY-MM-DD"`, `min` / `max`; a month grid on its own: `Calendar` |
| Label + control + hint + error | `Field`; a setting in one line, its label left and the control right: `Choice` |
| Checkbox / switch / radio | `Check` (`kind`), also as a tile (`tile`) |
| One of several, a view switch, filters | `Tabs` (`options`; `mode="radio"` a choice, `mode="pressed"` views / filters); a row of links: `tabsClass()` |
| Panels switched by tabs | `Tabs mode="tabs"`; the tabs of a page: `look="page"` |
| A few big ways to go on (new project, open a file) | `Choices` |
| From the kit / from the stash | `common/SourcePick` |
| ⋯ of a thing | `MoreMenu` — `label` the button's name, `of` the thing's (a phone's sheet has it as its title), `row` in a row; the items come from the thing's hook, each with its `icon`, a `danger` one last after a line |
| A menu on another button | `Menu` |
| The head of a page on touch; the four places at the bottom | `TopBar` (`back`, `views`, `hidden`); `BottomNav` |
| A gesture on touch, always beside a button that does the same | `SwipeRow` (takes its actions from the row's ⋯ items, by `id`), `SwipePanes` (a page's tabs), `PullToRefresh`; one of its own: `useDrag`, `useHoldRepeat`, `useScrollAway` — never pointer events by hand |
| A hint | `title` on the control (its key in brackets: "Draw (P)"); `common/Tooltips` shows it. Never a bubble by hand |
| Floating panel by a button | `Popover` (+ `usePopover`) |
| Dialog; on touch a sheet by itself | `Modal` (from `common/widgets`, with the help `?`) — `icon` its sign, `tone`, a width `narrow` / `mid` / `wide` / `max`, `buttons` (an `onClick` returning a Promise spins while it runs), `still` (needs an answer: no ✕), `locked`; a sheet on any screen: `sheet` |
| Fold / collapsible section | `Disclosure` (`look`: `bold` a side panel's section, `big` a group on a page) |
| A group on a page; a block of settings in a dialog or a panel | `Card`; `Card block` (+ `icon`) |
| Table | `Table`; colours with amounts: `common/ColourTable` |
| Brands → series column | `Tree`; on the material pages `MaterialsNav` (`threads/MaterialsNavView`) on top |
| A colour's sample | `Swatch`; in a table's cell `common/ColourCell`; a key entry `common/KeyIcon`, its row `common/KeyRow` |
| Amounts and stock | `Stepper` (big − / +), `StockMeter`, `common/StateCell` (in the stash, on its way, missing), `SourceChip`; how close a colour is: `MatchMeter` |
| Any bar (progress, storage, a download) | `Meter` (`limit` for what may get full, `split` with a legend, `progress` a download) |
| What one should know about this place | `Notice` (`sm` in a panel, a dialog, a form; `alert` when something was refused); after an action it is a toast |
| Bought / Ordered / To buy, how many | `common/BuyButtons`, `Stepper` with `common/useBuyStepper`, `common/CutSelect` |
| Pick a fabric, a colour, a pattern | `common/FabricPicker`, `common/ColourPickList` (+ `useColourCatalogue`), `common/PatternPicker` |
| A material page (Floss, Beads, Fabrics) | `common/useMaterialList` (filters, sorting, brands), `common/MaterialPanel` (+ `UsesList`) |
| Rename in place; a new name typed in place | `common/InlineText`; `common/InlineName` |
| A long list; a remembered choice | `hooks/useWindowed`; `hooks/useChoice` |
| A look several folders share | `common/pageFrame`, `common/materialsStyles`, `common/sideStyles` — never another feature's `.module.css` |
| Status / count tag, toggle chip | `Tag`, `Chip` |
| Picture frame / thumbnail | `Preview` (`add`: the place itself adds a photo); pictures-first tiles: `common/Tiles` (`Tile`, `TopCard`) |
| A main page's list head | `common/ListHead` (+ `ViewSwitch`, `listSearchClass`) |
| A row of a main list (design, project) | `common/ListRow` |
| Empty / error / not found | `Placeholder`: a page's main place has a stork (by `kind`, or `art`), a panel, a dialog, a list `size="sm"` a sign (`icon`); a page that isn't: `common/NotFound` |
| Loading | never by hand — see §2 |
| A message after an action | toast — see §3 |

Lint (`eslint.config.mjs`) rejects raw `<select>`, `<table>`, `<details>`, `<datalist>`, `<input type="checkbox|radio|
search|number">` and `role="switch|menu|tablist|tree|combobox"` outside the kit. Don't `eslint-disable` it: extend the
kit part instead.

**Extending a part.** Missing a variant? Add it to the kit part (a prop, a look) — never a copy with its own CSS. Kit
API conventions: `size?: "sm" | "md"` (sm = editor side panel, dense rows; md = pages, dialogs), controlled `value` +
`onChange(value)` (the value, not the event), `label` → name / `aria-label`, `testId` → `data-testid`, `disabled`,
`error`; `className` for layout only (margin, width, grid place) — never colour, border or radius.

**Tokens** (`src/app/globals.css`, from `DESIGN.md`): type by role `font: var(--type-…)`; radius `--radius-sm` 6 · `--radius` 10 (fields) · `--radius-btn` 11 · `--radius-lg` 16
(pictures, dialogs); control height `--control-sm` 30 · `--control-md` 34 · `--control-lg` 48; its "old names" block is for old pages only; motion `--dur-fast` / `--dur-base` / `--dur-slow`,
`--ease-out`, `--ease-in-out`. No new hard-coded radii, heights or durations.

**Same wording for the same thing**: a search box says *Search ‹what's listed›* (`common.searchFor.*`; what can be typed
goes in `title`); "Try again" is `common.tryAgain`; "Not saved" is `common.notSaved`. Every text in en **and** uk.

## 2. Loading, errors and empty — always through `AsyncView`

Anything that comes later (fetch, store load, worker result, image) renders through `common/Async` (the kit's
`AsyncView` with the app's "Try again"):

```tsx
<Async data={items} failed={failed} onRetry={reload} errorTitle={t("listFailed")}
  waiting={<Waiting height={360} />}
  isEmpty={(l) => !l.length} empty={<Placeholder title={t("emptyTitle")} />}>
  {(items) => <List items={items} />}
</Async>
```

- **Loading** = no skeletons, no grey bars. The content's place is kept at its real size and stays empty for 1 second, then
  shows a spinner: `Waiting` (`height`; none: a list's) in the `waiting` prop. Never a "Loading…" line, never a place that is
  then replaced by something taller.
- **Error** = `Placeholder kind="error"` with **Try again** calling the loader again (the stores have `reload()`).
  Never a grey hint, never shown as "empty". When something useful still shows without the data (the built-in
  catalogue, this browser's copies), pass `fallback` — the error with Try again above the content.
- **Empty** = `Placeholder`, through `isEmpty` + `empty`.
- No hand-written `loading ? … : failed ? … : …` branches outside the kit. A loader resets its `failed` flag in the
  retry handler, not in an effect.
- A `catch {}` that swallows an error is allowed only for background work (storage, warm-up, previews) — with a comment
  why. A failure of something the person started is always said (§3).

## 3. Actions — busy, then a toast

Every create, save, delete, import, copy:

1. **While it runs** the control is busy: `Button busy` / Modal buttons (they are busy while their Promise runs);
   nothing else on the page moves.
2. **When it's done** a toast says what happened — with Undo when it can be undone. Pages: `showToast(text, undo?)`
   (`common/PageToast`); the editor: `ed.toast(key, values)`. Project, stash and order changes go through `useChange`
   (`ui/projects/changes.ts`): shown at once, saved behind, toast + Undo, "Not saved" on failure.
3. **When it fails** an error toast says what failed (`common.notSaved` or a specific text): `showError(text, again?)` — red, it stays until
   ✕; the editor: a key in `editor/toasts.ts`. Never fail silently, never
   say "done" when it wasn't (check the result before the toast).

Local-first actions (saved in the browser at once, synced behind — presets, own special stitches, pattern edits) have
nothing to wait for: straight to the toast. A word after an action is always a toast — never a banner inserted above
the content.

## 4. The layout never shifts

- Everything that arrives later has its **place from the first paint**: an empty place of the real size (§2); controls rendered
  at once and `disabled` until their data comes (never appearing later); a count in a slot with `tabular-nums` and a
  min-width; a meter or badge with its empty shell.
- Never insert content **above** what's already shown after load: a page whose top depends on data waits for that data
  and renders all of it at once (see `ProjectsApp` `ready`, `HomeApp` waiting for `current`); notices that depend on the
  list go inside the list's `Async`; one-off messages are toasts; account notices are overlays.
- Pictures have a box of known size or aspect ratio (`Preview`, the tiles).
- Measure layout before the first paint (`useLayoutEffect`, as `useStacked` in `header/Header.tsx`), not in a
  ResizeObserver after it.
- `html { scrollbar-gutter: stable }` stays.
- `tests/e2e/layout.spec.ts` measures layout shift on every page (signed out, and signed in with the answers delayed):
  CLS 0 (≤ 0.01 only for a font swap), and nothing in a list's head may move at all. **A new page or a new list head
  gets an entry there.**

## 5. Motion — only the kit's set

- Animations come from `src/ui/kit/motion.module.css` via `composes: popIn from "../kit/motion.module.css";` (first line
  of the rule): `popIn/Out` (menus, popovers; the corner is `--from`), `riseIn/Out` (dialogs, toasts), `sheetIn/Out`,
  `sideIn/Out` (+ `fromLeft`), `fadeIn/Out` (content that has loaded, view switches), `signIn` (a small sign became another),
  `slideIn/Back`, `after` (waits till the old one is gone), `unfold` + `unfolded`, `flash` (a row that changed), `pulse`,
  `nudge`, `done`. What each is for: the comments there.
- Transitions use the tokens (`var(--dur-fast) var(--ease-out)`); only `opacity` and `transform` (heights only on a
  grid-rows fold).
- Things leave with an exit: `usePresence` (one thing), `useLeavingList` (a list), `smoothly()` for a list that
  reorders in place, `useGlide` (the tint of the chosen one), `useGrowing` (a ground with more or less in it).
- No new `@keyframes`, `animation` or ad-hoc `transition` outside the kit — `src/ui/motion.test.ts` fails on them.
  Reduce-motion is handled by the tokens (only short fades stay); don't add your own media query.

## 6. Before calling UI work done

`pnpm tsc --noEmit`, `pnpm lint`, `pnpm test`, and the e2e specs that cover the change (always `layout.spec.ts` when a
page, a list or a loading state changed). Texts in `messages/en.json` and `messages/uk.json`.
