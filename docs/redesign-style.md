# Redesign: style directions

Approved 24 Dec 2026. For whoever restyles the rest of the redesign: laptop, phone and tablet, all themes.

**The reference** is the canvas page [Main design, elevated](https://claude.ai/artifact/XhzwGFQi8cVNEXc7E2Wo7y#page-elevated),
rows 937 and 550: the editor, My designs as a list, the key form. **It is an inspiration, not a specification.** Section 1 is what
to follow: rules the user approved. Section 2 is how the reference did it: a starting point, change it where a screen needs something else.

**Every screen in this look:** the canvas [Пташечка — redesign, impeccable](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe) (its `kit.css` holds the values). **It is the source of truth** (26 Dec): where this file
differs from what is drawn there, the drawing wins.

What was liked: flat and fresh; no white fill on the page; air, but not too much.

This is about styling and motion. Places, content and wording stay as in [redesign-decisions.md](redesign-decisions.md); no
new features.

## 1. Rules

General ones first (1.1), then the approved parts one by one (1.2), one way for each thing (1.3) and which part to use (1.4). They hold
for every page, panel, dialog and theme.

### 1.1 General

1. **One tone.** The page, side panel, cards and rows share the page's colour. No white or near-white area behind rows,
   cards or panels, and no panel darker than the page. What floats (a menu, a pop-up, the zoom box) has the page's colour too and
   a shadow; in the dark it is a step lighter. **No pure white in any theme**: the words on a filled button and the knob of a switch that is on
   take the theme's lightest colour. White stays only for paper (print, PDF), fabric and floss.
2. **Flat, on one soft gradient.** The page itself has the gradient (chosen 25 Dec): the theme's own tint, `--p-deep`, deepest round the logo, gone
   by the middle of the screen; on touch only the top. The side panels stand above it (`--panel`). In the editor too (30 Dec), round the cloth and under the rulers; on the landing only at the top of the first screen. What lies on
   it is flat: no inner shadows or shine, no second colour, no gradient on a ground; `--ground` stays only for "Готово!".
   **Themes differ only in colours**: the same shapes, sizes, lines, shadows and motion in each; no style rule names a theme.
3. **Soft separation.** Space first, then a short thin line, then a thin edge with a soft shadow (pictures, floating things,
   the side panel). No hard or full-width lines, no box round every item. If space already separates two things, leave the
   line out. A line before a titled part belongs to that part: more air above it (28 px) than below (18 px).
   Lines stand between different parts, not between groups of the same kind.
4. **Sections are obvious.** A header is clearly bolder than the text under it, and every section starts the same way in
   panels, dialogs and pages.
5. **Compact, with air.** Smaller text, controls and rows than the main design; the space saved goes around sections, not
   inside every row. Neither "too big and empty" nor "no air".
6. **Few colours, low contrast between areas.** One accent, never black; one strong button per area, the rest quiet. The
   embroidery is the most colourful thing on the screen.
7. **One look for "chosen".** The same soft accent tint for whatever is chosen: a key row, a floss, the active tool, the open
   section, the view. Only the chosen item is tinted, never the strip behind the choices.
8. **Rounded corners stay**, as in section 2.
9. **A font with character: Fixel** (chosen 25 Dec instead of Onest: made in Ukraine, its Ukrainian letters have a shape of their own), with
   numbers of equal width. The name пташечка stays in Nunito. How it is prepared: 1.5. **Size and space lead, not colour**: 1.6.
10. **Motion that is seen: visible, snappy, fun** (asked 29 Dec ⇒ replaces "motion you don't notice"). A thread pulled tight: at once, then it settles. Things leave faster than they arrive and never delay drawing,
    typing or shortcuts. Nothing added for fun: what moves is already there. Hover never moves the thing pointed at or its neighbours. Reduced motion is respected. The set: 1.7.
11. **Readable.** Text at least 4.5:1 in every theme, also on hover and press (red words darken with their button: 15 % and 45 % ink). Touch targets stay 48 px.
12. **One view, one job.** Many buttons that look the same mean the view does too much: split it. "Усі" is for choosing, "Купити" only
    for buying.
13. **Say it once.** No second explanation of the same thing, no lines of text where a bar with hints on its parts says it.
14. **What can be pressed looks like it.** A button has a soft shape; words alone can't be pressed. A tint is a choice, an underline is
    where you are or a link to a page, never an action.
15. **Specific, not generic.** A button that does something of its own has an icon before its word (a cart for "Уже замовлено"), and one action
    has the same icon everywhere (`F-icons`). Copying a text and "Дублювати" are two actions, two icons; a code copies itself when pressed, the copy sign after it: in a title always, in a row when it is pointed at (on a phone always, where things are bought or ordered). One such sign in a panel. Every status has a sign of its own; never a coloured tag or dot.
16. **One margin on every page**: 48 px on the laptop, 24 on the tablet, 16 on the phone. In the editor only its bar has it, on the pages' lines (30 Dec); the chart and the panel go to the edges.
17. **Nothing pushes or overlaps.** A dropdown floats over what is under it; editing in place doesn't move or cover its neighbours; a
    button that appears doesn't shift the row.

### 1.2 Approved parts

- **Lists** have no frame and no fill: the rows lie straight on the page or panel. Lists in the same place share edges, sample
  size, text start and dividers (the key and the floss to choose from). A divider is short: it starts where the text starts and
  stops before the edge; it's hidden beside the chosen row and the one under the mouse.
- **Rows have air** (25 Dec). A row with two lines is at least 56 px high, its lines stand 2 px apart. The first line is 15 and
  bold; the second is 13 and quiet, never the same size as the first.
- **A row of the key** (`KeyRow`): the first nine show their number key (1–9, in the order added). Pointed at or reached with Tab,
  copy, edit and delete take the place of the count. When there is no room only the name is shortened.
- **A wide row of a design or a project sets its facts in columns** (drawn 25 Dec, approved 26 Dec) ⇒ replaces one small line of facts with the colours on the
  right: that left most of the row empty. A design: size, colours, stitches, changed; numbers bold, words quiet, or it is bland again. A project: what
  is missing, percent and bar, days. The designer or the maker is under the name. Every fact keeps its place, also when empty. Sizes: 1.6.
- **Cards** (three designs in focus) have no border and no fill. The picture is the only object; name, facts and
  buttons lie on the page. **Space with a short thin line in the middle separates one card from the next**; space alone wasn't
  enough.
- **⋯ stands beside what it belongs to**: on a card right after "Продовжити", never at the far edge next to another card; by a page's title only what
  concerns the whole page (the stash, export); what concerns one row, on that row (`Tree` with `menu`: a check).
- **Buttons on the cards**: only the first card has the filled button; the others have a soft one (words without a shape can't be pressed).
- **Under the mouse or with keyboard focus** a row or card gets a soft background, and its colour strip grows by 6 px. On a
  card the picture also rises 3 px. The text and the neighbours stay where they are.
- **A tool's options are one thing**: the brush sizes sit together in one soft outline; the chosen one is smaller than the tool
  itself.
- **Колір · Обидва · Символи**: the chosen view has the "chosen" tint; no coloured strip behind the three.
- **A switch (one of several) on soft ground** has no outline: it takes the page's colour, like the fields and chips there, and the chosen one fills
  its whole height with the "chosen" tint (approved 25 Dec). On the page itself it keeps its thin outline.
- **The drawing tools adapt**: in the top bar when they fit, else in a row of their own, as in the app today (board "the tools
  adapt to the window").
- **"Чим малюю"** shows the chosen tool's shortcut next to its name.
- **Working pages have no footer**, nor do help, support and the privacy policy. Its links are in the ☰ menu. Only the landing has one.
- **The side panel** (`SidePanel`) divides a page the way the editor is divided: on the left what the page is about or how to choose, on
  the right what is chosen in the list. A project, floss, beads, fabrics, stitches, the app check, help, privacy, account, statistics; laptop only.
  **One grid for all** (25 Dec, approved 26 Dec), in the shared part, never on a page:
  - **The top, the bottom and the side with the line are the editor's** (approved 25 Dec): text, pictures, grounds and fields stand on one edge, 20 px from
    the line; a chosen row steps out to 10. 12 px on top, 16 at the bottom. The window's side is wider: text 48, grounds 36. 20 px between any two parts.
    What opens a panel (a colour, a fabric, a stitch, a project's picture) is as wide as the grounds under it.
  - A short line only between two plain parts, never beside a ground.
  - Every part has a title: its sign, 9 px, 15/600; an amount on the right 20/600 in the accent colour. A group inside a list: 13, quiet. Text 15, notes 13.
- **Tabs stand on one thin line**, the current one marked dark. What belongs to a tab (a button, a switch) stands on the same line, on the right.
- **Every group of rows folds by its heading**, and closed it still says what matters.
- **The pages in the laptop header stand in the middle** of the window.
- **In a narrow laptop window nothing wraps into a second row or lies on its neighbour** (header, focus cards, a list's head; approved 26 Dec). What gives way, in
  order: gaps, the focus cards' pictures, the search and the sort; at 1040 px the name by the bird goes. A list's
  head has two rows at every width (30 Dec). The stash's search is never under 160 px: the hues take a second row first.
  Pages with side panels: three columns from 1240 px; under it the right panel opens over the list (✕, Esc); under 920 the left one goes behind the filter
  button (stash, stitches) or on top (a project, stats). All numbers: DESIGN.md, Layout.
- **⋯ always opens a menu**, never only a hint. In a row that changes its own background a small button has none.
- **A control used many times in a list takes little room**: an amount is "Press, slide, let go"; the bigger − / + are on the card.
  On touch a tap on the amount opens them by the thumb, and the list stays.
- **A button that marks what the person has done says "Уже"** ("Уже замовлено"); without it the word is a state.
- **Settings stand in groups, each on its own soft ground** (drawn 25 Dec, approved 26 Dec; `Card` with `block`): only in a dialog, a
  phone's sheet and a side panel ("Мої запаси" in the material panel), where many settings meet. The ground is the colour of a field, without a border; fields, choices and chips on it take
  the page's colour. Its title has an 18 px icon in the accent colour. Lists, tables and pages stay plain, and a block never holds another.
  - A section of the editor's side panel has the icon of its button in the row below.
  - **Not in the editor's eight sections: they are plain, as the key above them** (drawn 25 Dec, approved 26 Dec). First what the section tells you, if it tells
    anything (its number 19 in ink, the words 13 under it); then each group under its bold name, 20 px apart; the main button last, as wide as the
    text. No grounds, no signs by the groups' names. Green is only on the section's own sign, what is chosen, switches and the main button.
    Controls in a group are 32 high, the ones on the right 148 wide.
  - A long dialog (820 and wider) has a short thin line above its buttons.
  - A picture says it faster: an option that changes how something looks has a small picture of it (a cell in colour or black and white, a
    page upright or on its side, a stitch, the half that is mirrored).
  - A preview lies on dotted cloth, so it reads as the result, not as one more setting.
- **A section starts with its sign** (drawn 25 Dec, approved 26 Dec): the title of a section of a page, a panel or a dialog has an 18 px icon
  in the accent colour before it, the same icon for the same thing everywhere (floss, beads, fabric, projects, statistics). Deleting is red.
- **A colour is written the same in every list** (drawn 25 Dec, approved 26 Dec): the code in bold, its name small under it. Only where one
  chooses from a long list (`PickList`) the two stay in one line.
- **A project's page has accents** (drawn 25 Dec, approved 26 Dec): the status stands on the chosen tint; each fact has its sign and its numbers are
  bold; the money is two figures on soft ground; the percent is the biggest number, in the accent colour; today's crosses stand on soft ground;
  the graph has a pale fill under its line. The same on the phone and the tablet.
- **Every page has its accents** (drawn 25 Dec, approved 26 Dec):
  - the number a page is about is the largest one, in the accent colour, one per group (stats, usage, the room in the account, what you have of a
    colour); percents of projects are in the accent colour, 0 % stays muted;
  - a dialog's or a sheet's title has the sign of the button that opens it, on a round ground (`.sgn`): red when it deletes, amber when something may
    be lost. None on colour sheets and ⋯ menus;
  - nothing here, an error, nothing found on a page: the drawing alone (`Placeholder`): a large stork (`Bird`, 1.5), with
    no frame. In a
    list, a dialog, a panel or a menu: a small one, the thing alone (since 30 Dec, instead of the sign). A line about one thing ("Nothing logged yet"): words only;
  - no photo yet: the picture sign, pale, on plain ground;
  - no loose crosses as decoration: a cross is only where something is really stitched (chosen 25 Dec); the paper confetti of a finished project stays;
  - **one strong tint on a page** (`--sel`, flat), on what the page is about: the main number (`Figures`, usage), a project's status, the current plan,
    the first words of support and privacy, on a phone whose account it is. Every other ground is quiet and see-through (`--fill`), so the page's
    gradient goes on under it; `--fill0` is the same colour, solid, for a gap round something that lies on it;
  - help topics, plans and the check's tools on soft ground (flat);
  - a page's numbers (`Figures`): the first one on the strong tint, the others on soft ground, each with its sign (stats: approved 25 Dec);
  - on soft ground: a graph with its switch and average, the filters of a side column, a sum with its buttons ("Разом купити", an order), a file,
    the room in the account, the terms of use, the order of a stitch. No line right before or after a ground;
  - "!" (missing) is red everywhere, its words in ink; the words under the bar of a project's materials have the signs of their rows;
  - a thing without a colour has its group's sign where a sample stands, so the names line up;
  - a day of the diary (`DayRow`): the date first (its number 19, the weekday quiet), the day's crosses 17 in the accent colour, then the thin bar:
    it is the whole project, pale up to that day, in the accent colour only what the day added. The time and a note have quiet signs; a note has its own
    line in ink. A changed status is bold with its sign, "Створено" is quiet. In the diary the days stand under their month (h2); in "Останні дні" the
    date says its month;
  - a day of the month (`MonthPictures`, only in the picture to share): no frame, no ground; the picture alone, the date over it, the crosses under it, from one left edge; today's date
    on a filled circle;
  - something to add where there is nothing yet ("+" of a floss row, "+ відріз") is an outline.
- **Quiet explaining text is 13** in a dialog, a sheet, a card and a panel; text to be read and acted on stays 15.
- **The landing may be striking and fun**: the crosses of one stork build every picture as you scroll, a red thread runs beside the texts. No cards, no frames: flat on the page, colour only from floss.
  A sign on paper is still to do, half a cross is ordered, a cross is done. Crosses fly only here, and only while the page is scrolled.
  One page for every width; under 1000 px one column, the picture held above its text.

**Tried and rejected:** hairlines everywhere, animated sewing round the selection (look A); many tones and high contrast
(look B); light and shadow relief, "feels old" (look C); a black accent; whitish cards under rows; a dark sage side panel;
gradients, "dated and ugly"; the font Geist, "very basic"; small crisp corners (3–6 px), "like a bank app": the corners stay
as rounded as in section 2; a plain column for each fact in a list row (back 25 Dec with bold numbers, approved 26 Dec); cards with a border, and cards with only space between them;
a frame round a list; a coloured strip behind a view switch; a footer on working pages; lines between groups of the same kind; a tick box
that means "bought"; an underline on a price; − / + and metre buttons in every row; a landing of equal cards, "too simple, not fun"; grey bars in place of what is still loading.

### 1.3 One way for each thing

Approved 25 Dec 2026.

**Titles** (weight 600; px)

| | Laptop | Phone, tablet |
|---|---|---|
| A page; a material in its panel | 26 | 24; a pushed page 18 |
| A project's name | 32 | 26; in the phone's bar 18 |
| The head of a list and its groups; a dialog | 19 | 18; a sheet 18 |
| A section of a page, a panel or a dialog | 17 | 18 |

"?" stands right after the name (`HelpLink`: the set's icon `help`, 14 px round, grey, pressed within 28, always 8 px from the title whatever its size). Every main page has one, and every dialog
that has a question of its own in the help; "Delete?", "Rename" and the like have none. On a project, whose title is the person's own words, it stands after the tabs. Phone: no "?", the help is in Я. A title never ends in "…"; the button that opens the dialog may.

**Sizes**
- Colour samples: 18, 30, 44, and the tile of a row, 40 × 32 (42 × 42 on touch); in the key and in the floss to choose from 36.
- Text on a laptop: 15; the second line and hints 13; the smallest 12; the words in small buttons and fields 14. On touch 16, 14, 13.
- Rows on a laptop: key 56, floss to choose 48, stash 58, a project's colours and shopping 60, designs and projects 76, a table 42
  (in a panel 40).
- Icons: 16 in small text, 18 in controls, 22 in navigation; 20 in touch controls.

**Buttons**
- `primary`: one in a place; in a dialog the last one. `soft`: all the others.
- `danger` (filled red): only the last button of the dialog that deletes. `dangerText` (red words): on a page, in a panel or a menu; it asks first
  or can be undone.
- In a menu and in `Choices` the dangerous action is last, after a line.
- "Скасувати" stands only where something is left undone. ✕ is missing only when an answer is needed.
- ✕ and the bin in a row are plain, without a shape.

**Waiting, empty, wrong**
- Waiting: nothing for 1 second, then a spinner in the place that is kept. No grey bars.
- Empty: a whole page has a large stork, a list, a panel or a dialog a small one. "Нічого не знайдено" has the frog, large when it empties a page's own list, else small, with "Скинути фільтри" when a filter is on.
- An error has the stork that missed the needle's eye, what can't be reached the one with the candle (`AsyncView offline`), large on a page, small in a list or a panel (since 30 Dec). It says what happened and offers "Спробувати ще раз"; the text doesn't repeat the button.
- Every toast has ✕ at its right end. One that went well also leaves by itself after 6 seconds. A failed action is a red toast that stays until closed; on the phone its button stands under the words. "Не вдалося зберегти — перевірте з’єднання і спробуйте ще раз".
- Something to know while it is so is a `Notice` in its place; a word after an action is a toast.
  Amber is only in its sign. On a page it stands on the theme's soft ground; in a panel or a dialog it is only the sign and the words: on a ground,
  beside fields and choices, it looks like one more of them.

**Amounts**
- What is missing is bold, with "!"; everything else is quiet.
- A bar: "3 900 з 4 100" on the left, the percent on the right. A space in thousands and before %.
- Beads: "шт" in an amount, "бусин" in a sentence.

**Words**
- "обліковий запис", not "акаунт". Plans: "Free" and "Pro".
- Adding from a page's head: "+ Муліне", "+ Бісер", "+ Тканина".
- "Скопіювати…", "Написати нам", "Спробувати ще раз": one wording each.
- One sentence in a toast or an empty title has no full stop; two sentences have them.
- Dates are in words: "24 листопада 2026". A range has "–".

### 1.4 Which part to use

Each is on the canvas page Parts, with a note and a board of its states (`Editor`, `NowTool`: only the part). Look here before drawing anything by hand.

| Need | Part |
|---|---|
| A button; an icon alone; a purchase | `Button`; `IconButton`; `OrderButton`, both halves `BuyButtons` |
| An icon; "?"; a coloured word that isn't pressed | `Icon`; `HelpLink`; `Tag` |
| Zoom of a chart or a page: smaller, how much, larger, the whole | `Zoom` (floats only in the editor; elsewhere in the row above the picture) |
| ⋯; ☰ and the account's menu; another menu; anything that floats | `MoreMenu`; `AppMenu`; `Menu`; `Popover` |
| One of several, views, a page's tabs | `Tabs`; with its label `Choice`; big tiles `Choices` |
| A filter; a hue; brands and series, pages of help | `QuickFilters`, `Chip`; `HuePicker`; `Tree` |
| A brand, a manufacturer, a series | `BrandField` |
| A field; an amount; a tick, a switch; one of a few with a line under it; a day | `TextField` in `Field`; `Stepper`; `Check`; `Check` with `tile`; `Calendar` |
| A name or a text changed where it stands | `InlineName`, `InlineText` |
| A theme; a month, a year | `ThemePick`; `PeriodBar` |
| Pick from a list, matching colours | `PickList` (+ `MatchMeter`) |
| A colour's sample; with its name; as a tile in Галерея | `Swatch`; `ColourCell`; `MaterialTile` |
| A row of the stash: floss, beads, fabric | `StockRow` |
| A project's floss, beads, fabric | `ColourTable`; what to get `GetRow`; a colour with a field and a bin `AmountRow` |
| From the kit or the stash; where, and what state | `SourcePick`, `SourceChip`; `StateCell` |
| A chosen material or stitch; what I have of it; where it's used | `MaterialPanel`; `OwnStock`; `UsesList` |
| A bar: progress, storage; stock; a project's materials | `Meter`; `StockMeter`; `ReadinessStrip` |
| A design or a project: row, in focus, picture | `ListRow`; `TopCard`, on the phone `FocusRow`; `Tile`; the line under its name `ProjectLine` |
| A picture, or the place to add one | `Preview` |
| A project's status; today's crosses; a day of the diary | `StatusSelect`, `StatusSign`; `LogToday`; `DayRow` |
| A file or my own pattern in a project | `FileCard` |
| Names and values; big numbers | `Facts`; `Figures` |
| A chart; a month in pictures; a picture to share | `Graph` (`charts/PeriodGraph`); `MonthPictures` (in the picture to share); `ShareCard` |
| A row that leads somewhere; a device; a plan | `LinkRow`; `DeviceRow`; `PlanCard` |
| Sync: the sign (opens its panel by itself), everything about it | `SyncBadge`; `SyncPanel` |
| Every key, by ⌨ in the editor | `Shortcuts` |
| A page's head: laptop, phone and tablet; the phone's bottom | `PageBar` (its name `AppBrand`); `TopBar`; `BottomNav` |
| A project's head on the tablet | `ProjectHead` |
| The head of a list; a group that folds; another fold; a section; a group of settings | `ListHead`; `Group`; `Disclosure`; `Card`; `Card` with `block` |
| A panel at the side | `SidePanel` (`StatsPanel`, `AccountPanel`) |
| A dialog; on touch | `Dialog`; `Sheet` |
| Waiting; empty, not found, an error | `Spinner`; `Placeholder` |
| The stork on a page; the logo | `Bird`, only in the places of 1.5; `Logo` |
| After an action; about the page; a hint; a colour's note | `Toast`; `Notice`; `Tooltip`; `NoteSign` |
| A stitch; the key | `SpecialDiagram`; `KeyIcon`, `KeyRow`, `KeyForm`, `SymbolPick` (all symbols, all lines) |
| Only the editor | `Editor`, `ToolBar`, `NowTool`, `Chart` |

**By hand on purpose**, each used once: the usage table, the landing, the app check's chart and steps, the choices in the key
and the yellow fold rows of the PDF chart (`S9-pdf-chart-web`).

### 1.5 The font, the stork and the logo

**Fixel**, by MacPaw and AlfaBravo, free (SIL OFL 1.1). Take **version 1.211** from fixel.macpaw.com: the older copy on GitHub has no folk
symbols. The file made for the canvas is `fixel.css` there (36 KB, Latin and Ukrainian). For the build, make the same:

- the variable font at the "Text" width (`wdth` 75), weights 400–800;
- its alternate letters (`salt`) as the usual ones; a plain 0 and 7 among the digits of equal width;
- `size-adjust: 101.3%; ascent-override: 95.7%; descent-override: 30.1%; line-gap-override: 0%`, so lines and heights stay as they were drawn in Onest;
- its 0 is narrower, so a width in `ch` is about 6 % bigger than with Onest (68 → 72);
- paragraphs `text-wrap-style: pretty`, the words of an empty page `balance`.

**The storks** (`Bird`; the finished suite, chosen 30 Dec, instead of the six of 26 Dec): white and black, a red beak and legs, sewn in crosses, straight on the page, never on a disc. Large (`md`, 3.7 px a cross, the two
coarser ones 4.66), on a whole page: the bird and one thing. Small (`sm`, 4 px a cross), in a panel, a dialog, a list or a menu: that thing alone. Colours: `--stork-white`, `--bird-black`, `--bird-edge` the edge and what it holds (black on light, white on
dark), `--stork-red`, `--accent`. One stork = one meaning, one place per page; never in a button or a row. The drawings are the board `Brand-stork-suite`, copied cross by cross into `kit/birds.ts`; a size without a drawing can't be asked for.

| `kind` | Drawing | Means | Where |
|---|---|---|---|
| `empty` | an empty nest | nothing here yet | no projects, no designs, one's own colours, versions, an empty key; a shared picture with little to show |
| `noMatch` | large: a frog's eyes over the water; small: the frog on its head | nothing matches | every search and filter |
| `offline` | the candle | it can't be reached | projects, the stash, one's own colours, the account; "Ви офлайн" |
| `failed` | a missed needle's eye | it didn't work | something couldn't be read: designs, a pattern, a preview, versions |
| `gone` | a feather | it isn't there any more | page or project not found, account deleted, the project's design is gone |
| `done` | a cup of tea | all done | nothing to buy or order |
| `choose` | ducklings | choose one | the column beside a list, print with nothing ticked |
| `signIn` | a key on a ribbon | the door | "Увійдіть…", a page for stitchers only |
| `mail` (large only) | its head in the mailbox | nothing has arrived | Received |
| `laptop` (large only) | a cage too small | open it on a laptop | "Відкрийте це на ноутбуці" |
| `gift` (large only) | flies with a heart | from us to you | "Мобільна версія вже скоро!", support |

**The logo** (`Logo`; chosen 29 Dec, instead of the stork of 26 Dec): a soaring stork, a silhouette in the colour of the words in every theme, nothing behind it. Three drawings by size: from 64 px, 24 to 63, under 24 (`kit/logoPaths.ts`).
It stands by the name (32), in the sign-in dialog (96), in the browser's tab and as the installed app's icon. The iPhone's icon and Android's cut one still show the blue tit: they need a ground, not chosen yet.

### 1.6 Size and space (drawn 25 Dec, approved 26 Dec)

One role, one size, on every page:

| Role | Laptop | Touch |
|---|---|---|
| The number a page is about, one on a page (its % smaller) | 44 / 700 | 44 / 700 |
| The page's name | 34 / 700 | 28 / 700 |
| What is chosen in a list, in its panel | 26 / 600 | 24 / 600 |
| A section of a page, the head of its list, the other numbers | 22 / 650 | 20 / 650 |
| A dialog's name (22 wraps in small dialogs) | 19 / 600 | 18 / 600 |
| A group in a list; a section inside a ground, a panel, a dialog; a name in focus | 17 / 600 | 18 / 600 |

Names in a row 16, text 15, small controls 14, second lines 13, heads of columns 12. The editor keeps its sizes.

- **Much air before a section, little after its name**: 44 px and 12 px. No line between sections of a page: the space does it.
- **Lists in groups**: the group's name over its rows. Projects and My designs on a laptop (30 Dec) are laid out as Floss: the statuses or the designers in
  the left panel, the list, the three in focus (the last three designs) in the right one. Only the list scrolls.
- **A row's bar** is up to 340 px, 6 px high, and joins the name with the percent. In a narrow list the bar gives way, never the name.
- **A focus card** on a laptop is 208 px wide, in the panel (30 Dec): a square picture of 76 px, the name at most two lines, the bar and the button under them; no ★, it is in ⋯.
  A design's facts stand one under another.
- **A project's or a design's picture is a square**: in a row, a tile, a focus card (asked 25 Dec).
- **Columns of a row** go by the width of the list: a project from 700 px (the days under what is missing), a design from 820; from 920 the days have
  their own column, the row is 92 px high, its picture 68. Narrower, and on the phone: one line of facts.
- **A gallery** (`.tiles`): tiles of one size, five in a row at most. On the phone two; the last of an odd number takes the whole row, its words, percent
  and bar beside the picture.

### 1.7 Motion (drawn 25 Dec for the editor, longer and on every page since 26 Dec)

**29 Dec (G3): stronger, chosen: the livelier of two strengths** ⇒ replaces 120 / 200 / 320 with "no bounce". What `globals.css` and `kit/motion.ts` get besides the times below: `--ease-out` .3 .8 .3 1 · `--ease-snap` .32 1.36 .6 1
(rows, small signs) · the press springs back with .3 2.4 .5 1 · pop from .86 × .46 · rise from 36 px · slide from 64 px · a small sign from .5 · rows 30 ms apart, 200 ms in all at most.

**29 Dec, later: all of it at the level of the dialog** (asked; drawn on `F-motion`, to be looked at). Three rules for the whole set:
- **One order for all that opens**: the ground first, out of what was pressed; then what is in it, one after another (14 px, from the side the ground came from; 30 ms apart, 180 ms in all, in a menu 90). The ground is opaque after a third of the way.
  Closed: what is in it goes first, then the ground, back to what opened it, which gives a little.
- **Too far and back is for what is small**: a press, a sign, a knob, a row (4 %, never more than 4 px). A ground never: a dialog, a menu, a panel, a tint.
- **Never two texts on each other, never an empty place**: what passes goes over, on its own ground; what gives way goes on in the same direction.

One set for the whole system, live on the canvas: Foundations, board `F-motion`. Names as in the app's `src/ui/kit/motion.module.css`.
A new screen takes from it, never makes its own.

| Motion | What it does | In / out | Editor | Elsewhere | In the app |
|---|---|---|---|---|---|
| Pop | the ground out of the corner of its button, then its lines from the button's side, their signs grow in; each can be pressed at once | base / out | every menu | menus, lists of choices, panels by a button | `useGround("pop")`: `Menu`, `Popover`, `PickField` |
| Open | a dialog comes out of the button that opens it as an empty sheet, on a slight curve (sideways first, up or down after it), and unpacks: head, content, buttons 30 ms apart from 14 px below, its sign grows in; the page behind dims. Closed: its content goes first, it flies the same curve back, the button gives as it takes it. The button is gone: it just leaves. No overshoot (drawn 29 Dec, to be looked at) | slow / 260 ms | every dialog a button opens | the same | `Modal` (`useDialogGround`) |
| Rise | up by 36 px, then its words and its button; no overshoot | slow / out | a toast; a dialog a key opened, or one in another's place | the same | `useGround("rise")`: toasts; `Modal` |
| Fade | in the same place, from 6 px below | base / out | ✓ saved, a warning | what has loaded | `fadeIn` |
| Slide | 64 px: deeper from the right, back from the left, its lines after its head; the step before goes on the other way by half of it. What a tab holds: from the side of the tab pressed | slow / – | key ↔ its form, special stitches, own thread, steps of a PDF | steps of a dialog, the tabs of a page | `Step`; `slideIn`, `slideBack` |
| Side | a panel out of its edge, its sections a little after it; closed, back into the same edge all the way, never a fade in the middle: its sections first, the ground after them; what is beside it moves with it | slow / base | the side panel (K) | panels that open over a page | `useSidePane`; `useGround("right")` |
| Sheet | from the bottom edge, then its lines; back down into it the same way | slow / base | menus on a phone | every sheet | `Sheet` |
| Unfold | grid rows, the only height that changes; its lines come from under the head, closing they are gone first; the arrow springs | slow / base | sections, print's options | every fold | `Disclosure`, `Group` (`useUnfold`) |
| Hand over | one folds, the next unfolds where it stands, same time and curve; ✓ is drawn in the row, the sum rolls; the page scrolls so that the same button is under the pointer | slow | the guide's steps | the check of a reader app, what is ticked off one by one | new |
| Glide, the chosen one | the tint is pulled to the one pressed like a thread: its front end is there at 72 % of the time, the other end follows; pressed halfway, it goes on from where it is | slow | brush size, view, a near colour in the key, tabs | **the pages in the top bar** (its line), every switch and tabs | `useGlide`; `common/usePageLine` |
| Roll | a number: only the digits that change go, each on its own reel, the last one first; up for more, down for less | slow × 1.3 | the count of a colour | crosses, percent, the count of a group | `Roll` |
| ✓ | drawn from its short end to the long one (`stroke-dashoffset`) | slow × .8 | ✓ saved | a tick box, a row bought, a day noted | `draw`; `Check` |
| Press | the button gives by 5 % and springs back | press | every button | every button | the buttons' CSS |
| Glide, rows | rows go to their new places one after another, 4 % too far and back; the one that passes others goes first, over them, on a ground with a shadow; a new one from the left, a deleted one out to the right, the rest close up when it is nearly gone | slow | order, groups, delete, undo | projects, floss, queue, basket | `Moving` with `data-move` |
| Flash | a soft tint runs along the row from its sample, stays a moment, goes | 2 × slow | a colour added or edited | a row saved | `flash` |
| Nudge | swings by 7 px and dies down, only when the mistake is new; the reason is written | 2 × base | a wrong cell, size, brand | every field | `nudge` |
| Ring | closes in on the cell one is taken to | 2 × chart | next mark, go to a cell | – | new, on the canvas |
| Wait, pulse, done | as today | – | PDF, saving; the guide | everywhere | `Button busy`, `pulse`, `done` |

| Step | Time | For |
|---|---|---|
| on the chart | 0 | everything drawn, erased or changed |
| fast | 120 ms | the state of a control: ground, line, words; a hint |
| press | 150 ms | a button gives and springs back |
| base | 230 ms | pop, fade, a switch; a panel, a sheet, a fold that closes |
| slow | 380 ms | rise, slide, side, sheet, unfold, rows, a ground that grows, the chosen tint, a number, ✓ |
| out | 150 ms | menus, dialogs, toasts, rows that leave |
| chart | 140 ms | only the view: zoom and fit by a button |

One tempo on every page, the editor too (`globals.css`; the same in `kit/motion.ts`: `DUR`, `EASE`, `WAY`). Tried and dropped: a shorter one in the editor (90–160).

**Nothing just appears** (asked). Every change in every part is one of these; a new part takes its line, never makes its own.

| What happens | Motion | Step | In the app |
|---|---|---|---|
| Something new comes | fade; by its button pop; a dialog out of its button; a toast rises; on a phone sheet; a panel side | base, slow | by itself, once it is drawn (`useGround`) |
| Something goes | the same way back, as a still picture; the page is free at once | out | by itself, once it isn't drawn |
| One thing takes the place of another | the old one leaves first; the new one starts at .6 of its time: never two texts on each other | out, base | new: a delay on `fadeIn` |
| A row changes its place, or its neighbour goes | every row glides to where it is now | slow | `Moving`; rows keyed by id, never by index |
| A ground has more or less in it | it grows or shrinks, what is below moves with it | slow | new; `Disclosure` for what unfolds |
| A word, a number, a sign becomes another | the new one fades in, in the same place; a small sign from .5 | base | new: `fadeIn` on a changed `key` |
| Another page is pressed in the top bar | the line is pulled to it at the press, never waits for the page; the page itself is there at once. ⇅ to the other role: the line goes along, the pages find their places, new ones come when there is room | slow | `common/usePageLine` |
| Another month, a step further or back | slide, 64 px: later from the right, earlier from the left; the names of the days stay | slow | `Step`; `slideIn`, `slideBack` |
| Another of several is chosen | the tint and its ring are pulled to it and take its size, under the signs; what one chooses from stays where it is | slow | `useGlide` |
| Another kind, with its own fields | what both have stays still; the rest slides in from the side of the one pressed | slow | `slideIn`, `slideBack` on the changed rows |
| A control is pointed at, chosen, off, wrong | its ground, line and words fade; pressed is at once | fast | the part's own CSS |
| A switch, ✓, a radio | the knob slides, the sign grows | base | the part's own CSS |
| A bar has more or less | it goes to its new length | slow | `Progress`, `StockMeter` |
| "Куплено", "Прийшло", "Уже замовлено" | the row says it, then goes to its group (folded: to its line, whose count goes up); not in the list any more: it goes out; the rest close up. Undo: the same way back | base, slow | new (G4) |
| Crosses are added | the number rolls on, the line grows | slow | `Roll`, `Meter` |
| A project is finished | its picture is stitched once more, the seal comes, a rain of paper; a press anywhere goes to the end | 2.3 s | new; `confetti.ts` becomes the rain |
| A project is packed | its materials go into the box on the button (nine at most), the box goes to the status; on a phone it closes in the button | 1.1 s | new |
| A picture to share opens | it fills once, in the order it was stitched; what is saved is always whole | 0.9 s | new: the canvas of `render/share` drawn by time |
| A page opens | at once: nothing performs on arrival | 0 | – |
| One draws, drags, types, moves a slider | at once | 0 | – |

On the canvas all this is one file, `motion.js`: it compares the page before and after a change and eases the difference. It only stands in for the app's helpers; don't port it.

- **On the chart everything drawn, erased or changed is there at once** (asked): a stitch, a line or a rectangle while it is being drawn, the eraser, fill, undo,
  a deleted colour, colour or symbols, the eye. Never a fade.
- **The hand never waits.** A tool, a colour, moving by hand, the wheel, typing in a search: the same frame, 0 ms. The tool
  in hand is lit at once, the one before fades. A press answers at once, letting go is soft.
- **Only the view glides, and only when a button moved it**: zoom, fit, the room a panel leaves (in the panel's time). It is drawn on the canvas, not stretched. A press on the chart ends it at
  once, and the stitch goes where the pointer is.
- **What closes is gone at the press**: it can't be pressed and covers nothing; only its picture fades. Anything can be pressed again halfway.
- Only `transform` and `opacity`; two sizes change, what unfolds and a ground around it. Ease-out in, ease-in-out out; a small overshoot only for what is pressed, rows and small signs, never for dialogs, panels or the chart. **At rest nothing has a transform**: a menu inside would open in the wrong place.
- **One folds, the next unfolds** (a check's marks): the same time and the same curve, so what is below stays still; the ground goes with its content. Never hold a ground's height (`useGrowing`) while a fold inside it moves: it stays empty and then jumps (seen on the canvas, 29 Dec).
- A far row isn't travelled to: the tint and the rows that were out of view just fade.
- **Reduced motion**: only fades, 80 ms in, 60 out; no travel, unfolding or shaking. The words, the red field and the row in view stay.

**The three moments, how they are made** (26 Dec; the code to read is in the boards named):

- **A picture to share fills** (`ShareCard`; live on the board Motion, and "Готово!" → "Поділитися…" in `S4-celebrate-web`, `S2-finish-phone`). It starts 260 ms after the dialog opens and runs once.
  - A project, in work or finished: the line is drawn from the first day to the last in 640 ms, even; each dot comes (200 ms, from .4) when the line gets to it; the ground under the line fades in from 60% of the way, 320 ms.
  - A year: the months grow from the bottom, January first, 280 ms each, 38 ms apart. A month: the days with crosses come from the 1st, 240 ms each, 70 ms apart.
  - Words, numbers, the project's picture and the date are there from the start. "Зберегти картинку" and "Поділитися" never wait and always give the whole picture. Another size or tick doesn't play it again.
  - On the canvas only: it starts when it is seen, and a press shows it again.
- **"Готово!"** (`S4-celebrate-web`, `S2-finish-phone`). 2.3 s for any project, each day of the diary one breath, a big day a longer one. Made from the project's picture, never the pattern: 28 × 35 squares, the cloth found by its colour,
  the rest in up to five threads, light first, the rarest last. Then the seal (240 ms), its tick (320 ms) and the rain: about 480 pieces on a laptop, 220 on a phone, eight colours, gone in 8–9 s. A press anywhere goes to the end.
- **"Позначити зібраним"** (`S2-project-web-kitted`). Nine things at most. The status changes when the box gets there.

## 2. How the reference did it (laptop)

| | Main design | Reference |
|---|---|---|
| Font | Ysabeau Office | Onest (since 25 Dec Fixel, see 1.5); the name пташечка stays in Nunito |
| Text | 18 px, small 16 / 14 | 15 px, small 14 / 13 (now 13 / 12, see 1.3) |
| Section headers | 20–26 px, light | 17–19 px, weight 600 (now fixed in 1.3) |
| Controls | 40 px, small 32 | 34 px, small 30 |
| Rows | key 56, list 80, table 48 px | key 44, floss to choose 40, My designs 68, table 34 px (now airier, see 1.3) |
| Corners | cards 18 px, buttons 10 | pictures and panels 16 px, buttons 11 |
| Row dividers | full width | 1 px, from where the text starts, stopping before the edge; hidden beside the selected or hovered row |
| Fields | white or sage, depending on the place | one soft tone of the page everywhere, no outline until hover or focus |
| Motion | 120–320 ms, lists jump | 90–200 ms: the selection slides, neighbours glide, removed rows fade out (now 1.7) |

Sizes of the focus cards: picture 142 px (now 168, see 1.6), 56 px between cards with a 1 px line in the middle (14 px shorter than the card at each
end).

The code: `elevated.css` and the `EL-*` files on the canvas. The CSS overrides `kit.css` inside `.el`, so read it for values;
don't copy its selectors. Its gradient syntax mostly draws the 1 px lines.

## 3. Colours: not part of this

The reference's greens belong to one theme. Don't carry its colour values to other themes or treat them as decided. Apply
the rules (one tone, flat, the accent tint only on what is chosen, 4.5:1) with each theme's own colours.

## 4. Not drawn yet

- **Themes**: five colours (937, 797, 550, 3350, 900), each light and dark. The editor and a project are drawn in all ten (`…-themes`); the rest in 937 light, or 550 dark where the state differs. They need only their colours.
  In the light ones the page is about L .975 with a breath of its colour, in the dark ones L .205; fields, buttons and chosen rows step away from it the same way in all. No red theme: red means "delete" and "a problem".
- **The landing** is always light (26 Dec), in the colour of the chosen theme (31 Dec).
- The sizes in section 2 are for laptop; the phone's and tablet's are in [redesign-restyle-plan.md](redesign-restyle-plan.md) §3.

The other pages, phone and tablet, dialogs, menus and states are on the canvas, all approved 26 Dec.

## 5. How to apply it

- Start with the shared parts (`kit.css`, pages Foundations, Parts, Shared screen pieces), then go screen by screen. A
  change that suits every screen goes into the part, not the screen.
- **The whole system stays aligned.** A change on one screen is made on every related one too: laptop, phone, tablet, dark, every state.
  Not where a comment says "only the web".
- **What appears on two screens is a shared part** (1.4), drawn once with all its states and variants. A more specific one is built from the
  general one (`StatusSelect` from the dropdown). A new part gets a states board and a note on Parts, and a line in 1.4.
- **A screen is drawn whole once or twice, in two themes** (phone and tablet: once each more). Everything else about it, states, tabs, menus,
  dialogs, is on one board beside it, `…-parts` ("only what changes"): the changing part alone, its variants side by side. No new full screen for a state.
  All ten looks (asked 26 Dec): only the editor and a project, `S8-editor-themes` and `S2-project-web-themes`; each only imports its `…-dark` board with each theme. Change the page there.
  A dark board stays only if it shows a state the light one doesn't. No dark copy of a light board.
- **A new view replaces the old one in place**; no copy of the old stays beside it. Ideas go to "Open choices", numbered. It was cleared on 26 Dec: only
  the storks are left.
- **The editor looks right: don't edit it** while changing other pages. When a shared part changes, the editor must look as before.
- Leave the pages "Look trial", "Main design, elevated" and "Elevated, crisp corners" (rejected) as they are, for comparison.
- Look at each screen, laptop and phone, light and dark, against section 1 before showing it. Record new decisions in
  `redesign-decisions.md`.
