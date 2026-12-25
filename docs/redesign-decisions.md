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
- C, **24 Dec** (elevated canvas): **a brand input is always a dropdown that can add a new one** ("Додати бренд «…»" when what's typed isn't there); the same for series. One part, `BrandField`, also for manufacturers and fabrics. A filter ("Усі бренди") stays a plain dropdown. In the app, naming a brand in the key and in "Що в цій схемі", and renaming a brand, are still plain text fields. Open: on the phone the list is drawn under the field, not as the sheet above.
- C, **24 Dec** (elevated canvas): **a label and its options are one part, `Choice`.** Drawn: settings on one line, label left, options right; the label above, bold, among fields or when a line is too narrow. Never a small grey label over the options.
- **24 Dec** (critique 8, approved): **undo is "Повернути" everywhere; "Скасувати" only closes a dialog** (and "Скасувати замовлення" cancels an order). In the editor, where "Повернути" also turns things, undo is "Повернути, як було". "Can't be undone" is "Цього не повернути". The app still says "Скасувати" for both.
- **24 Dec** (critique 4, approved): **✕ only closes or hides, it never deletes.** Deleting is a bin or a line in ⋯, with Undo in a toast. A reference window's ✕ hides it; the picture is deleted in the "Референси" panel, in its ⋯ ⇒ replaces the question "Видалити картинку?". A fabric's piece in a row opens the fabric, where a bin takes it out. Left as it was: ✕ for a brand and for a thread of a blend inside the key form (`KeyForm` isn't touched).
- **24 Dec** (critique 13): **the editor's buttons stay icons without words, on purpose.** Every button without words has a hint with its name **and its key**, which comes quickly. Drawn with it, not confirmed: after 0.1 s, on hover and on Tab, greyed buttons too, laptop only; not the browser's own slow tooltip (`IconButton`, `Tooltip`). 15 of 38 have no key in the app: the list with proposed ones is on "8 Editor", `S8-hints-web`.
- C asked, **24 Dec** (elevated canvas): **a button that does something of its own has an icon before its word**; "Замовлено" has a cart and is a part of its own (`OrderButton`). Drawn with it, not confirmed: one action has one icon on every screen (the board "One action, one icon", `F-icons`); a purchase is told by signs: onto the list = a list with +, "Замовлено" = cart, on its way = truck (only a state), "Отримано" = parcel, "Куплено" = tick; the cart no longer means the shopping list; every line of an action menu has an icon. Words only: answers at the bottom of a dialog, "Додати" by a field, choices (switches, ~~status~~ (25 Dec: every status has its sign, below), order, sizes, export formats), buttons that only open a page. The editor is left as it is; only its shared "Спробувати ще раз" got the icon.
- C, **24 Dec** (elevated canvas, approved): **every group of rows folds by its heading** (`Group`): projects, designs, a project's materials, "Купити", the orders of floss, beads and fabrics. Press anywhere on the heading; a small arrow after the name and the number. Closed, it still says what matters ("Муліне 6 кольорів, бракує 2"). All open at first, only "Завершено" closed ⇒ replaces its button "Показати"; the page remembers what was closed. "3 готові кольори" inside a group stays. Drawn with it, not confirmed: what belongs to the whole group ("З набору / Із запасів", "Змінити кольори…") hides while it is closed; a status chip opens the group it jumps to; a search shows what it finds in closed groups; numbers in the headings of "Купити". Not Statistics.
- C, **24 Dec** (elevated canvas): **a small button in a row has no background of its own** when the whole row changes its background (⋯, the drag handle, − / + of a stock row): two clashed, and on touch the square stuck out. Drawn, not confirmed: it is grey and turns dark when pointed at; on touch the row's background goes 12 px past the content, so ⋯ is inside it. Tables and the editor are unchanged.
- C asked, **24 Dec** (elevated canvas): **every ⋯ opens its menu** (`MoreMenu`, the items of all menus in one place, as in the app): under the button on the laptop and the tablet, a sheet on the phone. On the canvas most were only drawn. Drawn with it, not confirmed: "Скасувати замовлення" stands only in the menu of a thing that is on its way; no ⋯ where the project could not be loaded or does not exist. **25 Dec: the ⋯ by "Поділитися…" is removed**; "Прогрес з файлу…" stays in the project's own ⋯ and in "+ Додати" of the diary.
- C asked, **25 Dec** (elevated canvas): **a project's status is a part of its own, `StatusSelect`**, made from the dropdown, **and every status has a sign of its own** (`StatusSign`). Approved 25 Dec: icons, not colours (colours here are floss; seven are hard to tell apart) ⇒ replaces the app's coloured dot (`statusDot`). Drawn, not confirmed: Хочу вишити = heart, Збираю = basket, Зібрано = closed box, Заплановано = flag, Вишиваю = needle, На паузі = pause, Завершено = tick in a circle (the plain tick stays for "Куплено" and "chosen"). The sign stands wherever a status is named: the project's page, New project, chips and groups of projects, a project's line, the diary; "Завершити", "Пауза" and "Позначити зібраним" have the sign of the status they set. Not in the headings of the statistics. The list: under the field on the laptop and the tablet, a sheet on the phone.
- C, **24 Dec** (elevated canvas): **every page starts at the same margin; only the editor has none**: laptop 48, tablet 24, phone 16. The project's page was 20 on the laptop, five tablet pages were 16.
- C, **24 Dec** (elevated canvas): **a part with a title after a short line needs more air.** Drawn, not confirmed: 28 px above the line, 18 below: the line belongs to the part under it. On a project's page and in the sync window. **No lines between groups of the same kind** (Замовити, В дорозі), only between different parts.
- C, **24 Dec** (elevated canvas): **the panel on the left is one part, `SidePanel`**: a project (312–372 px), floss, beads, fabrics, stitches, help, the privacy policy (276 px). Drawn with it, not confirmed: it stays while the page scrolls. The editor's panel isn't changed.
- C asked, **24 Dec** (elevated canvas): **what is chosen in the list stands in the same panel, on the right** (`SidePanel side="right"`): a colour, a bead, a fabric (328 px) ⇒ replaces the card beside the list. Parts with short lines: the colour, what I have, matches, projects; bold titles, as on the left. Drawn with it, not confirmed: the stitch on the Stitches page too (372 px), as in the app both pages share one panel; with nothing chosen the panel stays and says so; the phone's sheet has the same parts and lines.
- C asked, **25 Dec** (elevated canvas): **"На цій сторінці" on a help page is the same panel, on the right**, 276 px (`SidePanel side="right" kind="nav"`), its list is `Tree`. The phone keeps the fold.
- C, **24 Dec** (elevated canvas): **the list of brands and series is one part, `Tree`**, on every page that has such a list. Drawn with it, not confirmed: help and the privacy policy use it too; the chosen row has the "chosen" tint, not only bold text; series show only under the chosen brand, as in the app.
- C, **24 Dec** (elevated canvas): **the quick filters are one part, `QuickFilters`**: switches with counts in the side panel and in "Додати муліне". Drawn with it, not confirmed: the same part as chips over the projects and in the phone's Фільтри.
- C, **24 Dec** (elevated canvas): **the choice of a hue is one part, `HuePicker`**, with all its states. Drawn with it, not confirmed: the chosen circle has a ring and a tick, ✕ under the mouse clears it; the name with ✕ beside the circles is gone, because it pushed the search box.

- **25 Dec** (approved after a check of every board): **one strict system: the same thing looks and works the same everywhere and comes from one part.** The rules
  and the table "need → which part" are in [redesign-style.md](redesign-style.md) §1.3, §1.4. 13 new parts: `LinkRow`, `DayRow`, `Facts`, `Figures`, `PeriodBar`,
  `MonthPictures`, `Graph`, `ShareCard`, `PlanCard`, `ThemePick`, `MaterialTile`, `AmountRow`, `Notice`.
- **25 Dec** (approved): **waiting is a spinner after 1 second everywhere; no skeletons.** `Skeleton` is deleted from the canvas. ⚠ CLAUDE.md §2 still asks for skeletons:
  it changes when the app is built. The place of what is coming is still kept, so nothing shifts.
- **25 Dec** (approved): **the plans are "Free" and "Pro"**, in the admin's pages too ⇒ replaces "Безкоштовний" there.
- **25 Dec** (approved): **the add buttons are "+ Муліне", "+ Бісер", "+ Тканина"** ⇒ replaces "+ Додати тканину".
- **25 Dec** (approved): **the page's name is 26 px, a project's 32**; icons 16 / 18 / 22, 20 on touch.
- **25 Dec** (approved): deleted from the canvas: the parts `Skeleton` and `TimeSpent` (the editor draws its own), 11 props and 6 classes nobody used.
- **25 Dec** (approved): six small things in the editor: section titles in its dialogs are 17 px; the key form's ✕ is plain; "?" in dialogs stands after the name;
  "Видалити" is red words where it asks first, filled only in the dialog that deletes; its yellow strips are `Notice`; the hint of the size field shows. Nothing else changed.
- C asked, **25 Dec** (elevated canvas): **the ☰ menu is one part, `AppMenu`, and opens on every laptop page and in the editor**; the editor's has more: tip of the day, the guide,
  what's new, tools to hide. Drawn with it, not confirmed: every line has a sign (6 new icons, the same ones in the phone's "Я"); a second line only under "Щось пішло не так?";
  signed out the editor's begins with "Стібки" and "Перевірка застосунку", as in the app, and on the pages they are only in the bar (the app repeats them in ☰).
