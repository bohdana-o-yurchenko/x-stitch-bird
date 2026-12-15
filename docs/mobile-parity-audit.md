# Mobile parity — audit of the stitching side's UI, and the plan to rebuild the mobile view on it

Written 2026-12-15 on `offline-first` at `98fa287`. Read-only audit: no code changed. Replaces the UI part of
`mobile-plan.md` Stage 3 (the shell, the device classes, offline, the WebAPK, Received stay).

**The goal (decided 2026-12-15):** the mobile view has **100% parity** with the web view on the stitching side
(Projects, a project, Stats, Floss, Beads, Fabrics with their Shopping views, Account / This device). The designer side
(editor, Patterns, Special stitches, reader checks) stays laptop-only. Tabs live in a **bottom bar**; touch gestures
(scroll, swipe, long-press, drag) are used wherever they fit.

---

## 1. What went wrong

| | Web (stitching side) | Mobile today |
|---|---|---|
| Interactive elements (distinct `testId`s) | **291** | **69** (~24 %), most of them re-made, not shared |
| Shared view components | — | 3 (`FinishDialog`, `Celebration`, `ProjectMenu`); everything else written again |
| Shared logic | page hooks (`useProjectPage`, `useInventoryPage`, `useFabricsPage`, `useProjectsList`, `useStatsPage`) | the same hooks — but much of the logic is **not in them** (below), so the screens could only reach part of it |

Root causes, in order:

1. **The boundary rule forbade sharing views.** `src/ui/mobile/boundary.test.ts` lets a screen import hooks and logic
   but *no desktop page component*. With logic only half pulled out of the views, the only way to build a screen was
   to write a smaller copy. Parity was impossible by construction.
2. **Logic still lives in the views.** Store calls inside `.tsx`: `BuyLists` 10, `Diary` 9, `ShopControls` 8,
   `StashManager` 7, `Progress` 6, `parts` 6, `ProjectFiles` 2, `ProjectPage` 3. Dialogs own their state and save
   themselves (`NewProjectDialog` 17 `useState`, `FabricLine` 8, `FinishDialog` 7, `SubDialog` 7, `Diary` 8).
3. **Page-shaped "god hooks".** `useInventoryPage` returns ~90 fields, `useFabricsPage` ~70: one bag per page, not one
   hook per feature — a screen with a different shape can't take a piece of it.
4. **Mobile chrome was designed apart from the content.** A top bar + burger drawer + one slotted action; menus are the
   desktop popover at 48 px; no gestures at all (no swipe, long-press, pull, drag in any stitching-side file).

## 2. Feature inventory — web vs mobile

✅ on mobile · ◐ partly / simplified · ❌ missing. "Where the logic is" = what has to move before a dumb view can
share it.

### Projects (list) — `ProjectsApp`, `ProjectGroups`, `parts`

| Feature | Mobile | Where the logic is |
|---|---|---|
| Search | ✅ | `useProjectsList` |
| Group by (status / queue), view switch | ❌ | `useProjectsList` |
| Focus card ("what I'm stitching now"), replace focus | ❌ | `ProjectsApp`, `parts` |
| Status rail, queue order (place №) | ❌ | `ProjectGroups` (store calls in view) |
| Readiness nudge, needs dot, ★ star | ❌ | `ProjectGroups`, `parts` |
| New project (pattern / stash / photo / file / started / finished / with progress) | ◐ dialog shared, not shaped for a phone | `NewProjectDialog` (17 states in the view) |

### A project — `ProjectPage`, `Progress`, `Diary`, `BuyLists`, `ProjectFiles`, `ProjectInfo`, `Extras`, `FabricLine`, `Share`

