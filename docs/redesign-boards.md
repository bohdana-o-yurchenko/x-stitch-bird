# Redesign — the boards of the canvas

Made by `node scripts/redesign-boards.mjs`; don't edit by hand. Canvas: [Пташечка — redesign, impeccable](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe), 353 boards (without "Open choices").

All of a board is under its name, in the main folder `/Users/bohdanayurchenko/WebstormProjects/bohdana-stitch/` (not in git, so not in a worktree):

| | Where |
|---|---|
| Its picture | `docs/redesign-pictures/canvas/<Board>.png` |
| A large one in readable pieces | `docs/redesign-pictures/canvas/<Board>@<row>-<column>.png`, from the top left. **Read these, not the whole one** |
| Its source | `docs/redesign-canvas/<Board>.dc.html`, the looks in `kit.css` |
| What is written beside it | `docs/redesign-canvas/notes.md`, under the board's name |
| Drawn again, larger | `SCALE=2 node scripts/redesign-boards.mjs <Board>` |

"Built in": the step or task of [redesign-prompts.md](redesign-prompts.md). The codes in "What it shows" (PG01, PL05…) are the rows of [redesign-inventory.md](redesign-inventory.md).

## Foundations

[The page on the canvas](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#page-foundations)

| Board | What it shows | Size | Pieces | Built in |
|---|---|---|---|---|
| [F-type](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-F-type) | Type: eleven sizes, one for each role | 1180 × 900 |  | 3.1 |
| [F-space](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-F-space) | Space, radii, heights, icons | 1180 × 756 |  | 3.1 |
| [F-press](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-F-press) | What can be pressed | 1180 × 712 |  | 3.1 |
| [F-icons](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-F-icons) | One action, one icon | 1180 × 1469 |  | 3.4a |
| [F-motion](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-F-motion) | Motion · every one of them, live | 1400 × 7080 | 5 | 3.2 |
| [F-shadow](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-F-shadow) | Shadows: two | 1180 × 228 |  | 3.1 |
| [F-themes](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-F-themes) | Five colours, light and dark | 2516 × 1142 | 2 | 3.1 |
| [F-theme-937](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-F-theme-937) | 937: green, light and dark | 1400 × 1316 |  | 3.1 |
| [F-theme-797](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-F-theme-797) | 797: blue, light and dark | 1400 × 1316 |  | 3.1 |
| [F-theme-550](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-F-theme-550) | 550: violet, light and dark | 1400 × 1316 |  | 3.1 |
| [F-theme-3350](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-F-theme-3350) | 3350: rose, light and dark | 1400 × 1316 |  | 3.1 |
| [F-theme-900](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-F-theme-900) | 900: orange, light and dark | 1400 × 1316 |  | 3.1 |
| [S1-projects-web-wide](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S1-projects-web-wide) | 1920 · Projects | 1920 × 1080 | 2 |  |
| [S3-floss-web-wide](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S3-floss-web-wide) | 1920 · Floss: bar and panels to the edges | 1920 × 1000 | 2 |  |
| [S2-project-web-wide](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-project-web-wide) | 1920 · A project | 1920 × 1042 | 2 |  |

## Parts

[The page on the canvas](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#page-parts)

| Board | What it shows | Size | Pieces | Built in |
|---|---|---|---|---|
| [Button](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Button) | Button | 103 × 40 |  | 3.4a |
| [Button-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Button-states) | Button, every state | 2064 × 606 | 2 | 3.4a |
| [TextField](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-TextField) | TextField | 280 × 40 |  | 3.4b |
| [TextField-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-TextField-states) | TextField, every state | 2256 × 695 | 2 | 3.4b |
| [Swatch](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Swatch) | Swatch | 40 × 40 |  | 3.4a |
| [Swatch-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Swatch-states) | Swatch, every state | 2320 × 149 | 2 | 3.4a |
| [Card](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Card) | Card | 340 × 91 |  | 3.5b |
| [Card-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Card-states) | Card, every state | 1720 × 228 | 2 | 3.5b |
| [PageBar](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-PageBar) | PageBar | 1344 × 56 |  | 3.7a |
| [PageBar-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-PageBar-states) | PageBar, every state | 2848 × 424 | 2 | 3.7a |
| [Toast](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Toast) | Toast | 352 × 44 |  | 3.5a |
| [Toast-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Toast-states) | Toast, every state | 1800 × 364 | 2 | 3.5a |
| [Disclosure](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Disclosure) | Disclosure | 300 × 66 |  | 3.5b |
| [Disclosure-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Disclosure-states) | Disclosure, every state | 1720 × 443 | 2 | 3.5b |
| [ColourCell](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ColourCell) | ColourCell | 250 × 40 |  | 3.7c |
| [ColourCell-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ColourCell-states) | ColourCell, every state | 1800 × 239 | 2 | 3.7c |
| [TopBar](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-TopBar) | TopBar | 412 × 56 |  | 3.6 |
| [TopBar-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-TopBar-states) | TopBar, every state | 1840 × 277 | 2 | 3.6 |
| [Placeholder](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Placeholder) | Placeholder | 440 × 400 |  | 3.5b |
| [Placeholder-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Placeholder-states) | Placeholder, every state | 2080 × 1377 | 2 | 3.5b |
| [Field](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Field) | Field | 280 × 58 |  | 3.4b |
| [Field-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Field-states) | Field, every state | 1800 × 343 | 2 | 3.4b |
| [IconButton](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-IconButton) | IconButton | 40 × 40 |  | 3.4a |
| [IconButton-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-IconButton-states) | IconButton, every state | 1296 × 549 |  | 3.4a |
| [KeyRow](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-KeyRow) | KeyRow | 320 × 56 |  | 3.7c |
| [KeyRow-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-KeyRow-states) | KeyRow, every state | 1520 × 470 |  | 3.7c |
| [Menu](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Menu) | Menu | 264 × 127 |  | 3.5a |
| [Menu-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Menu-states) | Menu, every state | 2160 × 284 | 2 | 3.5a |
| [BottomNav](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-BottomNav) | BottomNav | 412 × 64 |  | 3.6 |
| [BottomNav-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-BottomNav-states) | BottomNav, every state | 1800 × 424 | 2 | 3.6 |
| [Stepper](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Stepper) | Stepper | 159 × 40 |  | 3.4b |
| [Stepper-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Stepper-states) | Stepper, every state | 1808 × 379 | 2 | 3.4b |
| [StockRow](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-StockRow) |  | 760 × 58 |  | 3.7c |
| [StockRow-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-StockRow-states) | StockRow, every state | 1800 × 3530 | 6 | 3.7c |
| [MoreMenu](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-MoreMenu) | MoreMenu | 272 × 244 |  | 3.5a |
| [MoreMenu-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-MoreMenu-states) | MoreMenu, every state | 2880 × 1228 | 2 | 3.5a |
| [AppBrand](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-AppBrand) | AppBrand | 295 × 40 |  | 3.7a |
| [AppBrand-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-AppBrand-states) | AppBrand, every state | 1520 × 123 |  | 3.7a |
| [MotionCase](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-MotionCase) | MotionCase | 408 × 350 |  |  |
| [HelpLink](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-HelpLink) | HelpLink | 40 × 40 |  | 3.5a |
| [HelpLink-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-HelpLink-states) | HelpLink, every state | 976 × 123 |  | 3.5a |
| [PickList](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-PickList) | PickList | 320 × 194 |  | 3.5b |
| [PickList-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-PickList-states) | PickList, every state | 2200 × 1019 | 2 | 3.5b |
| [SyncBadge](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-SyncBadge) | SyncBadge | 40 × 40 |  | 3.7a |
| [SyncBadge-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-SyncBadge-states) | SyncBadge, every state | 2880 × 610 | 2 | 3.7a |
| [Spinner](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Spinner) | Spinner | 40 × 40 |  | 3.4a |
| [Spinner-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Spinner-states) | Spinner, every state | 920 × 123 |  | 3.4a |
| [Check](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Check) | Check | 106 × 40 |  | 3.4b |
| [Check-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Check-states) | Check, every state | 2064 × 500 | 2 | 3.4b |
| [Roll](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Roll) | Roll, a number that changes | 80 × 40 |  |  |
| [Icon](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Icon) | Icon | 40 × 40 |  | 3.4a |
| [Icon-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Icon-states) | Icon, every state | 1520 × 332 |  | 3.4a |
| [SyncPanel](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-SyncPanel) | SyncPanel | 432 × 437 |  | 3.7a |
| [SyncPanel-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-SyncPanel-states) | SyncPanel, every state | 2848 × 2045 | 4 | 3.7a |
| [Tabs](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Tabs) | Tabs | 300 × 40 |  | 3.4b |
| [Tabs-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Tabs-states) | Tabs, every state | 1240 × 827 |  | 3.4b |
| [AppMenu](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-AppMenu) | AppMenu | 372 × 384 |  | 3.7a |
| [AppMenu-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-AppMenu-states) | AppMenu, every state | 1696 × 1998 | 4 | 3.7a |
| [Calendar](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Calendar) | Calendar | 320 × 246 |  | 3.4b |
| [Calendar-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Calendar-states) | Calendar, every state | 1720 × 421 | 2 | 3.4b |
| [Notice](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Notice) | Notice | 440 × 56 |  | 3.5b |
| [Notice-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Notice-states) | Notice, every state | 1648 × 587 | 2 | 3.5b |
| [InlineName](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-InlineName) | InlineName | 240 × 40 |  | 3.5b |
| [InlineName-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-InlineName-states) | InlineName, every state | 1720 × 347 | 2 | 3.5b |
| [Chip](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Chip) | Chip | 63 × 40 |  | 3.4a |
| [Chip-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Chip-states) | Chip, every state | 1536 × 355 |  | 3.4a |
| [Bird](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Bird) | Bird | 266 × 207 |  | 3.5b |
| [Logo](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Logo) | Logo | 96 × 96 |  | 3.5b |
| [Logo-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Logo-states) | Logo, every size | 1520 × 290 |  | 3.5b |
| [Tag](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Tag) | Tag | 85 × 40 |  | 3.4a |
| [Tag-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Tag-states) | Tag, every state | 1560 × 118 |  | 3.4a |
| [BrandField](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-BrandField) | BrandField | 240 × 40 |  | 3.5b |
| [BrandField-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-BrandField-states) | BrandField, every state | 1720 × 936 | 2 | 3.5b |
| [Choices](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Choices) | Choices | 460 × 278 |  | 3.4b |
| [Choices-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Choices-states) | Choices, every state | 2000 × 439 | 2 | 3.4b |
| [DeviceRow](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-DeviceRow) | DeviceRow | 340 × 56 |  | 3.7a |
| [DeviceRow-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-DeviceRow-states) | DeviceRow, every state | 1600 × 273 |  | 3.7a |
| [StateCell](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-StateCell) | StateCell | 160 × 40 |  | 3.7c |
| [StateCell-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-StateCell-states) | StateCell, every state | 2300 × 115 | 2 | 3.7c |
| [Shortcuts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Shortcuts) | Shortcuts | 880 × 709 |  | lane E |
| [Tooltip](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Tooltip) | Tooltip | 216 × 40 |  | 3.5a |
| [Tooltip-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Tooltip-states) | Tooltip, every state | 1240 × 220 |  | 3.5a |
| [NoteSign](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-NoteSign) | NoteSign | 40 × 52 |  | 3.7c |
| [NoteSign-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-NoteSign-states) | NoteSign, every state | 1760 × 148 | 2 | 3.7c |
| [SourceChip](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-SourceChip) | SourceChip | 108 × 40 |  | 3.5b |
| [SourceChip-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-SourceChip-states) | SourceChip, every state | 1656 × 291 | 2 | 3.5b |
| [SidePanel](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-SidePanel) | SidePanel | 372 × 152 |  | 3.7a |
| [SidePanel-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-SidePanel-states) | SidePanel, every state | 2360 × 2619 | 4 | 3.7a |
| [StockMeter](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-StockMeter) | StockMeter | 176 × 40 |  | 3.5b |
| [StockMeter-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-StockMeter-states) | StockMeter, every state | 1900 × 712 | 2 | 3.5b |
| [HuePicker](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-HuePicker) | HuePicker | 256 × 40 |  | 3.7c |
| [HuePicker-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-HuePicker-states) | HuePicker, every state | 1700 × 762 | 2 | 3.7c |
| [BuyButtons](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-BuyButtons) | BuyButtons | 276 × 40 |  | 3.7c |
| [BuyButtons-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-BuyButtons-states) | BuyButtons, every state | 1920 × 336 | 2 | 3.7c |
| [Popover](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Popover) | Popover | 288 × 97 |  | 3.5a |
| [Popover-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Popover-states) | Popover, every state | 1440 × 202 |  | 3.5a |
| [Dialog](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Dialog) | Dialog | 520 × 162 |  | 3.5a |
| [Dialog-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Dialog-states) | Dialog, every state | 2880 × 2254 | 4 | 3.5a |
| [Meter](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Meter) | Meter | 240 × 40 |  | 3.5b |
| [Meter-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Meter-states) | Meter, every state | 1800 × 568 | 2 | 3.5b |
| [InlineText](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-InlineText) | InlineText | 280 × 40 |  | 3.5b |
| [InlineText-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-InlineText-states) | InlineText, every state | 1760 × 494 | 2 | 3.5b |
| [QuickFilters](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-QuickFilters) | QuickFilters | 208 × 230 |  | 3.7c |
| [QuickFilters-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-QuickFilters-states) | QuickFilters, every state | 2000 × 863 | 2 | 3.7c |
| [MatchMeter](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-MatchMeter) | MatchMeter | 112 × 40 |  | 3.5b |
| [MatchMeter-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-MatchMeter-states) | MatchMeter, every state | 1240 × 115 |  | 3.5b |
| [Choice](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Choice) | Choice | 410 × 40 |  | 3.4b |
| [Choice-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Choice-states) | Choice, every state | 1100 × 1046 |  | 3.4b |
| [ReadinessStrip](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ReadinessStrip) | ReadinessStrip | 560 × 40 |  | 3.7c |
| [ReadinessStrip-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ReadinessStrip-states) | ReadinessStrip, every state | 1360 × 516 |  | 3.7c |
| [StatusSign](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-StatusSign) | StatusSign | 40 × 40 |  | 3.7a |
| [StatusSign-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-StatusSign-states) | StatusSign, every state | 2160 × 429 | 2 | 3.7a |
| [SpecialDiagram](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-SpecialDiagram) | SpecialDiagram | 160 × 160 |  | 3.7c |
| [SpecialDiagram-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-SpecialDiagram-states) | SpecialDiagram, every state | 2240 × 1032 | 2 | 3.7c |
| [StatsPanel](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-StatsPanel) | StatsPanel | 276 × 528 |  | lane F |
| [StatsPanel-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-StatsPanel-states) | StatsPanel, every state | 2000 × 1619 | 4 | lane F |
| [ThemePick](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ThemePick) | ThemePick | 300 × 108 |  | 3.7a |
| [ThemePick-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ThemePick-states) | ThemePick, every state | 1488 × 383 |  | 3.7a |
| [Sheet](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Sheet) | Sheet | 412 × 188 |  | 3.5a |
| [Sheet-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Sheet-states) | Sheet, every state | 2800 × 1317 | 2 | 3.5a |
| [FileCard](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-FileCard) | FileCard | 940 × 130 |  | lane B |
| [FileCard-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-FileCard-states) | FileCard, every state | 1880 × 1662 | 4 | lane B |
| [PeriodBar](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-PeriodBar) | PeriodBar | 380 × 80 |  | lane F |
| [PeriodBar-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-PeriodBar-states) | PeriodBar, every state | 1456 × 469 |  | lane F |
| [Zoom](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Zoom) | Zoom | 146 × 40 |  | 3.7a |
| [Zoom-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Zoom-states) | Zoom, every state | 2040 × 124 | 2 | 3.7a |
| [OwnStock](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-OwnStock) | OwnStock | 260 × 130 |  | 3.7c |
| [OwnStock-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-OwnStock-states) | OwnStock, every state | 2000 × 1116 | 2 | 3.7c |
| [ColourTable](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ColourTable) | ColourTable | 760 × 192 |  | 3.7c |
| [ColourTable-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ColourTable-states) | ColourTable, every state | 2048 × 1423 | 2 | 3.7c |
| [AccountPanel](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-AccountPanel) | AccountPanel | 372 × 518 |  | lane D |
| [AccountPanel-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-AccountPanel-states) | AccountPanel, every state | 1760 × 537 | 2 | lane D |
| [StatusSelect](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-StatusSelect) | StatusSelect | 228 × 40 |  | 3.7a |
| [StatusSelect-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-StatusSelect-states) | StatusSelect, every state | 2200 × 1159 | 2 | 3.7a |
| [AmountRow](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-AmountRow) | AmountRow | 420 × 54 |  | 3.7c |
| [AmountRow-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-AmountRow-states) | AmountRow, every state | 1896 × 445 | 2 | 3.7c |
| [CheckList](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-CheckList) | CheckList | 372 × 1158 |  |  |
| [MaterialTile](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-MaterialTile) | MaterialTile | 130 × 156 |  | 3.7c |
| [MaterialTile-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-MaterialTile-states) | MaterialTile, every state | 1748 × 764 | 2 | 3.7c |
| [Tree](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Tree) | Tree | 208 × 280 |  | 3.5b |
| [Tree-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Tree-states) | Tree, every state | 1900 × 1511 | 2 | 3.5b |
| [Select](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Select) | Select | 180 × 40 |  |  |
| [Select-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Select-states) | Select, every state | 2256 × 1040 | 2 |  |
| [PrintPreview](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-PrintPreview) | PrintPreview | 656 × 634 |  |  |
| [ListRow](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ListRow) | ListRow | 640 × 76 |  | 3.7b |
| [ListRow-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ListRow-states) | ListRow, every state | 1520 × 1286 |  | 3.7b |
| [ListHead](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ListHead) | ListHead | 808 × 84 |  | 3.7a |
| [ListHead-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ListHead-states) | ListHead, every state | 2160 × 906 | 2 | 3.7a |
| [Tile](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Tile) | Tile | 200 × 256 |  | 3.7b |
| [Tile-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Tile-states) | Tile, every state | 2580 × 562 | 2 | 3.7b |
| [TopCard](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-TopCard) | TopCard | 208 × 161 |  | 3.7b |
| [TopCard-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-TopCard-states) | TopCard, every state | 1840 × 918 | 2 | 3.7b |
| [Preview](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Preview) | Preview | 200 × 250 |  | 3.5b |
| [Preview-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Preview-states) | Preview, every state | 1520 × 603 |  | 3.5b |
| [UsesList](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-UsesList) | UsesList | 300 × 182 |  | 3.7b |
| [UsesList-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-UsesList-states) | UsesList, every state | 2160 × 279 | 2 | 3.7b |
| [MaterialPanel](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-MaterialPanel) | MaterialPanel | 328 × 780 |  | 3.7c |
| [MaterialPanel-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-MaterialPanel-states) | MaterialPanel, every state | 1520 × 2772 | 2 | 3.7c |
| [FocusRow](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-FocusRow) | FocusRow | 380 × 92 |  | 3.7b |
| [FocusRow-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-FocusRow-states) | FocusRow, every state | 1720 × 347 | 2 | 3.7b |
| [ToolBar](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ToolBar) | ToolBar | 1012 × 48 |  | lane E |
| [ToolBar-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ToolBar-states) | ToolBar, every state | 2152 × 245 | 2 | lane E |
| [Chart](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Chart) | Chart | 1080 × 760 |  | task E1 |
| [Chart-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Chart-states) | Chart, every state | 2176 × 411 | 2 | task E1 |
| [ProjectHead](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ProjectHead) | ProjectHead | 786 × 322 |  | lane B |
| [ProjectHead-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ProjectHead-states) | ProjectHead, every state | 1700 × 820 | 2 | lane B |
| [KeyIcon](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-KeyIcon) | KeyIcon | 44 × 44 |  | 3.4b |
| [KeyIcon-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-KeyIcon-states) | KeyIcon, every state | 1280 × 237 |  | 3.4b |
| [KeyForm](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-KeyForm) | KeyForm | 368 × 3370 | 3 | lane E |
| [NowTool](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-NowTool) | NowTool | 368 × 95 |  | lane E |
| [KeyForm-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-KeyForm-states) | KeyForm, every state | 1664 × 932 | 2 | lane E |
| [SymbolPick](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-SymbolPick) | SymbolPick | 344 × 336 |  | lane E |
| [Editor](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Editor) | Editor | 1440 × 900 |  | task E1 |
| [NewPattern](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-NewPattern) | NewPattern | 820 × 753 |  | lane H |
| [MirrorFrom](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-MirrorFrom) | MirrorFrom | 520 × 426 |  | lane H |
| [ProjectLine](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ProjectLine) | ProjectLine | 260 × 40 |  | 3.7b |
| [ProjectLine-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ProjectLine-states) | ProjectLine, every state | 1240 × 300 |  | 3.7b |
| [LogToday](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-LogToday) | LogToday | 332 × 76 |  | 3.7b |
| [LogToday-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-LogToday-states) | LogToday, every state | 1760 × 940 | 2 | 3.7b |
| [SourcePick](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-SourcePick) | SourcePick | 198 × 40 |  | 3.4b |
| [SourcePick-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-SourcePick-states) | SourcePick, every state | 1240 × 230 |  | 3.4b |
| [GetRow](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-GetRow) | GetRow | 760 × 60 |  | 3.7c |
| [GetRow-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-GetRow-states) | GetRow, every state | 1648 × 3751 | 6 | 3.7c |
| [OrderButton](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-OrderButton) | OrderButton | 160 × 40 |  | 3.7c |
| [OrderButton-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-OrderButton-states) | OrderButton, every state | 1760 × 427 | 2 | 3.7c |
| [Group](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Group) | Group | 560 × 40 |  | 3.7a |
| [Group-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Group-states) | Group, every state | 1760 × 1008 | 2 | 3.7a |
| [LinkRow](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-LinkRow) | LinkRow | 340 × 60 |  | 3.7a |
| [LinkRow-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-LinkRow-states) | LinkRow, every state | 1640 × 690 | 2 | 3.7a |
| [PlanCard](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-PlanCard) | PlanCard | 400 × 153 |  | lane D |
| [PlanCard-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-PlanCard-states) | PlanCard, every state | 1856 × 476 | 2 | lane D |
| [DayRow](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-DayRow) | DayRow | 760 × 62 |  | lane B |
| [DayRow-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-DayRow-states) | DayRow, every state | 1648 × 1176 | 2 | lane B |
| [Facts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Facts) | Facts | 320 × 77 |  | 3.7a |
| [Facts-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Facts-states) | Facts, every state | 1560 × 645 |  | 3.7a |
| [Figures](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Figures) | Figures | 380 × 220 |  | 3.7a |
| [Figures-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Figures-states) | Figures, every state | 1648 × 919 | 2 | 3.7a |
| [MonthPictures](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-MonthPictures) | MonthPictures | 700 × 807 |  | lane F |
| [MonthPictures-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-MonthPictures-states) | MonthPictures, every state | 2992 × 1550 | 3 | lane F |
| [Graph](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Graph) | Graph | 348 × 240 |  | 3.7a |
| [Graph-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Graph-states) | Graph, every state | 2000 × 1411 | 2 | 3.7a |
| [ShareCard](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ShareCard) | ShareCard | 300 × 533 |  | lane B |
| [ShareCard-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-ShareCard-states) | ShareCard, every state | 2784 × 1691 | 4 | lane B |
| [BrandMenu](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-BrandMenu) | BrandMenu | 328 × 406 |  |  |
| [BrandMenu-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-BrandMenu-states) | BrandMenu, every state | 2256 × 1000 | 2 |  |

## Shared screen pieces

[The page on the canvas](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#page-patterns)

| Board | What it shows | Size | Pieces | Built in |
|---|---|---|---|---|
| [P-frame-laptop](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-frame-laptop) | Laptop | 1440 × 900 |  | 3.7a |
| [P-frame-tablet](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-frame-tablet) | Tablet: open a project, go back | 834 × 1112 |  | 5.1 |
| [P-frame-tablet-one](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-frame-tablet-one) | Tablet: the project's own page (a sample) | 834 × 1112 |  | 5.1 |
| [P-frame-phone](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-frame-phone) | Phone: open a project, go back | 412 × 915 |  | 5.1 |
| [P-list-laptop](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-list-laptop) | Laptop: search, Gallery, List | 1100 × 720 |  | 3.7b |
| [P-list-phone](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-list-phone) | Phone: the views are in Filters | 412 × 915 |  | 3.7b |
| [P-card-laptop](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-card-laptop) | Laptop: 32 between, 24 inside | 1100 × 560 |  | 3.7b |
| [P-card-phone](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-card-phone) | Phone: one column, 16 and 16 | 412 × 915 |  | 3.7b |
| [P-panel-laptop](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-panel-laptop) | Laptop: beside the list, always in one place | 1240 × 860 |  | 3.7a |
| [P-panel-phone](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-panel-phone) | Phone: tap a colour's name | 412 × 915 |  | 3.7a |
| [P-table-laptop](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-table-laptop) | Laptop | 1000 × 380 |  | 3.7c |
| [P-table-phone](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-table-phone) | Phone: ⋯ holds what the columns did | 412 × 915 |  | 3.7c |
| [P-dialog-laptop](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-dialog-laptop) | Laptop: in the middle, New project in three steps | 1100 × 800 |  | 3.5a |
| [P-dialog-phone](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-dialog-phone) | Phone: from the bottom, the same three steps | 412 × 915 |  | 3.5a |
| [P-menu-laptop](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-menu-laptop) | Laptop: by its button | 1000 × 480 |  | 3.5a |
| [P-menu-phone](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-menu-phone) | Phone: the same items, 48 high | 412 × 915 |  | 3.5a |
| [P-toast-laptop](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-toast-laptop) | Laptop: bottom middle, 24 from the edge | 1000 × 520 |  | 3.5a |
| [P-toast-phone](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-toast-phone) | Phone: 12 above the bottom bar | 412 × 915 |  | 3.5a |
| [P-wait-laptop](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-wait-laptop) | Loading, laptop | 900 × 560 |  | 3.5b |
| [P-wait-phone](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-wait-phone) | Loading, phone | 412 × 915 |  | 3.5b |
| [P-wait-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-wait-states) | Empty and error, laptop and phone | 2216 × 559 | 2 | 3.5b |

## 1 Projects, New project

[The page on the canvas](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#page-b1)

| Board | What it shows | Size | Pieces | Built in |
|---|---|---|---|---|
| [S1-projects-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S1-projects-web) | PG01 · PL05 · web · Projects: change the grouping, press a status or a maker, drag a project | 1440 × 900 |  | A1 |
| [S1-new-web-dark](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S1-new-web-dark) | PL12 · web · Over the page, dark (550) | 1440 × 1100 |  | A2 |
| [S1-projects-phone-long](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S1-projects-phone-long) | PG01 · phone · Everything, scrolled out | 412 × 1769 | 2 | M1 |
| [S1-projects-tablet](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S1-projects-tablet) | PG01 · tablet · Projects | 834 × 1112 |  | M1 |
| [S1-projects-web-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S1-projects-web-parts) | PG01 · PL01–PL06 · PL08 · PL09 · web · Projects: only what changes | 3000 × 7106 | 18 | A1 |
| [S1-projects-phone-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S1-projects-phone-parts) | PG01 · PL01–PL09 · phone · Projects: only what changes | 2284 × 2558 | 4 | M1 |
| [S1-new-phone-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S1-new-phone-parts) | PL10–PL12 · phone · New project, step by step: only what changes | 1832 × 2488 | 4 |  |
| [S1-new-web-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S1-new-web-parts) | PL10–PL12 · web · New project, step by step: only what changes | 2004 × 3026 | 6 | A2 |

## 2 A project

[The page on the canvas](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#page-b2)

| Board | What it shows | Size | Pieces | Built in |
|---|---|---|---|---|
| [S2-project-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-project-web) | PG02 · PJ01–PJ03 · PJ15 · web · Progress | 1440 × 1042 |  | B1 |
| [S2-project-web-dark](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-project-web-dark) | PG02 · web · Dark (550), by week | 1440 × 1042 |  | B1 |
| [S2-project-web-themes](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-project-web-themes) | PG02 · web · every theme, by week | 7600 × 2320 | 12 | B1 |
| [S2-project-web-dialogs](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-project-web-dialogs) | PJ01 · PJ04–PJ05 · PJ07–PJ14 · PJ16 · PJ17 · web · A project: menus and dialogs | 2264 × 6696 | 10 | B2 |
| [S4-celebrate-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S4-celebrate-web) | PL13 · web · Finished: congratulations | 1440 × 1042 |  | B3 |
| [S2-finish-phone](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-finish-phone) | PL13 · phone · Finished: congratulations | 412 × 915 |  | M2 |
| [S2-project-phone-long](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-project-phone-long) | PJ02 · phone · Progress, scrolled out | 412 × 1445 |  | M2 |
| [S2-project-phone-dark](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-project-phone-dark) | PJ08 · phone · Dark (550) | 412 × 915 |  | M2 |
| [S2-project-tablet](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-project-tablet) | PG02 · tablet · Materials | 834 × 1112 |  | M2 |
| [S2-project-phone-diary](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-project-phone-diary) | PJ07 · phone · Diary, scrolled out | 412 × 1102 |  | M2 |
| [S2-finish-web-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-finish-web-parts) | PL13 · PL14 · PJ17 · web · A finished project: only what changes | 1784 × 1672 | 4 | B3 |
| [S2-project-web-diary](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-project-web-diary) | PJ07 · web · Diary | 1440 × 1042 |  | B1 |
| [S2-project-web-kitted](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-project-web-kitted) | PJ08 · web · Not started, everything is there: mark it as kitted | 1440 × 1042 |  | B1 |
| [S2-project-phone-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-project-phone-parts) | PG02 · PJ01–PJ03 · PJ07–PJ09 · PJ13–PJ15 · phone · A project: only what changes | 2284 × 3770 | 6 | M2 |
| [S2-project-web-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-project-web-parts) | PG02 · PJ01–PJ03 · PJ07–PJ09 · PJ13–PJ15 · web · A project: only what changes | 2544 × 6828 | 10 | B1 |
| [S2-project-phone-sheets](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S2-project-phone-sheets) | PJ01 · PJ04–PJ05 · PJ07–PJ12 · PJ16 · PJ17 · PL14 · phone · A project: sheets | 2736 × 2060 | 4 | M2 |

## 3 Floss, beads, fabrics, stitches

[The page on the canvas](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#page-b3)

| Board | What it shows | Size | Pieces | Built in |
|---|---|---|---|---|
| [S3-floss-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S3-floss-web) | PG05 · MT01 · MT02 · MT04 · MT06 · web · Stash | 1440 × 1000 |  | C1 |
| [S3-floss-web-dark](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S3-floss-web-dark) | PG05 · web · Dark (550), one hue, by colour | 1440 × 1000 |  | C1 |
| [S6-stitches-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S6-stitches-web) | PG18 · web · Special stitches, one’s own open | 1440 × 1000 |  | C5 |
| [S6-stitches-web-dark](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S6-stitches-web-dark) | PG18 · web · Dark (550), a built-in one open | 1440 × 1000 |  | C5 |
| [S3-floss-phone](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S3-floss-phone) | PG05 · MT06 · phone · Stash | 412 × 915 |  | M3 |
| [S3-floss-phone-dark](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S3-floss-phone-dark) | PG05 · phone · Dark (550) | 412 × 915 |  | M3 |
| [S3-floss-tablet](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S3-floss-tablet) | PG05 · tablet · Stash | 834 × 1112 |  | M3 |
| [S6-stitches-web-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S6-stitches-web-parts) | PG18 · ED29 · web · Special stitches: only what changes | 3024 × 3990 | 9 | C5 |
| [S3-stash-phone-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S3-stash-phone-parts) | PG05–PG07 · MT01–MT02 · MT06–MT07 · phone · Floss, beads, fabrics: only what changes | 2284 × 2708 | 4 | M3 |
| [S3-beads-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S3-beads-web) | PG06 · MT04 · MT06 · web · Stash | 1440 × 1000 |  | C3 |
| [S3-fabrics-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S3-fabrics-web) | PG07 · MT05 · MT06 · web · Stash | 1440 × 1066 |  | C3 |
| [S3-stash-web-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S3-stash-web-parts) | PG05–PG07 · MT01–MT07 · MT11 · web · Floss, beads, fabrics: only what changes | 3024 × 6848 | 15 | C2 |
| [S3-stash-phone-sheets](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S3-stash-phone-sheets) | MT04–MT07 · MT09–MT12 · phone · Whole sheets | 2736 × 2133 | 4 | M3 |
| [S3-stash-web-dialogs](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S3-stash-web-dialogs) | MT04 · MT06 · MT07 · MT09–MT12 · web · Menus and dialogs | 2604 × 4494 | 8 | C4 |

## 4 Stats and sharing

[The page on the canvas](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#page-b4)

| Board | What it shows | Size | Pieces | Built in |
|---|---|---|---|---|
| [S4-stats-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S4-stats-web) | PG03 · PJ18 · web · My year | 1440 × 1735 | 2 | F1 |
| [S4-stats-web-dark](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S4-stats-web-dark) | PG03 · web · Dark (550) | 1440 × 1735 | 2 | F1 |
| [S4-stats-web-month](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S4-stats-web-month) | PG04 · web · My month: point at a project or a day, switch the period | 1440 × 1376 |  | F1 |
| [S4-share-web-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S4-share-web-parts) | PG03 · PG04 · web · A picture to share: only what changes | 2604 × 1578 | 2 | F2 |
| [S4-stats-phone-all](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S4-stats-phone-all) | PG03 · PJ18 · phone · My year, scrolled out | 412 × 3185 | 3 | M4 |
| [S4-stats-phone-dark](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S4-stats-phone-dark) | PG04 · phone · Dark (550) | 412 × 915 |  | M4 |
| [S4-stats-tablet](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S4-stats-tablet) | PG04 · tablet · My month | 834 × 1112 |  |  |
| [S4-stats-web-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S4-stats-web-parts) | PG03 · PG04 · web · My year, my month: only what changes | 3271 × 5257 | 12 | F1 |
| [S4-stats-phone-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S4-stats-phone-parts) | PG03–PG04 · phone · Stats and sharing: only what changes | 2232 × 4977 | 8 | M4 |

## 5 Account and sync

[The page on the canvas](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#page-b5)

| Board | What it shows | Size | Pieces | Built in |
|---|---|---|---|---|
| [S5-account-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S5-account-web) | PG08 · AP10 · web · Account | 1440 × 1000 |  | D1 |
| [S5-account-web-dark](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S5-account-web-dark) | PG08 · AP10 · web · Dark (550), Pro, room nearly full | 1440 × 1000 |  | D1 |
| [S5-sync-web-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S5-sync-web-parts) | AP08 · AP12 · AP13 · AP17 · web · Sync: the panel, the badge, dialogs | 2384 × 2229 | 4 | D3 |
| [S5-me-phone-all](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S5-me-phone-all) | PG08 · AP02 · AP04 · AP10 · phone · Я, scrolled out | 412 × 2050 | 2 | M5 |
| [S5-me-phone-dark](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S5-me-phone-dark) | PG08 · phone · Dark (550), a problem | 412 × 915 |  | M5 |
| [S5-me-tablet](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S5-me-tablet) | PG08 · AP02 · tablet · Я | 834 × 1267 |  | M5 |
| [S5-account-web-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S5-account-web-parts) | PG08 · AP01 · AP04–AP05 · AP09–AP10 · AP18–AP19 · AP22 · web · Account: only what changes | 3004 × 1552 | 3 | D1 |
| [S5-me-phone-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S5-me-phone-parts) | PG08 · AP02 · AP04 · AP05 · AP10 · AP18–AP22 · phone · Я: only what changes | 2284 × 1211 | 2 | M5 |
| [S5-signin-web-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S5-signin-web-parts) | AP06–AP07 · AP09 · AP11 · AP14 · web · Sign in, delete, no room, what’s new | 2264 × 1497 | 2 | D2 |
| [S5-sync-phone](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S5-sync-phone) | AP12 · AP13 · phone · Sync, this device | 2284 × 2482 | 4 | M5 |

## 6 Designs, check

[The page on the canvas](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#page-b6)

| Board | What it shows | Size | Pieces | Built in |
|---|---|---|---|---|
| [P-designs-laptop](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-designs-laptop) | PG17 · MD01–MD03 · web · My designs, by designer: press a designer, switch the view | 1440 × 900 |  | G1 |
| [S6-designs-web-dark](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S6-designs-web-dark) | PG17 · web · Dark (550), many designers | 1440 × 900 |  | G1 |
| [S6-check-web-marks](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S6-check-web-marks) | PG19 · web · Half way: an issue with a note, several apps | 1440 × 1000 |  | G2 |
| [S6-check-web-dark](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S6-check-web-dark) | PG19 · web · Dark (550), an item open | 1440 × 1000 |  | G2 |
| [S6-check-web-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S6-check-web-parts) | PG19 · web · Check a reader app: only what changes | 2760 × 2087 | 4 | G2 |
| [S6-designs-web-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S6-designs-web-parts) | PG17 · MD01–MD06 · web · My designs: only what changes | 3024 × 5060 | 12 | G1 |

## 7 Landing, help, texts, admin

[The page on the canvas](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#page-b7)

| Board | What it shows | Size | Pieces | Built in |
|---|---|---|---|---|
| [S7-landing-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S7-landing-web) | PG09 · web · Landing | 1440 × 8100 | 6 | I3 |
| [S7-help-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S7-help-web) | PG12 · web · Help | 1440 × 4692 | 4 | I1 |
| [S7-help-web-page](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S7-help-web-page) | PG13 · web · A help page, dark (550) | 1440 × 1477 |  | I1 |
| [S7-support-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S7-support-web) | PG14 · web · Something went wrong? | 1440 × 1000 |  | I1 |
| [S7-privacy-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S7-privacy-web) | PG15 · web · Privacy policy | 1440 × 2637 | 2 | I1 |
| [S7-usage-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S7-usage-web) | PG20 · web · Usage statistics | 1440 × 1000 |  | I2 |
| [S7-access-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S7-access-web) | PG21 · web · Access | 1440 × 1000 |  | I2 |
| [S7-admin-web-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S7-admin-web-parts) | PG20 · PG21 · web · Usage, access: only what changes | 3464 × 1186 | 3 | I2 |
| [S7-help-web-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S7-help-web-parts) | PG10 · PG12 · web · Start, searching the help: only what changes | 3024 × 752 | 3 | I1 |
| [S7-texts-phone-parts](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S7-texts-phone-parts) | PG12–PG15 · phone · Help, texts | 2706 × 2558 | 4 |  |

## 8 Editor

[The page on the canvas](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#page-b8)

| Board | What it shows | Size | Pieces | Built in |
|---|---|---|---|---|
| [P-editor-laptop](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-editor-laptop) | PG16 · ED01 · ED07 · ED08 · ED12 · web · Editor | 1440 × 900 |  | E1 |
| [S8-editor-dark](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-editor-dark) | PG16 · ED09 · ED12 · web · Dark (550): a selection | 1440 × 900 |  | E1 |
| [S8-editor-themes](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-editor-themes) | PG16 · ED09 · ED12 · web · every theme: a selection | 7600 × 2036 | 12 | E1 |
| [S8-stage-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-stage-web) | ED09 · ED10 · ED11 · web · On the chart | 2388 × 2878 | 4 | E1 |
| [S8-side-key](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-side-key) | ED12 · ED13 · ED14 · web · What I draw with, the key | 1656 × 1689 | 4 | E2 |
| [S8-side-refs](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-side-refs) | ED15 · ED16 · web · References, checks | 1656 × 1938 | 4 | E2 |
| [P-key-kinds](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-P-key-kinds) | ED23 · ED24 · ED28 · web · The key form, every kind | 1592 × 4502 | 4 | E3 |
| [S8-editor-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-editor-states) | PG16 · ED01 · ED07 · ED08 · ED13 · web · States | 2644 × 1295 | 2 | E1 |
| [S8-special-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-special-web) | ED09 · ED14 · web · Special stitches: the picker and the eraser | 1656 × 438 | 2 |  |
| [S8-side-material](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-side-material) | ED17 · ED18 · ED19 · web · Totals, fabric, grid | 1656 × 1817 | 4 | E2 |
| [S8-side-info](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-side-info) | ED20 · ED21 · ED22 · web · What it uses, information, versions | 1656 × 2385 | 4 | E2 |
| [S8-hints-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-hints-web) | ED01 · ED07 · ED12 · web · Hints, and the editor’s own keys | 1504 × 957 |  | E1 |
| [S8-status-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-status-web) | ED08 · web · The bar under the chart | 1504 × 1593 |  | E1 |
| [S8-tips-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-tips-web) | AP15 · AP16 · web · Tip of the day, the guide | 2024 × 562 | 2 | E4 |
| [S8-editor-menus](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-editor-menus) | ED01–ED06 · ED09 · web · Menus of the editor | 2576 × 1238 | 2 | E1 |
| [S8-side-short](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-side-short) | ED12 · ED13 · web · The whole side panel, a short key | 1656 × 940 | 2 | E2 |
| [S8-key-more](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-key-more) | ED23–ED28 · web · The key form: symbols, brands, blends | 2544 × 1918 | 4 | E3 |
| [S8-key-draw](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S8-key-draw) | ED27 · web · Draw your own symbol | 1384 × 1133 |  | E3 |

## 9 Editor: dialogs

[The page on the canvas](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#page-b9)

| Board | What it shows | Size | Pieces | Built in |
|---|---|---|---|---|
| [S9-print-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S9-print-web) | ED31 · web · Print | 2904 × 3930 | 9 | H2 |
| [S9-straighten-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S9-straighten-web) | ED36 · web · Straighten a photo, full screen | 2368 × 2008 | 4 | H1 |
| [S9-pdf-chart-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S9-pdf-chart-web) | ED48 · web · A chart read from a PDF, step by step | 3136 × 1810 | 6 | H2 |
| [S9-pdf-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S9-pdf-web) | ED47 · ED49 · web · A PDF: before reading it, its pages | 2304 × 859 | 2 | H2 |
| [S9-picture-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S9-picture-web) | ED37 · ED40 · ED44 · web · A picture | 2304 × 935 | 2 | H1 |
| [S9-files-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S9-files-web) | ED41–ED43 · ED45 · ED46 · ED51 · web · Files | 2004 × 1761 | 4 | H1 |
| [S9-size-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S9-size-web) | ED32–ED35 · ED38 · ED39 · web · Size, cells, the key | 2864 × 1141 | 2 | H1 |
| [S9-new-web](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-S9-new-web) | ED30 · web · New design | 1744 × 1462 | 2 | H1 |

## Logo, storks, start pattern

[The page on the canvas](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#page-brand)

| Board | What it shows | Size | Pieces | Built in |
|---|---|---|---|---|
| [Brand-logo](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Brand-logo) | The logo: the soaring stork | 2080 × 1230 | 2 |  |
| [Brand-logo-themes](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Brand-logo-themes) | The logo in the ten looks, nothing behind it | 2080 × 1280 | 2 |  |
| [Idea-empty-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Idea-empty-states) | To approve · Empty and error places, now and after (31 Dec) | 2280 × 4000 | 6 |  |
| [Brand-stork-suite](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Brand-stork-suite) | The storks of the empty and error pages, large and small | 2080 × 3481 | 6 |  |
| [Brand-start-pattern](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Brand-start-pattern) | The start pattern: “Лелека”, with every kind of stitch | 1500 × 1200 |  |  |

## Storks: discarded ideas (history)

[The page on the canvas](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#page-3f2a63797740)

| Board | What it shows | Size | Pieces | Built in |
|---|---|---|---|---|
| [Brand-storks](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Brand-storks) | Discarded ideas, history · the first page storks (26 Dec), still in the app until the new ones are built | 2080 × 680 | 2 |  |
| [Idea-stork-stories](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Idea-stork-stories) | Discarded ideas, history · 1, new poses and stories (29 Dec) | 2080 × 4624 | 8 |  |
| [Idea-stork-suite](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Idea-stork-suite) | Discarded ideas, history · 2, ten storks (29 Dec) | 2080 × 3990 | 6 |  |
| [Idea-stork-suite-2](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Idea-stork-suite-2) | Discarded ideas, history · 3, five for each place (30 Dec); only A3, B5, C1, D2, E1 were taken | 2080 × 3687 | 6 |  |
| [Idea-stork-small](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Idea-stork-small) | Discarded ideas, history · 4, small ones (30 Dec); only B5.2, C1.2, D2.2, E1.1 were taken | 2080 × 2349 | 4 |  |
| [Idea-stork-chosen](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Idea-stork-chosen) | Chosen, not discarded · the finished suite; its copy is on “Logo, storks, start pattern” | 2080 × 3481 | 6 |  |
| [Idea-stork-pairs](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Idea-stork-pairs) | Discarded ideas, history · 5, the bird and one thing (30 Dec); only F1, G5, H5 were taken | 2080 × 2031 | 4 |  |
| [Idea-stork-match](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Idea-stork-match) | Discarded ideas, history · 6, nothing matches, large (31 Dec); only J4 was taken | 2080 × 2500 | 4 |  |