- C asked, **25 Dec** (elevated canvas): **the account's menu ("Б") opens everywhere too, in the same part** (`AppMenu`): the mail, the room with its bar, "Обліковий запис", "Вийти"; an admin has
  "Використання" and "Доступ". In the editor it also has every page, as the editor's bar has none (as in the app). Drawn with it, not confirmed: each page has a sign.
- C asked, **25 Dec** (elevated canvas): **the sync sign, ⌨ and ⇅ work when pressed.** The sign opens the panel of its state, on the phone as a sheet; ⌨ opens the shortcuts, now one part (`Shortcuts`).
  ⇅ as in the app: from a page only one role has, to the other role's main page; on a page both have, it stays there. "Бісер" and "Тканини" have no board for a designer yet: there only the bar changes.
  Signed out there is no ⇅. ⌨ is "Гарячі клавіші" everywhere, as in the app.
- **Different on purpose** (25 Dec, approved): words on the needle button only on the laptop; "Увійти" soft in the header; "Зберегти картинку" is the main button on the
  laptop, "Поділитися" on the phone; "Маю" goes with "Ще не маю".

## Navigation and gestures

- D: bottom bar, 4 tabs: Projects · Stash · Stats · Me; navigation only; burger removed; addresses unchanged ⇒ replaces S105 drawer (the drawer is what's built).
- D: pushed screens have ‹ back.
- **23 Dec:** sign-out goes to the landing page (not built; today it stays at the address).
- C, **25 Dec** (elevated canvas, chosen "for now"): **the landing is one tall picture you follow by a red thread** (idea 2, "Follow the thread"): a flying stork carries it through every part to a stork in the lake; dragging the red button turns paper into stitches; the thread sews itself as the page scrolls ⇒ replaces the big picture and nine cards. Why: the old one was too simple, not striking, not fun; its bar and pictures were ok. Drawn with it, not confirmed: the tablet; the picture grows with the window, the tablet's layout under about 1000 px. The phone keeps "Мобільна версія вже скоро". **OPEN:** the new headlines; the dark themes.
- C, **25 Dec** (elevated canvas, approved): **the account page and My stats have the side panel too**, laptop only. Account (`AccountPanel`, 312–372 px): who you are, then "Видалити обліковий запис"; room and plan on the right. Stats (`StatsPanel`, 276 px): the period on top, the numbers under it; beside the title only "Поділитися…". Drawn with it, not confirmed: a month's finished projects stand under the numbers; thin lines between the parts on the right.
- **23 Dec:** signing in on a page the role lacks goes to the home page (not built; today it stays).
- **23 Dec:** with both roles, home is My designs unless last on Projects (as built).
- C/D: scrolling down hides top bar, tabs, project head, search, view switches and bottom bar; 8 px up brings them back; sheets keep their head.
- D: gestures (swipe tabs / rows, long-press, pull to sync, drag sheet down, hold ±), each with a visible equivalent.
- D: no custom edge-swipe back.
- D/S105: tablet = the phone UI wider, projects list beside the project.
- **24 Dec** (critique, approved): **the storage bar shows in the top bar only when storage is nearly full: over 75 %.** Under that it is only on the account page. "Nearly full" is the same 75 % there too: the bar turns yellow ⇒ replaces 80 %. The app shows it always, yellow from 80 % (`StorageMeter.tsx`).
- **24 Dec** (critique, approved): "Перевірка застосунку" is only in the designer's menu, not in the stitcher's.
- **24 Dec** (asked): **the pages in the laptop header stand in the middle of the window** (`PageBar`), at the same place on every page, in both apps; the logo stays on the left, sync, menu and account on the right. When the window is too narrow for the middle, they stand right after the name. The editor's own bar is not touched.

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
- C, **24 Dec** (elevated canvas): on the phone the first button for today's crosses must not shift the row: all three are the same soft square; the percent has a fixed place. The sheet it opens says "Сьогоднішні хрестики". ~~A plain + on the phone, the word "+ сьогодні" on the tablet and the laptop~~ → the needle, below.
- C, **24 Dec** (critique 2, approved): **a needle and thread instead of "+" for today's crosses, no words**, on the phone, the tablet and the laptop (`FocusRow`, `TopCard`). Hint and name: "Додати сьогоднішні хрестики". Laptop: the first filled, the others soft; tablet and phone: all soft. Drawn with it, not confirmed: on the project's page the same icon stands before "Сьогодні" (`LogToday`), and the first tab of the day's dialog says "сьогодні" without the +. So + means only something new, or one more in an amount. `Idea-today-icon` stays on the canvas for history.
- C, **25 Dec** (elevated canvas): **on the laptop the button for today's crosses on a focus card has words** (`TopCard`) ⇒ replaces "no words" there only; the phone and the tablet stay with the needle alone. Drawn, not confirmed: "Додати хрестики", the full "Додати сьогоднішні хрестики" is the hint (it doesn't fit beside ⋯); in a window narrower than 1360 the words go and the needle stays.
- C, **24 Dec** (elevated canvas): the card "Як працює черга" is one of a kind: remove it or make it a guide dialog. Drawn, not confirmed: removed; the usual "?" beside "Інші проєкти" opens the help at `projects#queue`. That answer still needs the line that ordered materials count as on their way.
- C asked, **24 Dec** (elevated canvas): a project's name and maker are still edited in place. Drawn, not confirmed: a quiet pencil always beside them (the app shows it only on hover), a soft fill when pointed at; the same in the phone's "Про" (`InlineText`).
- C, **24 Dec** (elevated canvas): the name and the maker must not overlap while they are changed. Drawn, not confirmed: **only one is open at a time**, a click on the other keeps what was typed and closes the first; the maker's field is the same box as the name's, on the laptop and the phone; a little more room between the two lines, the tabs stay where they were.
- C, **24 Dec** (elevated canvas, approved): **a project's prices have a quiet pencil, not an underline**: they open the prices, an underline is only a link to a page. The same for "вказати стібки".
- **24 Dec** (critique, approved): **a project in focus is not repeated in the list under it.** Drawn with it, not confirmed: the list is called "Інші проєкти" and counts only its own, a group says "Вишиваю ще 1"; when all are in focus: "Усі проєкти у фокусі."; a search looks through all projects; the focus card has ⋯ (on the phone: swipe or hold the row, or ⋯ on the project's page); the phone's focus row says what is missing and the days left.
- **24 Dec** (critique 15, approved): **what is missing comes first in a project's line: dark, bold, with its sign; the maker and the days are quiet; no bar at 0 %** (`ProjectLine`). Rows, focus cards, tiles, laptop, tablet and phone.
- **OPEN** (critique 2): no "+" on top of the phone's Запаси: `Idea-stash-plus`, on "Open choices".

## A project: progress and diary

- C, **24 Dec** (elevated canvas, approved): **a project's own bar is 12 px, its words under it** (Матеріали, Прогрес, the tablet's head); 6 px elsewhere, 4 px in rows (`Meter` `big`).
- C: quick buttons +10 +100 +500 ~~(±1 is the control above)~~, same in the day sheet.
- **24 Dec** (critique 3, approved): **one control for today's crosses everywhere** (`LogToday`): an amount, "хрест." or "%", +10 +100 +500, "Додати". The + buttons only add to the amount, "Додати" saves ⇒ replaces "±1 is the control above", the phone's − 800 + and the tablet's 1 / 10 / 50 / 100. Today's number is corrected in "Останні дні", ⋯.
- **OPEN** (critique 11): the phone's project page: status, queue and ★ under the name. (Its "Купити" half is decided, 24 Dec: see Materials.) On "Open choices", `Idea-project-phone`.
- C: no second set of logging controls beside the log dialog.
- C: latest diary entries shown on the progress screen.
- C: Plan card merged into the Progress card, smaller controls.
- C: diary has "load from a file".
- C: time **is** tracked: keep the Time input ⇒ replaces the earlier "remove it". ⚠ The canvas removed it anyway (`LogDay` has none) and says it dropped time elsewhere too: put it back.