| Feature | Mobile | Where the logic is |
|---|---|---|
| Name, maker edited in place | ❌ (read-only) | `ProjectInfo.InlineText` |
| Facts: stitches, size, time, prices, cost (to buy / all) | ❌ | `ProjectInfo`, `core/stash/prices` |
| Status (6, each with its meaning), ★, ⋯ menu | ◐ select instead of the path; no hint | `useProjectPage` |
| Picture / photo (paste, pick, camera) | ◐ camera only | `useProjectPage`, `parts` |
| Progress: done / total, %, quick log | ◐ stepper only | `Progress` (6 store calls) |
| Log a day (date, crosses, minutes, note), log dialog | ❌ | `Progress.LogDialog` |
| Days left, forecast, stitches plan, what-if | ❌ | `Progress` |
| Import progress file | ❌ (only via Received) | `Progress.useImportProgress` |
| Share card (picture), share month/year | ❌ | `Share` (946 lines, canvas) |
| Diary: days, edit/delete a day, events (made, kitted…) with dates | ◐ list of days only | `Diary` (9 store calls) |
| Materials: fabric card — kit/own/stash, base dialog, piece, over-count | ❌ | `FabricLine` + `useFabricLine` |
| Materials: floss / beads table — needs, from kit/stash flip, state words, taken by «…» | ❌ | `ProjectPage.ColourTable`, `LineState` |
| Substitute a colour, back to pattern's, extra over the kit, unpin | ❌ | `ProjectPage` dialogs |
| Take from stash, edit colours (manual needs) | ❌ | `ProjectPage` dialogs |
| To get (extras): add, got, ordered | ✅ | `useExtras` |
| What to buy: lists, order stepper, received / received all, copy, CSV, wish note | ◐ plain list, no actions | `BuyLists` (10 store calls) |
| "All set" / "kitted" offers → start / mark kitted | ❌ | `ProjectPage` |
| Files: open pattern, own pattern, download, export | ❌ | `ProjectFiles` |
| Finish dialog (leftovers back to stash), celebration | ✅ shared | — |

### Stats — `StatsPage`, `StatsMonth`

| Feature | Mobile | Where the logic is |
|---|---|---|
| Year figures, in progress, finished cards | ◐ | `useStatsPage` |
| Month view, calendar, prev/next month | ❌ | `StatsMonth` (pure, easy) |
| Add a finished project, share month / year | ❌ | `StatsPage` |

### Floss / Beads — `ThreadsApp`, `ThreadList`, `ColourPanel`, `StashSection`, `ShopControls`, `StashManager`, `StashFile`, `Presets`

| Feature | Mobile | Where the logic is |
|---|---|---|
| Search, stash / shopping view | ✅ | `useInventoryPage` |
| Brands → series tree, sort, only mine, in patterns, filters, presets | ◐ brand filter only | `useInventoryPage`, `Presets` |
| Colour panel: shades, similar, other brands, patterns using it, copy code | ❌ | `ColourPanel` |
| Stash amount (steps, Preciosa sizes), note, booked, lacking, used by projects | ◐ amount only | `StashSection`, `StashControls` |
| Shopping: to buy stepper, bought, ordered / coming, received, for projects | ◐ | `ShopControls` (8 store calls) |
| Manager: list / unlist, go to, buy actions | ❌ | `StashManager` (7 store calls) |
| Late orders | ❌ | `LateOrders` |
| Own colours: add / edit / copy / delete, rename / delete a brand | ❌ | `useInventoryPage`, `ThreadDialog` |
| Import / export stash file | ❌ | `StashFile` |

### Fabrics — `FabricsApp`, `FabricPanel`, `FabricDialog`

| Feature | Mobile | Where the logic is |
|---|---|---|
| Search, stash / shopping view, filters | ✅ / ◐ | `useFabricsPage` |
| Makers → articles nav | ❌ | `useFabricsPage` |
| Fabric panel: look, exact, same colour, similar, patterns, discontinued | ❌ | `FabricPanel` |
| Pieces (sizes), to buy, received | ◐ | `StashSection.FabricPieces`, `ShopControls` |
| Own fabric add / edit / delete | ❌ | `FabricDialog` |

### Account / This device

| Feature | Mobile | Where the logic is |
|---|---|---|
| Email, sign out, delete account, usage, This device | ✅ | `useAccountPage` |
| Sync status panel (other devices, conflicts, offline copy) | ◐ compact badge only | `SyncStatus` (452 lines, 8 effects) |
| Language, theme | ✅ (drawer) | — |

**Count:** of ~75 features, mobile has 12 ✅, 14 ◐, ~49 ❌.

