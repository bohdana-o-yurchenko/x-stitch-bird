# Redesign critique, 26 Dec 2026: the editor

Canvas: https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe (version `1798276320-9929`). Nothing on it was changed.
The other half: [everything except the editor](redesign-critique-2026-12-26-pages.md).

**Score 28/40, Good** (25 Dec: 27). 26 findings: P1 2 · P2 13 · P3 11.
Method: single-context, no sub-agents. Laptop, light, dark, all five themes. Motion and the live app were not judged.

**How to find a place:** canvas page → board title → the frame's label inside the board (the bold line over it).

| Short name | Canvas page | Board title |
|---|---|---|
| Editor | 8 Editor | PG16 · ED01 · ED07 · ED08 · ED12 · web · Editor |
| States | 8 Editor | PG16 · ED01 · ED07 · ED08 · ED13 · web · States |
| Hints | 8 Editor | ED01 · ED07 · ED12 · web · The hint of every button without words |
| Menus | 8 Editor | ED01–ED06 · ED09 · web · Menus of the editor |
| On the chart | 8 Editor | ED09 · ED10 · ED11 · web · On the chart |
| Status bar | 8 Editor | ED08 · web · The bar under the chart |
| Tips | 8 Editor | AP15 · AP16 · web · Tip of the day, the guide |
| Key | 8 Editor | ED12 · ED13 · ED14 · web · What I draw with, the key |
| Short key | 8 Editor | ED12 · ED13 · web · The whole side panel, a short key |
| References | 8 Editor | ED15 · ED16 · web · References, checks |
| What it uses | 8 Editor | ED20 · ED21 · ED22 · web · What it uses, information, versions |
| Print | 9 Editor: dialogs | ED31 · web · Print |
| New design | 9 Editor: dialogs | ED30 · web · New design |
| Picture | 9 Editor: dialogs | ED37 · ED40 · ED44 · web · A picture |
| Size | 9 Editor: dialogs | ED32–ED35 · ED38 · ED39 · web · Size, cells, the key |
| PDF | 9 Editor: dialogs | ED47 · ED49 · web · A PDF: before reading it, its pages |
| PDF steps | 9 Editor: dialogs | ED48 · web · A chart read from a PDF, step by step |
| Files | 9 Editor: dialogs | ED41–ED43 · ED45 · ED46 · ED51 · web · Files |

## Main issues, with fix recipes

### E1 · P1 · Autofill is under all the picture settings
- **Look at:** *References* → "ED15 · Two windows, a PDF behind the stitches" (top row, 2nd): the green "Автозаповнення" is near the bottom. "ED15 · Editing the picture" (3rd) is worse.
- **Why it matters:** it is the reason to put a picture there, and it comes after about 12 controls.
- **Recipe:**
  1. Order under "Під дизайном": page picker → **Автозаповнення** → "Під стібками", "Показати", opacity.
  2. Fold "Налаштування" (rotation, corners, fit, crop, exact position), with the same fold as "Точне розташування й розмір". Open it by itself only while "Під стібками" is off.
  3. "Замінити зображення…" and "Видалити" stay last.
- **Done when:** with a picture placed, Autofill shows at 1440 × 900 without scrolling the panel.
- `/impeccable layout`

### E2 · P1 · An unreadable PDF is a dead end
- **Look at:** *PDF* → "ED49 · It couldn't be read" (top, middle): one button, "Закрити". Compare *Picture* → "ED40 · A PDF was dropped" (bottom right), which already has the rows needed.
- **Why it matters:** a scan is the likeliest file from someone with a paper chart.
- **Recipe:**
  1. Keep the first paragraph. Replace the tinted instructions with ED40's two rows: "Зображення під дизайном", "Фото в плаваючому вікні".
  2. Both use the PDF already picked; nobody finds the file again.
  3. If no design is open, the row first opens New design, then continues with the file.
  4. Under the rows, one muted line: "Далі допоможе Автозаповнення." The last button is "Скасувати", as in ED40.
- **Done when:** from the error, one press puts the same PDF under the chart or in a window.
- `/impeccable harden`