## A project: materials, fabric, about

- C, **24 Dec** (approved): **"Усі" is for choosing, "Купити" is only for buying.** In "Усі": from the kit or the stash, another colour, the fabric and its cut, what to get; what is missing or on its way is only said, nothing is bought there. In "Купити": ~~tick a row = bought, or "Замовлено"~~ "Замовлено" or "Куплено" (24 Dec, see below), then "Отримано"; no source, no replacing, no ⋯, no − / +. One row for everything there (`GetRow`). Laptop, phone, tablet ⇒ replaces "To buy is a filter of the same tables", "To buy rows have Bought, full-width buttons" and "the 'how many' stepper stays".
  Drawn with it, not confirmed: what is on its way is a last group, "В дорозі"; a fabric not chosen yet says "спершу виберіть тканину" and leads to "Усі"; one line "Разом купити" at the end; on the laptop ⋯ in "Усі" shows on the row under the mouse; "Замінити" is only in the From chip there; a thing already got has "Ще не маю" in its ⋯.
- C asked, **24 Dec** (elevated canvas): the tick box in "Купити" didn't say it means "bought". Drawn, not confirmed: **no box; "Замовлено" and "Куплено" side by side, one shape in two halves** (`BuyButtons` in `GetRow`); the exact need stands under the amount; on the phone the pair has its own line ⇒ replaces "tick it" everywhere in "Купити", "Що роздобути" too, and the truck in the box's place (the heading "В дорозі" says it).
- C, **24 Dec** (approved): **the progress bar and today's crosses are only in "Прогрес"** on the laptop, as on the phone; the tabs come right after the name ⇒ replaces "above the tabs". The tablet keeps the picture and the bar on top.
- C, **24 Dec** (approved): **the project's page on the laptop is divided like the editor.** The project is a panel on the left (picture, status, facts, prices; thin lines between them), it runs to the window's side and scrolls by itself; what is in it, and the header, start at 48 as on every page. On the right: name, maker, tabs, and the lists with a thin line between fabric, floss, beads and things to get. All states, light and dark ⇒ replaces the picture column and the gaps between groups. Same words and controls as before. Phone and tablet keep their layout.
- C, **24 Dec** (elevated canvas): **"Хочу вишити" is explained once, under the status**; the second explanation over the materials is removed.
- C, **24 Dec** (approved): **the tabs of a page stand on one thin line, the current one marked dark, not green** (`Tabs`, kind "tabs"): laptop, phone, tablet. What belongs to a tab stands on the same line, on the right: "Поділитися…", "+ Додати" and (C, **24 Dec**) the switch "Усі / Купити" on the laptop; the readiness bar under it takes the full width. Drawn with it, not confirmed: the same on the tablet; on the phone the switch stays under the bar, there is no room beside the tabs. The other three styles stay on `Idea-project-tabs` for history. The phone's Запаси uses the same part, so its tabs changed too.
- C, **24 Dec** (critique 7): **the kit / stash picker by a material's heading stays: two options, on the right, one tap.** Only its words change: "З набору / Із запасів" (always "із запасів", never "із запасу"; the app still says "запасу" in `fromStash`, `sourceStashToast`, `subClosest`), the same in the rows under it, because "запаси" alone read as a link to the stash. The same in "Новий проєкт" (`SourcePick`). Tried and rejected: a line "із запасів · Змінити…" with a dialog. Drawn with it, not confirmed: a toast with Undo (the app has no undo for this yet, and the change also drops the source set for single colours).
- C, **24 Dec**: **"Що роздобути" has two ways, never two controls for the same thing** (`GetRow`): tick it = I have it; or "Замовлено", then "Отримано", as the
  floss and the fabric ⇒ replaces "Маю". Drawn with it, not confirmed: while it is on its way the truck stands in the box's place; the wooden base of one project says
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
- C, **24 Dec** (elevated canvas): **the attached file and my own pattern are two things**, as in the app: "Файл схеми" and "Моя схема", each its own section, also in the phone's "Про". "Відкрити й редагувати" makes the own pattern from the file and shows only until there is one; the file never changes. Drawn with it, not confirmed: that sentence is visible, not only on hover. One part, `FileCard`, with a variant for each case. The button stays "Відкрити й редагувати" (approved).
- C, **24 Dec** (elevated canvas): in Ukrainian over one / over two threads is **"через одну" / "через дві"**, never "по одній / по дві нитки" (that means strands in the needle). Corrected in the app too (`messages/uk.json`).