## 3. The target architecture — three layers, parity by construction

```
logic      src/ui/<feature>/use<Feature>.ts      state + actions, no JSX; one per feature, not per page
             (useProgressLog, useDiary, useMaterials, useBuyList, useColourPanel, useStashRow, …)
views      src/ui/<feature>/<Feature>View.tsx    props in, callbacks out; t() and kit only — no stores, no
             (dumb, shared)                       @/editor, no useChange; responsive by container query
layouts    desktop page  ─┐  compose the SAME views:
           mobile screen ─┘  columns + header on a laptop; bottom tabs, swipe pages, sheets on a phone
```

Rules (enforced by tests, replacing `boundary.test.ts`):

- **A view** (`*View.tsx`, and every kit / common part) imports no store, no `@/editor`, no `@/core/**/store`, no
  `use*` logic hook except kit hooks. Lint rule `no-restricted-imports` scoped to `**/*View.tsx`.
- **A layout** (desktop page, mobile screen) imports logic hooks and views — never a store directly, never builds a
  control the view already has.
- **Parity test:** every view used by a desktop page of the stitching side is used by its mobile screen too (static
  import graph check); an exception must be listed with its reason.
- **One e2e for both:** the stitching-side specs (`projects`, `stash`, `prices`, `flows`) run on `desktop`, `phone`
  and `tablet` — the same steps, through the same `testId`s. `mobile.spec` keeps only mobile-only behaviour (bottom
  bar, gestures, install, Received).

What changes per device is only the **presentation inside the kit**, done once:

| Kit part | Laptop | Phone / tablet (`pointer: coarse` or < 600) |
|---|---|---|
| `Menu` (⋯, context) | popover | **action sheet** from the bottom; also opened by **long-press** on the row |
| `Modal` | dialog | **bottom sheet**, full height for long forms, **drag down to close** |
| `Popover` | floating panel | sheet |
| `Table` | table | **stacked rows** (each row a card: first column as the title, the rest as label: value) |
| `Tabs` | tabs | tabs that **follow a horizontal swipe** of the content |
| `Stepper`, `NumberField` | 28/32 px | 44–48 px, hold to repeat |
| `Tree` (brands → series) | column | a drill-down list with back |

## 4. Mobile shell and gestures

**Bottom tab bar** (always visible on top-level screens; hides on scroll down, returns on scroll up; hidden inside a
sheet):

| Tab | Holds |
|---|---|
| Projects | the list → a project |
| Stash | Floss · Beads · Fabrics as swipeable top tabs; each with its Stash / Shopping switch |
| Stats | year / month |
| Me | account, This device, sync panel, language, theme, help |

The top bar stays thin: back (on a pushed screen), title, the sync badge, the page's main action. The burger drawer
goes away.

**Gestures** (each has a visible equivalent — a button or menu — for accessibility and discoverability):

| Gesture | Where | Does |
|---|---|---|
| Swipe left / right on content | a project's sections; Stash's Floss / Beads / Fabrics; Stats month ↔ month | next / previous tab or month |
| Edge swipe from the left | a pushed screen (a project, a colour) | back |
| Swipe a row left | project, stash row, diary day, extra | reveals its actions (⋯ items: delete, edit, …) |
| Swipe a row right | stash row → +1 (skein / pack); shopping row → received; extra → got | the row's main action, with Undo |
| Long-press a row | every list | the row's ⋯ menu as an action sheet |
| Pull down at the top | lists | sync now |
| Drag a sheet down | every sheet | close |
| Drag a project's handle | queue | reorder (place №) |
| Hold − / + | quick log, steppers | repeat, accelerating |

A project on a phone: picture + name + status on top (collapsing on scroll), then swipeable sections —
**Progress · Materials · To buy · Diary · Files** — each section the same view as the laptop's card.

## 5. Plan

The step-by-step plan (P0 guardrails → P1 kit adapts to touch → P2/P3 logic out of the views → P4 shell →
P5 screens from the shared sections → P6 gestures): **`docs/mobile-parity-plan.md`**.

Not breaking: no change to stored data or `.xbird` files — views and hooks only.
