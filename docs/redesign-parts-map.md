# Redesign — the canvas's parts and the code's

Written 2026-12-26: canvas version `1798298800-1389`, code at `5bc7ac2`. For [redesign-build-plan.md](redesign-build-plan.md), phase 3. Paths start at `src/ui/`.
The canvas is the source of truth: **every part there becomes one component in the code**, and nothing on a page is drawn by hand if a part exists.

| | Parts | What to do |
|---|---|---|
| **1** One shared part in both | 39 | new look, fewer variants |
| **2** Several in the code, one on the canvas | 15 | merge |
| **3** In the code inside one feature, or copied by hand | **24** | **make it shared, move its users, delete the copies** |
| **4** Not in the code | 6 | build |
| **5** Used by one page only | 16 | stays in its feature's folder; built by that page's lane |
| `Editor`, `Chart` | 2 | the whole editor and its chart, not parts |

Existing components keep their names in the code; new ones take the canvas's. Where they differ, the table says so.

## 1. One shared part in both (39)

`kit/`: Button · IconButton · Field · Calendar (`DateField`) · Chip · Tag · Choices · Swatch · Menu · Popover · Preview · MatchMeter · StockMeter · SourceChip · Toast · TopBar · Tree
`common/`: AppBrand · Icon · HelpLink · Tooltip (`Tooltips`) · BrandField · InlineName · ColourCell · ColourTable · KeyIcon · BuyButtons · ReadinessStrip · SpecialDiagram · ListHead · ListRow · Tile, TopCard (`Tiles`) · UsesList · MaterialPanel · SyncBadge (`SyncStatus`) · SyncPanel · DeviceRow
`charts/`: Graph (`Charts`: `Bars`, `ProgressLine`)

Their variants differ (Button, IconButton, Swatch, Tag: done in 3.4; TopBar: done in 3.6; ColourTable: built in 3.7, lane B brings it into the project):

| Part | Code | Canvas |
|---|---|---|
| Button | default, primary, ghost, danger, dangerText, soft | primary, soft, danger, dangerText |
| IconButton | kinds icon, tool, pager, more, badge | one square in 30, 34, 48 |
| Swatch | 12, 22, 24, 26, 28, 36, 40 | 18, 30, 44, and the tile of a row |
| Tag | two sizes, tones with a shape | one size, coloured words |
| ColourTable | columns with a head | rows without a head, the same on touch |
| Toast | ✕ on the pages only | ✕ always; an error stays |

## 2. Merge (15)

Done in 3.4: Check, Tabs, TextField, Stepper. Done in 3.5: PickList (a field with its list: `PickField`; PatternPicker keeps its tiles, as on the boards), Card, Disclosure, Dialog, Sheet, MoreMenu, Placeholder, Spinner, Meter. Done in 3.7: StateCell, KeyRow.

| Canvas | In the code now |
|---|---|
| Check | `Checkbox`, `Radio`, `Switch`: three frames → one, also as a tile |
| Tabs | `ButtonGroup`, `GroupItem`, `Tabs`, `ViewSwitch`, with 8 looks → a choice, or a page's tabs |
| TextField | `TextField`, `SearchField`, `NumberField`, `Select`, `TextArea`, `DateField`, `CutSelect` → one frame |
| Stepper | `Stepper`, `BuyStepper` |
| PickList | `Combobox`, `ColourPickList`, `FabricPicker`, `PatternPicker`, and in the editor `KeyColourPickerView`, `ThreadSearch` |
| Card | `Card`, `FoldCard` (nobody uses it); new: `block` |
| Disclosure | `Disclosure`, `MoreFold` |
| Dialog (`Modal`) | `Modal`, the frame of `RoomDialog` |
| Sheet | `Sheet`, `Drawer` |
| MoreMenu | `RowMenu` and ⋯ made with `Menu`. **The items stay in the hooks**; the canvas keeps them in one file only to draw them |
| Placeholder | `Placeholder`, `EmptyState`, `NotFound` |
| Spinner | `Spinner`, `Loading`, `Skeleton` and four more skeletons (about 30 uses) |
| Meter | `Progress`, `MeterBar`, `StorageMeter` |
| StateCell | `StateCell`, `StatusDot`, `stash/CoverageChip` |
| KeyRow | `KeyRow`, `KeyGroupHead`, `SymbolGlyph` |

## 3. Make shared (24)

**Move** = who moves the users: *now*, in phase 3 with the part; *lane*, because the page's layout changes with it. All 24 are built (3.4, 3.5, 3.7) and the *now* ones moved, the last in 3.8.

