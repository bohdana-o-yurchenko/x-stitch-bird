# Projects — redesign (plan)

> 2026-12-01, after the first look at Projects. **Built the same day** — SPEC §15.71–15.72 describe it. Not yet: a
> PDF of the shopping list (Copy and CSV are there).
> Rule for every choice below: **look and work like the pages that already exist** — My patterns for the list and
> its cards, Floss / Beads for colours and the right-hand panel, the Totals section for what to buy.

## What's wrong now (your list)

| # | Problem | Fix |
|---|---|---|
| 1 | Pattern picked from a plain dropdown | A gallery of your patterns with previews, the My patterns cards |
| 2 | Only patterns in the app | Also a project *without* a pattern: photo, name, colours by hand |
| 3 | The to-buy list is a plain bullet list | The Totals section's tables: swatch, code, skeins, metres, a total line |
| 4 | Delete / Finish loose at the bottom | Actions in the ⋯ menu; *Finish* where the status is |
| 5 | "Open the pattern" is a bare link | A real button, as on My patterns (*Open*) |
| 6 | No preview | The pattern's picture (or your photo) on every card and on the project's page |
| 7 | A project squeezed into a column | **Its own page**, `/projects/<id>` |
| 8 | With nothing picked, the to-buy list fills the page | The Projects page is a gallery; to-buy is a summary card leading to its own view |
| 9 | *+ New project* unlike the other pages | Same place and look as *+ New ▾* on My patterns |
| 10 | The stash badge breaks the gallery tile | A small mark on the swatch's corner; amounts only in the list view and the panel |

---

## 1. Projects page (`/projects`) — like My patterns

```
 Проєкти   [Усі · Вишиваю · Заплановано · На паузі · Завершено]      [Галерея|Список]  [+ Новий проєкт ▾]

 ┌────────────── Вишиваю зараз ──────────────────────────────────────────────┐
 │ [  preview  ]  ПТАШКА                                                     │
 │ [           ]  80 × 80 хрестиків · 12 кольорів · набір «Чарівна мить»     │
 │ [           ]  усе є ✓            [Відкрити проєкт →]  [⋯]                │
 └───────────────────────────────────────────────────────────────────────────┘

 ┌ Що купити ─────────────────────────────────────────────┐
 │ Для 3 проєктів бракує 9 кольорів муліне, 1 тканини      │  [Список покупок →]
 └─────────────────────────────────────────────────────────┘

 [card] [card] [card] [card]          card = preview · name · status chip · "бракує 3" / "усе є ✓" · ⋯
```

- **Hero** = the *Continue stitching* card of My patterns: the most recently started project in *Stitching*.
- **Status filter** as a segmented control, the same one the pages already use (no left column any more).
- **Cards / rows**: the My patterns card and row, with a status chip and what's missing instead of "edited…". ⋯ menu:
  *Rename…*, *Change the photo…* (no pattern), *Finish…*, *Delete…*.
- **What to buy**: one summary card. Shown only when something is missing; *Shopping list →* opens §4.
- **Empty**: the My patterns empty state (icon, a line, *New project* buttons).
- `+ Новий проєкт ▾`: *From my patterns…* · *Without a pattern in the app…*.

## 2. A project's own page (`/projects/<id>`)

```
 ← Проєкти

 [  preview  ]  ВИШИВАЮ
 [           ]  Пташка                                         [Заплановано|Вишиваю|На паузі]  [⋯]
 [           ]  80 × 80 · 14 ct Aida · набір «Чарівна мить»
                [Відкрити схему]   [Завершити…]

 [ Матеріали ]  [ Що докупити (3) ]                ← two tabs, one area below

 ТКАНИНА   з набору | із запасів     Zweigart Lugana 25 ct · 101 · відрізати 34 × 34 см   [шматок 35×50 ▾]
 МУЛІНЕ    з набору | із запасів     12 кольорів · 2 із запасів · бракує 1
   ■ DMC 310   Black        0.7 м · 1 моток    [із запасів]   є 17 м · заброньовано 0.7          ⋯
   ■ DMC 718   Plum         1.1 м · 1 моток    [з набору]                                         ⋯
   ■ DMC 3820  Straw        1.2 м · 1 моток    [із запасів]   бракує 1.2 м                       ⋯
 БІСЕР     з набору | із запасів     …
```