### E3 · P2 · "Дизайн" means the work, its chart and a printed view
- **Look at:** *Print* → "ED31 · A chart open, its page shown", left column: heading "Дизайни", "+ Додати дизайн", "Ключ після цього дизайну". Also *PDF* → "ED49 · What this does…" ("зчитати сам дизайн з PDF: дизайн і ключ") and *Files* → "ED41 · Saving: which file".
- **Recipe** (the word "схема" stays out, as decided):

  | Now | Instead |
  |---|---|
  | Дизайни (heading in Print) | Вигляди |
  | + Додати дизайн | Додати вигляд |
  | Ключ після цього дизайну | Ключ після цього вигляду |
  | Додайте дизайн або позначте матеріали | Додайте вигляд або позначте матеріали |
  | зчитати сам дизайн з PDF: дизайн і ключ | зчитати з PDF сам дизайн: стібки й ключ |
  | Лише ключ і дизайн (.oxs) | Лише стібки й ключ |

- **Done when:** in Print, "дизайн" appears only for the whole work.
- `/impeccable clarify`

### E4 · P2 · One tool, two names
- **Look at:** *Menus* → "ED05 · Shortcuts" next to *Hints* → "Every button without words". *Key* → "ED14 · Picker…" and "ED14 · Moving the chart…" use the first set too.
- **Recipe:** one list, used by the hint, the shortcuts and "Чим малюю":

  | Shortcuts say | Hints say | Suggested |
  |---|---|---|
  | Малювання | Малювати | Малювання |
  | Піпетка | Взяти елемент ключа з дизайну | Піпетка |
  | Рух полотна | Переміщення | Рух полотна |
  | Вмістити в екран | Вмістити на екран | Вмістити на екран |
  | Дзеркало | Дзеркальне малювання | Дзеркальне малювання |
  | Показати/сховати панель | Сховати чи показати бічну панель | Показати чи сховати панель |

  Write the shortcut one way too: ⇧⌘Z in one place, ⌘⇧Z in the other. "Позначити клітинку як неоднозначну" → "як неясну", as in the status bar.
- **Done when:** a search for each old name finds nothing.
- `/impeccable clarify`

### E7 · P2 · Too many things look chosen
- **Look at:** *Editor*, as it opens. The same tint is on Заміна, the pencil, brush 1, the panel button, grouping, the key row, "Обидва" and Σ.
- **Why it matters:** which tool is active doesn't stand out.
- **Recipe:**
  1. Keep the tint for choices: tool, brush size, key colour, "Обидва".
  2. On/off modes (Заміна, grouping, panel) get the same outline without the fill, and `aria-pressed`.
  3. Σ keeps its tint only while its section is open.
- **Questions your decision** "one look for chosen": skip it if that decision stands.
- **Done when:** in a blurred screenshot, the tool and the key colour are the first tinted things you see.
- `/impeccable quieter`

## All findings: where to look and what to do

