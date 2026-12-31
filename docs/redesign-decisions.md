# Redesign — decisions so far

Sources: **C** canvas comments (15 Dec 2026), **D** `mobile-parity-plan.md` phase D + §3, **S105 / S106 / S107** SPEC
§15.105 (15 Dec), §15.106 and §15.107 (16 Dec), **P** `redesign-plan.md` §1–2 (23 Dec; only where it overrides).
Where two disagree the newer wins: **⇒ replaces** / **~~replaced~~**. **OPEN** = not decided. **⚠** = sources don't fit.

**26 Dec: everything is approved, and the canvas is the source of truth**: [Пташечка — redesign, impeccable](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe).
Where a line below differs from what is drawn there, the drawing wins. What is left to decide for the build: [redesign-build-plan.md](redesign-build-plan.md) §1.
The boards `Idea-*`, `Stash-*`, `S8-onebar-web` and `S8-key-dup-ideas` named below were removed from the canvas the same day (asked), all but the storks:
`Idea-logo*`, `Idea-storks*`, `Idea-start-pattern`. A copy: `docs/redesign-pictures/open-choices-backup-2026-12-26/`, on this computer only.

## Scope and look

- P: redesign on branch `redesign`; `dev` stays releasable.
- P: six themes stay, single colours may shift; **fonts change**, with Ukrainian letters ⇒ replaces D "DM Sans / Fraunces".
- **23 Dec:** the terracotta theme (3830) goes; **937 is the default**, 550 its dark pair; the directions are drawn in both ⇒ replaces P "six themes stay". Not built.
- **24 Dec: direction A (today, refined) is chosen; B (the thread organiser) is dropped** ⇒ replaces 23 Dec "A and B go on". C (the paper chart) stopped on 23 Dec. Rounds 2 and 3 are only in git history (`docs/redesign-directions/`, deleted 2026-12-30).
- **24 Dec: the look is elevated: flat, one tone, soft separation, more compact, a new font, quiet motion.** The directions are in [redesign-style.md](redesign-style.md); the canvas page "Main design, elevated" is the inspiration, not a specification. Its colours are not decided; themes differ only in colours. Small crisp corners were tried and rejected. Applied to every screen on a copy: [redesign, elevated](https://claude.ai/artifact/SnQaf8Ku5vDJ8y572ebYPm); the canvas before it stays as it was. Approved 26 Dec.
- **24 Dec: a tint is a choice** (a view, a filter, a row, a tool); **an underline is where you are** (the top bar, a project's tabs).
- C, **24 Dec: words without a shape can't be pressed**, on every screen; it lives in the shared parts (Foundations, board "What can be pressed"). A button
  always has a soft shape; a switch has one thin outline round all its options, the chosen one tinted; a small list is a field with a caret; an underline is a
  link to a page, never an action; a state or a tag is words with a sign or a colour, no shape ⇒ replaces the text-only buttons, "Продовжити →" as accent text on
  the cards, and the pills of the tags. Without a shape only: a menu's name with a caret in the editor's bar, folding headers, names in a list. In a row under the
  mouse or chosen, its buttons are a step darker than the row.
- P: no new features; looks, layout and wording only.
- P: web and phone drawn together, built in turn (shared → web → phone); editor redesigned too, last.
- D: 100 % parity on the stitching side; no editor, My designs, Special stitches or Check on phone / tablet.
- D: one column, 16 px margins, cards `--radius-lg`, ~~serif section titles~~ (24 Dec: the new font, bolder, see redesign-style.md).
- D: tap targets ≥ 48 px; main action in the thumb zone or the bar's ＋.
- D: rows = picture left, two lines, one trailing control.
- D: tables → stacked cards; menus → action sheets; dialogs → sheets with a grab handle.
- D: numbers in `tabular-nums`; ~~status is a coloured tag~~ (25 Dec: a sign, `StatusSign`, never a coloured tag) with the web's words.
- C/D: every "+ Create new" dropdown of the web can create on the phone too (pick-or-create sheet).
- C, **24 Dec** (elevated canvas): **a brand input is always a dropdown that can add a new one** ("Додати бренд «…»" when what's typed isn't there); the same for series. One part, `BrandField`, also for manufacturers and fabrics. A filter ("Усі бренди") stays a plain dropdown. In the app, naming a brand in the key and in "Що в цій схемі", and renaming a brand, are still plain text fields. On the phone the list is under the field, as drawn (approved 26 Dec) ⇒ replaces the sheet above.
- C, **24 Dec** (elevated canvas): **a label and its options are one part, `Choice`.** Drawn: settings on one line, label left, options right; the label above, bold, among fields or when a line is too narrow. Never a small grey label over the options.
- **24 Dec** (critique 8, approved): **undo is "Повернути" everywhere; "Скасувати" only closes a dialog** (and "Скасувати замовлення" cancels an order). In the editor, where "Повернути" also turns things, undo is "Повернути, як було". "Can't be undone" is "Цього не повернути". The app still says "Скасувати" for both.
- **24 Dec** (critique 4, approved): **✕ only closes or hides, it never deletes.** Deleting is a bin or a line in ⋯, with Undo in a toast. A reference window's ✕ hides it; the picture is deleted in the "Референси" panel, in its ⋯ ⇒ replaces the question "Видалити картинку?". A fabric's piece in a row opens the fabric, where a bin takes it out. Left as it was: ✕ for a brand and for a thread of a blend inside the key form (`KeyForm` isn't touched).
- **24 Dec** (critique 13): **the editor's buttons stay icons without words, on purpose.** Every button without words has a hint with its name **and its key**, which comes quickly. Drawn with it, approved 26 Dec: after 0.1 s, on hover and on Tab, greyed buttons too, laptop only; not the browser's own slow tooltip (`IconButton`, `Tooltip`). ~~15 of 38 have no key in the app: the list with proposed ones is on "8 Editor", `S8-hints-web`.~~ C, 26 Dec: **no keys added, none dropped, none changed** ⇒ the proposed ones are gone; the app's list is `src/editor/shortcuts/keymap.ts`. `S8-hints-web` shows only the editor's own keys: C had the obvious ones (undo, copy, paste, save, Esc, Enter, arrows in lists) taken off the board; they still work, and the panel ⌨ lists the editor's as today.
- C asked, **24 Dec** (elevated canvas): **a button that does something of its own has an icon before its word**; "Замовлено" has a cart and is a part of its own (`OrderButton`). Drawn with it, approved 26 Dec: one action has one icon on every screen (the board "One action, one icon", `F-icons`); a purchase is told by signs: onto the list = a list with +, "Замовлено" = cart, on its way = truck (only a state), "Отримано" = parcel, "Куплено" = ~~tick~~ a bag (25 Dec, F1); the cart no longer means the shopping list; every line of an action menu has an icon. Words only: answers at the bottom of a dialog, "Додати" by a field, choices (switches, ~~status~~ (25 Dec: every status has its sign, below), order, sizes, export formats), buttons that only open a page. The editor is left as it is; only its shared "Спробувати ще раз" got the icon.
- C, **24 Dec** (elevated canvas, approved): **every group of rows folds by its heading** (`Group`): projects, designs, a project's materials, "Купити", the orders of floss, beads and fabrics. Press anywhere on the heading; a small arrow after the name and the number. Closed, it still says what matters ("Муліне 6 кольорів, бракує 2"). All open at first, only "Завершено" closed ⇒ replaces its button "Показати"; the page remembers what was closed. "3 готові кольори" inside a group stays. Drawn with it, approved 26 Dec: what belongs to the whole group ("З набору / Із запасів", "Змінити кольори…") hides while it is closed; a search shows what it finds in closed groups; numbers in the headings of "Купити". Not Statistics.
- C, **24 Dec** (elevated canvas): **a small button in a row has no background of its own** when the whole row changes its background (⋯, the drag handle, − / + of a stock row): two clashed, and on touch the square stuck out. Drawn, approved 26 Dec: it is grey and turns dark when pointed at; on touch the row's background goes 12 px past the content, so ⋯ is inside it. Tables and the editor are unchanged.
- C asked, **24 Dec** (elevated canvas): **every ⋯ opens its menu** (`MoreMenu`, the items of all menus in one place, as in the app): under the button on the laptop and the tablet, a sheet on the phone. On the canvas most were only drawn. Drawn with it, approved 26 Dec: "Скасувати замовлення" stands only in the menu of a thing that is on its way; no ⋯ where the project could not be loaded or does not exist. **25 Dec: the ⋯ by "Поділитися…" is removed**; "Прогрес з файлу…" stays in the project's own ⋯ and in "+ Додати" of the diary.
- C asked, **25 Dec** (elevated canvas): **a project's status is a part of its own, `StatusSelect`**, made from the dropdown, **and every status has a sign of its own** (`StatusSign`). Approved 25 Dec: icons, not colours (colours here are floss; seven are hard to tell apart) ⇒ replaces the app's coloured dot (`statusDot`). Drawn, approved 26 Dec: Хочу вишити = heart, Збираю = basket, Зібрано = closed box, Заплановано = flag, Вишиваю = needle, На паузі = pause, Завершено = tick in a circle (the plain tick stays for "Маю" and "chosen"). The sign stands wherever a status is named: the project's page, New project, groups of projects, a project's line, the diary; "Завершити", "Пауза" and "Позначити зібраним" have the sign of the status they set. Not in the headings of the statistics. The list: under the field on the laptop and the tablet, a sheet on the phone.
- C, **24 Dec** (elevated canvas): **every page starts at the same margin; only the editor has none**: laptop 48, tablet 24, phone 16. The project's page was 20 on the laptop, five tablet pages were 16.
- C, **24 Dec** (elevated canvas): **a part with a title after a short line needs more air.** Drawn, approved 26 Dec: 28 px above the line, 18 below: the line belongs to the part under it. On a project's page and in the sync window. **No lines between groups of the same kind** (Замовити, В дорозі), only between different parts.
- C, **24 Dec** (elevated canvas): **the panel on the left is one part, `SidePanel`**: a project (312–372 px), floss, beads, fabrics, stitches, help, the privacy policy (276 px). Drawn with it, approved 26 Dec: it stays while the page scrolls. The editor's panel isn't changed.
- C asked, **24 Dec** (elevated canvas): **what is chosen in the list stands in the same panel, on the right** (`SidePanel side="right"`): a colour, a bead, a fabric (328 px) ⇒ replaces the card beside the list. Parts with short lines: the colour, what I have, matches, projects; bold titles, as on the left. Drawn with it, approved 26 Dec: the stitch on the Stitches page too (372 px), as in the app both pages share one panel; with nothing chosen the panel stays and says so; the phone's sheet has the same parts and lines.
- C asked, **25 Dec** (elevated canvas): **"На цій сторінці" on a help page is the same panel, on the right**, 276 px (`SidePanel side="right" kind="nav"`), its list is `Tree`. The phone keeps the fold.
- C, **24 Dec** (elevated canvas): **the list of brands and series is one part, `Tree`**, on every page that has such a list. Drawn with it, approved 26 Dec: help and the privacy policy use it too; the chosen row has the "chosen" tint, not only bold text; series show only under the chosen brand, as in the app.
- C, **24 Dec** (elevated canvas): **the quick filters are one part, `QuickFilters`**: switches with counts in the side panel and in "Додати муліне". Drawn with it, approved 26 Dec: the same part as chips in the phone's Фільтри.
- C, **24 Dec** (elevated canvas): **the choice of a hue is one part, `HuePicker`**, with all its states. Drawn with it, approved 26 Dec: the chosen circle has a ring and a tick, ✕ under the mouse clears it; the name with ✕ beside the circles is gone, because it pushed the search box.

- **25 Dec** (approved after a check of every board): **one strict system: the same thing looks and works the same everywhere and comes from one part.** The rules
  and the table "need → which part" are in [redesign-style.md](redesign-style.md) §1.3, §1.4. 13 new parts: `LinkRow`, `DayRow`, `Facts`, `Figures`, `PeriodBar`,
  `MonthPictures`, `Graph`, `ShareCard`, `PlanCard`, `ThemePick`, `MaterialTile`, `AmountRow`, `Notice`.
- **25 Dec** (approved): **waiting is a spinner after 1 second everywhere; no skeletons.** `Skeleton` is deleted from the canvas. CLAUDE.md §2 says the same
  since 26 Dec; the app's code still has them. The place of what is coming is still kept, so nothing shifts.
- **25 Dec** (approved): **the plans are "Free" and "Pro"**, in the admin's pages too ⇒ replaces "Безкоштовний" there.
- **25 Dec** (approved): **the add buttons are "+ Муліне", "+ Бісер", "+ Тканина"** ⇒ replaces "+ Додати тканину".
- **25 Dec** (approved): **the page's name is 26 px, a project's 32**; icons 16 / 18 / 22, 20 on touch.
- **25 Dec** (approved): deleted from the canvas: the parts `Skeleton` and `TimeSpent` (the editor draws its own), 11 props and 6 classes nobody used.
- **25 Dec** (approved): six small things in the editor: section titles in its dialogs are 17 px; the key form's ✕ is plain; "?" in dialogs stands after the name;
  "Видалити" is red words where it asks first, filled only in the dialog that deletes; its yellow strips are `Notice`; the hint of the size field shows. Nothing else changed.
- C asked, **25 Dec** (elevated canvas): **the ☰ menu is one part, `AppMenu`, and opens on every laptop page and in the editor**; the editor's has more: tip of the day, the guide,
  what's new, tools to hide. Drawn with it, approved 26 Dec: every line has a sign (6 new icons, the same ones in the phone's "Я"); a second line only under "Щось пішло не так?";
  signed out the editor's begins with "Стібки" and "Перевірка застосунку", as in the app, and on the pages they are only in the bar (the app repeats them in ☰).
- C asked, **25 Dec** (elevated canvas): **the account's menu ("Б") opens everywhere too, in the same part** (`AppMenu`): the mail, the room with its bar, "Обліковий запис", "Вийти"; an admin has
  "Використання" and "Доступ". In the editor it also has every page, as the editor's bar has none (as in the app). Drawn with it, approved 26 Dec: each page has a sign.
- C asked, **25 Dec** (elevated canvas): **the sync sign, ⌨ and ⇅ work when pressed.** The sign opens the panel of its state, on the phone as a sheet; ⌨ opens the shortcuts, now one part (`Shortcuts`).
  ⇅ as in the app: from a page only one role has, to the other role's main page; on a page both have, it stays there. "Бісер" and "Тканини" have no board for a designer yet: there only the bar changes.
  Signed out there is no ⇅. ⌨ is "Гарячі клавіші" everywhere, as in the app.
- **Different on purpose** (25 Dec, approved): words on the needle button only on the laptop; "Увійти" soft in the header; "Зберегти картинку" is the main button on the
  laptop, "Поділитися" on the phone; "Маю" goes with "Ще не маю".
- **25 Dec** (polish of all the other screens, asked; approved 26 Dec): **every screen follows the look of the editor**: groups on soft ground, a sign
  at a section's title, a colour's name small under its code, quiet text 13 (rules in redesign-style.md, 1.2). Done in the shared parts. No feature
  was added or removed. Drawn with it, confirmed 25 Dec:
  - A pattern's materials (MT03) are drawn as in "Нова схема" (ED30): the heading "Матеріали" is gone, and how threads and beads come is a
    dropdown instead of a row of options.
  - The landing and the help show a new picture of the editor.
- **25 Dec** (second look, asked: "too plain, hardly any accents"; approved 26 Dec). No feature was added or removed:
  - **A project's page** has accents (redesign-style.md, 1.2); "Прогноз" is now a title with its sign, so three of its sentences start with a capital.
  - **"Скинути цей пристрій…"** in the sync panel is drawn as the row of a device: its sign, what it does, the button under it.
  - **"Готово!"**: ~~the picture on dotted cloth with stitches around it~~ (later that day: on bare green, see Fixel's birds below), a seal
    under it, the numbers as figures.
- **25 Dec** (every page once more, asked: "every page looks non-bland"; approved 26 Dec): **the accents went to all pages** (redesign-style.md, 1.2:
  "Every page has its accents"). No feature was added or removed. The editor's toolbar and side panel and the landing are as they were; in the
  editor only the dialogs, the tip of the day, the guide and a reference window that can't be read have changed.

## Navigation and gestures

- D: bottom bar, 4 tabs: Projects · Stash · Stats · Me; navigation only; burger removed; addresses unchanged ⇒ replaces S105 drawer (the drawer is what's built).
- D: pushed screens have ‹ back.
- **23 Dec:** sign-out goes to the landing page (not built; today it stays at the address).
- C, **25 Dec** (elevated canvas, chosen "for now"): **the landing is one tall picture you follow by a red thread** (idea 2, "Follow the thread"): a flying stork carries it through every part to a stork in the lake; dragging the red button turns paper into stitches; the thread sews itself as the page scrolls ⇒ replaces the big picture and nine cards. Why: the old one was too simple, not striking, not fun; its bar and pictures were ok. Drawn with it, approved 26 Dec: the tablet; the picture grows with the window, the tablet's layout under about 1000 px. The phone keeps "Мобільна версія вже скоро". Always light, in every theme, as drawn (26 Dec).
- **25 Dec** (critique F4, with F2, F3, F54, F55; plan approved): **the landing speaks to designers and stitchers**. Still seven parts on the thread: 1–3 designing ("Криве фото — не біда", "Автозаповнення читає схему", "Редактор просто в браузері"), 4 for both ("Файли, які вже є"), 5–7 stitching ("Що є, а що купити", "Хрестик за хрестиком", "Місяць у хрестиках"). **Headline: "З паперу — на тканину"** ⇒ replaces "З паперу — на полотно". Said in the texts, without pictures of their own: references, brands of floss, checks, versions. English texts: the note beside the board.
  - Two ways in, at the top and at the end: "Відкрити редактор" (no account) and **"Почати проєкт"** (sign-in with its own text about projects, then Projects). The .oxs check is a link in part 4.
  - **The first screen always fits the window**, headline to buttons, from 1280 × 720 up (and about 1280 × 590, under the browser's bars): the picture is as tall as the window, and a short window scales the page by its height. Wider than the page: paper, cloth and lake edge to edge, the parts in the middle.
  - **Tablet: everything leads to what a tablet has** (F2). "Почати проєкт" is the only button, with "Редактор — на ноутбуці" under it; no link to the .oxs check; parts 3 and 4 say what is done on the laptop. The same on its side (the laptop's layout, `tablet`) and upright. Every target 48 px on every tablet size. The sign-in there always speaks of projects, never of designs.
  - "Увійти" on a tablet for someone with only the designer role ends on "Відкрийте це на ноутбуці" (approved).
  - C asked, **26 Dec** ("sleek, consistent with my whole app"; idea picked from three, the flying crosses seen and kept): **one stork's crosses build every picture** ⇒ replaces
    the coloured cards and their pictures; texts, the two ways in, the storks, the paper / stitches switch and the thread stay. The same board at every width, see below.
    - Parts: a crooked photo straightens, the chart fills itself, the editor from its real parts, `.oxs` `PDF` `.xsd` in crosses, floss as four stacks, a half-sewn stork, the month, the last stork.
    - One language: a sign on paper = still to do or buy, half a cross = ordered, a cross = done or there. Counts come from the design itself (2 975 crosses, 4 colours; December adds up to it).
    - Between two parts the crosses fly to the next picture, only while the page is scrolled: the one exception to "no loose crosses". By itself it plays once, about 2 s, on opening. Less motion: all is still and sewn.
    - Flat on the page, colour only from floss; the page's soft tint only at the top of the first screen.
    - C, **26 Dec**: **no landing of its own for tablets; it must work on phones** ⇒ `S7-landing-tablet` removed, `S7-landing-web` fits every width. Drawn with it, approved 26 Dec: one column under 1000 px and on upright
      tablets (the picture held at the top, the text stops under it, the crosses fly between two texts, the thread runs down the edges); a phone on its side has the text beside a still picture. A phone has the tablet's
      words, "Укр / Eng" in the header and "Довідка" in the footer only; its buttons lead to "Мобільна версія вже скоро" until the mobile version is out, as today ⇒ replaces "the phone gets that screen instead".
    - Always light, in every theme, as drawn (26 Dec).
  - **Not built:** a stitcher getting the role by itself. For now it is given by hand on the Access page; the landing is drawn as if it were automatic. "Почати проєкт" can't go live before that.
- C, **25 Dec** (elevated canvas, approved): **the account page and My stats have the side panel too**, laptop only. Account (`AccountPanel`, 312–372 px): who you are, then "Видалити обліковий запис"; room and plan on the right. Stats (`StatsPanel`, 276 px): the period on top, the numbers under it; beside the title only "Поділитися…". Drawn with it, approved 26 Dec: a month's finished projects stand under the numbers; thin lines between the parts on the right.
- **23 Dec:** signing in on a page the role lacks goes to the home page (not built; today it stays).
- **23 Dec:** with both roles, home is My designs unless last on Projects (as built).
- C/D: scrolling down hides top bar, tabs, project head, search, view switches and bottom bar; 8 px up brings them back; sheets keep their head.
- D: gestures (swipe tabs / rows, long-press, pull to sync, drag sheet down, hold ±), each with a visible equivalent.
- D: no custom edge-swipe back.
- D/S105: tablet = the phone UI wider, projects list beside the project.
- **24 Dec** (critique, approved): **the storage bar shows in the top bar only when storage is nearly full: over 75 %.** Under that it is only on the account page. "Nearly full" is the same 75 % there too: the bar turns yellow ⇒ replaces 80 %. The app shows it always, yellow from 80 % (`StorageMeter.tsx`).
- **24 Dec** (critique, approved): "Перевірка застосунку" is only in the designer's menu, not in the stitcher's.
- **24 Dec** (asked): **the pages in the laptop header stand in the middle of the window** (`PageBar`), at the same place on every page, in both apps; the logo stays on the left, sync, menu and account on the right. When the window is too narrow for the middle, they stand right after the name. The editor's own bar is not touched.
- C asked, **26 Dec** (audit R1–R5, R9; the ways are drawn, approved 26 Dec): **the laptop pages hold down to 720 px**, which is also a 1440 window at 200 % zoom.
  - Stash and stitches: three columns from 1240; under it the panel of what is chosen opens over the list, ✕ or Esc closes it, choosing a row opens it; under 920 the filters and brands stand behind the tablet's filter button.
  - The search is never under 160; the hues take a second row between 1240 and 1400 and under 1080. "+ Муліне" is only "+" where the head is short.
  - A project and the stats: their panel goes on top under 920. The app check: files and checks on top under 1100. A help page: the topics go under the article under 920.
  - A graph takes the width of its place (`Graph`).
  - The tablet's bottom bar shrinks to 600 px, names beside the icons. On touch a code to copy, editing in place and a sheet's handle have a press area of 48, drawn as before.
- **26 Dec** (audit R8, approved from before/after pictures): **red words keep 4.5:1 on hover and press**: "Видалити…", "Є проблеми" and red menu items take 15 % ink into the red on hover, 45 % on press, in all ten themes.
- **26 Dec** (audit R10, R13, R14, approved; nothing looks different at rest):
  - A graph has its numbers in a hidden table. Pointing at a day or month shows its bubble; on touch a tap shows it, a second tap puts it away.
  - In a picture to share the calendar's days are not links and its graph doesn't answer pointing.
  - The editor's heading (`h1`) is the design's name, hidden; every phone and tablet screen has a main part.
- **26 Dec** (audit R12, approved; no change to the look):
  - ☰ and the account menu are small dialogs ("Меню", "Обліковий запис") with ordinary buttons, because they hold more than actions. A list of actions only (⋯) stays a menu.
  - Picking a PDF page: a named list, one Tab stop, then arrows, Home and End. The "Замінити" / "На" colour lists are named groups.

## Projects

- **24 Dec: batch 1 (Projects, New project) approved.** Canvas page "1 Projects, New project". The rest is drawn without a stop after each batch: 2 (a project), 3 (floss, beads, fabrics), 4 (stats, sharing), 5 (account, sync, sign-in), 6 (designs, stitches, app check), 7 (landing, help, admin), 8 (the editor: menus, chart, side panel, key, tips) and 9 (the editor's dialogs) are on the canvas, approved 26 Dec. Each screen has one home: the canvas page of its number; My designs is on "6 Designs, stitches, check", the main editor and the key form on "8 Editor", what isn’t decided on "Open choices".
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
- C, **24 Dec** (elevated canvas): "Прив’язати схему…" has a search, as picking a design in New project, on the laptop and the phone. Proposed with it, approved 26 Dec: "Спершу ті, що є в запасах" and the stash line under each design. The app has none of the three there yet.
- C, **24 Dec** (elevated canvas): on the phone the first button for today's crosses must not shift the row: all three are the same soft square; the percent has a fixed place. The sheet it opens says "Сьогоднішні хрестики". ~~A plain + on the phone, the word "+ сьогодні" on the tablet and the laptop~~ → the needle, below.
- C, **24 Dec** (critique 2, approved): **a needle and thread instead of "+" for today's crosses, no words**, on the phone, the tablet and the laptop (`FocusRow`, `TopCard`). Hint and name: "Додати сьогоднішні хрестики". Laptop: the first filled, the others soft; tablet and phone: all soft. Drawn with it, approved 26 Dec: on the project's page the same icon stands before "Сьогодні" (`LogToday`), and the first tab of the day's dialog says "сьогодні" without the +. So + means only something new, or one more in an amount. `Idea-today-icon` stays on the canvas for history.
- C, **25 Dec** (elevated canvas): **on the laptop the button for today's crosses on a focus card has words** (`TopCard`) ⇒ replaces "no words" there only; the phone and the tablet stay with the needle alone. Drawn, approved 26 Dec: "Додати хрестики", the full "Додати сьогоднішні хрестики" is the hint (it doesn't fit beside ⋯); in a window narrower than 1360 the words go and the needle stays.
- C, **24 Dec** (elevated canvas): the card "Як працює черга" is one of a kind: remove it or make it a guide dialog. Drawn, approved 26 Dec: removed; the usual "?" beside "Усі проєкти" opens the help at `projects#queue`. That answer still needs the line that ordered materials count as on their way.
- C asked, **24 Dec** (elevated canvas): a project's name and maker are still edited in place. Drawn, approved 26 Dec: a quiet pencil always beside them (the app shows it only on hover), a soft fill when pointed at; the same in the phone's "Про" (`InlineText`).
- C, **24 Dec** (elevated canvas): the name and the maker must not overlap while they are changed. Drawn, approved 26 Dec: **only one is open at a time**, a click on the other keeps what was typed and closes the first; the maker's field is the same box as the name's, on the laptop and the phone; a little more room between the two lines, the tabs stay where they were.
- C, **24 Dec** (elevated canvas, approved): **a project's prices have a quiet pencil, not an underline**: they open the prices, an underline is only a link to a page. The same for "вказати стібки".
- **26 Dec** (asked): **the list holds everything, also the three on top**: "Усі проєкти 12", "Вишиваю 4"; the same in My designs, "Усі дизайни". The search, the
  filters, the order and the view change only the list; the three on top always stay ⇒ replaces 24 Dec "a project in focus is not repeated", "Інші проєкти",
  "ще 1" and "Усі проєкти у фокусі.". The row's ⋯ of a project in focus is the same as its card's.
- **24 Dec** (critique, approved): the focus card has ⋯ (on the phone: swipe or hold the row, or ⋯ on the project's page); the phone's focus row says what is missing and the days left.
- **24 Dec** (critique 15, approved): **what is missing comes first in a project's line: dark, bold, with its sign; the maker and the days are quiet; no bar at 0 %** (`ProjectLine`). Rows, focus cards, tiles, laptop, tablet and phone.
- **26 Dec** (critique 2): **the "+" on top of the phone's Запаси stays**, as drawn.
- **26 Dec** (critique F12, approved): **"Нічого не знайдено" has "Скинути фільтри"** when a search or a filter is on: Projects, My designs, picking a design. It clears both.

## A project: progress and diary

- C, **24 Dec** (elevated canvas, approved): **a project's own bar is 12 px, its words under it** (Матеріали, Прогрес, the tablet's head); 6 px elsewhere, 4 px in rows (`Meter` `big`).
- C: quick buttons +10 +100 +500 ~~(±1 is the control above)~~, same in the day sheet.
- **24 Dec** (critique 3, approved): **one control for today's crosses everywhere** (`LogToday`): an amount, "хрест." or "%", +10 +100 +500, "Додати". The + buttons only add to the amount, "Додати" saves ⇒ replaces "±1 is the control above", the phone's − 800 + and the tablet's 1 / 10 / 50 / 100. Today's number is corrected in "Останні дні", ⋯.
- **26 Dec** (critique F11, approved): **on the phone the status, its place in the queue and ★ stand under the name, on every tab** (`ProjectHead` `phone`), as on `Idea-project-phone`; they leave "Про" ⇒ replaces OPEN, critique 11. Drawn with it, approved 26 Dec: what each status means is in the sheet where it is chosen.
- **26 Dec** (asked why the phone has no picture; drawn, approved 26 Dec): **the project's picture stands in the phone's head on every tab**, 104 px, beside the status, queue and ★ (`ProjectHead` `phone`); the large one stays in "Про".
- C: no second set of logging controls beside the log dialog.
- C: latest diary entries shown on the progress screen.
- C: Plan card merged into the Progress card, smaller controls.
- C: diary has "load from a file".
- C asked, **25 Dec** ("i cannot find the diary", "it was bland"; drawn, approved 26 Dec): **the diary is a page of its own on the canvas** (`S2-project-web-diary`,
  `S2-project-phone-diary`; before, only a piece on "only what changes"). Months as headings; each day has the thin bar of the project list, green only where that day
  was; notes on their own line; "5 днів вишивання" is back (in the app, was missing on the canvas). The same row in "Останні дні". The phone's empty diary has the bird.
- C: time **is** tracked: keep the Time input ⇒ replaces the earlier "remove it". ⚠ The canvas removed it anyway (`LogDay` has none) and says it dropped time elsewhere too: put it back.

## A project: materials, fabric, about

- C, **24 Dec** (approved): **"Усі" is for choosing, "Купити" is only for buying.** In "Усі": from the kit or the stash, another colour, the fabric and its cut, what to get; what is missing or on its way is only said, nothing is bought there. In "Купити": ~~tick a row = bought, or "Замовлено"~~ "Замовлено" or "Куплено" (24 Dec, see below; with "Уже" since 25 Dec), then "Отримано"; no source, no replacing, no ⋯, no − / +. One row for everything there (`GetRow`). Laptop, phone, tablet ⇒ replaces "To buy is a filter of the same tables", "To buy rows have Bought, full-width buttons" and "the 'how many' stepper stays".
  Drawn with it, approved 26 Dec: what is on its way is a last group, "В дорозі"; a fabric not chosen yet says "спершу виберіть тканину" and leads to "Усі"; one line "Разом купити" at the end; on the laptop ⋯ in "Усі" shows on the row under the mouse; "Замінити" is only in the From chip there; a thing already got has "Ще не маю" in its ⋯.
- C asked, **24 Dec** (elevated canvas): the tick box in "Купити" didn't say it means "bought". Drawn, approved 26 Dec: **no box; "Замовлено" and "Куплено" side by side, one shape in two halves** (`BuyButtons` in `GetRow`); the exact need stands under the amount; on the phone the pair has its own line ⇒ replaces "tick it" everywhere in "Купити", "Що роздобути" too, and the truck in the box's place (the heading "В дорозі" says it).
- C, **25 Dec** (critique F1, picked from three): **"Уже" stands before the pair: "Уже замовлено | куплено"**, one button alone says it whole: "Уже замовлено", "Уже отримано", "Уже замовлено 2 мотки" ("ще 1 моток" when some is on its way). "Куплено" has a bag ⇒ replaces the bare words, which read as facts, and the tick. A state stays without "Уже" (✓ Куплено, В дорозі), so do the toasts. On a 360 px phone the button in "Замовлення" goes under the amount. The others stay on `Idea-buy-words` for history.
- C, **24 Dec** (approved): **the progress bar and today's crosses are only in "Прогрес"** on the laptop, as on the phone; the tabs come right after the name ⇒ replaces "above the tabs". The tablet keeps the picture and the bar on top.
- C, **24 Dec** (approved): **the project's page on the laptop is divided like the editor.** The project is a panel on the left (picture, status, facts, prices; thin lines between them), it runs to the window's side and scrolls by itself; what is in it, and the header, start at 48 as on every page. On the right: name, maker, tabs, and the lists with a thin line between fabric, floss, beads and things to get. All states, light and dark ⇒ replaces the picture column and the gaps between groups. Same words and controls as before. Phone and tablet keep their layout.
- C, **24 Dec** (elevated canvas): **"Хочу вишити" is explained once, under the status**; the second explanation over the materials is removed.
- C, **24 Dec** (approved): **the tabs of a page stand on one thin line, the current one marked dark, not green** (`Tabs`, kind "tabs"): laptop, phone, tablet. What belongs to a tab stands on the same line, on the right: "Поділитися…", "+ Додати" and (C, **24 Dec**) the switch "Усі / Купити" on the laptop; the readiness bar under it takes the full width. Drawn with it, approved 26 Dec: the same on the tablet; on the phone the switch stays under the bar, there is no room beside the tabs. The other three styles stay on `Idea-project-tabs` for history. The phone's Запаси uses the same part, so its tabs changed too.
- C, **24 Dec** (critique 7): **the kit / stash picker by a material's heading stays: two options, on the right, one tap.** Only its words change: "З набору / Із запасів" (always "із запасів", never "із запасу"; the app still says "запасу" in `fromStash`, `sourceStashToast`, `subClosest`), the same in the rows under it, because "запаси" alone read as a link to the stash. The same in "Новий проєкт" (`SourcePick`). Tried and rejected: a line "із запасів · Змінити…" with a dialog. Drawn with it, approved 26 Dec: a toast with Undo (the app has no undo for this yet, and the change also drops the source set for single colours).
- C, **24 Dec**: **"Що роздобути" has two ways, never two controls for the same thing** (`GetRow`): tick it = I have it; or "Замовлено", then "Отримано", as the
  floss and the fabric ⇒ replaces "Маю". Drawn with it, approved 26 Dec: while it is on its way the truck stands in the box's place; the wooden base of one project says
  "Куплено" instead of "Маю", as the fabric rows. Same states as in the app (get, ordered, got): no data change.
- C: hand-made project can add floss and beads (button + dialog, "+ Add colour…" dialog).
- C: one-off checklist items (To get) are shown.
- S106: a readiness strip (All / To buy), one table per kind (Colour · Needs · From · State), fabric as a card.
- S106: ~~To buy is a filter of the same tables~~ (24 Dec: its own list) ⇒ replaces D's separate Materials and To buy panes.
- S106: From chip: Kit · Stash · Replace… (fabric: Kit · Stash / To buy) ⇒ replaces C "no 'Take from stash' / 'Edit colours' feature".
- C: To buy rows have ~~**Bought**, full-width buttons,~~ "3 m = 1 skein", and how much is already ordered / still to order.
- C/D: ~~the "how many" stepper stays on the shopping rows.~~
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
- C, **24 Dec** (elevated canvas): **the attached file and my own pattern are two things**, as in the app: "Файл схеми" and "Моя схема", each its own section, also in the phone's "Про". "Відкрити й редагувати" makes the own pattern from the file and shows only until there is one; the file never changes. Drawn with it, approved 26 Dec: that sentence is visible, not only on hover. One part, `FileCard`, with a variant for each case. The button stays "Відкрити й редагувати" (approved).
- C, **24 Dec** (elevated canvas): in Ukrainian over one / over two threads is **"через одну" / "через дві"**, never "по одній / по дві нитки" (that means strands in the needle). Corrected in the app too (`messages/uk.json`).
- **26 Dec** (critique F17, approved): **what to get (a frame, a charm) is counted with the materials**: the bar, "Усі", "Купити", "в дорозі", "бракує", and "бракує N" on the project's card. For the build: `readiness()` in `src/core/projects/readiness.ts` counts only floss, beads and fabric today.

## Stash

- **24 Dec** (critique 5): **Запаси shows every colour of the catalogue on purpose**; the filter shows only the ones I have.
- C, **24 Dec** (elevated canvas): **every row of a material list is the same height**, so a long list can be drawn in part (virtual scroll). A note is a sign in the row (`NoteSign`), whole on hover; on the phone it is in the colour's sheet. Drawn with it, approved 26 Dec: 48 px on the laptop, 80 on the phone; long names and statuses are cut; a fabric's row on the phone shows its first piece and "+2".
- C, **24 Dec** (elevated canvas): **the stock meter stays**, by the rules of `mockups/stash-tables-2.html` (M1–M8): the whole bar is what open projects need; solid in hand, striped on its way, empty missing. In every Stash row and the colour's panel (`StockMeter`), one meaning everywhere. Drawn with it, approved 26 Dec: ~~words above and below the bar~~ (see the next line); the number over the name; no bar and no words in a row no project needs; the phone's row has the bar and one word; the metres show by the amount, not anywhere on the row; Ordering keeps its sign, as in the mockup.
- C, **24 Dec** (elevated canvas): **the stock meter is the same bar as on a project's Матеріали, 12 px, with a hint on each part** (there, coming, missing), without lines of text ⇒ replaces the words above and below it. Drawn with it, approved 26 Dec: the project's bar has the same hints; touch can't hover, so a phone's row keeps one word beside the bar and the sheet has the words under it.
- C, ~~**24 Dec**~~ (on the laptop replaced on 31 Dec, below; touch still has it): **the amount in a row is "Press, slide, let go"** (idea 5, "for now"): press = one skein more; press and slide up = exactly that many skeins, down = metres; let go = saved. Nothing else in the row for it ⇒ replaces − / + and the metre buttons in the row. Drawn with it, approved 26 Dec: ↕ in the amount and a hint, so the slide can be found; "…" types it; beads by packs and 30, by weight 5 g; on the phone the scales open after 0.14 s, a quicker move scrolls.
- C, **31 Dec** (idea 4 of "stock steps"): **on the laptop the slide adds and takes away**, as on a stash audit what is found is added to what is written down: up `+`, down `−`; sideways a skein, 1 m, 0.5 m, in the same order on both sides; farther how many. The total stays on the button, the columns fold back once ⇒ replaces the exact amounts of 24 Dec and the "…" cell. `+3м` and `−1м` can be typed. Loose metres are never turned into skeins. Phone and tablet follow later. Drawn: `StockRow`, `StockRow-states`.
- C, **25 Dec** (critique F21, picked from three): **on touch a tap on the amount opens − and + by the thumb** (skein, 1 m, 0.5 m; beads: pack, 30), above the bottom bar, and the list stays: tap the next colour and go on; the same one again or the handle closes ⇒ replaces "tap = one more" on touch. Holding and sliding stays; the laptop stays as it is. In `StockRow`. Drawn with it, approved 26 Dec: the tablet does the same as the phone; the toast with Undo stands above the buttons. The others stay on `Idea-phone-stash` for history.
- C, **24 Dec** (elevated canvas): **a colour's card has − and + of a skein, 1 m and 0.5 m in Галерея, Запаси and Замовлення** (`OwnStock`). Drawn with it, approved 26 Dec: the phone's sheet too ⇒ replaces "colour sheet has no stepper"; fabrics keep their pieces.
- C, **24 Dec** (elevated canvas): **a dropdown floats over what's under it, it never pushes it.**
- C/D/S106: no order dates, no late notice, no "Received all".
- S106: views are Gallery · Stash · Ordering; Ordering = To order + On its way, no prices, no grouping ⇒ replaces S105 "gallery · stash · shopping" and C's "Shopping" view.
- C: ~~the view switch lives in the Filters sheet (button renamed; looks like the Projects view sheet)~~ (25 Dec, see below; in Проєкти it stays there).
- C, **25 Dec** (critique F20, picked from three): **on the phone the title is the switch**: "Запаси ⌄" opens "Що показати" with Галерея, Запаси, Замовлення; the title names the view (`TopBar` with `views`) ⇒ replaces the switch in the Filters sheet. The button by the search says only what is filtered ("DMC"). Floss, beads and fabrics alike; on the tablet the views stand by the search, as before. The others stay on `Idea-phone-stash` for history.
- C: To buy / On its way are filters; no extra "To buy" heading.
- C: names stay readable: controls go under them.
- C: ordering cards show how much is ordered and how much to order.
- C: no saved filters in the Filters sheet ⇒ replaces D "Filters sheet (… presets)"; the web's presets are for new patterns only.
- C: no extra "1 skein" button beside − / +.
- C: stash controls add and subtract skeins **and** metres, without opening the card.
- C: ~~**OPEN** — the amount control~~ ⇒ decided 24 Dec, idea 5 (above). A–D, E–H and the other ideas stay on the canvas page "Open choices" for history.
- C/D: ~~colour sheet has no stepper~~ (24 Dec, above): "Add to shopping list" and "Ordered 1 skein", as on the web.
- C/D/S106: one free-form autosaved note per floss / bead / fabric, web too, edited only in the side card / sheet ⇒ S106 adds: also a grey line in Stash and Ordering rows, replaces C/D "nowhere else".
- C: no "In my patterns" in stitcher mode.
- C: no second "Piece" control on the fabric sheet (add via the "Add a piece" presets + Other size).
- C: fabric sheet keeps **Duplicate**.
- C: dialogs for new own floss, bead and fabric, with all the web's abilities.
- C: fabric Type is a switch (Aida · Evenweave · Linen), as on the web.
- C/D: Stash filters drill down brand → series; colour families.
- C, **24 Dec** (elevated canvas): **how close a colour is = the sign alone** (`MatchMeter`), the word on hover; every sign has the same width. As in the app, a tick means "за таблицею". Drawn, approved 26 Dec: on the phone a tap shows the word.
- **26 Dec** (critique F16, asked): **in the phone's gallery a colour or a bead has its number alone**; the name is in its sheet. Drawn with it, approved 26 Dec: a fabric keeps its second line.

## Me and account

- C: no detailed sync notes (who changed what).
- C: "This device" shows what the web's sync dialog shows.
- C: the sync card restyled for the phone, same features.
- C: fix the "Reset this device…" layout.
- C: Delete account has the web's confirmation (type the account's email), drawn.
- **24 Dec** (critique 12, approved): **on the phone the help starts with "Вишивка"; the editor's topics are folded under "На ноутбуці"; "Довідка" is the first row in "Я".** Drawn with it, approved 26 Dec: "Муліне, бісер і тканини" is under Вишивка, since the phone has them.
- **26 Dec** (critique F4, asked): **a sync conflict names both sides by device and time**, "Лишити з цього, 14:20" and "Узяти з Android, 13:52", then a toast with
  "Повернути" ⇒ replaces "Лишити моє" / "Узяти їхнє". For the build: the app has to know when and on which device the other version was changed, and to undo the choice.
- **26 Dec** (critique F23): deleting the account keeps the exact email shown in the field; it is intentional.
- **25 Dec** (critique F5, asked): **deleting the account lists what goes**: designs with references and versions, projects, the diary, the stash, photos, own floss and beads; the dialog and the phone's sheet repeat it short ("Буде видалено все на всіх пристроях: дизайни, проєкти, щоденник, запаси й фото").
- **26 Dec** (critique F19, approved): **on the laptop too, deleting the account is the last block of the page**; the panel on the left says only who is signed in.

## My designs

- **24 Dec:** on the laptop three designs are in focus, not one; ~~list rows have columns for size, colours and date~~ ~~a list row is the
  name with one small line of facts under it, its colours on the right (approved)~~ replaced 25 Dec, see "Look of the lists" below.
- **24 Dec:** the three focus cards have no border: space with a short thin line in the middle separates them, and ⋯ stands right
  after "Продовжити" (approved; rules in redesign-style.md, 1.2).
- **24 Dec:** the working pages have no footer; the source code, support and privacy links are in the ☰ menu. Help, a help page, support and privacy still had one on the canvas: removed 25 Dec. Only the landing has a footer.
- **26 Dec** (asked): **as in Projects, the list holds every design, also the three on top** ("Усі дизайни"); a search never touches the three.
- **26 Dec** (critique F15, approved): **App check: what stands in the file is folded under "Подробиці"**, and "Є проблеми", when chosen, is soft red with an edge, not solid. Drawn with it, approved 26 Dec: "Усе добре" the same way in green.

## Editor

- **24 Dec: the editor looks right as it is drawn: it isn't edited** when the other pages change. The other pages took its division (the side panel).
- **24 Dec** (batch 8): the view and zoom box always floats at the bottom right of the chart, as today; never in the top bar.
- **24 Dec** (batch 8): the bar under the chart is thin and follows today's: one line, 30 px.
- **24 Dec:** the toolbar is adaptive, as today (`useStacked`): in the top bar when it fits there with the design's name still readable (140 px or more), else in a row of its own over the chart; when the chart is narrower than the tools, that row goes across the whole window. Both drawings are correct ⇒ replaces OPEN. It depends on the window's width, not on the length of the name.
- **26 Dec**: "already in the key" is said by the warning, as drawn.
- C, **24 Dec** (batch 8): "Чим малюю" shows the chosen tool's shortcut next to its name, as today; not while a tool is only held.
- **24 Dec** (batch 8): what to add to the key is one row of icons, the chosen one says its name (idea 1); the other options are kept on "Open choices".
- ~~**24 Dec** (batch 8): "Find a blend for a colour" stays, folded at the bottom of the blend form (ED25).~~ It goes (the build plan, 26 Dec); removed from the app the same day.
- C, **24 Dec** (elevated canvas): **"Нова схема" has the fabric** (base and count), as in the app; it was lost on the canvas.
- C, **24 Dec** (elevated canvas): **a set is named in place, without buttons**, as in the app: Enter or a click elsewhere keeps, Esc gives up. The same for naming one's own brand (`InlineName`).
- **25 Dec** (critique E2, asked): signed out, "Зберегти цю схему?" ends with **"Замінити без збереження"**, in red, set apart from the two rows that save (ED51) ⇒ replaces "Замінити".
- **25 Dec** (critique E6, asked): **"Змінити розмір сітки" warns with the yellow notice, only when the new size would cut stitches** (ED32), as the mirror does; the grey line is only for the limits. Drawn with it, approved 26 Dec: the words "Частина стібків не вміститься. Їх буде обрізано."
- **25 Dec** (critique E1, asked): **"Змінено у двох місцях" says under each picture when it was changed** ("Змінено о 14:20, Ш 60 × В 60"; not today, with the day) **and has one filled button**, this window's ⇒ replaces two filled ones. For the build: the server's answer to a conflict (409) has no time of the other version yet.
- **26 Dec** (critique E6, agreed). For the build: **greyed tools are really off**: `disabled` on each button, not only `pointer-events: none`. Today
  about 20 faded tools can still be reached with Tab, while the picture is edited and while another window is drawing. The reason they wait stays readable.
- **25 Dec** (critique E5, asked): **signed out, the status line says "Лише в цьому браузері"**, without a tick ⇒ replaces "the icon in the top bar says it". Offline still has only the icon.
- **25 Dec** (polish of the editor's dialogs, side panel and key form, asked; approved 26 Dec): **groups of settings stand on their own soft ground**,
  with an icon by the title (rule in redesign-style.md, 1.2). No feature, control or word was added or removed. Drawn with it, approved 26 Dec:
  - Print (ED31): the paper moved from the bottom to the top, beside the ready sets; "Готові набори" is now a visible label.
  - New pattern (ED30): the ready sets are tiles; Mirror (ED38): each way has a picture; in the PDF key (ED48) "Змінити" and "Вибрати…" look like buttons.
- **25 Dec** (polish of the side panel, asked; approved 26 Dec): **rows of the key are airier and look like the app's**: number keys
  1–9 are back on the first nine; copy, edit and delete show on the row pointed at. The change is in the shared parts, so every list
  got higher rows and a smaller second line (sizes in redesign-style.md, 1.3).
- **25 Dec** (asked; **the stats look is approved**): **Моя статистика has accents**: the main number on the chosen tint, signs by the others, the graph,
  colours and fabrics on soft ground, pictures and a wide bar in "Вишиваю зараз". For the build: a fabric's colour has to come with the year's
  fabrics (today only name and count).
- **25 Dec** (asked: the same for every page as flat; approved 26 Dec): **graphs, sums, filters, files and the account's room stand on soft ground, signs and
  accent numbers in the diary and in a project's materials** (list in redesign-style.md, 1.2). Stays as decided before: the picture of a focus card
  without a box, the stock bar on a laptop without words.
- **25 Dec** (picked from five in pictures: "Fixel is PERFECT"): **the font is Fixel** ⇒ replaces Onest, on every screen; the idea boards keep Onest.
- **25 Dec** (asked; replaced 26 Dec by the stork, see the end of this part): **Fixel's folk birds stand on whole pages**, each with one meaning. Not in
  the editor's main view, on the landing (it has its own storks) or in the sign-in dialog (the logo).
- C, **25 Dec** (picked from pictures): **no embroidery hoop and no loose crosses.** An empty page, an error and the sign-in dialog show the drawing alone;
  a project without a photo shows the pale picture sign ⇒ replaces the star of crosses. **"Готово!" is the picture on bare green, with the seal**
  ⇒ replaces the dotted cloth, the stitches, the falling crosses and the two peacocks; the shared picture of a finished project has no peacock either.
  Today's paper confetti (SPEC §15.91) **stays**. The bare green turned out too plain ⇒ replaced:
- **25 Dec** (picked from pictures: "beautiful"): **one soft gradient in one colour** behind what is special: "Готово!", its shared picture, the main number,
  whose account it is, the first words of support and privacy (redesign-style.md, 1.1 and 1.2) ⇒ replaces "no gradients" for this one ground.
- **25 Dec** (asked, canvas "redesign, impeccable"): **each screen is whole once or twice, in two themes; the rest is drawn as the parts that change**
  ⇒ replaces a full screen per state. 508 boards became 359; laptop on the left of a page, phone on the right, full screens on top. Where each
  view is now: redesign-inventory.md, the last two columns. The six stock-row ideas keep a laptop, the row and its states.
- **26 Dec**: no folk flowers, sparkles, thread or print behind a finished project, as drawn.
- **25 Dec** (approved in pictures "for now"): **the soft gradient is the page itself**, deepest round the logo; the side panels stand above it. To make it
  work the accents are fewer and flat: one strong tint on a page, the rest quiet (redesign-style.md, 1.1 and 1.2) ⇒ replaces the gradient behind the
  main number, the account and the first words of support and privacy; "Готово!" and its shared picture keep it. Not in the editor; on the landing only at the top of the first screen (26 Dec).
- **25 Dec** (asked: type and layout must carry the page now; approved 26 Dec): **one size for each role, more air before sections, the names of groups
  beside their rows** in the lists of projects and designs (redesign-style.md, 1.6). No feature, control or word was added or removed.
- C asked, **25 Dec** (elevated canvas): **no row of statuses over the projects; a project is dropped on the groups' own names** ⇒ replaces the bar of
  statuses (SPEC, the projects list). When a drag starts, the names out of view come to the nearest edge of the window, in their own column, in order;
  those in view stay. No new element for it (a menu with the statuses was drawn and rejected). Drawn, approved 26 Dec: the tint (`--sel`) on the name it
  goes to, also over that status' rows; an empty status shows its name only while dragging; what is dragged is its picture and name; in a low window the
  names stand closer, without hints. Motion: 200 ms in, 120 back, ease-out, transform only; they keep to the edge with the scroll without delay;
  reduced motion: there at once. Gone with the bar: the press that jumped to a group. ⇒ replaced on 30 Dec, see its line.
- C asked, **25 Dec** (elevated canvas; approved 26 Dec): **Look of the lists of projects and designs.** Asked: the lists look empty on the laptop, the
  gallery is ugly on the phone, the palettes don't fit, no pictures that aren't square.
  - On the laptop and the tablet the facts of a row stand in columns ⇒ replaces the line of facts (24 Dec). Numbers bold: plain columns were "bland" then.
  - No palettes in designs, in the list and in focus ⇒ replaces "its colours on the right".
  - A design's row says its number of stitches again, as the app does now; the redesign had lost it.
  - Every picture of a project or a design is a square. On the phone the last tile of an odd number takes the whole row.
- C asked, **25 Dec** (comment on the canvas; approved): the switch on soft ground. Outline, pale fill and tint were three edges in one small
  thing ⇒ there: no outline, the page's colour, the chosen one fills its height.
- C asked, **25 Dec** (comments on the canvas; approved 26 Dec):
  - **A day of the month has no frame and no ground** ⇒ replaces "a day with crosses has its ground, today the chosen tint". The picture is the only thing
    in it; the date over it, the crosses under it, from one left edge; today's date on a filled circle; a week without crosses is low.
  - **Special stitches are laid out as floss, beads and fabrics** and stand beside them on the canvas (page 3): search under the title, the gallery's
    tiles, `MaterialPanel` with the drawing in the place of the colour. The button is "+ Стібок", as
    "+ Муліне" ⇒ replaces "Намалювати новий" (asked). Change, copy and delete of one's own are in the panel's ⋯ ⇒ replaces three buttons.
  - **The app check has three columns, as floss**: the file and the app, the chart, what to do now (how many are checked, the number with its two answers,
    all the numbers) ⇒ replaces the row of steps, the tabs of files and the bar of tools. The steps are in full only while nothing is marked, then behind
    "?"; "Очистити перевірку" and "Видалити перевірку" are in ⋯; one accent button, the next step. The page doesn't scroll, the list does.
- C asked, **25 Dec** (approved 26 Dec): **one grid for every side panel** (rule in redesign-style.md). Before: the first line at 8, 12 or 20 px, titles 15 or 17,
  grounds of two widths, lines in some places only.
  - Stitches, a designer's floss: the filters have the title "Фільтри"; the order of stitching in the size of other lists.
  - The app check: how many are checked looks as "Мої запаси" (title, amount, bar); the kinds of stitches are quiet names in the list.
  - The app check's chart has the theme's paper (asked) ⇒ replaces the beige one of every theme. In dark it is a light sheet of the
    theme's tint: the stitches keep their thread colours, and black must be seen. Only on the screen: the test files keep their fabric.
  - One zoom everywhere, the editor's (asked for the app check): `Zoom`, also for the PDF beside the key ⇒ replaces − + "Уся" and the loose − +.
  - What opens a side panel (the colour, the fabric, the stitch, the project's picture) is as wide as the soft grounds under it (asked)
    ⇒ replaces the text's width.
  - **Every side panel has the editor's paddings** (asked; approved): 20 px from the line for whatever has an edge (it was 8), a chosen row 10, top 12,
    bottom 16. Tried and dropped: the window's side at 20 too; it stays 36 / 48.
  - The editor's sections (references to versions): one plain look for all eight (asked: "the look and feel of all the subcategories are the same").
    Tried and rejected: every group on a ground, a green sign by every name, the main number large and green: "too much green now, too much accents".
  - The designs' page fell apart in a window under 1100 px (asked: "this layout is broken"): fixed in `PageBar`, `TopCard`, `ListHead`, so in the projects too.
    Not done: the middle of the pages with side panels in such a window.
  - Warnings (`Notice`): the theme's soft ground, amber only in the sign (asked) ⇒ replaces cream, the same in every theme and lighter than the page.
    In a panel or a dialog without a ground. Also the unread row of the PDF's key and "already in the key", which now have the sign too.
  - ⋯ of a check is on its row on the left ⇒ replaces ⋯ beside the page's title. Signed out, the one check is a row too, so it can be cleared.
    In that list a check without a name is "Без назви" ⇒ replaces "Застосунок без назви", which no longer fits beside ⋯.
- C asked, **25 Dec** (approved 26 Dec): **the editor and its dialogs move** (rule in redesign-style.md 1.7; every motion live on `F-motion`).
  - **26 Dec** (asked, after trying it): **longer around the chart, nothing on the chart.** 200–320 ms in, 160–200 out, the same on every page
    ⇒ replaces the shorter times of the editor (90–160). What is drawn, erased or changed is there at once: the eye no longer fades,
    a line and a rectangle are stitches while they are being drawn (as in the app) ⇒ replaces a frame. Only zoom and fit glide, 140 ms.
  - Live in `P-editor-laptop`: menus, the side panel, its sections, the key (order, groups, choosing, adding, deleting), zoom, the eye, next mark.
  - "Нова" and "Дзеркало від центру…" open their real dialogs (`NewPattern`, `MirrorFrom`, the same parts as on the boards of dialogs).
    On those boards ✕ or a button shows the dialog leaving and coming back.
  - The app's own words after adding, editing and deleting a colour ("Елемент видалено") are shown in the live editor too.
  - Shared, so every page has it already: dialogs, menus, tabs and switches, folds.
- C asked, **26 Dec**: **every toast has ✕**, "Закрити", at its right end, not only the red one (the app's pages already have it; the editor's messages get it too) ⇒ replaces "only a red one". The red one still stays until it is closed; the others also leave after 6 seconds.
- C asked, **26 Dec** (approved 26 Dec): **copy and duplicate are two signs.** Two squares (`copy`) only put a text on the clipboard; two squares with + (`duplicate`, new drawing) is "Дублювати", one more of it to change: a design, floss, beads, fabric, a stitch, a key row, a printed chart.
  - In a material's panel the copy button by ⋯ is gone: what is copied is pressed itself, (`CopyCode`): a colour's number, a fabric's article, as in the app. A fabric had "Скопіювати колір", which the app doesn't have.
  - C, the same day: **the code matters more than the colour's number** (DMC 445, Mill Hill 42123) ⇒ one copy sign, after the code in the title; the number and the article copy when pressed and say so when pointed at. In a phone's sheet the sign is by the sheet's title.
  - C, the same day: **the code copies wherever things are ordered**: "Замовлення" of floss, beads and fabrics, and a project's "Купити" and "Усі" (`GetRow`, `ColourTable`). New for the app: there the rows don't copy yet. A laptop shows the sign on the row pointed at; a phone always in "Замовлення" and "Купити", and in "Усі" by the name in the sheet behind ⋯. A thing without a code, "Будь-яка тканина": nothing to copy.
  - A stitch's "Копія" (the app: "Зробити копію") is "Дублювати" too: one word for one action.
- C asked, **26 Dec** (approved 26 Dec): **every part moves, on every page** ("nothing shall just appear out of nowhere"). Which change gets which motion: redesign-style.md 1.7.
  - The one tempo of the editor, no new motions. At rest every screen is as it was. The chart, dragging and typing stay instant.
  - A brand, a filter or an order: rows travel to their new places ⇒ replaces words that changed where they stood.
  - The calendar's month turns as one page. Tried and dropped: each day going to its own new place.
  - `P-designs-laptop` has the shared motion ⇒ replaces its own, older and shorter one.
  - Fixed on the way: a ⋯ sheet on a phone showed an error box instead of its ✕ (`Sheet`, only on the canvas).
  - The key form (asked: "make it easier to understand that it got selected"): a symbol or a line pressed in the short row stays in its place and the ring goes to it
    ⇒ replaces the chosen one always first (`quick` in `src/ui/dialogs/key-entry/SymbolPicker.tsx`). One taken from "Усі…" still comes first.
  - Another kind of stitch (asked): the ring goes to it, what both kinds have stays, the rest leaves and comes from its side.
- C asked, **26 Dec** (approved 26 Dec): **the key form's search.** It is first in its row: search, brand, + Своя; it has the focus when the form opens and when
  another kind or thread is being chosen (the app's `autoFocus` on `ColourPicker` already does this).
  - A pattern with one brand (floss, beads, each apart): only the search, which then names the brand («Пошук кольорів DMC»). No brand, no + of one's own, also under
    "Нічого не знайдено." ⇒ replaces SPEC §15.31 "your own threads go into that brand": in the app the + is there with one brand too.
  - **Duplicate on a colour stays** with one brand too (decided 26 Dec): it is how a thread or a bead of one's own is made there. The copy goes into that same brand; its form
    tells the brand as text, not a choice (as the app's `fixedBrand`).
  - The numbered organizer is always alone: no brand either, but **+ Номер stays**, its numbers come from nowhere else.
- C asked, **26 Dec** (approved 26 Dec): **all symbols, all lines: one dialog** (`SymbolPick`, the app's `SymbolPicker` popover). "Усі…" in the form opens it above its
  row, as wide as the settings' ground: the row and what will be added stay in view. 16 on every side; the signs have no ground of their own, only the chosen one is tinted;
  the grid keeps its height, so the tabs don't jump. A press picks and closes; Escape or a press beside closes.
- C asked, **26 Dec** (approved 26 Dec): **the help sign is smaller, and the stitcher's pages have it.** One shared part (`HelpLink`), one new icon `help` (a "?" in a
  circle of 14, was 22); the same icon beside "Довідка" in ☰ and in Я, so ⓘ means only "about". Opens the question about what is on the screen:
  - Projects `projects#queue`; designs `patterns#my-patterns`; stitches `key#specials`; app check `export#reader-check`; stats `stats#stats-what`; account `app#plans`;
    the sync panel `offline#sync`.
  - A project, by the open tab: Прогрес `project#log-crosses`, Матеріали `project#readiness`, Щоденник `project#diary`, Файли `projects#project-menu`.
  - Floss, beads, fabrics, by the open view: Галерея `floss#catalogue` (fabrics `floss#fabric-catalogue`), Запаси `stash#amounts` / `#bead-amounts` / `#fabric-pieces`,
    Замовлення `stash#ordering`.
  - Dialogs: new project `projects#new-project`; У фокусі вже 3 `projects#in-focus`; Прив'язати схему `projects#project-menu`; Вишито, Вишиті дні `project#log-crosses`;
    На чому вишивається, Тканина для цієї схеми `project#project-fabric`; Як вишивається? `project#over-two`; Ціни `project#prices`; Змінити кольори, Замість…
    `project#replace-colour`; Взяти / Докласти із запасів `project#kit-or-stash`; Залишки `project#leftovers`; the picture `project#share-project`, in stats
    `stats#stats-share`; own floss, bead `floss#own-colours`, fabric `floss#own-fabric`; Додати муліне `stash#amounts`; Імпорт `stash#stash-csv`; no room `patterns#limits`.
- Decided, **26 Dec**: **one word: дизайн / design**, never "схема" or "pattern", everywhere: the editor, projects, the landing, help and the texts too ⇒ replaces
  SPEC's "a chart, the editor, Projects and the landing page keep pattern". Older entries here still quote "схема": read "дизайн".
  - Stays: names of other apps (Pattern Keeper, Pattern Maker), names of parts in the code, help addresses (`patterns#…`).
  - The words that agree change too: menu Дизайн ▾ ▸ **Новий**, Порожній дизайн, Мій дизайн, "Як цей дизайн: його ключ і налаштування".
  - Shorter, so nothing wraps: "Показати на схемі" → "У дизайні"; "Загальний час роботи над схемою" → "Час роботи над дизайном".
  - The app's own texts (`messages/*.json`, `src/ui/help/content.*.ts`) aren't changed yet.
- C asked, **26 Dec**: **a theme is two choices**: light or dark, and a colour ⇒ replaces 23 Dec "3830 goes, five stay" and the B5200 theme tried the same day. B5200 and 310 name the light and the dark
  side of the switch, they are no themes. Colours: 937 green (light is the default), 797 blue, 550 violet, 3350 rose, 900 orange (new), each light and dark: ten looks. No "no colour" (C). No red: it means "delete".
  - Grounds approved by C 26 Dec for 937, 797, 3350 (light) and 550 (dark): lighter and cleaner, or deeper and in their own hue. The other six (900 and 550 light; 937, 797, 3350, 900 dark) follow the same
    steps: approved 26 Dec.
  - C asked, 26 Dec: no pure white. Menus, pop-ups and floating bars take the page's colour ⇒ replaces "only what floats is lighter" in the light themes. The same for the switch's knob, the words on a
    filled button and the picture's handles; in the dark, text and messages have a touch of the theme's colour.
  - One part for both choices, `ThemePick`: the switch on top, five colours under it; in ☰ and in Я. Not built.
  - To build: the app keeps `terracotta`, `olive`, `royal`, `rose`, `dark`, `black` in the browser. Old values must be read as new ones. C, 26 Dec: `terracotta` → 900 light, `black` → 797 dark; `olive` → 937 light, `royal` → 797 light, `rose` → 3350 light, `dark` → 550 dark.
  - Tried and dropped by C: B5200 or 310 as the ground under any accent.
  - C asked, 26 Dec: fewer screens. All ten looks only for the editor and a project ⇒ replaces "all ten for 17 pages". Five dark boards that repeated a light one are gone too; every state stays. 385 boards became 365.
  - C asked, 26 Dec: the finish flow (PL13, PL14, a finished project's PJ17) stands on the page "A project", not with the stats: it opens from the project.
  - C, 26 Dec, from three ideas (first tries: "Open choices", `Idea-finish`, `Idea-kitted`, `Idea-share`), now on the screens:
    - **"Позначити зібраним"** ("I LOVE this"): the materials go into the box on the button, the box goes to the status, which becomes "Зібрано". `S2-project-web-kitted`.
    - **"Готово!"** ("ok", with more): the picture is stitched once more by the days of the diary, then the seal and **a rain of paper**, larger and more ⇒ replaces "today's two bursts stay".
      It opens over the project, not the stats. `S4-celebrate-web`, `S2-finish-phone`.
    - **No pattern is needed** (C: most finished projects have none): it is made from the picture the project shows, the kit's photo or the design: 28 × 35 squares, the cloth found by its colour,
      the rest sorted into five threads. No picture: only the seal and the rain. No diary: one even pace.
    - **A finished project's picture to share has no gradient** ("an outlier") and the same places as one in work ⇒ replaces "'Готово!' and its shared picture keep it". One layout, as in the app (`render/share/project.ts`).
    - A picture to share fills once when it opens, in the order it was stitched. How: `redesign-style.md`, 1.7. To see it: "Готово!" → "Поділитися…", or the board Motion.
  - C, 26 Dec ("i love this pivot"): **one stork instead of the great tit and Fixel's folk birds**: the logo, the empty and error pages, the landing, the start pattern (redesign-style.md, 1.5).
    - **The logo** (C picked 1 of 3, "a cross that takes off", then its colours: "A + 2"): white belly and inner wings, black wing edges, red beak and legs, in every theme. Refused on the way: one colour ("white and black,
      as it's its true color"), outlines with feather lines ("too much details"), a disc behind it, a thread under the name ("hard no"). Parts `Logo`, `AppBrand`.
    - **The empty and error pages**: a stork in crosses, one meaning each ⇒ replaces the folk birds; an error has one too ⇒ replaces "an error has no bird". Refused: scenery and outlines ("too detailed"). Part `Bird`.
      The flat stork on a disc came first; C liked the direction, not the drawing ("strictly against the bg circle", "too realistic"). Of five simpler ways C picked **4, crosses** ("beautiful"), with a thinner beak,
      the raised leg and the flying one redrawn on a larger chart after the landing's storks (`Idea-storks-simple`). Refused: the logo carrying things, simple shapes, triangles, only the head and neck.
    - **The editor's bar** has the stork too (C: "edit the editor"): only the bird changed there, nothing moved.
    - **The start pattern** is the landing's own chart (112 × 126, DMC 310, 321, 3846, 739) with every kind of stitch in it ⇒ replaces the brighter one with a sun, flowers and a frog ("a mess"). `Idea-start-pattern`; chosen 26 Dec, named "Лелека", on the main screens (Editor, designs, printing, versions, files). The tit stays where only a part of its chart shows and as the picture of "Волове очко".
    - The app's icon and favicon are this logo too (26 Dec). Nothing of this is in the app's code yet.

- **29 Dec, phase C: drawn and approved** (the letters: `redesign-findings.md`, part 3). Nothing of it is built. To be looked at once more: dialogs from their button (G3), the jump in R1.
  - **G1** One frame for the bar and every page, up to 2560. Projects in a wide window: **one column of rows** (chosen; two were drawn and dropped). `S1-projects-web-wide`, `S3-floss-web-wide`, `S2-project-web-wide`, on Foundations.
  - **G3** Motion that is seen ⇒ replaces "motion you don't notice" and "no bounce". **Livelier** (chosen; a calmer one was drawn and dropped). The person's idea: a dialog opens from its button. `F-motion`, part `MotionCase`.
  - **G5** A dropdown of our own: the list from the field, the chosen one tinted with ✓, a sheet on touch ⇒ replaces the native one. `Select`, `Select-states`.
  - **G7** "+ Проєкт", "+ Дизайн" on the buttons; a dialog's title stays "Новий проєкт". **G8** The cloth of a new design is transparent: the theme's tone; a colour of its own once "Прозора" is off. `S8-side-material`.
  - **M8** Print's preview made again: the old page stays, paler at once, the wheel after 0.5 s. `PrintPreview`, `S9-print-web`.
  - **R1** A mark of the app check unfolds in its row, the next one's buttons come under the pointer ⇒ replaces the card above the list. `CheckList`. **R2** Brand and series are one button beside the search. `BrandMenu`, `P-key-kinds`.
  - **T3** The editor's bottom bar is 37 px high instead of 47. **T4** No numbers at the corners. **T5** ≈ days for paused, planned, kitted and wished projects too. **M5** Too many attempts at sign-in has its own words.
- C asked, **30 Dec** (chosen in pictures: "A"): **the panels of Projects and My designs have the paddings of every side panel**: 12 on top, 20 on both sides of a line between two cards, 16 at the bottom ⇒ replaces 14 and 12.
  Tried and dropped: the cards' bars and buttons out to 36 (they went past the line between the cards; on Floss too only grounds do). In the app a chosen row ends 10 from the line on Floss, Beads and Help too (it was 8).
- **30 Dec** (chosen on the canvas, built 30 Dec): **the logo is the soaring stork** in the colour of the words, nothing behind it ⇒ replaces the stork in its own colours of 26 Dec; **every empty and error place has a stork of the suite**, large on a page, small in a panel, a dialog, a list or a menu ⇒ replaces the six of 26 Dec and the signs. `Brand-logo`, `Brand-logo-themes`, `Brand-stork-suite`. The iPhone's and Android's cut icon wait for a ground.
- **30 Dec** (chosen on the canvas, on the pages' boards since): steps 4b.5 (Projects and My designs: built 30 Dec) and 4b.6 (the month, the year and all time as one page, a project's colour: built 30 Dec, waits for the person's look) of redesign-prompts.md.
  - **Projects and My designs as on Floss**: the statuses (the designers) keep the left panel and never move, a project is dropped on them, a press leads to the group; the list with each group's name over its rows;
    the three in focus (the last three designs) in the right panel. Only the list scrolls ⇒ replaces the names beside the rows, the names that come to the window's edge, and the three cards on top. `S1-projects-web`, `P-designs-laptop`.
  - **The month, the year and all time are one page** (laptop, phone, tablet): bars by day or month, the period's projects, finished, colours, fabrics; the panel has the same seven numbers ⇒ replaces the calendar of pictures
    (N1 of redesign-findings.md, part 4), "Вишиваю зараз" and the finished projects in the panel; "Додати завершений проєкт…" goes. The picture to share keeps its calendar. `S4-stats-web-month`, `S4-stats-web`.
  - C asked, after the build: **another period moves nothing**: all time keeps the empty place of the line with ‹ › ⇒ replaces the numbers right under the tabs on `StatsPanel-states`. In windows of 920–1079 and under 760 the title is 26 instead of 34, so a month's fits in one line. "В середньому на день" stays counted over the
    calendar days, as on the phone and in the picture to share; the boards' numbers (over the days stitched) are only samples.
  - C asked, after the build: **only the projects of the period point at the graph**; "Завершено" stands lower, where the graph is out of sight, so pointing there changes nothing ⇒ replaces "in either list". `S4-stats-web-month`.
  - **A project's colour in the graph**: the first of the eight that no earlier project stitched in the same year has; a month, its year and all time agree. Grey only for a ninth in one year.
  - **In another order** (by readiness, by maker) a project can be dragged too, only onto a status at the left.

## Project rules already in force (S105)

- Phone = shortest side < 600 px; tablet = touch, both sides ≥ 600; laptop = the rest.
- Pages the phone lacks say "Open this on a laptop".
- Offline works as on the web; Android back closes the top sheet first.
- Share target and the Received screen for files shared into the app.
- The Shopping page is gone: shopping is a project's To buy and the stash's Ordering.
