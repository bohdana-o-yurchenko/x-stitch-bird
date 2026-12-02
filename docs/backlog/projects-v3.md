# Projects, the way stitchers use them (design)

> 2026-12-02. Agreed with the user the same day; **built the same day** (SPEC §15.77). Features of §15.71–15.74 stay;
> this is how they’re arranged, plus a status (*Зібрано*) and a field (manufacturer).

## Clickable cards
A card or a row opens what it shows: the whole of it is the link (the name stretched over it), on hover its border
darkens and it lifts a little. No *Відкрити* button. ⋯, ↑ ↓ and the drag handle stay on top of it. My patterns and
Projects alike.

## Statuses
`Хочу вишити → Зібрано → Заплановано → Вишиваю ⇄ На паузі → Завершено` (`wish`, `gathered`, `planned`, `active`,
`paused`, `done`). Everything except *Хочу вишити* and *Завершено* sets materials aside. Who gets the stash first is
fixed by the status: **Вишиваю, На паузі, Заплановано, Зібрано**; inside a status, as arranged. Each status has a hint
(neutral voice, no "ти"):

| | UK | EN |
|---|---|---|
| Хочу вишити | Ідея на майбутнє. Матеріали не відкладаються — видно лише, чого б забракло. | An idea for later. No materials are set aside; it only shows what would be missing. |
| Зібрано | Матеріали зібрані й відкладені для цього проєкту — інші проєкти їх не беруть. | Materials gathered and set aside for this project; other projects don't take them. |
| Заплановано | Наступний на старт. Отримує матеріали раніше за зібрані; відсутні — у списку покупок. | Next to start. Gets materials before gathered projects; missing ones go on the shopping list. |
| Вишиваю | У роботі. Першим отримує матеріали; прогрес записується по днях. | In progress. First to get materials; progress is logged by day. |
| На паузі | Тимчасово відкладено — наприклад, зимовий сюжет улітку. Матеріали лишаються за проєктом, дні паузи не впливають на темп. | Put aside for a while, say a winter scene in summer. Its materials stay with it; paused days don't affect the pace. |
| Завершено | Готово. Відкладене списується із запасів, залишки набору можна додати в запаси. | Finished. What was set aside leaves the stash; kit leftovers can be added to it. |

## The Projects page
- **In focus (★, at most 3)** — only projects being stitched; a 4th asks which to replace; pausing or finishing
  takes the star off. Big cards on top: picture, name, bar, pace, forecast and **+ сьогодні** (today's crosses, typed
  right there). With no star: the stitching ones last logged, up to 3.
- **Groups are the statuses**, always — in the order above, *Завершено* folded. *Gallery | List* is only how they
  look; the queue's order is in both, and both move: drag within a group (↑ ↓ on a phone).
- **Dragging to another status**: while dragging, the own group stays sharp, the others fade and say *→ Заплановано*;
  the status bar above the groups (every status, its count, in view while scrolling) takes a drop too. Dropped: no
  question — the project goes to the end of that group and the toast says so, with Undo. Onto *Завершено*: the
  Finish dialog.
- **Group by**: status | manufacturer (by manufacturer: in the queue's order, not moved).

## A project's page
- The name and the manufacturer are edited where they are (a click); crosses in all likewise (no pattern).
  ⋯ keeps: link a pattern, photo, delete. *Kit name* isn't asked any more (an old one shows as a note).
- **Manufacturer**: the project's own field, taken from the pattern's designer once (when made); changing it never
  changes the pattern.
- *набір | запаси* in each material card's head (Тканина, Муліне, Бісер), not apart.
- **By status**: not started (*Хочу вишити*, *Зібрано*, *Заплановано*) — materials first; *Вишиваю* / *На паузі* —
  progress first (bar, + сьогодні, pace, forecast, chart), materials folded to one line; *Завершено* — the summary.
- **Nothing to buy** is a win: ✓ *Усе є — можна починати!* (and *Почати вишивати* when not started).

## Buying, in the row
A colour to buy: accent *бракує*, **Замовлено**. One click: the row turns *в дорозі* (🚚, its colour), the amount is
preset to what's missing with − / + right there, and **Отримано** beside it. Received: green ✓, it stays so until
the page is left. No extra form row, no separate *В дорозі* list; *Отримати всі* in the card's head.

## New project, four cases
1. **Kit, no e-pattern** — name, manufacturer, crosses. Materials: *усе з набору*, no list; *Взяти з запасів…* adds
   one colour (code + amount) from the stash.
2. **Kit + e-pattern** — pick the pattern: colours and crosses from it, all from the kit; a row's switch takes one
   from the stash.
3. **Pattern, all from the stash** — the dialog's one question *Набір чи мої запаси?*.
4. **Paper chart** — as 1, plus the colours typed (one per line, the amount final — no reserve added); the shopping
   list works on them.
