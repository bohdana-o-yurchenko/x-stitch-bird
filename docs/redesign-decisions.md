# Redesign — decisions so far

Sources: **C** canvas comments (15 Dec 2026), **D** `mobile-parity-plan.md` phase D + §3, **S105 / S106 / S107** SPEC
§15.105 (15 Dec), §15.106 and §15.107 (16 Dec), **P** `redesign-plan.md` §1–2 (23 Dec; only where it overrides).
Where two disagree the newer wins: **⇒ replaces** / **~~replaced~~**. **OPEN** = not decided. **⚠** = sources don't fit.

## Scope and look

- P: redesign on branch `redesign`; `dev` stays releasable.
- P: six themes stay, single colours may shift; **fonts change**, with Ukrainian letters ⇒ replaces D "DM Sans / Fraunces".
- **23 Dec:** the terracotta theme (3830) goes; **937 is the default**, 550 its dark pair; the directions are drawn in both ⇒ replaces P "six themes stay". Not built.
- **24 Dec: direction A (today, refined) is chosen; B (the thread organiser) is dropped** ⇒ replaces 23 Dec "A and B go on". C (the paper chart) stopped on 23 Dec. Rounds 2 and 3 are kept in `redesign-directions/`, not on the canvas.
- **24 Dec: the look is elevated: flat, one tone, soft separation, more compact, a new font, quiet motion.** The directions are in [redesign-style.md](redesign-style.md); the canvas page "Main design, elevated" is the inspiration, not a specification. Its colours are not decided; themes differ only in colours. Small crisp corners were tried and rejected. Not applied to the other screens yet.
- P: no new features; looks, layout and wording only.
- P: web and phone drawn together, built in turn (shared → web → phone); editor redesigned too, last.
- D: 100 % parity on the stitching side; no editor, My designs, Special stitches or Check on phone / tablet.
- D: one column, 16 px margins, cards `--radius-lg`, ~~serif section titles~~ (24 Dec: the new font, bolder, see redesign-style.md).
- D: tap targets ≥ 48 px; main action in the thumb zone or the bar's ＋.
- D: rows = picture left, two lines, one trailing control.
- D: tables → stacked cards; menus → action sheets; dialogs → sheets with a grab handle.
- D: numbers in `tabular-nums`; status is a coloured tag with the web's words.
- C/D: every "+ Create new" dropdown of the web can create on the phone too (pick-or-create sheet).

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
- S107: Finished at once with Undo → congratulations → optional "Add kit leftovers…" (one "Left" amount per kit colour; never fabric) ⇒ replaces C's finish screen and S106 finishing.
- S106: no fabric leftovers; the piece in hand is used up.

## Stash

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

## Project rules already in force (S105)

- Phone = shortest side < 600 px; tablet = touch, both sides ≥ 600; laptop = the rest.
- Pages the phone lacks say "Open this on a laptop".
- Offline works as on the web; Android back closes the top sheet first.
- Share target and the Received screen for files shared into the app.
- The Shopping page is gone: shopping is a project's To buy and the stash's Ordering.
