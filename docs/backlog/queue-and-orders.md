# Projects: a "new" status, a queue, and orders (plan)

> 2026-12-01. **Built the same day** (SPEC §15.73). Builds on SPEC §15.70–15.72. Questions: **Q**.

## The idea in one paragraph

Every colour has a **supply**: what's in the stash plus what's **on its way** (ordered, not arrived). Open projects
stand in a **queue** you arrange; the supply goes down the queue — the first project takes what it needs, then the
next, and so on. Ordering *for* a project **pins** what you ordered to that project, so it isn't handed to someone
earlier in the queue. A **new** project stands outside the queue: it books nothing, but shows what it would lack if
it were next.

---

## 1. Statuses

| Status | Books stash | In the queue | Meaning |
|---|---|---|---|
| **Хочу вишити** | no | no | An idea, a kit just bought. "Could I stitch it from what I have?" |
| **Заплановано** | yes | yes | I'll stitch it; keep its materials for it |
| **Вишиваю** | yes | yes | |
| **На паузі** | yes | yes | |
| **Завершено** | — | no | Its materials were taken from the stash |

- A new project's table says, per colour, what's **free** (after the queue took its share): *є · бракує 2 м*. Nothing
  is booked; its colours aren't in the shopping list unless you ask (*Add to the shopping list* in its ⋯ — or simply
  plan it).
- New projects are made as **Хочу вишити** (today they're made as Planned).

## 2. The queue (priority)

- Open projects (planned, stitching, paused) in one order **you set**. That order is the priority.
- Where: the Projects page, sorted *By queue* (the default); each open project's card has its place (*№ 2*) and, in
  the List view, ↑ ↓ (and drag on a computer). The project's page shows *№ 2 in the queue* with ↑ ↓ too.
- Projects being stitched (**Вишиваю**) are always at the top (decided); the rest — planned and paused — in your order
  below them; one newly planned goes to the end.
- Stored as a number per project (`rank`) — moving one changes only that one.

## 3. Supply, booking, what's short

For each colour: **supply = in the stash + on its way**.

1. **Pins first**: each project takes what's pinned to it (§4), up to what it wants.
2. **Then the queue**: from the top, each project takes what it still wants from what's left.
3. Each line then says where its share comes from: *from the stash ✓*, *on its way 🚚*, or *short 1.2 m* (to buy).
4. **New** projects take nothing; their lines compare with what's left after step 2.

## 4. Orders: "Замовлено" → "Отримано"

In every shopping list (a project's tab, and the all-projects page):

```
 DMC 310   Black      short 5.2 m    1 skein    [Замовлено…]
                                                  ↓
                                     ordered:  [−] 2 skeins [+]   [OK]
```

- **Замовлено…** opens a small stepper with what's to buy (whole skeins, or metres — rarely, a switch; beads: packs,
  or beads for big ones, grams for Preciosa) — change it to what you really ordered, **OK**. The row leaves *To buy* and goes to **On its way**.
- **On its way** (a second table under *To buy*, and on the stash pages as *в дорозі: 2 мотки*): each row with
  **Отримано** — the amount (as ordered, can be changed) goes into the stash. **Усе отримано** for all at once.
  ⋯ *Cancel the order*.
- **Pins**: ordered from **one project's** list → what that project lacked is pinned to it; any more than that is
  free for the queue. Ordered from the **all-projects** list → nothing is pinned: the queue decides. A pin lasts
  until the project is finished (its materials come out of the stash then) or the pin is removed (*Unpin*).

## Your example

Projects A (№ 1) and B (№ 2) each need 1 skein of DMC 310; you have none.

| What you do | Result |
|---|---|
| — | Both lack 1 skein; the list says *DMC 310 — 2 skeins* |
| Order **1** from **B's** list | It's pinned to B: B ✓ *on its way*; A still lacks 1 (the list: *DMC 310 — 1 skein*) |
| …or order **1** from the **all-projects** list | The queue decides: A (№ 1) gets it; B lacks 1 |
| Order **3** from the all-projects list | A gets 1, B gets 1, 1 is free (it'll show as free stash) |
| Move B above A | Unpinned supply now goes to B first |
| The parcel comes: **Отримано** | 3 skeins in the stash; the pins and the queue stay as they were |

---

## Data (no file or data breaks)

- **Stash entry**: `ordered?` — on its way, in the unit it was ordered in (skeins; packs / beads / grams).
- **Project**: `rank?` (the queue), `pins?: { [colour]: metres | beads }`; status `new` added.
- Old projects: no rank → ordered as today (stitching, paused, planned, by date); no pins.

## Order of work

| Step | What | Effort |
|---|---|---|
| 1 | Status **Хочу вишити**; the plan counts it without booking | S |
| 2 | The queue: `rank`, ↑ ↓ and drag, *By queue*, becoming *Stitching* goes to the top | M |
| 3 | Orders in the stash: *Замовлено…* in the shopping lists, *On its way*, *Отримано*, supply = stash + on its way | M |
| 4 | Pins: ordering from one project's list; *Unpin*; the plan's pins-first pass | S–M |

## Decided (2026-12-01)

- Projects being stitched are always at the top of the queue.
- The status is **Хочу вишити**.
- Floss is ordered in skeins; metres too (rarely).

The interface that makes this understandable: `docs/backlog/queue-ux.md`.