- **Header** = My patterns' hero again: preview, kicker (status), name, facts, a primary button *Open the
  pattern* (a project without one: *Change the photo*). Status as a segmented control; *Finished* runs *Finish…*.
- **⋯ menu**: *Rename…*, *Kit…*, *Finish…*, *Delete…* — nothing loose at the bottom.
- **Materials**: one block per category, its source switch in its title row and a one-line summary.
  Rows the way the Totals table and the key draw colours: swatch, code, name, need, a source chip (one click), the
  stash state as a short status (*є · заброньовано · бракує 1.2 м*). A kit's extra from the stash goes in the row's ⋯
  (*Add from my stash…* → a small form), not an always-there input.
- **What to buy**: §4's table, for this project.
- Narrow screens: the header stacks; the tables lose the stash column into a second line.

## 3. New project — a wizard in one dialog (wide)

**Step 1, which pattern**: two big tiles — *From my patterns* · *Not in pташечка* (a kit, a paper chart).

**Step 2a, from my patterns**: the My patterns gallery inside the dialog — previews, search, recent first; click
to pick (outlined), double-click for next.

**Step 2b, without a pattern**:
- Name, **photo** (the kit's picture; from a file or the camera) — kept in the account like a pattern's photos
  (counts toward the photo room).
- **Fabric**: *Real fabric…* (the picker of §15.69) or base + count + size.
- **Floss**: add colours the way the key form picks them (brand, search, swatches) — or type a list:
  `310 2.5, 3865, anchor 403 1` — each with an amount in **metres** (what kits say); *+ skein* adds the brand's
  skein (8 m; Madeira 10 m) for a kit that gives skeins. No amount: the colour is listed, nothing counted. Beads the
  same, in beads.

**Step 3, materials**: kit name; *from the kit / from my stash* for fabric, floss, beads; *Create*.

## 4. What to buy (`/projects/buy`, and a tab of each project)

- The Totals section's tables, made one shared component: **Floss** (swatch, code, name · skeins · metres short),
  **Beads** (· packs · beads), **Fabric** (what to cut, count), each with a total line.
- All projects: each row says for which (*Пташка, Ялинка*), and a filter by project.
- *Copy the list* · *CSV* · *PDF* — as the pattern's shopping list exports.

## 5. The stash mark in the gallery (item 10)

- Gallery tile: no text badge. A small mark in the swatch's corner (like your own colours' dot, another shape),
  tooltip *In my stash: 2 skeins*.
- Compact list: the amount as a right-aligned column. Panel: as now.

---

## Starting a project from a pattern, and a pattern from a project

- **My patterns**: the card's ⋯ menu and the *Continue* card get *Start a project…* — the New project dialog opened
  at step 3 with that pattern.
- **Editor**: Pattern ▾ gets *Start a project…* the same way (signed in, with the feature).
- **A project without a pattern**: in its ⋯ menu and header, *Make the pattern from its photo…* — the existing
  *From a photo* start (the photo behind the chart, for перенабір); the new pattern is then the project's
  (`patternId` set, needs from then on from the pattern; the hand-entered ones are kept until it has stitches).

## Model changes (no file or data breaks)

- `Project.patternId` becomes optional; a project without one gets `image` (a picture id in the account's photos)
  and **hand-entered needs** (`needs.manual: true` — never recalculated from a pattern).
- Everything else stays; existing projects read as before.

## Order

| Step | What | Effort |
|---|---|---|
| 1 | Shared parts first: the pattern tile and hero out of My patterns, the buy tables out of Totals, the stash mark | S–M |
| 2 | Projects page (§1) | M |
| 3 | A project's page (§2) | M |
| 4 | New project from my patterns (§3, 2a) | S–M |
| 5 | Projects without a pattern (§3, 2b): photo, fabric, colours by hand | M–L |
| 6 | What to buy page (§4) with exports | S–M |
| 7 | *Start a project…* from My patterns and the editor; *Make the pattern from its photo…* | S–M |

## Decided (2026-12-01)

- Hand-entered floss: colours with **metres** (a skein = the brand's skein length, 8 m).
- A project has **its own page** (`/projects/<id>`), not a dialog.
- A project without a pattern can **become one** (from its photo); and any pattern can **start a project**.
- Finishing: the kit's leftovers start at **0** (built already, §15.71).
