# Redesign: plan for restyling the other canvas pages

**Done 24 Dec 2026, waiting for review:** [Пташечка — redesign, elevated](https://claude.ai/artifact/SnQaf8Ku5vDJ8y572ebYPm), a **copy**: 426 boards on
the same pages. The [canvas before it](https://claude.ai/artifact/XhzwGFQi8cVNEXc7E2Wo7y) is untouched. Where the text below differs, this holds:

- Answers: Q1 the rounded "Main design, elevated" (crisp corners rejected); Q2 tint = a choice, underline = where you are; Q3 the phone sizes as in §3.
- Also taken from the reference: the three focus cards with vertical lines between them (now on every My designs board), and no footer on working pages.
- Decided later (24–25 Dec): [redesign-decisions.md](redesign-decisions.md) wins over this plan; e.g. the footer stays only on the landing.
- Not copied: Look trial, Main design elevated, Elevated crisp corners. So step 1 (protecting them) fell away.
- The editor boards show the tools in the top bar (it adapts, decided 24 Dec), so the chart starts higher.
- My designs opens on the list, as in the reference; the gallery is one press away.
- The "chosen" tint is the reference's in 937 and 550; the other themes follow the same rule. Text is at least 4.5:1 in all five.

---

Written 24 Dec 2026. Puts the approved look ([redesign-style.md](redesign-style.md)) on every other page of the
[canvas](https://claude.ai/artifact/XhzwGFQi8cVNEXc7E2Wo7y): Foundations, Parts, Shared screen pieces, pages 1–9. No app code.

**Based on** both documents, the canvas's index and notes, its comments, `kit.css`, the `elevated*.css` files, and the source of
about 75 of the 475 files (every main screen type; the rest are mostly states of the same screens). The boards were read as
code, not looked at as pictures.

## 1. What must not change

The reference gives the **styling only**. Each board keeps its own places, order, words, controls and states.

- Something the reference doesn't show (progress bars, "+ сьогодні", ★, swipes, tabs, filters, states) **stays**, in the new look.
- Something only the reference shows is **not copied** elsewhere: the colour strip belongs to designs, so projects don't get one.
- Checked by script, not by eye: each board's text, buttons, labels and parts are listed before and after. **The two lists must be
  the same.** Exceptions: the footer on working pages (removed by decision), and what §7 decides.

## 2. Needs your answer

| # | Question | The plan assumes |
|---|---|---|
| Q1 | **Your link opens "Elevated, crisp corners"**, which redesign-style.md lists as rejected ("like a bank app"). That page also still has bordered cards and the footer | The rounded page, **"Main design, elevated"**. Corners are four values in one place, so changing your mind later is cheap |
| Q2 | "One look for chosen" is the tint, but the reference still underlines page names in the top bar | **Tint = a choice** (a view, a filter, a row, a tool). **Underline = where you are** (the top bar, a project's tabs) |
| Q3 | Phone sizes aren't decided | §3, tried on two phone screens first (step 3) |

## 3. Foundations: the values

Into `kit.css` as tokens. Laptop values are the reference's; phone and tablet are my proposal.

| | Now | Laptop | Phone, tablet |
|---|---|---|---|
| Font | Ysabeau Office | Onest (the logo stays Nunito) | same |
| Text / small / smallest | 18 / 16 / 14 | 15 / 14 / 13 | 16 / 14 / 13 (under 16 px an iPhone zooms into a field) |
| Section header | 20–26, light | 17–19, weight 600 | 18, weight 600 |
| Page title | 32–42 | 26, a project's name 32, weight 600 (titles: style §1.3) | 24 |
| Controls | 40, small 32 | 34, small 30 | 48 to touch; may look smaller |
| Rows: list / stock / table | 80 / 64 / 48 | 68 / 44 / 34 | 72 / 64 / rows, not a table |
| Corners: cards / buttons / small | 18 / 10 / 6 | 16 / 11 / 6–9 | same |
| Space between sections | 24–32 | 32–40 | 28 |

**Colours: every theme by the same rule**, made from its own ink, page and accent; no rule names a theme.

- Card, panel, row, sheet and dialog = the page's colour. Only menus, popovers, the zoom box and toasts keep their own.
- Field = 6 % ink on the page. Short line = 17 % ink. Hover = 11 % ink.
- **The "chosen" tint has to get stronger.** It was tuned for white cards; on the page it's nearly invisible in the light themes
  (contrast with the page 1.08–1.10; the reference has 1.19). About 14 % accent gives 1.20–1.24 (18 % in 550: 1.39).
- On that tint some text falls under 4.5:1 (quiet text in 797: 4.19, in 3350: 4.38; accent text in 937: 4.44). So on a chosen row
  the name is ink and the quiet text goes one step darker.
- In 310 the page is pure black, so a shadow can't be seen: dialogs and menus there rely on the thin edge every theme has.

## 4. Parts: where most of the work is

Most boards draw through shared parts, so this step changes most of the canvas at once.

| Part | Now | New |
|---|---|---|
| **Card** | white, 24 px inside | No fill, border or side padding. Section header, then content on the page. Space between sections; a short line only where space isn't enough |
| **ListRow, StockRow, ColourCell rows, UsesList** | rows on a white card, full-width lines | Rows on the page. Line from where the text starts, stopping before the edge; hidden by the chosen row and the one under the mouse. Soft rounded hover |
| **TopCard, FocusRow** | white card, picture to its edge | Picture 142 px with a soft shadow; name, facts, bar and buttons on the page; ⋯ right after the button; a short line between cards. First button filled, the others accent text |
| **ColourTable, Table** | 48 px rows, full lines | 34 px rows, soft line from the text; numbers weight 500 |
| **MaterialPanel** | white card | On the page, thin edge and soft shadow on the list's side only |
| **Dialog, Sheet** | white | Page colour, soft shadow, background dimmed. Header 17–19 px bold; groups start like panel sections |
| **Fields, Stepper, Choices** | white on the page, page colour on cards | One soft tone everywhere; outline only on hover and focus |
| **Tabs, Chip** | underline; filled accent | By Q2: tint for choices, underline for places |
| **Checkbox, Switch, Radio** | accent when on | Same, smaller on the laptop |
| **Button, BuyButtons** | Bought filled in every row | One filled button per area: in rows Bought is accent text, Ordered quiet |
| **Tree, Menu, KeyRow** | | Same tint and hover as rows; Menu corners 12 |
| **PageBar, TopBar, BottomNav** | 72 / 64 / 72 px; white bottom bar | 56 / 56 / 64 px plus the phone's safe area; page colour, a short soft line above the bottom bar |
| **Toast, Tooltip, Placeholder, Meter, Tag** | | Only size, font and corners |

**Colour samples keep their frame and the room around them** (your comments of 23 Dec): removing the cards must not bring back
bare blocks running to the edge.

**Motion**: hover 120 ms, moving rows 180, folds 200; leaving is faster than arriving. The chosen tint slides from row to row.

## 5. Page by page

What the parts don't do by themselves. Lines, white fills and sizes written by hand inside a board are replaced by script, then checked.

| Page | Boards | What needs a designer's hand |
|---|---|---|
| **Foundations** | 8 | New type, space, shadow; the five theme boards show one tone, the new tint and measured contrast |
| **Parts** | 122 | §4. Update the notes that now say the opposite ("rows stand on one white card", "no lines") |
| **Shared screen pieces** | 28 | Lists, card, panel, table, dialog, laptop and phone. The example the other pages follow |
| **6 Designs, stitches, check** | 13 | My designs = the reference; its dark board, dialogs and states follow. Stitches: tiles without cards, panel like Floss. Check: the numbered list is hand-made (19 lines) → list rows; green and red marks stay |
| **1 Projects, New project** | 40 | Focus cards in the new form **with** maker, bar, ★ and "+ сьогодні". Row: picture, name, small facts, bar on the right. Group headers bold with a quiet count. New project's steps: sections by space. Swipe colours stay |
| **2 A project** | 46 | The densest page. Left column (picture, status, facts) straight on the page. Progress, Plan and Diary become sections. Materials: three tables share edges and columns; fabric is a section, not a box. The readiness strip stays, quieter |
| **3 Floss, beads, fabrics** | 44 | Three columns without three boxes: tree, list, panel with a soft edge. Framed samples. Gallery tiles without cards. Fabric pieces: lines → short ones |
| **4 Stats and sharing** | 29 | Figures in one column without a card, short lines. The calendar and bars are the colour on this page. **The pictures people share are content: not restyled**, only the dialog around them |
| **5 Account and sync** | 21 | 4–6 cards a page → sections in the same two columns. Delete stays last and apart. Sync: a conflict is marked by an icon and bold text, not a filled box. Sign-in: one column on the page |
| **8 Editor** | 17 | The reference covers the bar, key and key form. The other sections (references, checks, totals, fabric, grid, materials, versions) start the same way. Bars over the chart float, so they keep a lighter colour. Hand-made menus → the Menu part |
| **9 Editor: dialogs** | 9 | Groups inside a dialog by header and space. **Print preview, PDF pages and charts stay white paper.** The chosen page or grid gets the tint |
| **7 Landing, help, texts, admin** | 14 | Landing: same font and flatness, but roomier; its editor picture is redrawn from the new editor. Help: 15 answer cards → sections with short lines. Usage: 60 table lines → soft ones. Landing, help and texts **keep the footer** |
| **Open choices** | 35 | Follows the parts by itself. No choice is made here |

**Left as they are**: Look trial, Main design, elevated, Elevated, crisp corners, `S8-key-kind-ideas`.

## 6. Steps

You review after steps 3, 4 and 9; the rest I check myself.

1. **Protect the four above.** They read the same `kit.css` and parts I'm about to change. They get a copy of today's `kit.css` and of the
   parts whose markup changes. The canvas holds 512 files and has about 475, so copies stay few. *Done when: they look the same before and after.*
2. **Foundations and Parts** (§3, §4), in all five themes. Values go into `kit.css` itself, not on top as in `elevated.css`.
3. **Shared screen pieces + two phone screens** (Projects; Floss ▸ Stash), in 937 and 550. **→ You look, best on your phone.** Sizes are fixed after this.
4. **Pages 6 and 1.** Closest to the reference, so mistakes in the parts show here first. **→ You look.**
5. **Pages 2 and 3.** The densest lists and tables.
6. **Pages 4 and 5.**
7. **Pages 8 and 9.**
8. **Page 7**, last: it shows pictures of the finished editor.
9. **The whole set**: every screen type side by side, the same thing drawn two ways, leftovers of the old look. **→ You look.**

**Checked at every step**: the before/after list (§1) · text at least 4.5:1 in every theme · nothing cut or wider than its frame, Ukrainian
at 360 px too (Onest is wider than Ysabeau) · 48 px touch targets · no white fill, gradient or full-width line left · one filled button per area ·
laptop and phone, light and dark, seen as pictures. New decisions go to `redesign-decisions.md`.

## 7. Risks and open comments

- **Lists may be hard to read without cards.** You said on 23 Dec that rows were hard to tell apart and lists lacked padding. Answer: the
  short line, the hover and 12–16 px inside each row. Look for this first in step 3.
- **Everything on one tone can look unfinished** on nearly empty pages (Account, a new project). Answer: bold headers and tighter spacing,
  not a fill.
- **Not part of the restyle, still open**: the stash amount control; "already in the key" without the warning; the more compact "draw a symbol"
  dialog, if the current board isn't enough.
- Pages 2–9 aren't approved yet. If you want something moved, say so before its step: the restyle keeps places exactly as drawn.
