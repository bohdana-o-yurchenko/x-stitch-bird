---
name: пташечка
description: "Cross-stitch and bead designs, from paper to a finished piece: one flat ground, one floss colour, the embroidery leads."
colors:
  accent: "#466710"
  on-accent: "#f6f9ec"
  sel: "#d3e3ab"
  bg: "#f6f9ec"
  float: "#f6f9ec"
  p-deep: "#e9f2d1"
  fill: "rgba(99, 131, 1, 0.102)"
  fill-solid: "#e7edd4"
  surface2: "#dbe6c0"
  ink: "#1f2616"
  muted: "#535c42"
  l1: "rgba(60, 84, 20, .17)"
  soft: "rgba(60, 84, 20, .11)"
  mid: "rgba(60, 84, 20, .19)"
  line2: "#c4cca7"
  outline: "#7b8265"
  danger: "#b3261e"
  on-danger: "#f6f9ec"
  danger-bg: "#fbe8e6"
  warn: "#e0a526"
  success: "#1c6034"
typography:
  number:
    fontFamily: "Fixel, Onest, sans-serif"
    fontSize: "44px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.035em"
  page:
    fontFamily: "Fixel, Onest, sans-serif"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.024em"
  chosen:
    fontFamily: "Fixel, Onest, sans-serif"
    fontSize: "26px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.018em"
  section:
    fontFamily: "Fixel, Onest, sans-serif"
    fontSize: "22px"
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: "-0.016em"
  dialog:
    fontFamily: "Fixel, Onest, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.012em"
  group:
    fontFamily: "Fixel, Onest, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.36
    letterSpacing: "-0.008em"
  name:
    fontFamily: "Fixel, Onest, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Fixel, Onest, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.36
  control:
    fontFamily: "Fixel, Onest, sans-serif"
    fontSize: "14px"
    fontWeight: 550
    lineHeight: 1.36
  note:
    fontFamily: "Fixel, Onest, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.36
  caption:
    fontFamily: "Fixel, Onest, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.36
  page-touch:
    fontFamily: "Fixel, Onest, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.022em"
  section-touch:
    fontFamily: "Fixel, Onest, sans-serif"
    fontSize: "20px"
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: "-0.014em"
  body-touch:
    fontFamily: "Fixel, Onest, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.36
  logo:
    fontFamily: "Nunito, sans-serif"
    fontSize: "17px"
    fontWeight: 800
rounded:
  sm: "6px"
  btn-sm: "9px"
  md: "10px"
  btn: "11px"
  float: "12px"
  ground: "14px"
  lg: "16px"
  sheet: "20px"
  pill: "999px"
spacing:
  1: "4px"
  2: "8px"
  3: "12px"
  4: "16px"
  5: "24px"
  section-after: "12px"
  section-before: "44px"
  panel: "20px"
  page-phone: "16px"
  page-tablet: "24px"
  page-laptop: "48px"
  focus-gap: "56px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.btn}"
    padding: "0 14px"
    height: "34px"
  button-primary-hover:
    backgroundColor: "#436111"
  button-soft:
    backgroundColor: "{colors.surface2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.btn}"
    padding: "0 14px"
    height: "34px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-danger}"
    rounded: "{rounded.btn}"
    padding: "0 14px"
    height: "34px"
  button-danger-text:
    backgroundColor: "{colors.surface2}"
    textColor: "{colors.danger}"
    rounded: "{rounded.btn}"
    padding: "0 14px"
    height: "34px"
  button-small:
    typography: "{typography.control}"
    rounded: "{rounded.btn-sm}"
    padding: "0 11px"
    height: "30px"
  button-touch:
    typography: "{typography.body-touch}"
    rounded: "{rounded.ground}"
    padding: "0 18px"
    height: "48px"
  icon-button:
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    size: "34px"
  field:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "34px"
  chip:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "30px"
  chip-chosen:
    backgroundColor: "{colors.sel}"
  soft-ground:
    backgroundColor: "{colors.fill}"
    rounded: "{rounded.ground}"
    padding: "12px 16px 14px"
  row-chosen:
    backgroundColor: "{colors.sel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  menu:
    backgroundColor: "{colors.float}"
    rounded: "{rounded.float}"
    padding: "6px"
    width: "256px"
  dialog:
    backgroundColor: "{colors.bg}"
    rounded: "{rounded.lg}"
    padding: "20px 24px 22px"
    width: "520px"
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
    rounded: "{rounded.float}"
    padding: "5px 6px 5px 18px"
    height: "44px"
  notice:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink}"
    rounded: "{rounded.float}"
    padding: "8px 8px 8px 16px"
    height: "56px"
  hint:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
    typography: "{typography.note}"
    rounded: "8px"
    padding: "5px 10px"
  amount:
    backgroundColor: "{colors.surface2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    width: "118px"
    height: "36px"
