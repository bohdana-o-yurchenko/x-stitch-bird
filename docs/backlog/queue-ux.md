# The queue, booking and orders — how the interface explains them (design)

> 2026-12-01. The logic is in `queue-and-orders.md`; this is how people see and feel it. **Built the same day** (SPEC §15.73).
> One rule over all of it: **nobody should have to understand "booking" to use it** — they see *who gets which
> skein*, and every change says what it changed.

## 1. Five words, used the same everywhere

| Word | Icon | Means | Where you see it |
|---|---|---|---|
| **є** (have) | ✓ | in the stash, set aside for this project | project rows, stash panel |
| **в дорозі** (on its way) | 🚚 truck | ordered, not arrived | project rows, shopping list, stash panel |
| **бракує** (missing) | accent colour | nobody has it yet — to buy | project rows, cards, shopping list |
| **з набору** (from the kit) | — (neutral) | the kit brings it; the stash isn't touched | project rows |
| **для «Пташки»** (for) | 📌 pin | ordered for that project; nobody else takes it | project rows, shopping list, stash panel |

- The same small chip in all places: icon + one or two words + an amount (*✓ є*, *🚚 в дорозі 1 мот.*, *бракує 1.2 м*).
- Never "booked" / "заброньовано" in the interface — it's *для «X»* (for X) and *вільно* (free). People think
  "this skein is for the bird pattern", not "booked".
- Icons: `check`, `truck`, `pin` added to the app's icon set (same stroke style).

## 2. The queue is something you see and move

The Projects page gets a third view next to *Gallery | List*: **Черга** (the queue) — the default.

```
 Проєкти                                   [Черга | Галерея | Список]   [+ Новий проєкт ▾]

 ВИШИВАЮ ───────────────────────────────────────────────────────────── always first
  ⠿ 1  [pic] Ялинка        12 кольорів  ✓ усе є
 ДАЛІ В ЧЕРЗІ ──────────────────────────────────────── drag to change who goes first
  ⠿ 2  [pic] Пташка        8 кольорів   🚚 2 в дорозі · бракує 1          [↑][↓]
  ⠿ 3  [pic] Маки          3 кольори    бракує 3                          [↑][↓]
    ⏸  На паузі: shown in its place, greyed
 ХОЧУ ВИШИТИ ──────────────────────────────── not in the queue: nothing is set aside
     [pic] Сова            would lack 4 of 10 colours                     [Запланувати]
 ЗАВЕРШЕНО (5) ▸
```

- **Groups are the statuses**: *Вишиваю* (top, locked in place), *Далі в черзі* (planned and paused, in your
  order), *Хочу вишити* (outside the queue, dimmer), *Завершено* (folded).
- **Moving is changing**: drag a row from *Хочу вишити* into the queue = it's planned and starts getting supply; drag
  it out = it stops. On a phone, ↑ ↓ and *Запланувати* / ⋯ *Не бронювати*.
- **Numbers** (1, 2, 3) only on projects in the queue: the number is the priority, shown on cards and on the
  project's page (*№ 2 у черзі*).
- The **Gallery** and **List** views keep the queue's order and show the number in the card's corner.

## 3. Every change says what it changed

After anything that moves supply — reordering, a status change, ordering, receiving — the app compares who got what
before and after, and says it in one toast, with **Undo**:

- *«Пташка» тепер №1 — їй дісталися DMC 310 і 321 від «Маків».* · Скасувати
- *«Сова» — хочу вишити: її 4 кольори знову вільні.* · Скасувати
- *Замовлено 2 мотки DMC 310 — 1 для «Пташки», 1 вільний.*
- *Отримано: 3 кольори в запасах.*

…and the rows that changed **flash** once (a short highlight of the chip that changed state), so the eye finds them.
Nothing else moves or blinks.

## 4. "Why is it missing?" is answered where it's asked

- A project row that lacks something because an earlier project took it says so:
  *бракує 1 мот. — є 2, обидва для «Ялинки» (№1)*, with *«Ялинка»* a link. The cause is right there.
- The **stash panel** (Floss / Beads pages) lists who has what: *3 мотки: 1 для «Ялинки», 1 для «Пташки» 📌,
  1 вільний · в дорозі 1*.
- A *Хочу вишити* project shows *would lack* instead of *бракує*: grey, not accent — nothing is wrong yet.

## 5. Ordering and receiving are one quick pass down a list

```
 ЩО КУПИТИ                                                      для всіх · [Пташка ▾]
  ■ DMC 310   бракує 5.2 м   2 мот.   для: Пташка, Маки        [Замовлено…]
  ■ DMC 321   бракує 1.1 м   1 мот.   для: Маки                [Замовлено…]
                                     └─ замовлено: [−] 2 мот. [+]  · м   [OK]
 В ДОРОЗІ
  ■ DMC 817   2 мот.   📌 Пташка                                [Отримано]  ⋯
  ■ Mill Hill 00557  1 пак.                                     [Отримано]  ⋯
                                                                 [Усе отримано]
```

- **Замовлено…** opens in the row itself (no dialog): the amount preset to what's to buy, − / +, *м* to switch to
  metres, **OK**. The row then slides down into **В дорозі** (a short move, the same in reverse for *Cancel the
  order*).
- **Отримано** slides the row out; the toast says what went into the stash.
- Ordered from one project's list, the row shows 📌 and that project's name — the pin is visible.
- On a project's page the same: its *Що докупити* tab, with its own *В дорозі*.

## 6. Status changes, said plainly

The status switch on a project's page becomes the path it follows:
`Хочу вишити → Заплановано → Вишиваю ⇄ На паузі → Завершено`.
- Each step that changes supply says what it changed (§3).
- *Вишиваю* moves the project to the top of the queue with an animation in the list (it was №3, it's №1 now).
- *Завершено* is the Finish dialog as today.

## 7. Learning it once

- The first visit to Projects after this ships: a small card on top — **How the queue works**: three short lines
  with the three icons (*the queue decides who gets your stash first · 🚚 what you ordered counts as coming ·
  📌 ordered for a project stays with it*), *Got it* — then gone (like the tip cards).
- The help page gets a section with the A / B example from `queue-and-orders.md`.

## Order of work (with the logic)

| Step | What | Effort |
|---|---|---|
| 1 | *Хочу вишити* status; the plan counts it without booking; *would lack* | S |
| 2 | The queue: `rank`, the **Черга** view with groups, drag and ↑ ↓, numbers; *Вишиваю* first | M |
| 3 | The five words and icons everywhere; "why missing" lines; the stash panel's *who has what* | M |
| 4 | Orders: *Замовлено…* in the row, *В дорозі*, *Отримано*, supply = stash + on its way | M |
| 5 | Pins (ordered for one project) | S–M |
| 6 | Toasts with Undo after every change of supply; the flash; the moves | M |
| 7 | The first-visit card and the help section | S |
