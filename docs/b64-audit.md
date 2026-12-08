# B64 (+ B48) — audit: one shared component per kind of thing

Written 2026-12-08 on `dev` (the plan, sections 1–20, reviewed before building), then built the same day on top of
`e6dcf9b`. What changed from the plan while building is in **As built**; the end has the **Summary**.

Layout (fits the levels eslint-plugin-boundaries checks; `src/components/` would be outside them):

- `src/ui/kit/` — plain parts: React, CSS modules, tokens. No imports from core / editor / render / persistence /
  i18n; texts come in as props. A lint rule enforces it.
- `src/ui/common/` — larger parts that know the app's data, built only from kit parts.

Shared API for every kit part: `size?: "sm" | "md"` (sm = editor side panel and dense rows, md = pages and dialogs),
`disabled`, `error?: string`, `label` / `aria-label`, `testId` → `data-testid`, controlled `value` + `onChange(value)`
(the value, not the event), `className` for layout only (margins, width, grid placement — never colours/borders).

---

## 1. Button / IconButton / "more" button

Found:
- `common.module.css` `.btn .primary .ghost .sm .dangerBtn .deleteText .iconbtn .deleteBtn .tool .pager .pending
  .btnSpinner` — used as raw classes on `<button>`/`<a>` in ~every file.
- `home.module.css:279 .more` (the `⋯` button), `colourPanel.module.css:348 .more`, `accountPage.module.css:179
  .more` — three copies of the overflow button.
- `widgets.tsx:88 DeleteButton` (the bin) — already a component.
- Busy state only inside `Modal` (`widgets.tsx:57–77`); `CheckApp.tsx:228` does its own "downloading…" text.

Base: the `common.module.css` classes → `kit/Button` (`variant: "default" | "primary" | "ghost" | "danger" | "tool"`,
`size`, `busy`, `as="a"` via `href`), `kit/IconButton` (square, `label` required → `title` + `aria-label`;
`DeleteButton` becomes `IconButton icon="trash" tone="danger"`), `kit/MoreButton` = the `⋯` trigger of a Menu
(one `.more` look; the three copies go).

Note: the raw classes are used in hundreds of places. The migration replaces them file by file; `ui.btn` etc. stay
exported until the last use is gone, then are deleted.

## 2. Select (dropdown)

Found — raw `<select>` in 22 files, 33 places, in **three looks**:
- `ui.input` look (7px radius, 6px 8px padding): `FabricPickDialog.tsx:49,53`, `BuyLists.tsx:218`,
  `FabricLine.tsx:67`, `UnderlayPanel.tsx:51`, `ChecksPanel.tsx:69,83,89`, `FabricPanel.tsx:103`,
  `FabricPick.tsx:42`, `KeyPanel.tsx:149`, `PdfViewer.tsx:95`, `SpecialEditor.tsx:175`, `ColourPicker.tsx:193`,
  `KeyEntryForm.tsx:166,409,433`, `StashSection.tsx:100,285`, `ShopControls.tsx:167`, `ThreadForm.tsx:69`.
- `home.sort` look (32px tall, 8px radius): `HomeApp.tsx:145`, `FabricsApp.tsx:222,226,230`, `ThreadsApp.tsx:296,301`.
- unstyled (browser default) — **inconsistent**: `ImageImportDialog.tsx:62,69`, `simpleDialogs.tsx:49`,
  `PrintDialog.tsx:180`; own look: `ReferenceWindow.tsx:281,292`, `ColourPicker.tsx:174 .addBrand`.
- Some have no accessible name: `ChecksPanel.tsx:83,89`, `KeyEntryForm.tsx:433`, `ImageImportDialog.tsx:62,69`,
  `simpleDialogs.tsx:49`, `PrintDialog.tsx:180`, `SpecialEditor.tsx:175`, `FabricPanel.tsx:103` — **a11y bug**, fixed
  in the migration (each gets `aria-label` from an existing message or its `<label>`).

Base: a native `<select>` wrapped as `kit/Select<T>` (`options: { value, label, disabled? }[]` or `children`,
`value`, `onChange(v: T)`, `size`: sm = `ui.input` look, md = `home.sort` look, `placeholder` option). Native keeps
the phone pickers and keyboard for free. "Action" selects (`ColourPicker.tsx:174` add-brand, `SpecialEditor.tsx:175`
start-from, both `value=""`) become a `Menu`, not a Select — they are commands.

