# Redesign — decisions so far

Sources: **C** canvas comments (15 Dec 2026), **D** `mobile-parity-plan.md` phase D + §3, **S105 / S106 / S107** SPEC
§15.105 (15 Dec), §15.106 and §15.107 (16 Dec), **P** `redesign-plan.md` §1–2 (23 Dec; only where it overrides).
Where two disagree the newer wins: **⇒ replaces** / **~~replaced~~**. **OPEN** = not decided. **⚠** = sources don't fit.

## Scope and look

- P: redesign on branch `redesign`; `dev` stays releasable.
- P: six themes stay, single colours may shift; **fonts change**, with Ukrainian letters ⇒ replaces D "DM Sans / Fraunces".
- **23 Dec:** the terracotta theme (3830) goes; **937 is the default**, 550 its dark pair; the directions are drawn in both ⇒ replaces P "six themes stay". Not built.
- **24 Dec: direction A (today, refined) is chosen; B (the thread organiser) is dropped** ⇒ replaces 23 Dec "A and B go on". C (the paper chart) stopped on 23 Dec. Rounds 2 and 3 are kept in `redesign-directions/`, not on the canvas.
- **24 Dec: the look is elevated: flat, one tone, soft separation, more compact, a new font, quiet motion.** The directions are in [redesign-style.md](redesign-style.md); the canvas page "Main design, elevated" is the inspiration, not a specification. Its colours are not decided; themes differ only in colours. Small crisp corners were tried and rejected. Applied to every screen on a copy: [redesign, elevated](https://claude.ai/artifact/SnQaf8Ku5vDJ8y572ebYPm); the canvas before it stays as it was. Not reviewed yet.
- **24 Dec: a tint is a choice** (a view, a filter, a row, a tool); **an underline is where you are** (the top bar, a project's tabs).
- P: no new features; looks, layout and wording only.
- P: web and phone drawn together, built in turn (shared → web → phone); editor redesigned too, last.
- D: 100 % parity on the stitching side; no editor, My designs, Special stitches or Check on phone / tablet.
- D: one column, 16 px margins, cards `--radius-lg`, ~~serif section titles~~ (24 Dec: the new font, bolder, see redesign-style.md).
- D: tap targets ≥ 48 px; main action in the thumb zone or the bar's ＋.
- D: rows = picture left, two lines, one trailing control.
- D: tables → stacked cards; menus → action sheets; dialogs → sheets with a grab handle.
- D: numbers in `tabular-nums`; status is a coloured tag with the web's words.
- C/D: every "+ Create new" dropdown of the web can create on the phone too (pick-or-create sheet).
- C, **24 Dec** (elevated canvas): **a brand input is always a dropdown that can add a new one** ("Додати бренд «…»" when what's typed isn't there); the same for series. One part, `BrandField`, also for manufacturers and fabrics. A filter ("Усі бренди") stays a plain dropdown. In the app, naming a brand in the key and in "Що в цій схемі", and renaming a brand, are still plain text fields. Open: on the phone the list is drawn under the field, not as the sheet above.
- C, **24 Dec** (elevated canvas): **a label and its options are one part, `Choice`.** Drawn: settings on one line, label left, options right; the label above, bold, among fields or when a line is too narrow. Never a small grey label over the options.

## Navigation and gestures

- D: bottom bar, 4 tabs: Projects · Stash · Stats · Me; navigation only; burger removed; addresses unchanged ⇒ replaces S105 drawer (the drawer is what's built).
- D: pushed screens have ‹ back.
- **23 Dec:** sign-out goes to the landing page (not built; today it stays at the address).
- **23 Dec:** signing in on a page the role lacks goes to the home page (not built; today it stays).
- **23 Dec:** with both roles, home is My designs unless last on Projects (as built).
- C/D: scrolling down hides top bar, tabs, project head, search, view switches and bottom bar; 8 px up brings them back; sheets keep their head.
- D: gestures (swipe tabs / rows, long-press, pull to sync, drag sheet down, hold ±), each with a visible equivalent.
- D: no custom edge-swipe back.
- D/S105: tablet = the phone UI wider, projects list beside the project.

## Projects

- **24 Dec: batch 1 (Projects, New project) approved.** Canvas page "1 Projects, New project". The rest is drawn without a stop after each batch: 2 (a project), 3 (floss, beads, fabrics), 4 (stats, sharing), 5 (account, sync, sign-in), 6 (designs, stitches, app check), 7 (landing, help, admin), 8 (the editor: menus, chart, side panel, key, tips) and 9 (the editor's dialogs) are on the canvas, not reviewed yet. Each screen has one home: the canvas page of its number; My designs is on "6 Designs, stitches, check", the main editor and the key form on "8 Editor", what isn’t decided on "Open choices".
- C: ★ and "Put in focus" are one thing: called **In focus** everywhere, no separate item.
- C: group options: status, readiness, manufacturer.
- **24 Dec** (batch 1): by readiness goes from ready to not: Everything's there → Missing something (fewest first) → Materials unknown → Finished ⇒ replaces today's order (missing first).
- C/D: row swipes stay (left Pause / Finish / More, right ★), also in ⋯ and long-press.
- C: no "Add a finished project…" in the Show sheet.
- C: "Log today" on the focus card opens a small bottom sheet with the project screen's quick inputs and a submit button.
- C: New project is in steps: type → pattern → the rest.
- C: New project has a manufacturer field.
- C: "From my stash": no adding materials in the dialog; a notice says it's done after creating.
- **24 Dec** (batch 1): on the laptop "+ today" on a focus card opens a small panel (crosses or %, +10 +100 +500), not a field on the card.
- **24 Dec** (batch 1): a row's ↑ ↓ are in its ⋯ menu; dragging stays.
- **24 Dec** (batch 1): "From my stash" in New project: the laptop types the colours in the dialog, the phone only says it's done on the project's page.
- C, **24 Dec** (elevated canvas): "Прив’язати схему…" has a search, as picking a design in New project, on the laptop and the phone. Proposed with it, not confirmed: "Спершу ті, що є в запасах" and the stash line under each design. The app has none of the three there yet.
- C, **24 Dec** (elevated canvas): on the phone the first "+ сьогодні" must not shift the row. All three are the same soft square with a plain +, without the word: the sheet it opens says "Сьогоднішні хрестики". Its name for screen readers stays "+ сьогодні"; the percent has a fixed place. The tablet's cards have three soft "+ сьогодні" with the word. On the laptop the first stays filled, the others text.
- C, **24 Dec** (elevated canvas): the card "Як працює черга" is one of a kind: remove it or make it a guide dialog. Drawn, not confirmed: removed; the usual "?" beside "Усі проєкти" opens the help at `projects#queue`. That answer still needs the line that ordered materials count as on their way.
- C asked, **24 Dec** (elevated canvas): a project's name and maker are still edited in place. Drawn, not confirmed: a quiet pencil always beside them (the app shows it only on hover), a soft fill when pointed at; the same in the phone's "Про" (`InlineText`).

## A project: progress and diary

- C: quick buttons +10 +100 +500 (±1 is the control above), same in the day sheet.
- C: no second set of logging controls beside the log dialog.
- C: latest diary entries shown on the progress screen.
- C: Plan card merged into the Progress card, smaller controls.
- C: diary has "load from a file".
- C: time **is** tracked: keep the Time input ⇒ replaces the earlier "remove it". ⚠ The canvas removed it anyway (`LogDay` has none) and says it dropped time elsewhere too: put it back.

## A project: materials, fabric, about

- C: hand-made project can add floss and beads (button + dialog, "+ Add colour…" dialog).
- C: one-off checklist items (To get) are shown.
- S106: a readiness strip (All / To buy), one table per kind (Colour · Needs · From · State), fabric as a card.
- S106: To buy is a filter of the same tables ⇒ replaces D's separate Materials and To buy panes.
- S106: From chip: Kit · Stash · Replace… (fabric: Kit · Stash / To buy) ⇒ replaces C "no 'Take from stash' / 'Edit colours' feature".
- C: To buy rows have **Bought**, full-width buttons, "3 m = 1 skein", and how much is already ordered / still to order.
- C/D: the "how many" stepper stays on the shopping rows.
- C: "Ordered" in materials is a status only, never a button, same look everywhere.
- C: Choose fabric: pick any fabric, then a piece from the stash.
- C: "Other base" dialog has no fabric option.
- C/S106: Replace with: any floss or bead, shows what the stash holds, closest first.
- C: a Pattern card: no editing, but OXS export.
- C: About mirrors the web: pattern W × H, colours · stitches, Takes ≈ days, Started, To buy ≈, All materials ≈.
- C: no "Export progress", no "Kit price", no element for a future feature.
- C: the prices dialog, with a button that opens it.
- **23 Dec:** the phone keeps taking a kit's photo from the camera (S105) ⇒ replaces C "no adding photos yet".
- C: share screens for project progress and for stats (month and year).
- C, **24 Dec** (elevated canvas): **a project's picture to share shows the design's picture, with its own tick "Картинка"** (on at first), laptop and phone, in work and finished. The app draws it always, without a tick; the tick is new.
- S107: Finished at once with Undo → congratulations → optional "Add kit leftovers…" (one "Left" amount per kit colour; never fabric) ⇒ replaces C's finish screen and S106 finishing.
- S106: no fabric leftovers; the piece in hand is used up.
- C, **24 Dec** (elevated canvas): **the attached file and my own pattern are two things**, as in the app: "Файл схеми" and "Моя схема", each its own section, also in the phone's "Про". "Відкрити й редагувати" makes the own pattern from the file and shows only until there is one; the file never changes. Drawn with it, not confirmed: that sentence is visible, not only on hover. One part, `FileCard`, with a variant for each case. The button stays "Відкрити й редагувати" (approved).
- C, **24 Dec** (elevated canvas): in Ukrainian over one / over two threads is **"через одну" / "через дві"**, never "по одній / по дві нитки" (that means strands in the needle). Corrected in the app too (`messages/uk.json`).

## Stash

- C, **24 Dec** (elevated canvas): **every row of a material list is the same height**, so a long list can be drawn in part (virtual scroll). A note is a sign in the row (`NoteSign`), whole on hover; on the phone it is in the colour's sheet. Drawn with it, not confirmed: 48 px on the laptop, 80 on the phone; long names and statuses are cut; a fabric's row on the phone shows its first piece and "+2".
- C, **24 Dec** (elevated canvas): **the stock meter stays**, by the rules of `mockups/stash-tables-2.html` (M1–M8): the whole bar is what open projects need; solid in hand, striped on its way, empty missing. In every Stash row and the colour's panel (`StockMeter`), one meaning everywhere. Drawn with it, not confirmed: words above and below the bar; the number over the name; no bar and no words in a row no project needs; the phone's row has the bar and what's left; the metres show by the amount, not anywhere on the row; Ordering keeps its sign, as in the mockup.
- C, **24 Dec** (elevated canvas): **a dropdown floats over what's under it, it never pushes it.**
- C/D/S106: no order dates, no late notice, no "Received all".
- S106: views are Gallery · Stash · Ordering; Ordering = To order + On its way, no prices, no grouping ⇒ replaces S105 "gallery · stash · shopping" and C's "Shopping" view.
- C: the view switch lives in the Filters sheet (button renamed; looks like the Projects view sheet).
- C: To buy / On its way are filters; no extra "To buy" heading.
- C: names stay readable: controls go under them.
- C: ordering cards show how much is ordered and how much to order.
- C: no saved filters in the Filters sheet ⇒ replaces D "Filters sheet (… presets)"; the web's presets are for new patterns only.
- C: no extra "1 skein" button beside − / +.
- C: stash controls add and subtract skeins **and** metres, without opening the card.
- C: **OPEN** — the amount control: A–D rejected as not enough, E / F / G / H offered. P: redrawn in step 3, one recommended. Canvas page "Open choices": three variants and six ideas.
- C/D: colour sheet has no stepper: "Add to shopping list" and "Ordered 1 skein", as on the web.
- C/D/S106: one free-form autosaved note per floss / bead / fabric, web too, edited only in the side card / sheet ⇒ S106 adds: also a grey line in Stash and Ordering rows, replaces C/D "nowhere else".
- C: no "In my patterns" in stitcher mode.
- C: no second "Piece" control on the fabric sheet (add via the "Add a piece" presets + Other size).
- C: fabric sheet keeps **Duplicate**.
- C: dialogs for new own floss, bead and fabric, with all the web's abilities.
- C: fabric Type is a switch (Aida · Evenweave · Linen), as on the web.
- C/D: Stash filters drill down brand → series; colour families.
- C, **24 Dec** (elevated canvas): **how close a colour is = the sign alone** (`MatchMeter`), the word on hover; every sign has the same width. As in the app, a tick means "за таблицею". Drawn, not confirmed: on the phone a tap shows the word.

## Me and account

- C: no detailed sync notes (who changed what).
- C: "This device" shows what the web's sync dialog shows.
- C: the sync card restyled for the phone, same features.
- C: fix the "Reset this device…" layout.
- C: **OPEN on the canvas** — Delete account needs the web's confirmation (type the account's email); not drawn yet.

## My designs

- **24 Dec:** on the laptop three designs are in focus, not one; ~~list rows have columns for size, colours and date~~ a list row is the
  name with one small line of facts under it, its colours on the right (approved).
- **24 Dec:** the three focus cards have no border: space with a short thin line in the middle separates them, and ⋯ stands right
  after "Продовжити" (approved; rules in redesign-style.md, 1.2).
- **24 Dec:** the working pages have no footer; the source code, support and privacy links are in the ☰ menu.

## Editor

- **24 Dec** (batch 8): the view and zoom box always floats at the bottom right of the chart, as today; never in the top bar.
- **24 Dec** (batch 8): the bar under the chart is thin and follows today's: one line, 30 px.
- **24 Dec:** the toolbar is adaptive, as today (`useStacked`): in the top bar when it fits there with the design's name still readable (140 px or more), else in a row of its own over the chart; when the chart is narrower than the tools, that row goes across the whole window. Both drawings are correct ⇒ replaces OPEN. It depends on the window's width, not on the length of the name.
- **OPEN** — on "Open choices": saying "already in the key" without the warning.
- C, **24 Dec** (batch 8): "Чим малюю" shows the chosen tool's shortcut next to its name, as today; not while a tool is only held.
- **24 Dec** (batch 8): what to add to the key is one row of icons, the chosen one says its name (idea 1); the other options are kept on "Open choices".
- **24 Dec** (batch 8): "Find a blend for a colour" stays, folded at the bottom of the blend form (ED25).
- C, **24 Dec** (elevated canvas): **"Нова схема" has the fabric** (base and count), as in the app; it was lost on the canvas.
- C, **24 Dec** (elevated canvas): **a set is named in place, without buttons**, as in the app: Enter or a click elsewhere keeps, Esc gives up. The same for naming one's own brand (`InlineName`).

## Project rules already in force (S105)

- Phone = shortest side < 600 px; tablet = touch, both sides ≥ 600; laptop = the rest.
- Pages the phone lacks say "Open this on a laptop".
- Offline works as on the web; Android back closes the top sheet first.
- Share target and the Received screen for files shared into the app.
- The Shopping page is gone: shopping is a project's To buy and the stash's Ordering.