| ID | P | Where to look | What is wrong | Fix |
|---|---|---|---|---|
| E1 | P1 | *References* → ED15, 2nd and 3rd frames | Autofill below about 12 controls | Recipe above |
| E2 | P1 | *PDF* → "ED49 · It couldn't be read" | Only "Закрити" | Recipe above |
| E3 | P2 | *Print*, *PDF*, *Files* | "Дизайн" has three meanings | Recipe above |
| E4 | P2 | *Menus* → ED05; *Hints* | Two names per tool | Recipe above |
| E5 | P2 | *Hints*, middle column, "Групувати за типом": пропоную G; *Menus* → ED05, right column: "Перейти до клітинки" G | G is taken | Leave grouping without a key |
| E6 | P2 | *On the chart* → "The picture being edited: the tools wait" and "ED10 · Edited in another window" | 20 faded tools are closed only to the mouse; Tab still reaches them (measured) | `disabled` on each, not `pointer-events` |
| E7 | P2 | *Editor* | About 8 tinted things at once | Recipe above |
| E8 | P2 | *References* → ED15, slider "Прозорість"; the unlabelled slider in *On the chart* → ED11 windows | Further right is less transparent | "Непрозорість"; the same words as the window slider's hint |
| E9 | P2 | *Files* → "ED43 · Colours of no known brand", 1st row; *PDF steps* → "A colour of no brand: the numbered organizer" | "лише в цьому проєкті" is said of a design | "лише в цьому дизайні" |
| E10 | P2 | *Menus* → "ED03 · Трансформація", ED05; *References* → "Поворот"; toasts | "Повернути" and ↶ ↷ mean undo and rotate | Rotate: "Обернути" and ↺ ↻, which *States* → "A special stitch is chosen" already uses |
| E11 | P2 | *On the chart* → "ED09 · A selection…", the floating bar | "Обрізати до виділення" cuts the whole chart, looks like its neighbours | Move it last, after a divider |
| E12 | P2 | *Files* → "ED11 · Clearing the marks on it", next to "ED11 · A reference picture deleted"; *Size* → "ED35 · One that isn't on it" | Deleting the picture asks nothing, clearing its marks asks in red | Both: do it, then a toast with undo |
| E13 | P2 | *Status bar* → "The account is full", "Too big for the account" | Plain grey text, no sign | Warning sign; pressing it opens "1 проблема" |
| E14 | P2 | *On the chart* → "ED09 · Autofill: what it found"; compare "ED09 · A pasted piece" | No keys on the buttons | "Прийняти (Enter)", "Відхилити (Esc)" |
| E15 | P2 | *Editor*: the row at the panel's bottom, the tool bar | Eight sections and most tools have names only on hover | Show the open section's name in its button |
| E16 | P3 | *Key* → "ED13 · Kinds folded" vs *Editor* and *Short key* → "Ten: search, order…" | "Хрестик 8" folds in one, is plain text in the others | The folding one everywhere |
| E17 | P3 | *Editor*, panel with "Підсумки" open | 5 of 12 colours visible | Give the key at least 7 rows; the section scrolls |
| E18 | P3 | *Editor*, bottom right of the chart at 100 % | The zoom box covers the chart's corner | "Fit" leaves room for the box. The box's place is your decision; only the fit changes |
| E19 | P3 | *Tips* → "AP16 · A step" and "The guide begins" | "Крок 4 з 12", title "3. …", "10 коротких кроків" | No numbers in titles; one count |
| E20 | P3 | *PDF steps*, all titles | Four dialogs, no step | "Крок 2 з 4" over the title, as in the guide |
| E21 | P3 | *Editor* "+ Додати"; *New design* "+ Зберегти як набір…"; *Print* "+ Додати дизайн" | Typed plus, an icon elsewhere; "+ Додати" sticks out about 4 px on the right | The icon; one right edge |
| E22 | P3 | *States* → "The account is full, a long name" | "Калина на рушнику: ве", cut with no "…" | Ellipsis; the whole name in the hint |
| E23 | P3 | *References* → "ED15 · The next page is being drawn" | "Малюємо сторінку…" pushes the controls down | Spinner inside the page picker |
| E24 | P3 | *Editor*, *Key* → ED12, "Підсумки" | "451 повних": full what? | "451 повний хрестик", with the right plural form |
| E25 | P3 | *Size* → "ED38 · The other half has stitches" | A quarter goes to all four, but it warns of "інша половина" | "Решта дизайну вже має стібки. Їх буде замінено." |
| E26 | P3 | *PDF steps* → "A colour of no brand"; *New design* and *What it uses* vs "Avrora" on the stash pages | "немає жодному з брендів"; Aurora / Avrora | "немає в жодному з брендів"; one spelling |

## What works, keep it
- "Чим малюю" says what the next click will do.
- Autofill shows its result on the chart and leaves unsure cells empty.
- "Замінити без збереження" is red and set apart; "Змінено у двох місцях" shows times.

## Since 25 December
- **Fixed:** conflict without times, risky "Замінити", signed-out saving in words, the cut warning, title sizes, "Змінити" as real buttons, the chosen page without thumbnails.
- **Partly:** Print (sets named, paper on top; the word "дизайн" remains), Replace (plain lists, counts unlabelled), account full.
- **Still open:** E1–E14, E18–E20, E22, E23, E25, the "жодному" slip.
- **New:** E15–E17, E21, E24, Aurora / Avrora.
- **Unchecked:** the straightening loupe, the key form closing after each colour, screen-reader names of symbols.

## Suggested order
1. E1, E2 (the paper-chart path) → 2. E3, E4, E8, E9, E10, E24–E26 (texts, one pass) → 3. E6, E11–E14 (safety and keys) → 4. the rest.
