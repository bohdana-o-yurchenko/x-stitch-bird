# Redesign: style directions

Approved 24 Dec 2026. For whoever restyles the rest of the redesign: laptop, phone and tablet, all themes.

**The reference** is the canvas page [Main design, elevated](https://claude.ai/artifact/XhzwGFQi8cVNEXc7E2Wo7y#page-elevated),
rows 937 and 550: the editor, My designs as a list, the key form. **It is an inspiration, not a specification.** Section 1 is what
to follow: rules the user approved. Section 2 is how the reference did it: a starting point, change it where a screen needs something else.

**Every screen in this look:** the canvas [Пташечка — redesign, elevated](https://claude.ai/artifact/SnQaf8Ku5vDJ8y572ebYPm) (its `kit.css` holds the values).

What was liked: flat and fresh; no white fill on the page; air, but not too much.

This is about styling and motion. Places, content and wording stay as in [redesign-decisions.md](redesign-decisions.md); no
new features.

## 1. Rules

General ones first, then the approved parts one by one (1.2). They hold for every page, panel, dialog and theme.

### 1.1 General

1. **One tone.** The page, side panel, cards and rows share the page's colour. No white or near-white area behind rows,
   cards or panels, and no panel darker than the page. Only small floating things (a menu, the zoom box) may be lighter.
2. **Flat.** No gradients, inner shadows or shine. **Themes differ only in colours**: the same shapes, sizes, lines, shadows
   and motion in each; no style rule names a theme.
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
9. **A font with character.** Modern and friendly, full Ukrainian (і ї є ґ), numbers of equal width.
10. **Motion you don't notice.** Things glide to their new place, leave faster than they arrive, and never delay drawing,
    typing or shortcuts. No effect that draws attention to itself. Reduced motion is respected.
11. **Readable.** Text at least 4.5:1 in every theme. Touch targets stay 48 px.
12. **One view, one job.** Many buttons that look the same mean the view does too much: split it. "Усі" is for choosing, "Купити" only
    for buying.
13. **Say it once.** No second explanation of the same thing, no lines of text where a bar with hints on its parts says it.
14. **What can be pressed looks like it.** A button has a soft shape; words alone can't be pressed. A tint is a choice, an underline is
    where you are or a link to a page, never an action.
15. **Specific, not generic.** A button that does something of its own has an icon before its word (a cart for "Замовлено"); every status
    has a sign or a colour of its own.
16. **One margin on every page**: 48 px on the laptop, 24 on the tablet, 16 on the phone. Only the editor has none.
17. **Nothing pushes or overlaps.** A dropdown floats over what is under it; editing in place doesn't move or cover its neighbours; a
    button that appears doesn't shift the row.

### 1.2 Approved parts

- **Lists** have no frame and no fill: the rows lie straight on the page or panel. Lists in the same place share edges, sample
  size, text start and dividers (the key and the floss to choose from). A divider is short: it starts where the text starts and
  stops before the edge; it's hidden beside the chosen row and the one under the mouse.
- **A row of designs** is a picture, the name with one small line of facts under it, the design's colours as a strip on the
  right, and ⋯. Not a column for each fact ("bland"). Columns are for real tables of numbers (the shopping list).
- **Cards** (three designs in focus) have no border and no fill. The picture is the only object; name, facts, colour strip and
  buttons lie on the page. **Space with a short thin line in the middle separates one card from the next**; space alone wasn't
  enough.
- **⋯ stands beside what it belongs to**: on a card right after "Продовжити", never at the far edge next to another card.
- **Buttons on the cards**: only the first card has the filled button; the others have a soft one (words without a shape can't be pressed).
- **Under the mouse or with keyboard focus** a row or card gets a soft background, and its colour strip grows by 6 px. On a
  card the picture also rises 3 px. The text and the neighbours stay where they are.
- **A tool's options are one thing**: the brush sizes sit together in one soft outline; the chosen one is smaller than the tool
  itself.
- **Колір · Обидва · Символи**: the chosen view has the "chosen" tint; no coloured strip behind the three.
- **The drawing tools adapt**: in the top bar when they fit, else in a row of their own, as in the app today (board "the tools
  adapt to the window").
- **"Чим малюю"** shows the chosen tool's shortcut next to its name.
- **Working pages have no footer**, nor do help, support and the privacy policy. Its links are in the ☰ menu. Only the landing has one.
- **The side panel** (`SidePanel`) divides a page the way the editor is divided: on the left what the page is about or how to choose, on
  the right what is chosen in the list. A project, floss, beads, fabrics, stitches, help, privacy, account, statistics; laptop only.
- **Tabs stand on one thin line**, the current one marked dark. What belongs to a tab (a button, a switch) stands on the same line, on the right.
- **Every group of rows folds by its heading**, and closed it still says what matters.
- **The pages in the laptop header stand in the middle** of the window.
- **⋯ always opens a menu**, never only a hint. In a row that changes its own background a small button has none.
- **A control used many times in a list takes little room**: an amount is "Press, slide, let go"; the bigger − / + are on the card.
- **The landing may be striking and fun**: one tall stitched picture you follow by a red thread, not a row of equal cards.

**Tried and rejected:** hairlines everywhere, animated sewing round the selection (look A); many tones and high contrast
(look B); light and shadow relief, "feels old" (look C); a black accent; whitish cards under rows; a dark sage side panel;
gradients, "dated and ugly"; the font Geist, "very basic"; small crisp corners (3–6 px), "like a bank app": the corners stay
as rounded as in section 2; a column for each fact in a list row; cards with a border, and cards with only space between them;
a frame round a list; a coloured strip behind a view switch; a footer on working pages; lines between groups of the same kind; a tick box
that means "bought"; an underline on a price; − / + and metre buttons in every row; a landing of equal cards, "too simple, not fun".

## 2. How the reference did it (laptop)

| | Main design | Reference |
|---|---|---|
| Font | Ysabeau Office | Onest; the name пташечка stays in Nunito |
| Text | 18 px, small 16 / 14 | 15 px, small 14 / 13 |
| Section headers | 20–26 px, light | 17–19 px, weight 600 |
| Controls | 40 px, small 32 | 34 px, small 30 |
| Rows | key 56, list 80, table 48 px | key 44, floss to choose 40, My designs 68, table 34 px |
| Corners | cards 18 px, buttons 10 | pictures and panels 16 px, buttons 11 |
| Row dividers | full width | 1 px, from where the text starts, stopping before the edge; hidden beside the selected or hovered row |
| Fields | white or sage, depending on the place | one soft tone of the page everywhere, no outline until hover or focus |
| Motion | 120–320 ms, lists jump | 90–200 ms: the selection slides, neighbours glide, removed rows fade out |

Sizes of the focus cards: picture 142 px, 56 px between cards with a 1 px line in the middle (14 px shorter than the card at each
end), colour strip 10 px high and at most 220 px wide (20 px high in a list row).

The code: `elevated.css` and the `EL-*` files on the canvas. The CSS overrides `kit.css` inside `.el`, so read it for values;
don't copy its selectors. Its gradient syntax mostly draws the 1 px lines.

## 3. Colours: not part of this

The reference's greens belong to one theme. Don't carry its colour values to other themes or treat them as decided. Apply
the rules (one tone, flat, the accent tint only on what is chosen, 4.5:1) with each theme's own colours.

## 4. Not drawn yet

- **The other themes**: screens are drawn in 937 and 550; the rest need only their colours.
- **The landing in the dark themes**: not decided.
- The sizes in section 2 are for laptop; the phone's and tablet's are in [redesign-restyle-plan.md](redesign-restyle-plan.md) §3.

The other pages, phone and tablet, dialogs, menus and states are on the elevated canvas, not all reviewed.

## 5. How to apply it

- Start with the shared parts (`kit.css`, pages Foundations, Parts, Shared screen pieces), then go screen by screen. A
  change that suits every screen goes into the part, not the screen.
- **The whole system stays aligned.** A change on one screen is made on every related one too: laptop, phone, tablet, dark, every state.
  Not where a comment says "only the web".
- **What appears on two screens is a shared part**, drawn once with all its states and variants. A more specific one is built from the
  general one (`StatusSelect` from the dropdown).
- **A new view replaces the old one in place**; no copy of the old stays beside it. Ideas go to "Open choices", numbered, and stay there
  for history after the choice (`Idea-*`, `Stash-*`): don't edit them.
- **The editor looks right: don't edit it** while changing other pages.
- Leave the pages "Look trial", "Main design, elevated" and "Elevated, crisp corners" (rejected) as they are, for comparison, and never edit or delete
  `S8-key-kind-ideas`.
- Look at each screen, laptop and phone, light and dark, against section 1 before showing it. Record new decisions in
  `redesign-decisions.md`.