| Canvas | Where it is drawn today | Goes to | Move |
|---|---|---|---|
| Choice | a private function in `dialogs/PrintView`; rows in `side/FabricPanelView`, `side/GridPanelView`; `BaseSwitch`, `NumberSetting` | kit | now |
| Notice | `ui.warn` in about 10 files, more of its kind in `check`, `stashFile` and account CSS (the live bar in `stage` floats over the chart: by hand on the canvas too, lane E) | kit | now |
| Facts | three `<dl>`: `projects/ProjectInfoView`, `account/AccountSection`, `mobile/AccountScreen` | common | now |
| Figures | `projects/StatsFiguresView`, `mobile/StatsScreen` | common | lane |
| InlineText | `projects/InlineTextView` | common | now |
| StatusSelect | three times: `projects/ProjectHeadView`, `projects/NewProjectAboutView`, `mobile/ProjectScreen` | common | now |
| SourcePick | twice: `projects/MaterialsView`, `projects/NewProjectAboutView` | common | now |
| AmountRow | `projects/ColourRows`, `projects/LeftoversView`, `prices/PricesView`, `projects/NewProjectAboutView` | common | now |
| LinkRow | rows of `mobile/AccountScreen`; "three in focus already" in `projects/StarButtonView` | common | lane |
| ProjectLine | `projects/ProjectLineView`, `ProjectChipsView`, `DaysLeftView` | common | lane |
| LogToday | `projects/QuickLogView`, `FocusCardView`; the phone's own stepper in `mobile/ProjectScreen` | common | lane |
| GetRow | `projects/ExtrasView`, `ColourRows`, `FabricCardView`, `mobile/ProjectScreen`. The canvas also has it in the stash | common | lane |
| OrderButton | inside `common/BuyButtons`; hand-made in the ordering lists | common | now |
| Group | headings of `projects/ProjectGroupsView`, `home/HomeView`, `stash/OrderingView`, `projects/ColourTableView` | common | lane |
| SidePanel | the frame inside `common/MaterialPanel` (right); a column of each page's own (left): materials, stitches, project, help | common | lane |
| HuePicker | twice, the same code: `threads/InventoryHeadView`, `fabrics/FabricHeadView`; a third in `mobile/StashScreen` | common | now |
| QuickFilters | `TreeFilters` in the kit, filled in `threads/MaterialsNavView`, `fabrics/FabricFiltersSection`, `stitches/StitchesView` | common | now |
| MaterialTile | gallery in `threads/ThreadListView`, `fabrics/FabricListView`, `stitches/StitchesView` | common | now |
| OwnStock | `stash/StashSectionView` (300 lines), `stash/StashManagerView`; copies in `mobile/StashScreen`, `mobile/FabricsScreen` | common | lane |
| StockRow | `stash/StockRowView`, `StashControlsView`, `AmountFieldView`; a copy in `mobile/StashScreen`. New inside it: `AmountKnob` | stays in `stash/` | lane |
| PageBar | `home/HomeHeader`: the bar of every page, kept in the designs' folder, used by 20 files | common | now |
| AppMenu | `header/AppMenu`, `header/PagesMenu`, the menu in `account/AccountButton` | header | now |
| ThemePick | `theme/ThemeSwitcher`, now two choices | theme | now |
| Zoom | three times: `stage/StageControlsView`, `readerCheck/CheckChart`, `dialogs/PdfViewer` | common | now |

## 4. Build (6)

`Logo` · `Bird` (today's `Bird` in `EmptyState` is another drawing) · `StatusSign` (today a coloured dot, `statusDot`) · `NoteSign` (built in 3.7; today a line of text in `ThreadListView`) ·
`FocusRow` (phone) · `BottomNav` (built in 3.6, `kit/`; the drawer `mobile/MobileNav` goes in 5.1)

## 5. One page only (16)

| Lane | Parts and today's file |
|---|---|
| B, a project | DayRow (`DiaryView`) · FileCard (`ProjectFilesView`) · ProjectHead (`mobile/ProjectScreen`) |
| B and F | ShareCard: not React, a picture drawn in `render/share/` |
| D, account | AccountPanel (`AccountSection`) · PlanCard (`UsageCardsView`) |
| E, the editor | ToolBar (`header/ToolBarView`) · NowTool (`side/CurrentToolView`) · KeyForm (`dialogs/key-entry/`) · SymbolPick (`SymbolPicker`) · Shortcuts (`header/ShortcutsInfoView`) |
| F, stats | StatsPanel, PeriodBar (`StatsViewSwitchView`) · PeriodGraph (`charts/PeriodGraph`), MonthPictures (only the picture to share) |
| H, dialogs | NewPattern (`NewPatternView`) · MirrorFrom (`MirrorFromCentreDialog`) |

## 6. In the code, not on the canvas

- **Goes:** the skeletons, `Loading`, `Drawer`, `FoldCard`, `StatusDot`, `BuyStepper`, `CoverageChip`, `KeyGroupHead`, and every copy named in part 3.
- **Stays, it isn't a look:** `AsyncView` / `Async` (waiting, error, empty), the connected halves (`…Section`, `SyncStatus`, `DeviceSection`), `ConfirmDelete`, `DeleteButton`,
  `common/DateField` (the app's words for the kit's), `useWindowed`, `useMaterialList`.
- **Stays:** `Table`, for the admin's usage page and the editor's totals (`side/TotalsPanelView`). A project's lists (`ExtrasView`, `ColourRows`, `ProjectPage`,
  `ColourTableView`) leave it for ColourTable, GetRow and AmountRow.
- **Moves into its only user:** `TimeSpent` → `side/`.

## 7. Buttons made by hand

68 raw `<button>` in 39 files outside the kit, each with its own CSS. Most are now a part: Button, IconButton, Chip, Tree, Zoom, HuePicker, a folding heading.
By hand on purpose, as redesign-style.md §1.4 lists: the usage table, the landing, the app check's chart and steps, the choices in the key, the fold rows of the PDF chart.