---

# Design System: пташечка

## Overview

**Creative North Star: "The Cloth Under the Stitches"**

The interface is the fabric; the embroidery is the picture. Everything the app draws around a design lies flat on one ground in one
tone, separated by space and a short thin line, so the floss is always the most colourful thing on the screen. The only light on
the page is one soft gradient in the theme's own tint, deepest round the logo and gone by the middle of the window.

Size and space lead, not colour. A page has one number of 44, one strong tint and one filled button in a place; everything else is
quiet. The density is "compact, with air": small text, controls and rows, and the space saved goes round the sections. Warmth comes
from Fixel's Ukrainian letters and the storks sewn in crosses, from soft corners, and from motion that is seen: quick, like a thread pulled tight.

Tried and refused, so never a way back: hairlines everywhere, high contrast between areas, relief and shine, white cards under rows,
frames round lists, coloured status tags, gradients of several colours, a hoop drawing, loose crosses as decoration, small crisp
corners "like a bank app".

**Key Characteristics:**
- One ground, flat. What floats takes the lightest colour of the theme and a shadow.
- Ten looks from one rule: light or dark, and one of five floss colours. A theme changes colours and nothing else.
- A tint is a choice. An underline is where you are. A soft shape can be pressed.
- One role, one size: eleven text sizes, from 12 to 44.
- One shared part for each kind of thing, the same on every screen.
- The chart answers at once; everything around it glides.

**What this file describes.** The approved redesign, as drawn on the canvas
[Пташечка — redesign, impeccable](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe) on 26 December 2026. The app's code still has the look before
it. The canvas is the source of truth: where this file differs from it, the canvas wins. Inside the canvas a component's own board wins over the same component on a page, and the Foundations boards settle type,
space and colour. This file wins over older numbers in `docs/redesign-style.md`; what each part is called there (§1.4) still holds.

## Colors

One floss colour does all the talking, on a ground that has only a breath of it. The values above are **937 green, light**, the default.