## 3. Combobox — pick or create (B48)

Found — `<input list>` + `<datalist>`:
- `ThreadDialog.tsx:90–99` — brand field (B48: works, looks different).
- `FabricDialog.tsx:82–83` — fabric maker; `FabricDialog.tsx:136–140` — DMC code for the fabric colour.
- `QuickPiece.tsx:49` — fabric name.

Datalists look different per browser, can't show "Create «X»", and Safari shows them late. Base: new
`kit/Combobox` (input + listbox popover, ARIA combobox pattern: ↑↓, Enter, Esc, typed filtering; `options`,
`value`, `onChange`, `onCreate?(text)` → shows "Add «text»" as the last row; `createLabel` text as prop). Then
`common/BrandField` = Combobox over the brands (Threads dialog, and every other brand/maker field).

## 4. SearchField

Found — `type="search"` in 14 places, 6 looks:
- `home.search` (32px): `HomeApp.tsx:143`, `FabricsApp.tsx:215`, `SubDialog.tsx:154`, `ProjectsApp.tsx:126`,
  `StitchesApp.tsx:114`, `ThreadsApp.tsx:281`.
- `ui.input`: `FabricPickDialog.tsx:48`, `NewProjectDialog.tsx:222`, `AccessApp.tsx:57`, `KeyPanel.tsx:147`,
  `ReplaceKeyDialog.tsx:166`, `StatsApp.tsx:126`.
- own big look: `HelpSearch.tsx:29` (`help.module.css:235`), plain `input` (not search): `PdfChartDialog.tsx:321`.