## Stash

- **24 Dec** (critique 5): **Запаси shows every colour of the catalogue on purpose**; the filter shows only the ones I have.
- C, **24 Dec** (elevated canvas): **every row of a material list is the same height**, so a long list can be drawn in part (virtual scroll). A note is a sign in the row (`NoteSign`), whole on hover; on the phone it is in the colour's sheet. Drawn with it, not confirmed: 48 px on the laptop, 80 on the phone; long names and statuses are cut; a fabric's row on the phone shows its first piece and "+2".
- C, **24 Dec** (elevated canvas): **the stock meter stays**, by the rules of `mockups/stash-tables-2.html` (M1–M8): the whole bar is what open projects need; solid in hand, striped on its way, empty missing. In every Stash row and the colour's panel (`StockMeter`), one meaning everywhere. Drawn with it, not confirmed: ~~words above and below the bar~~ (see the next line); the number over the name; no bar and no words in a row no project needs; the phone's row has the bar and one word; the metres show by the amount, not anywhere on the row; Ordering keeps its sign, as in the mockup.
- C, **24 Dec** (elevated canvas): **the stock meter is the same bar as on a project's Матеріали, 12 px, with a hint on each part** (there, coming, missing), without lines of text ⇒ replaces the words above and below it. Drawn with it, not confirmed: the project's bar has the same hints; touch can't hover, so a phone's row keeps one word beside the bar and the sheet has the words under it.
- C, **24 Dec** (elevated canvas): **the amount in a row is "Press, slide, let go"** (idea 5, "for now"): press = one skein more; press and slide up = exactly that many skeins, down = metres; let go = saved. Nothing else in the row for it ⇒ replaces − / + and the metre buttons in the row. Drawn with it, not confirmed: ↕ in the amount and a hint, so the slide can be found; "…" types it; beads by packs and 30, by weight 5 g; on the phone the scales open after 0.14 s, a quicker move scrolls.
- C, **24 Dec** (elevated canvas): **a colour's card has − and + of a skein, 1 m and 0.5 m in Галерея, Запаси and Замовлення** (`OwnStock`). Drawn with it, not confirmed: the phone's sheet too ⇒ would replace "colour sheet has no stepper"; fabrics keep their pieces.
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
- C: ~~**OPEN** — the amount control~~ ⇒ decided 24 Dec, idea 5 (above). A–D, E–H and the other ideas stay on the canvas page "Open choices" for history.
- C/D: ~~colour sheet has no stepper~~ (24 Dec, above): "Add to shopping list" and "Ordered 1 skein", as on the web.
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
- **24 Dec** (critique 12, approved): **on the phone the help starts with "Вишивка"; the editor's topics are folded under "На ноутбуці"; "Довідка" is the first row in "Я".** Drawn with it, not confirmed: "Муліне, бісер і тканини" is under Вишивка, since the phone has them.

## My designs

- **24 Dec:** on the laptop three designs are in focus, not one; ~~list rows have columns for size, colours and date~~ a list row is the
  name with one small line of facts under it, its colours on the right (approved).
- **24 Dec:** the three focus cards have no border: space with a short thin line in the middle separates them, and ⋯ stands right
  after "Продовжити" (approved; rules in redesign-style.md, 1.2).
- **24 Dec:** the working pages have no footer; the source code, support and privacy links are in the ☰ menu. Help, a help page, support and privacy still had one on the canvas: removed 25 Dec. Only the landing has a footer.

## Editor

- **24 Dec: the editor looks right as it is drawn: it isn't edited** when the other pages change. The other pages took its division (the side panel).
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
