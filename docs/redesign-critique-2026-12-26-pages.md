# Redesign critique, 26 Dec 2026: everything except the editor

Canvas: https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe (version `1798276320-9929`). Nothing on it was changed.
The other half: [the editor](redesign-critique-2026-12-26-editor.md).

**Score 30/40, Good** (25 Dec: 28). 26 findings: P1 1 · P2 15 · P3 10.
Method: single-context, no sub-agents. Laptop, phone, tablet, light and dark. Motion and the live app were not judged.

**How to find a place:** canvas page → board title → the frame's label inside the board (the bold line over it).

| Short name | Canvas page | Board title |
|---|---|---|
| Projects | 1 Projects, New project | PG01 · web · Projects, by status |
| Projects, parts | 1 Projects, New project | PG01 · PL01–PL06 · PL08 · PL09 · web · Projects: only what changes |
| New project | 1 Projects, New project | PL10–PL12 · web · New project, step by step: only what changes |
| Project | 2 A project | PG02 · PJ01–PJ03 · PJ15 · web · Progress |
| Project, parts | 2 A project | PG02 · PJ01–PJ03 · PJ07–PJ09 · PJ13–PJ15 · web · A project: only what changes |
| Project, dialogs | 2 A project | PJ01 · PJ04–PJ05 · PJ07–PJ14 · PJ16 · PJ17 · web · A project: menus and dialogs |
| Project, phone | 2 A project | PJ02 · phone · Progress, scrolled out |
| Project, phone parts | 2 A project | PG02 · PJ01–PJ03 · PJ07–PJ09 · PJ13–PJ15 · phone · A project: only what changes |
| Project, tablet | 2 A project | PG02 · tablet · Materials |
| Floss | 3 Floss, beads, fabrics, stitches | PG05 · MT01 · MT02 · MT04 · MT06 · web · Stash |
| Stash, parts | 3 Floss, beads, fabrics, stitches | PG05–PG07 · MT01–MT07 · MT11 · web · Floss, beads, fabrics: only what changes |
| Stash, phone parts | 3 Floss, beads, fabrics, stitches | PG05–PG07 · MT01–MT02 · MT06–MT07 · phone · Floss, beads, fabrics: only what changes |
| Stitches | 3 Floss, beads, fabrics, stitches | PG18 · web · Special stitches, one's own open |
| Month | 4 Stats and sharing | PG04 · web · My month |
| Account | 5 Account and sync | PG08 · AP10 · web · Account |
| Sync | 5 Account and sync | AP08 · AP12 · AP13 · AP17 · web · Sync: the panel, the badge, dialogs |
| Sign in | 5 Account and sync | AP06–AP07 · AP09 · AP11 · AP14 · web · Sign in, delete, no room, what's new |
| Designs | 6 Designs, check | PG17 · MD01–MD03 · web · List and gallery |
| Designs, parts | 6 Designs, check | PG17 · MD01–MD06 · web · My designs: only what changes |
| App check | 6 Designs, check | PG19 · web · Half way: an issue with a note, several apps |
| Help | 7 Landing, help, texts, admin | PG12 · web · Help |
| Privacy | 7 Landing, help, texts, admin | PG15 · web · Privacy policy |
| Toast | Shared screen pieces | Laptop: bottom middle, 24 from the edge · Phone: 12 above the bottom bar |

## Main issues, with fix recipes