### Primary
- **Avocado Green** (`accent`, #466710): the filled button, the main number, percents of projects, a section's sign, the current page's
  underline, ticks and switches that are on, the focus ring. Words on it are `on-accent`, never white.
- **Young Leaf** (`sel`, #d3e3ab): the one look for "chosen": a row, a view, a filter, a tool. Also the one strong ground of a page: its
  main number, a project's status, the current plan.

### Neutral
- **Linen** (`bg`, #f6f9ec): the page, rows, cards, dialogs. `float` is the same in light themes and a step lighter in dark ones: menus,
  pop-ups, floating bars, and the side panel in the dark (`panel`).
- **Leaf Shadow** (`p-deep`, #e9f2d1): only the page's gradient.
- **Fill** (`fill`, see-through; `fill-solid`, #e7edd4, for a gap round something lying on it): fields, chips at rest, soft grounds, notices.
- **Soft Button** (`surface2`, #dbe6c0): every button that isn't the main one, the amount in a stock row.
- **Ink** (`ink`, #1f2616): text, icons, toasts. Never black.
- **Quiet Ink** (`muted`, #535c42): second lines, hints, units. On `sel` it goes a step darker (38 % ink).
- **Lines**: `l1` between rows, `mid` for an outline and a tab line, `soft` for a hovered row and a floating edge, `line2` for the empty
  part of a bar, `outline` (at least 3:1) for an empty checkbox or switch.

### Meaning
- **Danger** (#b3261e): deleting, errors, the "!" of what is missing. The words beside "!" stay in ink.
- **Amber** (`warn`, #e0a526): only the round sign of a notice (dark sign on it), and storage that is nearly full.
- **Success** (#1c6034): a short word that something is done, and the "works" answer in the app check.

### Themes
Two choices in one part (`ThemePick`): light or dark, named by the flosses B5200 and 310, and a colour.

| Look | `bg` | `float` | `p-deep` | `fill` solid | `surface2` | `sel` | `ink` | `muted` | `accent` | `danger` |
|---|---|---|---|---|---|---|---|---|---|---|
| 937 green, light (default) | #f6f9ec | #f6f9ec | #e9f2d1 | #e7edd4 | #dbe6c0 | #d3e3ab | #1f2616 | #535c42 | #466710 | #b3261e |
| 797 blue, light | #f2f6fe | #f2f6fe | #e1ecff | #e0e9f9 | #d2e0f8 | #c3d8fe | #171f30 | #46526c | #17419f | #b3261e |
| 550 violet, light | #f7f5fd | #f7f5fd | #efe8fd | #ebe6f6 | #e3dbf5 | #ded2f6 | #221b2d | #585069 | #6530ac | #b3261e |
| 3350 rose, light | #fcf4f7 | #fcf4f7 | #fbe7ed | #f6e4ea | #f4d8e1 | #f5d0dc | #2d2228 | #69565f | #a32a60 | #b3261e |
| 900 orange, light | #fdf6ef | #fdf6ef | #fce8d9 | #f6e5d9 | #f4dac8 | #fbd5b7 | #2a1f18 | #67503e | #a04310 | #ae123e |
| 937 green, dark | #15190c | #262b1b | #212810 | #222718 | #333a25 | #3e4923 | #eef1e9 | #bac1ae | #b7d36b | #ff9696 |
| 797 blue, dark | #0e1727 | #1d283c | #15243f | #1a2437 | #283751 | #2b436f | #ebf0f7 | #b1bed7 | #8fb6fc | #ff9696 |
| 550 violet, dark | #171425 | #29253b | #271e3d | #252135 | #38324e | #48396a | #efeef7 | #bdbad5 | #c4a0fa | #ff9696 |
| 3350 rose, dark | #211218 | #352229 | #351b26 | #301e25 | #472e38 | #5f3446 | #f6edf0 | #cfb6bf | #f59ac5 | #ff9a80 |
| 900 orange, dark | #1f140e | #32251d | #322014 | #2e211a | #443228 | #593c2a | #f6ede9 | #cbbab0 | #f8a461 | #ff98a6 |

`muted` text is at least 4.5:1 on every ground here, `outline` at least 3:1 on the page.
Red words on a ground that darkens under the pointer (a button, "Є проблеми", a menu item) take ink into the red: 15 % on hover, 45 % on press; on a button of a soft ground 8 % at rest, 39 % and 69 %. All tokens of all ten looks:
`.impeccable/design.json`, `extensions.themes`.

### Named Rules
**The One Tone Rule.** The page, cards, rows and dialogs share `bg`. Nothing behind a list is whiter or darker than the page.

**The No Pure White Rule.** White is only paper (print, PDF), fabric and floss. The words on a filled button and the knob of a switch take
the theme's lightest colour.

**The One Strong Tint Rule.** One flat `sel` ground on a page, on what the page is about. Every other ground is `fill` and lets the
gradient through.

**The Floss First Rule.** No red theme, no coloured tags, no second accent. Colour beyond the theme comes only from floss, beads,
fabric and pictures.

## Typography

**Display and Body Font:** Fixel (fallback Onest, sans-serif)
**Logo Font:** Nunito 800, only in the name пташечка

**Character:** one family for everything, made in Ukraine. Its alternate letters are the usual ones here, digits are of equal width. Version
1.211 at the "Text" width (`wdth` 75), weights 400 to 800, with `size-adjust: 101.3%; ascent-override: 95.7%; descent-override: 30.1%`.

### Hierarchy

| Role | Laptop | Touch | For |
|---|---|---|---|
| Number | 44 / 700, 1.0, −0.035em | 44 / 700 | The number a page is about, one on a page; its % is .58 of it |
| Page | 34 / 700, 1.1, −0.024em | 28 / 700; a pushed page 18 / 600 | The page's name, a project's name |
| Chosen | 26 / 600, 1.15, −0.018em | 24 / 600 | What is chosen in a list, in its panel |
| Section | 22 / 650, 1.2, −0.016em | 20 / 650 | A section of a page, the head of its list, the other numbers |
| Dialog | 19 / 600, 1.2, −0.012em | 18 / 600 | A dialog's or a sheet's name |
| Group | 17 / 600, −0.008em | 18 / 600 | A group in a list, a section inside a ground or a dialog, page tabs; a name in focus is 17 / 650 |
| Name | 16 / 600 | 16 / 600 | A design or a project in a row |
| Body | 15 / 400, 1.36 | 16 / 400 | Text, controls, fields; a colour's code, bold |
| Control | 14 / 550 | 16 / 550 | Small controls; a chip is 500, chosen 600 |
| Note | 13 / 400 | 14 / 400 | The second line of a row, hints, notes |
| Caption | 12 / 400 | 13 / 500 | Heads of columns, names in the bottom bar |

Weights: 400 text, 500 to 550 tabs and buttons, 600 names and the chosen one, 650 sections, 700 the page. In a side panel a part's title is 15 / 600.

### Named Rules
**The One Role, One Size Rule.** A thing of the same role has the same size on every page. Nothing on a screen is smaller than 12.

**The Bold Number Rule.** Among facts the numbers are 600 in ink and their words are quiet: "**12** кольорів". A space stands in
thousands and before %.

## Layout

- **Margins**: 48 on the laptop, 24 on the tablet, 16 on the phone. One frame for the bar and every page: to the window's edges, at most 2560 wide, then all of it in the middle, panels too (`--frame`). In the editor only the bar has them (56 high as the pages', so the logo, the sync sign, ☰ and the account don't move from one to the other; the panel's button stands in the right margin); its chart and panel go to the window's edges.
- **Rhythm**: 4 a label and its field, 8 buttons side by side, 12 an icon and its words, 16 small gaps, 24 inside dialogs. Much air
  before a section and little after its name: 44 and 12.
- **Side panels** (laptop only): 276 for a list to choose from, 312 to 372 (26 % of the window) for a project and the account, 328 on the right for what is
  chosen, 368 in the editor. Text and grounds stand 20 from the panel's line, a chosen row steps out to 10; 12 on top, 16 at the bottom, 20 between parts. On the window's
  side text stands at 48, grounds at 36.
- **Lists in groups**: the group's name over its rows. In Projects and My designs the statuses and the designers also stand in the left panel (276): the way to a group, and where a project is dropped.
- **Rows** (laptop): 92 for a project or a design in a list 920 and wider, 76 narrower; a project's colours and shopping 60, stash 58, key 56, floss to choose from 48, a
  table 42, in a panel 40. On touch: 76, stash 80, nothing under 48.
- **Columns of a row** go by the width of its list: projects from 700, designs from 820. Narrower, the facts are one line under the name.
- **Focus cards**: on the laptop in the right panel (276), one under another, a square picture of 76; under 1240 in a row over the list. On a tablet three across, 40 between them.
- **Galleries**: at most five tiles in a row, 28 and 24 apart; two on the phone, and the last of an odd number takes the whole row.
- **Devices**: a phone's shortest side is under 600; a tablet is touch with both sides from 600. On touch a page has a top bar, four places at the bottom and
  sheets instead of panels and menus.
- **Narrow laptop windows** never wrap into a second row by accident. At 1180 the gaps and the pictures shrink, at 1040 the name by the bird goes. The head of a list has two rows at every width.
  Under 920 the page's margins are the tablet's 24.
- **Pages with side panels, narrow**: three columns down to 1240. Under 1400 the ten hues take a row of their own, so the search is never under 160; when the head is short,
  "+" loses its word. Under 1240 the panel of what is chosen lies over the list, with ✕ and Esc. Under 920 the stash's filters and brands stand behind the list's filter button, a project's and the
  stats' panel goes on top. The app check puts its files on top under 1100, a help page its topics under the article under 920.
- **A graph** is as wide as its place; only its height is set. Its numbers are also in a hidden table; on touch a tap shows what pointing shows. In a row a bar gives way, never the name.

### Named Rules
**The Nothing Shifts Rule.** Whatever comes later has its place from the first paint. Editing in place, a hover button or a hint never moves or covers its neighbours.

**The Space Before Lines Rule.** Space separates first, then a short thin line. No line between sections of a page or groups of one kind, and none beside a ground.

## Elevation & Depth

The page is flat: rows, bars and sections have no shadow. Depth belongs to what floats and to pictures, and in the dark what floats is also a step lighter.
The gradient is the page's own: two soft corners of `p-deep` at the top left, 1080 × 300 and 680 × 1080 (on touch one, 420 × 230). It lies under all of the editor too: the
chart's canvas is see-through round the cloth and under the rulers, the side panel is flat above it. On the landing only at the top of the first screen. A gradient of its own (`ground`) is only behind "Готово!".

### Shadow Vocabulary
- **Card** (`0 0 0 1px soft, 0 10px 20px -12px sh2`): pictures.
- **Lift** (`0 0 0 1px mid, 0 18px 26px -14px sh2`): a picture under the mouse, which also rises 3 px.
- **Float** (`0 0 0 1px soft, 0 2px 4px sh, 0 16px 32px -14px sh2`): menus, pop-ups, toasts, a row being moved.
- **Dialog** (`0 0 0 1px mid, 0 4px 10px sh, 0 28px 60px -18px sh2`): dialogs and sheets over the dimmed page.
- **Panel** (`0 0 0 1px soft, 10px 0 26px -18px sh2`): side panels; on the right the shadow falls to the left.

### Named Rules
**The Flat Page Rule.** If it doesn't float over something or show a picture, it has no shadow, inner shadow or shine.

## Shapes

Corners are soft and grow with the thing: 6 for a checkbox and a colour's sample, 9 for small buttons, 10 for fields and icon buttons, 11 for buttons, 12 for menus, toasts and
notices, 14 for soft grounds, side panels and every touch control, 16 for pictures and dialogs, 20 on top of a sheet. Chips, amounts and switches are round at the ends.

- **Lines between rows** are 1 px of `l1`, start where the text starts and stop before the edge. They hide beside a chosen or hovered row.
- **Pictures of designs and projects are square** everywhere: 168 in focus, 68 or 52 in a row (corners 13 and 9).
- **Samples**: 18, 30, 44; in a row a tile of 40 × 32 (42 × 42 on touch); 36 in the key. Always with a thin edge of ink, 22 % in light themes and 38 % in dark.
- **Icons**: one stroke of 1.7, in 16, 18 and 22; 20 in touch controls.

## Components

Look for the part in `docs/redesign-style.md` §1.4 before drawing anything. Controls share their states: hover mixes in 9 % ink, press 17 % (at once), focus is a 2 px accent ring 2 px
away, off is 45 % opacity.

### Buttons
Soft shapes that recede, and one that doesn't.
- **Shape:** 34 high, corners 11, padding 14, text 15 / 550; small 30 with corners 9; touch 48 with corners 14.
- **Primary:** `accent` with `on-accent`. One in a place; in a dialog the last one.
- **Soft:** `surface2` with ink: every other button. Words alone are never a button.
- **Danger:** filled red only as the last button of a dialog that deletes; elsewhere red words on the soft shape.
- **Icon first** when the action has a sign of its own; one action has one icon everywhere. Dialog answers and choices have words only.
- **Icon button:** a square of 34, 30 or 48 without a ground. In a row that tints, only its sign turns dark. It always has a name and a hint.
- **Busy:** a spinner in place of the words; the width stays.

### Switches and tabs
- **One of several:** one thin outline (`mid`) round all, the chosen one on `sel` 3 px inside. On a soft ground there is no outline: it takes the page's colour.
- **Tabs of a page:** 17 px on one thin line, the current one marked by 2 px of ink. What belongs to a tab stands on the same line, on the right.

### Chips and tags
- **Chip:** 30 high (48 on touch), round, `fill`; chosen `sel` and 600. Only "add" has an outline.
- **Tag:** coloured words, 13 / 550, without a shape, because it can't be pressed.

### Fields
- **Style:** 34 high (48 on touch), corners 10, `fill`, no outline at rest. Every field, list, number and date shares this frame.
- **Hover:** a thin `mid` outline. **Focus:** 2 px of accent. **Error:** 2 px of red, the reason under it where the hint was.
- **Label:** above, 600, 4 px away. In settings it stands on the left and the control on the right.
- **Checkbox and radio** 18 (24 on touch), **switch** 32 × 20 (44 × 26): off is pale with an outline and a dark knob, on is accent. On touch the whole row is the target.

### Cards and grounds
- **A card has no box:** a name, room and the page. In focus cards the picture is the only object, and a short line stands between two.
- **A soft ground** (`fill`, corners 14, padding 12 16 14): a group of settings in a dialog, a sheet or a side panel, a graph, a sum. Fields and chips on it take the page's colour, a button is a tone darker (`on-soft`: 7 % ink in `surface2`). A ground
  never holds another.
- **A section starts with its sign:** 18 px, accent, the same icon for the same thing. A dialog's sign stands on a round ground of 36, red when it deletes.

### Lists
- **Row** (`ListRow`): picture, bold name with a quiet second line, then facts in plain columns with bold numbers. Missing comes first, with "!". Hover is a soft tint with corners of 10;
  ⋯ and the grip come with it. On touch ⋯ is always there.
- **Key row** (`KeyRow`): the sample as it looks on the chart, the code in bold, the name small under it, the number key for the first nine. Copy, edit and delete take the place of the count.
- **Stock row** (`StockRow`): one amount to press, a pill of 118 × 36. Press for one more. On the laptop, held and slid: over it `+`, under it `−`, each a line of first steps (skein · 1 m · 0.5 m);
  farther is how many, the chosen one in the floss's own colour, the new total on the pill all the time. Let go, the columns fold back into it once. Phone and tablet follow later: there a tap opens − and + by the thumb, and a slide gives an exact amount.
- **A group** folds by its name; closed, it still says what matters.

### Navigation
- **Laptop:** a bar of 56 without a line; the pages in the middle, 15 px, the current one in ink at 600 with a thin accent underline.
- **Phone:** a top bar of 56 with the page's name and a bottom bar of 64 with four places; the current one in accent. On a tablet the names stand beside the icons.
- **No footer** on working pages; its links are in ☰. Only the landing has one.

### What floats
- **Menu and pop-up:** `float`, corners 12, 6 px inside, items 34 with corners 7. Danger is last, after a line.
- **Dialog:** 400, 520, 640, 820 or 960 wide, padding 20 24 22, buttons on the right. ✕ is missing only when an answer is needed.
- **Sheet:** the dialog and the menu on touch: a handle, corners 20 on top, buttons share the width.
- **Toast:** ink with the page's colour, 44 high, 6 seconds, with "Повернути" when it can be undone and ✕ at its right end, always. A failure is red and stays until closed.
- **Hint:** ink, 13 px, half a second after pointing (0.35 s among the editor’s signs: its bar and side panel, inside `data-hints="quick"`; at once by the keyboard), always inside the window, the key on its own ground. Never on touch.
- **Notice:** something true while it is so: a soft ground of 56 with an amber sign; in a panel or a dialog only the sign and the words.

### Bars
6 px high, 12 for a project's own bar and a colour's stock. `accent` is there, stripes are on the way, `line2` is empty. The words stand under it: the amount on the left, the percent on the right.

### Waiting, empty, wrong
- **Waiting:** nothing for a second, then a spinner in the place that is kept. No skeletons, no grey bars.
- **Empty:** a whole page, or its own list that a search or a filter emptied, has a large stork; a panel, a dialog, a list in them or a menu has a small one and words. "Нічого не знайдено" has the frog and offers "Скинути фільтри". Never a plain icon.
- **Error:** the stork that missed the needle's eye, large or small, what happened and "Спробувати ще раз". What can't be reached (projects, the stash, the account, "Ви офлайн") has the candle instead.

### The logo
A soaring stork, a silhouette in the colour of the words (`ink`) in every theme. Nothing behind it: no disc, tile or ground. Three drawings by size, the smaller the fewer the feathers: from 64 px, 24 to 63, under 24. In the header 32 px. The sign-in dialog has the stork with a heart (`gift`) instead.
In the browser's tab it is dark on a light browser, light on a dark one. The installed app's icon is the large one on nothing; the iPhone's and Android's cut icon need a ground, not chosen yet.

### The stork on pages
Storks sewn in crosses, straight on the page: white, black, a red beak and legs, one thing in the theme's accent; on dark the edge of the wing and what it holds are white. **Large**, on a whole page: the bird and one thing beside it, 3.7 px a cross. **Small**, in a panel, a dialog, a list or a menu: that thing on its own, 4 px a cross. One place per page. Each has one meaning:
an empty nest, nothing here yet · a frog, only its eyes over the water (small: on the head), nothing matches · a candle, no connection · a missed needle's eye, it didn't work · a feather, it's gone · a cup of tea, all done · three ducklings, choose one · a key on a ribbon, sign in · the head in a mailbox, nothing has arrived · a cage too small, open it on a laptop · a heart, from us to you (the last three large only).
A new one is drawn on the board Brand-stork-suite first and copied cross by cross, never redrawn.

### The editor
The chart is the page. Tools stand in the top bar when they fit, else in a row of their own; the panel is on the right. The eight sections of the panel are as plain as the key above them: no grounds, group names bold
and 20 apart, small controls of 30, the main button last. Green is only the section's sign, what is chosen, switches and the main button.

### The landing
The one page that may be striking: the crosses of one stork build every picture as the page scrolls, and a red thread runs beside the texts. Flat on the page, colour only from floss. Headline 88 / 700, parts 52, the last words 112;
under 1000 px one column. A sign on paper is still to do, half a cross is ordered, a cross is done. It is always light, in the colour of the chosen theme.

### Motion
Things say where they came from, leave faster than they arrive, and never make the hand wait.

| Step | Time | For |
|---|---|---|
| on the chart | 0 | everything drawn, erased or changed |
| fast | 120 ms | the state of a control, a hint |
| press | 150 ms | a button gives by 5 % and springs back |
| base | 230 ms | menus, a fade, a panel or sheet that closes |
| slow | 380 ms | dialogs, toasts, panels, sheets, folds, rows finding their place, the chosen tint, a number, ✓ |
| out | 150 ms | menus, dialogs, toasts and rows that leave |
| chart | 140 ms | zoom and fit by a button |

The numbers are the livelier strength, chosen 29 Dec. A dialog comes out of the button that opens it and goes back into it.
Everything that opens has the same order: the ground first, then what is in it, one after another; closed, the other way round. The chosen tint, and the line of the top bar, are pulled to the one pressed like a thread; numbers roll, ✓ is drawn.

Ease-out in, ease-in-out out. Rows go one after another, 30 ms apart; what is small (a press, a sign, a knob, a row) goes 4 % too far and back, a ground (dialog, menu, panel, tint) and the chart never. Hover never moves the thing pointed at. Only `transform` and `opacity`; two heights change, a fold and a ground round it. Nothing just appears, and nothing performs when a page opens. With reduced motion only
fades stay, 80 ms in and 60 out.

**Three moments** are longer. They answer something the person did, made only of what is on the screen; nobody waits for them, a button works from the first moment.

| Moment | What happens | Time |
|---|---|---|
| "Готово!" | the picture is stitched once more, colour by colour, by the days of the diary; the numbers count along; the seal, then a rain of paper (about 8 s) | 2.3 s |
| "Позначити зібраним" | the materials go into the box on the button, the box goes to the status, which becomes "Зібрано" | 1.1 s |
| A picture to share | it fills once when its dialog opens, in the order it was stitched | 0.9 s |

With reduced motion each is there at once, with no paper. A project needs no pattern for them: with a photo the photo is stitched, with no picture only the seal and the paper come.

## Do's and Don'ts

### Do:
- **Do** use the shared part, and make a change in the part, so every screen follows.
- **Do** keep one filled button (`accent`) in a place, and one number of 44 on a page.
- **Do** tint only what is chosen with `sel`, and mark where you are with an underline.
- **Do** put 44 px before a section and 12 px after its name.
- **Do** keep text at least 4.5:1 and touch targets at least 48 px in all ten looks.
- **Do** say a state with a sign and a word, never with colour alone.
- **Do** write "дизайн" for the chart and "Уже" on a button that marks what the person has done.

### Don't:
- **Don't** use pure white or black in the interface; white is paper, fabric and floss.
- **Don't** put a box, a frame or a lighter ground behind a list.
- **Don't** write a style rule that names a theme; a theme is only its colours.
- **Don't** add a second accent, a gradient of several colours or a coloured status tag.
- **Don't** leave words without a shape as an action.
- **Don't** animate anything drawn, erased or changed on the chart.
- **Don't** scatter crosses as decoration; they fly only on the landing, while it is scrolled.
- **Don't** use a page stork in a button or a row, a large one in a panel, a dialog (only sign-in has one) or a menu, or a plain icon where there is nothing to show.
- **Don't** put a disc, a tile or a ground behind the logo or a page stork, colour the logo's parts, or outline its feathers.
- **Don't** draw skeletons or grey bars while something loads.