Base: `kit/SearchField` (`value`, `onChange`, `label` = placeholder + aria-label, clear ✕ when not empty — "seach bar
clear" in `85305fb` made it per-page; Esc clears, `size` sm/md/lg; lg for Help). Width stays a layout `className`.

## 5. NumberField

Found: `side/NumberSetting.tsx`, `stash/AmountField.tsx`, plus `type="number"` inputs in dialogs. Base:
`kit/NumberField` (min, max, step, unit suffix, `size`), from `NumberSetting`; `AmountField` keeps its stash logic in
`common/` on top of it. (Audited lightly — confirm the list when building.)

## 6. Checkbox

Found — `type="checkbox"` with `ui.chk` or own label: `FinishDialog.tsx:128`, `Progress.tsx:258`,
`NewProjectDialog.tsx:225`, `Share.tsx:229`, `StitchesApp.tsx:90`, `AccessApp.tsx:123`, `ChecksPanel.tsx:67,75,94,100`,
`TipOfTheDay.tsx:149`, `ImageImportDialog.tsx:76`, `simpleDialogs.tsx:157`, `PrintDialog.tsx:193,197,215`,
`PdfChartDialog.tsx:147,188` (`pdfChart.module.css:2 .check` — own look), `Stage.tsx:71`, `Header.tsx:46`.

Base: `ui.chk` → `kit/Checkbox` (`checked`, `onChange(bool)`, `label`, `hint?`, `size`).

## 7. Switch

Found — two CSS copies of the same pill switch:
- `side.module.css:661–700 .switch` — `FabricPanel.tsx:108`, `UnderlayPanel.tsx:58,63`.
- `threads.module.css:121–160 .switch` (+ `:86`) — `MaterialsNav.tsx:51,63` (no `role="switch"` there),
  `PatternUsesForm.tsx:86,117`.

Base: `kit/Switch` (`checked`, `onChange(bool)`, `label`, `hint?` / count slot, `disabled`), from the threads copy
(it has the disabled state). `role="switch"` everywhere (MaterialsNav quick filters lacked it).

## 8. ButtonGroup (segmented) and Tabs

Found:
- `ui.seg` + `button.on` (common.module.css:43) — 30+ uses, with **mixed roles**: `role="radiogroup"` (FabricPick,
  Progress, SubDialog, NewProjectDialog, ColourRows, Share, Diary, ProjectsApp, AccessApp, PatternUsesForm, FabricDialog,
  FabricPickDialog), `role="group"` + `aria-pressed` (view switches in Home/Fabrics/Projects/Threads, Stats, Print,
  ShopControls). Buttons inside set `aria-pressed` / `aria-checked` by hand, inconsistently.
- Own looks of the same thing: `keyEntry.module.css:194 .iconSeg` (SymbolDrawer, KeyEntryForm:135),
  `:279 .pillTabs` (KeyEntryForm:114,353), `side FabricPanel.tsx:85 .buttons`, `header ToolBar.tsx:62,68,85 .sizes`,
  `stage Stage.tsx:21 .viewSwitch`, `LanguageSwitch.tsx:24`, `ThemeSwitcher.tsx:22`, `Presets.tsx:54`,
  `SpecialPicker.tsx:56,58` (tile grids — not a ButtonGroup, left as is).
- Real tabs (switch a panel): `ProjectPage.tsx:111` (`ui.seg` + `role="tablist"`), `CheckApp.tsx:200`,
  `PdfChartDialog.tsx:392`, `ColourPicker.tsx:135 .brandTabs`, `KeyEntryForm.tsx:114 .pillTabs`.

Base: `kit/ButtonGroup<T>` (one-of-many: `options: { value, label, icon?, title?, disabled? }[]`, `value`,
`onChange`, `label` (aria), `size`, `variant: "text" | "icon"`) → always `role="radiogroup"` + `role="radio"` +
`aria-checked`, ←→ moves (roving tabindex). `kit/Tabs` (`role="tablist"`/`tab`/`tabpanel`, same look as ButtonGroup
md, `aria-selected`). Toolbar groups (`ToolBar .sizes`, `Stage .viewSwitch`) are the editor's compact toolbar: they
use ButtonGroup `variant="icon" size="sm"` if it matches 1:1, otherwise stay and are listed below as exceptions.

**e2e risk:** tests use `getByRole("button", { name, pressed })` on some groups — switching to `radio` breaks them.
Each test touching a migrated group is updated in the same step.

## 9. Menu (context / overflow)

Found:
- `widgets.tsx:166–279` `MenuItem`, `MenuList`, **`Dropdown`** (a menu, despite the name) — 21 uses: `HomeApp.tsx:263,363`,
  `Progress.tsx:99`, `NewProjectDialog.tsx:250`, `BuyLists.tsx:222,246,284,285`, `ProjectPage.tsx:152,403`,
  `parts.tsx:122`, `ProjectFiles.tsx:107`, `Diary.tsx:75`, `StashManager.tsx:36`, `ShopControls.tsx:134,187`,
  `StashFile.tsx:50`, `AccountButton.tsx:113`, `PagesMenu.tsx:42`, `Header.tsx:109,149,209`.
- Popovers built by hand: `Stage.tsx:63 groupsPop`, `ShortcutsInfo`, `Tooltips.tsx` (tooltip, not a menu).
- Missing in `MenuList`: ↑↓ / Home / End keyboard moving, focus into the menu on open, focus back to the button on
  close — **a11y bug**, fixed.

Base: `MenuList`/`Dropdown` move to `kit/Menu` and are renamed: `Menu` (`trigger` = label node or `MoreButton`,
`items: MenuItem[]`, `reveal` (guide), `testId`) so "Dropdown" never means two things. API otherwise unchanged
(21 call sites keep their items). Positioning code becomes `kit/usePopover` (shared with Combobox and groupsPop).

## 10. Modal (dialog)

Found: `widgets.tsx:27 Modal` — 28 files use it already; `ConfirmDelete` on top. Own dialogs: `TipOfTheDay.tsx:128`
(`role="dialog"` card), `Guide.tsx:186` (tour card) — both are floating cards by design, not modals; left.

Base: move as is to `kit/Modal`; its `help` (`HelpLink`, i18n) becomes a `titleExtra?: ReactNode` slot, filled by
a `common/Modal` re-export that keeps today's `help` prop — call sites unchanged. Add focus trap + focus return
(**a11y bug**: Tab leaves the dialog today).

## 11. Section (collapsible)

Found:
- `side/Section.tsx:38` (`side.module.css:127 .details`) — side panel sections, remembers open state.
- `side.module.css:641 .fold` — second `<details>` look: `UnderlayPanel.tsx:97`, `PatternInfoPanel.tsx:53`,
  `TotalsPanel.tsx:50`.
- `BlendFinder.tsx:20 .finder` — third look.
- `projects/Card.tsx:29 FoldCard` — a card that folds (button, not details).
- `threads.module.css:373 .fold` — animated fold under a brand (MaterialsNav), not a section.

Base: `kit/Disclosure` (`summary`, `open` / `defaultOpen`, `onToggle`, `variant: "section" | "inline"`): section =
side/Section look, inline = `.fold` look (BlendFinder takes inline). `side/Section` keeps its remembering on top.

## 12. Card

Found — same idea, five looks:
- `projects.module.css:904` (border line2, radius 12, panel, overflow hidden) — `projects/Card.tsx` `Card`/`FoldCard`.
- `accountPage.module.css:47` (line2, radius 14, padding 18/20, gap 10) — AccountApp ×5.
- `help.module.css:285` (line, radius 14, padding 18/20/16) — HelpPages.
- `stashControls.module.css:155` (no border, just flex column) — StashSection:75 — a layout box, not a card.
- `home.module.css:158` — the pattern tile (`Tiles.tsx:62`), image + text — a different thing (TileCard, below).

Base: `projects/Card.tsx` → `kit/Card` (`title?`, `actions?`, `foot?`, `tone?: "default" | "danger"`, `padded`,
`foldable` / `folded` / `onFold` = FoldCard). Radius: account/help use 14, projects 12 — **pick one** (12; see
tokens). Account and Help cards move to it.

`common/TileCard` — the picture tile: `Tiles.tsx TopCard`, `HomeApp.tsx PatternCard/PatternRow`,
`ProjectGroups.tsx ProjectCard`, `StatsPage.tsx FinishedCard`, `ProjectsApp.tsx FocusCard`. These share the tile
frame + preview + name + `⋯`; only the frame and preview are shared, the contents stay per page.

## 13. Table

Found:
- `common/BuyTable.tsx` (`buyTable.module.css`) — colour + right-aligned numbers, tfoot; used by TotalsPanel,
  BuyLists.
- `ColourRows.tsx:72` — reuses `bt.table` + own classes (editable rows).
- `ProjectPage.tsx:375` (`projects.module.css:80 .table`) — needs/stash table, own look.
- `StatsApp.tsx:145` (`stats.module.css:62`) — sortable head (`aria-sort`), hover rows, bar column.

Base: `kit/Table` (`columns: { key, label, align?, sort? }[]`, `rows`, `rowKey`, `foot?`, `sort` + `onSort`
(aria-sort, from Stats), `density: sm | md`, `stickyHead`, `empty?: ReactNode`, row `after` line (from BuyTable)).
`common/ColourTable` = Table with the ColourCell first column — today's `BuyTable` becomes this; ColourRows and the
ProjectPage table move onto it.

## 14. Tree (brands → series)

Found: `threads/MaterialsNav.tsx` — already **the one** brand tree, used by ThreadsApp:240, FabricsApp:171,
SubDialog:180, BuyPage:38 (projects as "brands"). StitchesApp has its own `.brandList`/`.brandItem` use of the same
CSS (`stitches` — confirm). The key-entry `ColourPicker.tsx:135 .brandTabs` picks a brand as tabs — different job
(picking inside a dialog), left.

Missing: tree semantics and keys (it's buttons with `aria-current`; ↑↓/←→ don't move) — **a11y bug**, fixed.

Base: `kit/Tree` (nodes with `children`, `count`, `selected`, `expanded`, `onSelect`, `actions?` per node, roving
↑↓, → open, ← close/parent, `role="tree"`/`treeitem`, the slide fold from `threads.module.css:373`).
`MaterialsNav` moves to `common/MaterialsNav` on top of `kit/Tree` + `kit/Switch` (quick filters); its CSS leaves
`threads.module.css`.

## 15. Placeholder (empty / error / not found)

Found:
- `common/EmptyState.tsx` (bird + title + hint + actions; uses `home.module.css .empty`) — HomeApp:134,172,
  FabricsApp:240,247, ProjectsApp:113,144, ThreadsApp:313,320.
- `common/NotFound.tsx` — own layout (no bird).
- Plain `<p className={ui.hint}>` for "couldn't reach the server": `BuyPage.tsx:48`, `ProjectPage.tsx:79`,
  `ProjectsApp.tsx:143`, `StashSection.tsx:58` (`unreachable`) — error shown as a grey hint.
- Own empties: `replaceKey.module.css:34 .empty`, `stashControls.module.css:117 .empty`, `side.module.css:119
  .empty`, `threads/EmptyPanel.tsx`, StatsApp:142 `t("empty")`.

Base: `kit/Placeholder` (`kind: "empty" | "error" | "notFound"`, `title`, `hint?`, `actions?`, `art?` slot (B66
birds; today: the icon), `size: sm` for panels/dialogs, `md` for pages). `EmptyState` and `NotFound` become thin
`common/` wrappers (testIds kept), the "unreachable" hints become `kind="error"` with a Retry where a reload exists.

## 16. Loader (Spinner) and Skeleton

Found:
- Spinners: `common.module.css:488 .btnSpinner` (in Modal buttons), `stage.module.css:307 .spinner` (LiveBar:23).
- "Loading…" text in `ui.hint`: HomeApp:159,418, AdminApp:59, VersionsPanel:36, StashSection:219, ColourPanel:119,
  ThreadsApp:310, StraightenDialog:233, StatsPage:38.
- Page loader: `AppBrand.tsx:36 .editor-loading` (`PageLoader`, used by `EditorEntry` dynamic imports) — whole-page
  splash, kept (its own job).
- Grey boxes while an image loads: `pdfPage.module.css:50`, `pdfViewer.module.css:51`, `pdfChart.module.css:72`,
  `straighten.module.css:41 .loading`; `account.module.css:141 .skeleton` (AccountSkeleton).

Base: `kit/Spinner` (`size`, `label` for screen readers; from `.btnSpinner`, keeps reduced-motion). `kit/Loading`
= spinner + text inline (replaces the "Loading…" hints, same text). `kit/Skeleton` (`width`, `height`, `radius`,
`shape: "box" | "line" | "circle"`) — the part only; the four `.loading` boxes and AccountSkeleton move onto it
because they are the same thing already (no new skeletons anywhere — B65).

## 17. Preview (thumbnail)

Found:
- `home/Tiles.tsx:18 usePreview` + `home.module.css:163 .preview` — pattern tiles.
- `HomeApp.tsx:426 photoThumb`, `:484 lineThumb`; `projects.module.css:221 .thumb`; `colourPanel.module.css:306
  .thumb`; `VersionsPanel.tsx:40 versionThumb`; `landing.module.css:735 .thumb` (landing art — out of scope).
- Canvas previews with their own drawing (`PdfChartDialog ChartPreview`, `KeyEntryForm:52`, `ImageImportDialog:77`,
  `Share.tsx:222`, `print.module.css:173`) — drawing stays; only the frame is shared.

Base: `kit/Preview` (frame: `src?` (image) or `children` (canvas), `ratio`, `fit: contain | cover`, `pixelated`,
`size`, Skeleton while `src` is pending, a fallback icon when missing). `usePreview` stays in home (it reads the
library).

## 18. Toast

Found: `widgets.tsx:145 Toasts` (editor; editor store; `common.module.css:376`) and `common/PageToast.tsx`
(pages; with Undo, 8 s; `pageToast.module.css`). Two looks for one thing.

Base: `kit/Toast` view (text, optional action button, close ✕) used by both sources: the editor's `Toasts` and the
pages' `PageToast` keep their stores (logic) and render the one view.

## 19. Chip / Tag

Found — five copies: `projects.module.css:14 .chip`, `stashManager.module.css:81 .chip` (ComingChip),
`colourPanel.module.css:201 .chip`, `threadDialog.module.css:117 .chip` (input chip), `threads.module.css:578
.chip/.chipOn` (toggle chips, PatternUsesForm:234), `stash/CoverageChip.tsx`.

Base: `kit/Chip` (`tone`, `selected` (toggle chip, `aria-pressed`), `onRemove?`, `size`). Not in the original list
but repeated 5×.

## 20. Field (label + control + hint + error)

Found: `ui.field` (common.module.css:147) and hand-made label/hint pairs in dialogs. Base: `kit/Field` (`label`,
`hint?`, `error?`, `children`) — wires `id`/`aria-describedby`/`aria-invalid`. Every kit input accepts `error`.

---

## Tokens

Existing are enough for colour. Added (listed here as required):
- Motion: `--dur-fast: 120ms`, `--dur-base: 200ms`, `--dur-slow: 320ms`, `--ease-out: cubic-bezier(.2,.8,.2,1)`,
  `--ease-in-out: cubic-bezier(.4,0,.2,1)`; under `prefers-reduced-motion: reduce` the durations become `1ms`.
  Defined only — not applied (B65).
- Radius: today `--radius: 8px` plus hard-coded 6/7/10/12/14 px. Add `--radius-sm: 6px` (sm buttons, inputs),
  keep `--radius: 8px`, add `--radius-lg: 12px` (cards, modal). Inputs move 7 → 6 px and cards 14 → 12 px (1–2 px,
  "make the same things match").
- Control heights: `--control-sm: 28px`, `--control-md: 32px` (the `home.sort` height) so selects, search, buttons
  line up in a row.

## Lint guard

`eslint.config` gets:
- `src/ui/kit/**` may import only `react`, `react-dom`, `./` (and the CSS) — no `@/core`, `@/editor`, `next-intl`.
- `no-restricted-syntax` outside `src/ui/kit/**` for JSX `select`, `table`, `details`, `datalist`, and
  `role="switch" | "menu" | "tree" | "radiogroup" | "tablist"` attributes.
Exceptions only with `// eslint-disable-next-line … -- reason` and listed in "Left / exceptions" below.

## Order of work

Button → Select → Combobox + BrandField (B48) → SearchField, NumberField, Field → Checkbox, Switch → ButtonGroup,
Tabs → Menu (+ usePopover) → Modal → Disclosure → Card, TileCard → Table, ColourTable → Tree, MaterialsNav →
Placeholder → Spinner, Loading, Skeleton, Preview → Toast → Chip → tokens cleanup + lint guard.
After each: `tsc`, `lint`, `pnpm test`. At the end: full Playwright + before/after screenshots (Home, Threads,
Stash, Projects, a project page, Fabrics, Account, the editor's side panel).

## Bugs found (fixed during migration)

1. Selects without an accessible name (8 places, §2).
2. Native `<datalist>` brand / maker fields look different per browser and can't say "create" (§3, B48).
3. Unstyled browser-default selects in 4 dialogs (§2).
4. Menu: no arrow-key moving, focus doesn't enter the menu or come back (§9).
5. Modal: Tab leaves the dialog (§10).
6. Segmented groups: mixed `radiogroup` / `group` + hand-set `aria-pressed` (§8).
7. MaterialsNav quick filters: switch look without `role="switch"`; tree without tree keys (§7, §14).
8. "Couldn't reach the server" shown as a grey hint, not an error (§15).

## Risks / questions for review

- **Uncommitted work:** the stash/projects changes in the working tree touch many of the same files
  (BuyLists, ProjectPage, StashSection, ThreadsApp…). Commit them before the migration, or the two will be one diff.
- **e2e tests** rely on roles (`button` + `pressed`) and testIds; testIds are kept, role changes are made in the
  tests in the same step.
- **Size:** ~100 files touched. Suggest one commit per kind (when you ask for commits).
- Decide: radius 12 for cards and 6 for inputs (§Tokens) — or keep the two radii as they are?
- Decide: Toolbar groups (`ToolBar .sizes`, `Stage .viewSwitch`) onto ButtonGroup, or leave as editor-only?

## The editor (page and module)

`src/editor` (the Editor class, commands, services): **no changes** — B64 is view-only.

The editor page (`src/ui/header`, `side`, `stage`, `status`, `dialogs` incl. `key-entry`, `references`, `layout`,
`guide`, `tips`): **~42 of ~100 files**. Usages there (other pages in brackets):

| Kind | Editor | (Pages) | Where in the editor |
|---|---|---|---|
| Select | 19 | 15 | ChecksPanel, FabricPanel, UnderlayPanel, KeyPanel sort, KeyEntryForm (line ink, strands, wraps), ColourPicker, SpecialEditor, PdfViewer, Print/Import/Resize dialogs, ReferenceWindow |
| Checkbox | 18 | 9 | ChecksPanel, Print, PdfChart, ImageImport, simpleDialogs, Stage groups, Header |
| ButtonGroup / Tabs | 22 | 33 | Print (5), KeyEntryForm iconSeg/pillTabs, SymbolDrawer, ColourPicker brand tabs, ToolBar sizes (3), Stage view switch, FabricPanel grid, Language/Theme |
| Modal | 27 | 28 | already shared — only the import path changes |
| Menu | 4 | 18 | Header Menu ▾, ⋯, PagesMenu, Account |
| Disclosure | 5 | 0 | side Section, Underlay, PatternInfo, Totals, BlendFinder |
| Switch | 3 | 2 | FabricPanel, UnderlayPanel |
| SearchField | 3 | 10 | KeyPanel, ReplaceKey, PdfChart |
| Loading / Skeleton | 5 | 13 | VersionsPanel, Straighten, PdfPage, PdfViewer, PdfChart |
| Button classes | 109 | 133 | everywhere (mechanical) |
| Input / field classes | 53 | 93 | everywhere (mechanical) |

What changes **visibly** in the editor: selects in 4 dialogs get the app look (today browser default); input radius
7 → 6 px; the side panel's two fold looks become one; Toasts get the pages' look (with ✕); toolbar groups only if
they match 1:1. Everything else should look the same. Risky spots: `KeyEntryForm` / `ColourPicker` (big, many e2e
tests), `ToolBar` (the guide points at `data-guide` ids — kept), `Header` Menu (the guide's `reveal` — API kept).

---

## As built — where it went otherwise than planned

- **ButtonGroup** has two forms: `options` (value-driven), and `GroupItem` children for groups whose buttons keep their
  own onClick (the migration kept the call sites' logic). Roles are kept by meaning, not forced to one: a choice is a
  `radiogroup` (← → move), a row of views / filters / presets is a group of `aria-pressed` buttons (`mode="pressed"`).
  Two more looks than planned: `card` (big tiles with a name and a line — the reader check's files, the stash import's
  Add / Replace) and `pill` (the key form's kinds).
- **Tree** stays a navigation of buttons (`aria-current`, `aria-expanded` on a brand with series), not ARIA
  `tree`/`treeitem`: it is a filter column, and the e2e tests and screen readers already read it as buttons. ↑ ↓ Home
  End move between rows.
- **Select** keeps the real option values (`selectOption("16")` in the tests still works); "action" selects
  (+ Brand, Start from) stayed Selects rather than menus — the e2e flow picks "New brand…" from them.
- **Modal** grew what the hand-built dialogs needed: `closeLabel` (✕ in the head), `onSubmit` (a form), `narrow`
  (a short form, a bottom sheet on a phone), `hideTitle` (sign-in's own head), `locked` (nothing closes it while busy /
  until a choice), `foot` (a foot of its own). Esc closes only the top dialog.
- **Field** has two looks: sm (the old dense `.field`) and md (the Threads / Fabrics form dialogs' — label strong,
  required starred, optional said). Raw inputs (number, date, textarea…) take the kit's look through `controlClass()`
  and `fieldClass`; only text and search inputs became components.
- **Chip** split into `Tag` (a status / count, five tones) and `Chip` (pressed on / off, or "+ add"). The colour tiles
  called `.chip` in Fabric / Thread dialogs and ColourPanel are colour swatches, not chips — left.
- **Toast**: one bubble (`Toast`) in one place (`ToastStack`); the editor's stack sits over the status bar.
- **NumberField**: every number input (25: sizes, margins, amounts, the underlay's place, the special stitch's size…)
  is the kit's `NumberField` (decimal keyboard, an optional unit, the text as typed to `onChange`); `NumberSetting`
  keeps its range rule on top of it. `AmountField` (stash) is a text field ("2 + 3м"), not a number.
- **Popover**: the shortcuts panel, the chart's groups and the key form's all-symbols are the kit's `Popover` (into
  <body> by its button, follows it, Esc / a press outside close it). Esc closes a menu or popover first, never the
  dialog under it.
- **Tiles**: `Tile` and `TopCard` (the pictures-first cards of My designs, Projects, the pickers, Stats) were already
  one shared part; they moved from `home/` to `common/Tiles.tsx`.
- **Tabs** got a `chip` look and a per-tab `extra` button: the key form's brand tabs (each with ×) are kit Tabs now.
- **ButtonGroup** got the editor toolbar's two looks, copied 1:1: `bar` (brush sizes, partial kinds; a stitch's turn
  uses `groupClass({ look: "bar" })`) and `tray` (Colour / Both / Symbols). Compared on screenshots: identical.
- **Spinner md** is now 24 px, grey ring and accent (the PDF pages' three copies); LiveBar's 30 px amber one moved to it.

### Not kit parts, on purpose (no `eslint-disable` of the B64 rule anywhere)
- Tile pickers with `role="radiogroup"` / `listbox`: theme and language in ☰, presets, the special-stitch grids, the PDF
  page / colour lists — grids of pictures, not segmented controls; not guarded by the lint rule.
- Full-screen views that aren't dialogs: `StraightenDialog` (a work area over the editor), `Celebration` (confetti),
  the quick-start `Guide` card and the tip-of-the-day card (they point at places on the page).
- The pattern tiles' picture (`common/Tiles.tsx`) is a link / button with its own hover frame — not the kit `Preview`
  (a plain frame).
- 86 raw `<button>`s remain outside the kit: purpose-built controls with their own look (colour swatches, symbol
  cells, family dots, row picks, the brands' rename / delete), not copies of a button look.

## Summary

**Parts created** (`src/ui/kit/`, 22 kinds): Button, IconButton, Select, TextField, SearchField, NumberField, Combobox,
Field / FieldLabel, Checkbox, Switch, Radio, ButtonGroup / GroupItem, Tabs, Menu, Popover (+ usePopover), Modal / ModalFoot,
Disclosure, Card / FoldCard, Table, Tree / TreeFilters, Placeholder, Spinner, Loading, Skeleton, Preview, Toast /
ToastStack, Tag, Chip — plus class helpers for links and raw inputs. On top of them in `src/ui/common/`: BrandField
(B48), ColourTable (was BuyTable), Tile / TopCard (moved from home), EmptyState + Bird, NotFound, Modal (with the help
`?`), DeleteButton, PageToast, Toasts; MaterialsNav on Tree.

**Files changed**: ~125 (≈ 1 250 lines added, ≈ 3 000 removed), of them ~42 in the editor page; `src/editor` untouched.

**Copies removed**: the button, input, field, checkbox, segmented, menu, modal and toast CSS of
`common.module.css` (−363 lines); `Dropdown`/`MenuList` (now `Menu`); six hand-built dialogs (symbol drawer, special
editor, thread dialog, fabric dialog, sign-in, live conflict) and their backdrop / head / foot CSS; two switch CSS copies
(side, threads); the side panel's two fold looks and the blend finder's; the projects / account / help card frames;
three table looks (projects, stats, buy table); the brands' column CSS (threads, used by Stitches too); the ⋯ button
copy; four spinner copies; the pill tabs, icon segments and two tab looks of the key form and the PDF dialog; five chip
copies; `<datalist>` everywhere (4); the editor toolbar's `.sizes` and the view box's `.viewSwitch`; the brand tabs'
CSS; three hand-made popovers (positioning, outside press, Esc); `pageToast.module.css`, `BuyTable.tsx`.

**Bugs fixed**: menus now work from the keyboard (↑ ↓ Home End → ← Esc, focus in and back); dialogs keep Tab inside,
give focus back, and Esc closes only the top one (the symbol drawer used to take the key form with it); the brand /
maker / DMC fields no longer depend on the browser's datalist (and say "Add brand «…»"); four dialogs' selects in the
browser's default look; the wraps select without a name; MaterialsNav's switches without `role="switch"`; the
sign-in and live-conflict dialogs used classes about to go; "couldn't reach the server" shown as an error, not a grey
hint. (Most selects listed in §2 as nameless were inside a `<label>` after all — only one needed a name.)

**New tokens**: `--radius-sm` 6, `--radius-lg` 12 (`--radius` 8 kept), `--control-sm` 28, `--control-md` 32,
`--dur-fast` / `--dur-base` / `--dur-slow`, `--ease-out`, `--ease-in-out` (1 ms under reduce-motion). Visible results:
inputs 7 → 6 px, cards 14 → 12 px, toasts one look, the 404 / role notices centred with the bird like empty pages.

**Checks**: `tsc`, `pnpm lint` (with the new B64 rule, no exceptions) and 1402 unit tests pass; the full Playwright
run (114) passed;
before / after screenshots of the editor, its key dialog, Stitches, Help, a role notice and the 404 compared by eye —
two regressions found and fixed (the brands' rows stretching, the key search box not filling its place). Signed-in pages
(Floss, Projects, Account…) were covered by the e2e run, not by screenshots.

**Left for later**: B65 (skeletons and animations on the pages, using the tokens and `Skeleton`).