### F1 · P1 · The stitch instructions contradict their drawing
- **Look at:** *Stitches*, right panel. The drawing has circles 1–6; under it "Порядок вишивання" runs "вгору 1 → вниз 2 … вгору 11 → вниз 12".
- **Why it matters:** "вгору 5 → вниз 6" is the third stitch, but the circle 5 marks the fifth. Followed literally, the stitch comes out wrong.
- **Recipe:**
  1. On the large drawing, put 1–12 at the holes: odd where the needle comes up (the open circle), even where it goes down (the arrow's tip). Where holes coincide, write "2, 6".
  2. Take the 1–6 circles off the lines. The list's own green 1.–6. keeps the order of the stitches.
  3. Keep the line "Непарні числа: голка вгору, парні: голка вниз."
  4. If 12 numbers don't fit larger stitches (Серце Родос has 13), keep 1–6 on the drawing, drop the list and leave "Показати".
- **Done when:** any "вгору N" can be found on the drawing as the hole N.
- `/impeccable clarify`

### F2 · P2 · One project gives two forecasts
- **Look at:** *Project*: left panel "Займе ≈ 11 днів по 400 на день (поки що прикидка)"; right, "Прогноз": "через 1 день". Also *Project, parts* → "The panel on the left" → "PJ02 · Finished", and *Project, tablet*, under the bar.
- **Recipe:**

  | State | The "Займе" row |
  |---|---|
  | Nothing logged yet | ≈ 11 днів по 400 на день (поки що прикидка) |
  | Under way, pace known | no row: "Прогноз" says it |
  | Finished | no row: "Почато" and "Завершено" say it |

- **Done when:** no screen shows two different numbers of days.
- `/impeccable clarify`

### F3 · P2 · "Запас 4 м" means "left over" on a page called Запаси
- **Look at:** *Stash, parts* → "MT07 · Ordering", first two rows; *Stash, phone parts* → "MT07 · Ordering, scrolled out".
- **Why it matters:** beside "Бракує 12 м" it reads as "you have 4 m".
- **Recipe:** "треба 12 м для «Лелеки над озером», **лишиться** 4 м". Use "запас" only for what a person owns.
- **Done when:** "запас ‹number›" is found nowhere.
- `/impeccable clarify`

### F4 · P2 · The sync conflict says "моє" and "їхнє" about one person's devices
- **Look at:** *Sync* → "AP12 · A conflict, the panel open" (top left) and "AP12 · Problems" (top right), first item.
- **Why it matters:** nothing says when each was changed, and "Узяти їхнє" replaces work without asking.
- **Recipe:**
  1. Text: "«Лелеки над озером» змінено на двох пристроях. Зараз — версія з цього."
  2. Buttons with device and time: "Лишити з цього, 14:20", "Узяти з Android, 13:52". The editor's "Змінено у двох місцях" already shows times this way.
  3. After either, a toast with "Повернути".
- **Done when:** a person can tell which side is newer without opening the project.
- `/impeccable harden`

### F5 · P2 · Red messages stay, but can't be closed
- **Look at:** *Toast*, both boards; *Project, parts* → "Not done"; *Designs, parts* → "Failures stay".
- **Recipe:**
  1. The Toast part gets an ✕ on the right for every red message, 32 px on the laptop, a 48 px press area on the phone. Label "Закрити".
  2. With an action, the order is text → action → ✕.
  3. Dark messages keep closing by themselves, without ✕.
- **Done when:** every red message on the canvas has an ✕; it comes from the one part.
- `/impeccable harden`

## All findings: where to look and what to do

| ID | P | Where to look | What is wrong | Fix |
|---|---|---|---|---|
| F1 | P1 | *Stitches*, right panel | Drawing 1–6, text 1–12 | Recipe above |
| F2 | P2 | *Project*, left panel and "Прогноз"; "PJ02 · Finished" | Two forecasts | Recipe above |
| F3 | P2 | *Stash, parts* → "MT07 · Ordering" | "запас 4 м" means left over | Recipe above |
| F4 | P2 | *Sync* → "AP12 · A conflict…", "Problems" | "моє / їхнє" | Recipe above |
| F5 | P2 | *Toast* | No ✕ on red | Recipe above |
| F6 | P2 | *Designs*: three cards on top, the first three rows below | The same designs twice | "Інші дизайни", without the ones on top, as *Projects* does |
| F7 | P2 | *Month*, days 24–31 | 2.5:1 contrast (measured); your rule is 4.5:1 | The muted colour at full strength, no opacity |
| F8 | P2 | *Floss*, "Запаси" at the top left | A switch that is off has a dark filled track and looks on | Pale track with an outline when off |
| F9 | P2 | *Project, phone parts* → "PJ01 · No photo yet"; *Project, parts* → "PJ08 · Not started…", left panel | "№ 1 у черзі … У черзі останній, після зібраних" | Keep the number; drop the sentence about being last |
| F10 | P2 | *Project, parts* → "PJ08 · PJ09 · PJ13 · Materials, all", fabric row | The dropdown "50 × 55 см" has no label | "Купити відріз: 50 × 55 см" |
| F11 | P2 | *Project, phone*; compare *Project, phone parts* → "PJ01 · PJ14 · PJ15 · About" | Picture, status and ★ are only in the last tab | Status and ★ in the head, moved from "Про", as on the tablet |
| F12 | P2 | *Projects, parts* → "PL03 · Nothing found"; *Designs, parts* → "Nothing found"; *New project* → "PL11 · Nothing found" | No "Скинути фільтри", though the rule asks for it and the stash has it | Add the button when a filter or a search is on |
| F13 | P2 | *Projects* (headings in the markup); *App check* | Projects has no h1 and starts with h3; App check goes h1 → h3 | A hidden h1 "Проєкти"; card names h2; groups in App check h2 |
| F14 | P2 | ⇅: beside the name in the top bar, and *Project, dialogs* → "PJ11 · Replace a colour"; ↩: *Sync* → "Скинути цей пристрій…" and undo | One icon, different actions | ⇅ only for the role; replace and reset get their own |
| F15 | P2 | *App check*, right panel | "У файлі: `<stitch>; колір …`" is shown to everyone; "Є проблеми" is filled red | Fold the code under "Подробиці"; a soft button with "!" |
| F16 | P2 | *Stash, phone parts* → "PG05 · Gallery" | Most colour names are cut, no hint | Two lines for the name |
| F17 | P3 | *Project, parts* → "Materials, all" (bar: "1 в дорозі") and "Materials, to buy" ("В дорозі 2") | Two counts | Count things to get in both |
| F18 | P3 | *Projects*, the list | One project per heading, mostly air | Less space between groups of one row |
| F19 | P3 | *Account*, left panel | Deleting the account is its main block | The last block of the page, as on the phone |
| F20 | P3 | *Help* | About 150 underlined links; designer topics first in a stitcher's bar too | Fold by topic; the current role's group first |
| F21 | P3 | *Project, tablet*, the head; *Project*, left panel | Picture cropped at the lake; 4:5 on the laptop, though pictures are square | One square, the whole design inside |
| F22 | P3 | *Designs*, any row | "Ш 60 × В 60 стібків" and "2 870 стібків" side by side | "Ш 60 × В 60" without the word |
| F23 | P3 | *Sync* → "AP08 · Sign out, changes waiting"; *Sign in* → "AP09 · Delete the account" | Red "Однаково вийти" though nothing is lost; the hint in the field is the exact email | Plain button; empty field |
| F24 | P3 | *Sign in* → both "AP11 · No room…" | "Зрозуміло" is the main button, "Керувати дизайнами" the second | Swap their weight |
| F25 | P3 | *New project* → "PL12 · From a file, the account is full" vs *Account* | "98 МБ зі 100", elsewhere 150 | "148 МБ зі 150" |
| F26 | P3 | *Privacy*, first paragraph | "безкоштовний редактор дизайнів", no stitching half | Name projects, stash and diary too |

## What works, keep it
- The project page: 95 %, the bar, one place to add today's crosses.
- What is missing comes first, with a sign and a word.
- The landing speaks to stitchers too; its main button is on the first screen (y 796 at 1440 × 900).

## Since 25 December
- **Fixed:** buttons that read as facts, the landing's first screen, the landing for stitchers, the delete-account text, status chips repeating headings, phone views hidden in filters, "+" in read-only, overlapping file cards.
- **Partly:** on-the-way counts, cropped pictures.
- **Still open:** F1–F14, F16–F18, F20, F21, F23, F25, F26.
- **New:** F15, F19, F22, F24.
- **Unchecked:** the landing on a tablet, the signed-out badge, chart colours across periods.

## Suggested order
1. F1 → 2. F2–F4, F9, F10, F22–F26 (texts, one pass) → 3. F5, F7, F8, F13, F14 (shared parts: one fix changes every page) → 4. the rest.
