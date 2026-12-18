# Tables redesign — implementation plan

> Port the approved mockups into the app. **Source of truth for every look and state:**
> `docs/mockups/stash-tables-2.html` (Gallery G · Stash S · Ordering O, anatomy C/M/A/X, EN + UK) and
> `docs/mockups/project-tables-2.html` (readiness strip RS, page by phase P1–P4, row anatomy, materials MF/MB/MT,
> leftovers LS/L-0, replace dialog D1–D5). Open both in a browser, switch themes (Sand, Olive, Royal, Rose, Dark, Black) and
> the language (stash file) before and while implementing. The older `*-tables.html` files are superseded — ignore them.
> The mockups are **design, not code**: never copy their HTML/CSS; rebuild every part from the kit (CLAUDE.md §1).
>
> For one implementer (Sonnet), in **four goals** (§4), phases in order, each phase committed locally. Date: 2026-12-16.
> Progress, deviations and open questions live in `docs/archive/REDESIGN-TABLES-PROGRESS.md` (§1, Process rules).

## Design index
Every item below links to its approved state. The mockups have anchors — open the link and the page scrolls there.

| Area | Stash mockup (`stash-tables-2.html`) | Project mockup (`project-tables-2.html`) |
|---|---|---|
| Gallery (tiles, dots) | [F-G](../mockups/stash-tables-2.html#f-g) · [B-G](../mockups/stash-tables-2.html#b-g) · [T-G](../mockups/stash-tables-2.html#t-g) | — |
| Stash view (meter + control) | [F-S](../mockups/stash-tables-2.html#f-s) · [B-S](../mockups/stash-tables-2.html#b-s) · [T-S](../mockups/stash-tables-2.html#t-s) | — |
| Control · meter · row actions · flows (anatomy) | [C](../mockups/stash-tables-2.html#c) · [M](../mockups/stash-tables-2.html#m) · [A](../mockups/stash-tables-2.html#a) · [X](../mockups/stash-tables-2.html#x) | — |
| Ordering (To order / On its way) | [F-O](../mockups/stash-tables-2.html#f-o) · [B-O](../mockups/stash-tables-2.html#b-o) · [T-O](../mockups/stash-tables-2.html#t-o) | — |
| Readiness strip | — | [SEC-A](../mockups/project-tables-2.html#sec-a) · [RS-1](../mockups/project-tables-2.html#rs-1) |
| Page by phase | — | [SEC-B](../mockups/project-tables-2.html#sec-b) · [P1](../mockups/project-tables-2.html#p1) · [P2](../mockups/project-tables-2.html#p2) · [P3](../mockups/project-tables-2.html#p3) · [P4](../mockups/project-tables-2.html#p4) |
| Row anatomy (From chip, ⋯, swap, shared stash) | — | [SEC-C](../mockups/project-tables-2.html#sec-c) |
| Materials states (floss, beads, fabric cards, empty) | — | [SEC-M](../mockups/project-tables-2.html#sec-m) · [MF](../mockups/project-tables-2.html#mf) · [MB](../mockups/project-tables-2.html#mb) · [MT](../mockups/project-tables-2.html#mt) · [Y-0](../mockups/project-tables-2.html#y-0) |
| Leftovers (finish) | — | [SEC-L](../mockups/project-tables-2.html#sec-l) · [LS](../mockups/project-tables-2.html#ls) · [L-0](../mockups/project-tables-2.html#l-0) |
| Replace dialog | — | [D1](../mockups/project-tables-2.html#d1) · [D2](../mockups/project-tables-2.html#d2) · [D3](../mockups/project-tables-2.html#d3) · [D4](../mockups/project-tables-2.html#d4) · [D5](../mockups/project-tables-2.html#d5) |
| Notes under the entities (Phase 8b) | **no mockup** | **no mockup** — keep the UI minimal, as Phase 8b says |

---

## 0. Decisions already made (do not re-open)

**Language of the tables (one visual language everywhere)**
- Status dots: `✓` solid, in the theme's accent = in my hands / in the stash · `→` tinted pill with an accent ring = on its
  way · `!` outlined, neutral = short / missing · `•` faint = free / by hand. Never red/green; they follow the theme. Design: [F-G](../mockups/stash-tables-2.html#f-g) · [F-O](../mockups/stash-tables-2.html#f-o), [RS-1](../mockups/project-tables-2.html#rs-1).
- Stock meter bar: solid = in my hands, hatched = on its way, empty = still missing; the whole bar = what open projects need.
  Colour = the theme accent mixed with ink (`--meter`, `--meter-soft` in the mockups). **No hatching inside the dots.** Design: [M](../mockups/stash-tables-2.html#m).
- Amounts are in what a shop sells, under the exact amount: floss "12 m / 2 skeins", beads "220 beads / 1 pack",
  fabric "45 × 45 cm". The mockups' skein = 8 m, pack = 500 beads, scrap = 30 beads are **placeholders: use the app's real
  constants** (`ui/stash/shopMath.ts`, the stash model, `StashControlsView` units). Design: [F-S](../mockups/stash-tables-2.html#f-s) · [B-S](../mockups/stash-tables-2.html#b-s) · [T-S](../mockups/stash-tables-2.html#t-s), [MF](../mockups/project-tables-2.html#mf) · [MB](../mockups/project-tables-2.html#mb) · [MT](../mockups/project-tables-2.html#mt).
- ⋯ row actions: a small button at the **right end** of the row, only on hover / focus-within, in a 46 px right strip the
  row always keeps — never covers a control, nothing moves. Right-click / long-press opens the same menu. A row with no
  actions has no button. No actions column. Design: [A](../mockups/stash-tables-2.html#a).

**Rules**
- "Need" counts projects that are stitching, paused, planned, kitting/kitted (the app's `inQueue` statuses). **"Want to
  stitch" and Finished are ignored**, in Stash, Ordering and the project page alike. Design (the rule): [M](../mockups/stash-tables-2.html#m).
- **Stash** lists everything the Gallery lists — **no default filters** (today the shopping view defaults the filter to
  `buy`; the Stash view must not). Filters are not reworked. Design: [F-S](../mockups/stash-tables-2.html#f-s).
- **Ordering** = two sections only, **To order** and **On its way**. Skeins/packs only (people who want metres edit them in
  the Stash). **No prices, no dates, no "late orders" banner, no "Received all"**; *Received* stays per row. Prices exist
  only in projects. Design: [F-O](../mockups/stash-tables-2.html#f-o) · [B-O](../mockups/stash-tables-2.html#b-o) · [T-O](../mockups/stash-tables-2.html#t-o) · [X](../mockups/stash-tables-2.html#x).
- Swap-instead-of-buy exists **only in the project view**. Design: [MF-9](../mockups/project-tables-2.html#mf-9) · [SEC-C](../mockups/project-tables-2.html#sec-c).
- **Mobile is out of scope and may break** (decided 2026-12-16; it is rebuilt later). Don't touch `src/ui/mobile/**`; its
  `tsc` / lint / test failures are ignored — "green" below means green **outside** `src/ui/mobile/**`. List what broke in
  the progress file once. UK via the language setting (real i18n, not the mockup's switcher).
- **No fabric leftovers** (decided 2026-12-16): a fabric piece chosen for a project is **used up** when the project is
  finished; whoever wants the remainder adds it to the stash by hand. Remove the feature from the finish flow outright —
  nothing to stop and report. Design: [SEC-L](../mockups/project-tables-2.html#sec-l).
- **Fabrics, projects (and the stash records) are not on production** — only patterns, threads, specials, presets are.
  Their stored shapes may change freely (no migration, no legacy reads). `.xbird`, `XBIRD_VERSION`, `SCHEMA` and the
  production tables stay untouched.
- **Thin UI** (premobile-plan §3, `ui/thin.test.ts`): see §1 — components are layout only; features live in their own places.

**Project-level (what is new there)**
1. **Readiness strip** above the materials: "9 of 23 ready · 6 on its way · 8 short" + the meter bar + two chips: **All** /
   **To buy** (short + on its way). Counts floss, beads and fabric together. RS-1…RS-5 (compact in stitching). Design: [RS-1](../mockups/project-tables-2.html#rs-1).
2. **One materials table** per kind (Colour · Needs · From · State). The old "To buy" tables are gone: the **To buy** chip
   filters the same table (column 2 becomes "To buy", a "Together ≈ N skeins" footer appears). Bought / Ordered, the
   skeins/packs stepper and Received sit **in the State cell**; Cancel the order is in ⋯. Design: [P1](../mockups/project-tables-2.html#p1) · [P2](../mockups/project-tables-2.html#p2) · [MF](../mockups/project-tables-2.html#mf).
3. **Reservations across projects**: the project that got the stash shows a grey line "also needed by «Fox» (№3)"; a later
   project keeps today's "there is some, for «Owl» (№2)" short state. Derive from the existing queue plan
   (`core/projects/plan.ts`: `held.by`, `place`, `Line.short`) — no new stored data. Design: [MF-3](../mockups/project-tables-2.html#mf-3) · [MF-11](../mockups/project-tables-2.html#mf-11) · [SEC-C](../mockups/project-tables-2.html#sec-c).
4. **From is a chip with a menu**: Kit · Stash · To buy · Replace with another colour… (Kit disabled when the project has none).
   A swap shows the stand-in's own row: "3799 · instead of ~~310~~ · Undo" + toast with Undo. Design: [SEC-C](../mockups/project-tables-2.html#sec-c) · [MF-9](../mockups/project-tables-2.html#mf-9).
5. **The page follows the phase**: Planning = strip + problem rows first, ready colours folded into one line "▸ N ready
   colours" (click opens); To buy mode; Stitching = compact strip (no bar) + only what is still open; Finishing = leftovers. Design: [P1](../mockups/project-tables-2.html#p1) · [P2](../mockups/project-tables-2.html#p2) · [P3](../mockups/project-tables-2.html#p3) · [P4](../mockups/project-tables-2.html#p4).
6. **Fabric is a card**, not a table (one piece per project): MT-1…MT-10, incl. the size picker + Bought/Ordered, Received,
   two orders, "Choose fabric". Design: [MT](../mockups/project-tables-2.html#mt).
7. **Leftovers (finish dialog)**: one table, one row per colour — Colour · Had (total, grey line = where from) · Used (− / +) ·
   Will be left → stash (− / +). **Used and left are linked** (one more used = one less left). The kit's floss is used first,
   then the stash; what is left goes to the stash as one amount per colour (0 adds nothing). Design: [LS](../mockups/project-tables-2.html#ls) · [L-0](../mockups/project-tables-2.html#l-0).
8. **Replace dialog** = the approved proposal in all of D1–D5: the replaced colour always shown (swatch, need, in stash, short);
   "Closest to … · stash first"; two filters (All brands ▾, ☐ Only my stash) instead of the brands tree; one primary action
   "Use DMC 3799" (double-click still picks); no hint paragraph (goes into a tooltip); floss ↔ beads switch with the
   "each bead becomes a cross in 2 strands" note. Design: [D1](../mockups/project-tables-2.html#d1) · [D2](../mockups/project-tables-2.html#d2) · [D3](../mockups/project-tables-2.html#d3) · [D4](../mockups/project-tables-2.html#d4) · [D5](../mockups/project-tables-2.html#d5).

---

## 1. Guardrails (hard rules)

**Thin, dumb UI — the features live in their own places** (the boundaries of `docs/archive/premobile-plan.md` §3, enforced
by the `ui/thin.test.ts` ratchet — logic markers in a component may only go down). Applies to **every** phase:
- `core/` — pure rules and maths (what is short, on its way, ready; reservations; shop units; the kit-first split; the
  linked used/left maths; which pieces fit). Unit-tested; no React, no stores.
- `editor/` — stores and actions: apply a named change and return an `Undo`.
- `ui/**/use*.ts` — one hook per screen or part: its state, derived rows, handlers (`useChange`, toasts). A mobile screen
  will import these hooks, never the components.
- `*View.tsx` / components — **layout only**: props in, kit parts out. No store or `editor/` call, no `useChange`, no
  `showToast`, no calculation, no `if`-ladders over domain states: the hook hands over ready rows (`{ dot, lines, actions }`).
- New kit/common parts take plain props and know nothing of stores. A component that grows logic → move it into the
  hook or `core/` first. If a rule exists in two places, it belongs in `core/`.
- Each phase's Done includes: no new logic markers in components (`ui/thin.test.ts` green), new pure logic has unit tests.

**Repo rules** — `CLAUDE.md` §1–§6 apply in full. Short list:
- Use kit/common parts only: `Table`, `Menu`, `Tag`, `Chip`, `Button`/`IconButton`, `ButtonGroup`/`GroupItem`, `Modal` (from
  `common/widgets`), `Select`, `Combobox`, `Placeholder`/`EmptyState`, `Async`/`AsyncView` + skeletons, `Card`, `Preview`.
  Missing variant → extend the kit part (prop/look), never a copy with its own CSS. `src/ui/kit/**` imports nothing from the app.
  Lint forbids raw `<table>`, `<select>`, `role="menu"`, etc.
- **Layout never shifts** (CLS 0): skeletons of real size; controls always rendered (disabled until data); counts in slots
  with `tabular-nums` + min-width; the strip, the group row and every state's row **reserve their space**; nothing inserted
  above shown content after load. A **new** page/list head gets an entry in `tests/e2e/layout.spec.ts`.
- **Busy → toast**: every action (Ordered, Received, Bought, swap, source flip, leftovers save, remove) goes through
  `useChange` (`ui/projects/changes.ts`) → shown at once, saved behind, toast + Undo, "Not saved" on failure.
- **Motion**: only the kit's set (`kit/motion.module.css`); transitions only `opacity`/`transform` with the tokens. The
  mockup's capsule animates `max-width` — **don't copy it**: keep the existing `Capsule` mechanism (`StashControlsView`) or
  use a transform/opacity or grid-rows fold. No new `@keyframes` (`ui/motion.test.ts` fails).
- Tokens: radius `--radius-sm/--radius/--radius-lg`, control heights `--control-sm/md`, durations/easing tokens. No hard-coded radii/heights.
- Every new text in `messages/en.json` **and** `messages/uk.json` (seed UK from the stash mockup's `D.uk`; write the
  project-page UK yourself, short, same wording for the same thing). Reuse existing keys when the meaning is the same.
- Next.js here has breaking changes: read the relevant page in `node_modules/next/dist/docs/` before touching routing/data APIs.
- Dark and Black themes must work: take colours from existing tokens (`globals.css`); add `--meter` / `--meter-soft` there
  (derived from `--accent` + `--ink`, as in the mockups) rather than hard-coding.

**Data safety** — see `RELEASING.md`. Projects, fabrics and stash records are not on production (§0): change their stored
shapes as needed, no migration, no legacy reads. **Never** change `.xbird` files, `XBIRD_VERSION`, `SCHEMA` or the
production tables (patterns, threads, specials, presets) — if something seems to need that → **stop and write the
question** in the progress file. `orderedAt` is simply no longer read or written; the cleaner may drop it.

**Process rules**
- Don't edit `index.html` (the repo's original app). Don't touch unrelated code. Don't touch `src/ui/mobile/**` (§0: it may break).
- Local work only on the dev DB branch; never migrate/test against production. Don't use broad `pkill`; stop only your own processes by PID.
  A `next dev` / Playwright server already running is the person's: reuse it, don't kill it.
- **Commits:** one local commit per green phase on this branch (`tables P3: …`), only the files you changed (never the
  regenerated `AGENTS.md`/`CLAUDE.md`), **no push, no PR**.
- **Progress file** `docs/archive/REDESIGN-TABLES-PROGRESS.md`: create it in goal 1; re-read it at the start of every phase and
  goal. Per phase: ✓ + commit hash + checks run; "Found while implementing" (deviations from the mockups, one line each);
  "Open questions"; what broke in mobile. This is how work survives context compaction.
- A part, file or helper this plan names that doesn't exist → create or extend it by the kit rules and note it there.
- Verify in the **smallest relevant set**: after each phase `pnpm tsc --noEmit`, `pnpm lint`, `ui/thin.test.ts`, the unit
  tests of what you touched, and one **screenshot** of the phase's main state against its mockup in Sand and Dark
  (Playwright, `chromium.launch({channel:"chrome"})`; scratchpad only, not committed). Full `pnpm test` + the named e2e
  specs once at the end of each goal (§4). No stress e2e (that is before a release only).
- Delete code that becomes dead (old BuyLists parts, late-order parts, old texts) — don't leave it commented or unused.
- Anything the mockups don't show or that conflicts with the code: pick the smallest reasonable behaviour, note it in the
  progress file (one line), keep going. Ask only for a change to `.xbird` / production data.

---

## 2. Phases

Each phase ends **green** (`tsc`, `lint`, `ui/thin.test.ts`, touched unit tests — outside `src/ui/mobile/**`) and committed
before the next starts. **Order: 1, 2, 3, 4, 5, 6, 7, 8b, 8, 9** — 1 removes what the mockups assume gone; 2 builds the
parts 3–7 use; 8b adds notes once the rows are final; 8 (texts, SPEC) then describes everything including notes.

### Phase 1 — Remove order dates and the late-orders notice (BACKLOG item 5, decided 2026-12-15, `mobile-parity-plan.md`)
**Design:** none (a removal) — the mockups assume it gone: [F-O](../mockups/stash-tables-2.html#f-o).
Before the tables — their mockups assume it. No "orders are late — arrived?" banner, no "since ‹date›" on ordered rows, no
"Received all"; *Received* stays per row.
- **Remove (web):** `stash/LateOrders*.tsx`, `useLateOrders.ts` and their use in `ThreadsAppView` / `FabricsAppView`;
  `since` in `useShopControls.ts`; `lateOrders` / `LATE_ORDER_DAYS` and the writing of `orderedAt` (`core/stash/stash.ts`,
  `core/changes/stash.ts`, `editor/orders.ts`, `editor/stashFile.ts`); the *Received all* buttons (`BuyListsView` /
  `useBuyList`, `useShopActions`).
- **Stored data:** `orderedAt` is no longer read or written (the cleaner may drop it; stash records aren't on production,
  no migration). Also drops B69's "two devices ordering the same colour" noise at its source.
- **Mobile** uses these helpers and will break — expected (§0); don't fix it, don't grep for it; note it in the progress file.
- **Texts:** `late`, `lateSince`, `later`, `since`, `receivedAll*` out of en + uk.
- **Tests:** update `stash.test`, `changes/stash.test`, `buying.test`, `stashFile.test`; e2e that click *Received all* or look
  for the banner (`layout`, `offline`, `sync`); SPEC where it describes late orders / dates.
- Done when: `pnpm tsc --noEmit`, `lint`, the touched unit tests and the e2e specs you edited are green (outside mobile);
  grep (excluding `src/ui/mobile`) finds no `lateOrders|LATE_ORDER|receivedAll` and no `orderedAt` writes.

### Phase 2 — Shared parts and tokens (kit first)
**Design:** dots [F-G](../mockups/stash-tables-2.html#f-g) · meter [M](../mockups/stash-tables-2.html#m) · row actions [A](../mockups/stash-tables-2.html#a) · From chip and swap [SEC-C](../mockups/project-tables-2.html#sec-c) · strip [RS-1](../mockups/project-tables-2.html#rs-1) · state cell [MF](../mockups/project-tables-2.html#mf).
Build once, used everywhere after. Put plain parts in `src/ui/kit/` (+ CSS module, exported from `kit/index.ts`), app-aware ones in `src/ui/common/`.
**Thin:** every part is props-in/markup-out; the rules (dot kind, meter parts, readiness counts, state lines) are pure functions in `core/` (e.g. `core/stash/coverage.ts`, `core/projects/readiness.ts`) with unit tests — parts and hooks only call them.
1. **Tokens** in `src/app/globals.css`: `--meter`, `--meter-soft` (per theme through the accent; check Dark/Black contrast).
2. **`StatusDot`** (kit): kinds `ok | way | miss | free` with the glyphs above; used by tiles, rows, strip, tags. Replace the
   existing dot/tag usages in `stash/CoverageChip.tsx`, `NeedsDotView.tsx`, `LineStateView.tsx`, the gallery tiles.
3. **`StockMeter`** (kit; check `kit/MatchMeter.tsx` + `meter.module.css` first — extend or replace, don't duplicate): bar with
   solid / hatched / empty parts + two-line label. Pure props (`have`, `need`, `coming`, text lines).
4. **Row actions on `Table`** (kit): a hover/focus-only ⋯ `Menu` at the right edge with the reserved 46 px strip, right-click /
   long-press opens the same menu, no column. Replaces the per-view `<td className={s.rowMenu}>` + `iconButtonClass({kind:"more"})`
   pattern in `ColourTableView`, `FabricLineView`, `BuyListsView`, `ShopControlsView`, `StashManagerView`, `ThreadList`.
   Must keep keyboard access (button reachable on focus, `aria-label` = `moreFor`).
5. **`SourceChip`** (kit `Chip`/`Menu` variant): "Kit ▾ / Stash ▾ / To buy ▾" with the menu from §0.4 (variants: stash-tinted, dashed to-buy).
6. **`ReadinessStrip`** (common): headline + meter bar + All/To buy chips (`ButtonGroup mode="radio"`); compact variant without the bar.
7. **`StateCell`** (common): status lines (dots + text, grey sub-line) on the left, actions on the right; wraps instead of overflowing.
- Unit/story-level checks: render every variant in a throwaway test page or unit test, all 6 themes; delete the throwaway after.
- Done: parts exported, documented in a 1-line comment each, `ui/thin.test.ts` and lint green.
 
### Phase 3 — Stash views (Floss, Beads, Fabric): Gallery + Stash
**Design:** Floss [F-G](../mockups/stash-tables-2.html#f-g) · [F-S](../mockups/stash-tables-2.html#f-s) · Beads [B-G](../mockups/stash-tables-2.html#b-g) · [B-S](../mockups/stash-tables-2.html#b-s) · Fabric [T-G](../mockups/stash-tables-2.html#t-g) · [T-S](../mockups/stash-tables-2.html#t-s) · control [C](../mockups/stash-tables-2.html#c) · meter [M](../mockups/stash-tables-2.html#m) · actions [A](../mockups/stash-tables-2.html#a).
Files: `ui/threads/ThreadsAppView.tsx`, `ThreadList.tsx`, `ThreadListView.tsx`, `ColourPanelView.tsx`, `inventoryView.ts`,
`ui/fabrics/FabricsAppView.tsx`, `useFabricList.ts`, `FabricPanelView.tsx`, `ui/stash/{StashControls,StashControlsView,StashSection,StashSectionView,useStashSection,useStashSteps,useAmountField,AmountFieldView,CoverageChip,stashFilters,useCoverage}.ts*`, `stash.module.css`, `stashControls.module.css`.
- **Gallery** (G): tile dot = `StatusDot` per state: ✓ covers projects, → covered once orders arrive, ! still missing, • in stash but no project needs it, none otherwise (G1–G10).
- **Stash view** (S1–S10): columns **Colour · Stock vs. projects (StockMeter) · In my stash (control)**.
  Line 1 of the meter = "Needs 12 m · 2 skeins" (project-table wording), line 2 = what is left to do ("+16 m on its way · missing 14 m ≈ 2 skeins" / "covered · 3 m spare"). No bar when nothing is needed ("No project needs it") or nothing at all ("—").
- **Control** (C1–C16): round − / + with the amount between; hover opens the units; skeins big + loose metres small; beads packs + scrap (30); big beads by piece; by weight (Preciosa) grams; read-only (no Pro) = amount only; empty dims −; "just changed" badge + number roll + row tint + toast with Undo (existing mechanism). **Fabric**: piece chips (🔒 set aside for a project, tooltip names it; dashed muted = too small; ✕ on free ones; "+N" overflow; "+ piece ▾" popover with usual cuts and "Other size…").
- Row actions (A1–A7) via the Phase-2 `Table` row actions: Add to shopping list · Remove from my stash (dimmed when nothing) in Stash; Remove from the list for by-hand rows.
- **No default filters** in the Stash view (remove the `view === "shopping" ? "buy"` default for it; keep the filter chips themselves unchanged).
- Product-neutral: keep the existing per-colour panel (`ColourPanelView`), notes/projects-using lists as they are unless they show the old dots/tags — only restyle those.
- **Thin:** the dot kind, meter numbers/lines and shop-unit wording come from `core/` + `useStashSection`/`useCoverage`; `*View.tsx` only lays out.
- Done: G/S states of the mockup reproduced for all three kinds (compare side by side, default + Dark); `stash.spec`, `layout.spec` for the stash pages pass.

### Phase 4 — Ordering view (Shopping)
**Design:** Floss [F-O](../mockups/stash-tables-2.html#f-o) · Beads [B-O](../mockups/stash-tables-2.html#b-o) · Fabric [T-O](../mockups/stash-tables-2.html#t-o) · flows O1–O3 / R1–R3 [X](../mockups/stash-tables-2.html#x) · row menus [A](../mockups/stash-tables-2.html#a).
Files: `ui/stash/{ShopControls,ShopControlsView,useShopControls,useShopActions,useOrders,shopMath}.ts*`, `ui/threads/ThreadsAppView.tsx`, `ui/fabrics/FabricsAppView.tsx`, `stash/StashManagerView.tsx`.
- Two sections with count + hint: **To order** ("Short, or put on the list by hand") and **On its way** ("Orders on their way — Received when they arrive"); rows only for states O4, O5, O8, O9(a: to order, b: on its way), O10 and O6, O7 (on its way). Not listed: states 1–3.
- Row = Colour · status (dot + line 1 + grey line 2: "needs …", "after the N on its way", "for «Fox» +1", "order 2 skeins → 3 m spare") · actions (stepper in skeins/packs + **Ordered**; or **Received**). Fabric: size picker ▾ + Ordered.
- Footer: "N to order · M skeins" / "N on their way" + **Copy list** ("310 ×2, 321 ×1").
- ⋯: On its way → Change the amount… · Cancel the order; by hand → Remove from the list; needed-by-a-project rows have **no** ⋯.
- Frames O1–O3 / R1–R3 (busy → ✓ Ordered → row moves; Received → row leaves → amount lands in the stash) via `useChange` + the kit's `useLeavingList` / `smoothly`; toast with Undo.
- No prices, dates, late banner, Received all.
- **Thin:** which rows are in To order / On its way, their lines and the footer totals come from one `core/` function + `useShopControls`; Ordered/Received go through `useShopActions` (shared with Phase 5).
- Done: O states reproduced for Floss, Beads, Fabric; ordering e2e green; CLS 0 when a row moves between sections (the section counts and footer never jump the page).

### Phase 5 — Project page: Materials
**Design:** strip [RS-1](../mockups/project-tables-2.html#rs-1) · page by phase [P1](../mockups/project-tables-2.html#p1) · [P2](../mockups/project-tables-2.html#p2) · [P3](../mockups/project-tables-2.html#p3) · [P4](../mockups/project-tables-2.html#p4) · row anatomy [SEC-C](../mockups/project-tables-2.html#sec-c) · states [MF](../mockups/project-tables-2.html#mf) · [MB](../mockups/project-tables-2.html#mb) · [MT](../mockups/project-tables-2.html#mt) · empty [Y-0](../mockups/project-tables-2.html#y-0).
Files: `ui/projects/{MaterialsSection,MaterialsView,useMaterials,ColourTableSection,ColourTableView,useColourTable,ColourRows,LineStateView,NeedsDotView,AllSetView,FabricLine*,useFabricLine,BuyLists*,BuyListSection,BuyToolsView,useBuyList,useBuyTools,buyList.ts,Extras*,ProjectPage,useProjectPage}.ts*`, `projects.module.css`, `core/projects/plan.ts` (read-only helpers only).
1. **ReadinessStrip** at the top of Materials; counts from `ProjectPlan` (floss + beads lines + fabric): ready = covered by kit/stash (booked, not short); on its way = `coming`; short = `short > 0`. All/To buy chip state is local UI state.
2. **One table per kind** (Floss, Beads): `ColourTableView` becomes Colour · Needs · From · State with `SourceChip`, `StateCell` (states MF/MB-1…11), Phase-2 row actions (⋯: Replace with another colour… · Cancel the order (only with an order) · Remove from the project). Needs shows the unit + shop unit (beads: "220 beads / 1 pack").
   - States: kit; stash enough; stash enough + shared ("also needed by «Fox» (№3)"); stash not enough (Bought · Ordered); stash none; 1 order / many orders (stepper + Received, "3 orders"); kit + extra wanted; swap (stand-in row, "instead of 310 · Undo"); set aside + on its way; taken by an earlier project ("there is some, for «Owl» (№2)").
   - Bought / Ordered / Received here use the **same** actions as Phase 4 (one implementation: reuse `useShopActions`/`useOrders`; do not fork).
3. **To buy mode**: chip filters to short + on its way; column 2 → "To buy" (missing amounts); "Together ≈ N skeins/packs" footer row; ready rows hidden.
4. **Phase view**: by the project's status (`Status`: `wish, kitting, gathered, planned, active, paused, done`) — **Planning** = `kitting`, `gathered`, `planned`; **Stitching** = `active`, `paused`; `wish` shows the Planning view but books nothing ("would"); `done` shows no strip (leftovers only in the finish dialog). Check against [P1](../mockups/project-tables-2.html#p1)–[P4](../mockups/project-tables-2.html#p4) and note any deviation. Planning: problem rows first (short → on its way), the ready rows folded into one "▸ N ready colours" row (expand on click; expanded state is local); Stitching: compact strip (no bar), only still-open rows + the folded row; Finishing: the leftovers (Phase 6). Folded/expanded must not shift the page on load (reserve; render once data is there).
5. **Fabric card** replaces `FabricLineView`'s table: swatch, name, Needs, `SourceChip`, `StateCell`; states MT-1…10; Phase-2 row actions (⋯); the Base dialog/Source logic stays.
6. **Delete the old To buy section** on the project page (`BuyListSection`, project-scoped parts of `BuyListsView`) after confirming with grep where `BuyLists*`/`BuyTools*` are used: the cross-project shopping list lives in the Ordering view (Phase 4); anything still used outside the project page (e.g. the Projects page tools) stays but is restyled with the same parts. "Added by hand to the shopping list" is a global-list item, not a project state.
7. Empty `Y-0` ("All there — nothing to buy" with `EmptyState`'s bird) when nothing is to buy.
8. **Thin:** readiness counts, reservation lines (`held.by`, `place`), the row's state, From-menu options and "Together ≈ N" come from `core/projects/*` + `useMaterials`/`useColourTable`/`useFabricLine`; the views get ready rows.
- Done: P1–P3 and MF/MB/MT states reproduced; no row/state from the old To buy tables lost except by design (§0); `projects.spec`, `layout.spec` project page pass; CLS 0 switching All ↔ To buy and expanding the folded row.

### Phase 6 — Finish dialog: leftovers
**Design:** [SEC-L](../mockups/project-tables-2.html#sec-l) · [LS](../mockups/project-tables-2.html#ls) · [L-0](../mockups/project-tables-2.html#l-0).
Files: `ui/projects/FinishDialog.tsx` (+ its `projects.module.css` rules), `core/projects/*` helpers if the kit-first rule needs one.
- One `ColourTable`: **Colour · Had · Used · Will be left → stash**, one row per colour; LS-1…10 (stash only, kit only, kit + stash, stand-in, beads).
- Used and left **linked** steppers (Stepper kit part); kit's floss used first, then stash; left → stash as one amount per colour; 0 adds nothing; stand-in row shows the stand-in's code.
- Remove the fabric-leftover feature from the dialog, its code and texts, outright (§0): the chosen piece is used up on finish; the remainder is added to the stash by hand. No stop-and-report.
- **Thin:** the kit-first split and the linked used/left maths are pure `core/projects/` functions (unit-tested); `FinishDialog` keeps only its draft and layout.
- Empty state L-0: "Nothing was used from the stash or the kit" (no list).
- Done: the finish flow still saves the same stash amounts as before for the same inputs (add a unit test for the kit-first split and the linked math in `core/` or the hook), `projects.spec` finish flow green.

### Phase 7 — Replace dialog
**Design:** [D1](../mockups/project-tables-2.html#d1) · [D2](../mockups/project-tables-2.html#d2) · [D3](../mockups/project-tables-2.html#d3) · [D4](../mockups/project-tables-2.html#d4) · [D5](../mockups/project-tables-2.html#d5).
Files: `ui/projects/SubDialog.tsx` (`SubDialog`, `ColourPickDialog`), `usePatternPicker.ts`/`PatternPick.tsx` only if shared.
- D1–D5 as approved: header card for the replaced colour (swatch, needs, in my stash, short); segmented Floss | Beads (+ search); "Closest to DMC 310 · stash first" list (swatch, code/name, closeness, "✓ 4 m free" / "to buy"); the two filters; the full list sorted by nearest colour; footer line "Stitch with DMC 3799 — 4 m in stash, still short 8 m" + Cancel + one primary **Use DMC 3799** (disabled "Pick a colour" before a pick); empty "Nothing matches. Clear the filters"; floss ↔ beads note.
- **Thin:** the closest-first ordering, stash-first, filters and the footer sentence's numbers come from `core/` + a hook (`usePatternPicker` or a new one); `SubDialog` is layout.
- Other uses of `ColourPickDialog` (own-colour/take dialogs) keep working: add props for the new header/filters, don't fork.
- Done: D1–D5 reproduced; swap writes the same `sub` data as before; Undo toast.

### Phase 8 — Texts, SPEC, docs (runs after 8b)
**Design:** UK wording seed — switch the language in `stash-tables-2.html` (top bar) and read the strings there; project-page UK is yours to write.
- `messages/en.json` + `messages/uk.json` complete and consistent (plurals for skein/pack/piece in uk: 3 forms, as the mockup's `plu`); remove unused keys.
- `docs/SPEC.md`: describe the new tables as new §15.x (stash tables, ordering, project materials, leftovers, replace dialog; the removed late-orders/dates; "no fabric leftovers"). `docs/BACKLOG.md`: tick items **4 (the notes part; "Assess the models" only if it was done), 5 and 6** → move to `DONE.md` (dated); item 7 (Help page and guides) is still to do. `docs/ARCHITECTURE.md`: new kit/common parts.
- Add the new pages/list heads to `tests/e2e/layout.spec.ts` where missing.

### Phase 8b — Notes under the entities (BACKLOG item 4; after the tables, so they sit in the final rows)
**Design:** none approved — the mockups don't show notes. Smallest UI that fits the rules below; list it in the progress file so it can be reviewed.
Add a free-text **note** to the entities — at least a stash entry per colour/piece (floss, bead,
fabric); a project line only if it fits without extra UI. Look first at the existing `StashNoteView` (`ui/stash/StashSectionView.tsx`) and
the colour panels (`ColourPanelView`, `FabricPanelView`) — extend what is there rather than adding a second notes UI.
- **Data**: one **optional** field `note?: string` per entity, limited in `core/text/limits.ts`; no `SCHEMA` change, no
  migration; older copies and `.xbird` files stay valid; goes through the change registry/sync like the other stash fields
  (`core/changes/stash.ts`, `registry`), with merge behaviour covered by a test. (stash records aren't on production, §0 — but keep it optional anyway.)
- **UI**: edited in the entity's panel/dialog (kit `TextField`/textarea part, autosave through `useChange` + toast); in the
  tables a set note shows as **one grey truncated line under the colour name, only when it exists** — the row height is fixed,
  so it must fit the existing two-line colour cell or be a tooltip/icon instead; it must never change row height or shift the
  layout. No notes column, no new actions column.
- **Thin:** set/clear/merge live in `core/` + a change in the registry; the panel calls one hook.
- Texts en + uk; tests: core (set/clear/merge), one e2e path (add a note, reload, it is there).
- Done: a note survives reload and sync; tables with and without notes have identical row heights (CLS 0).

### Phase 9 — Final verification (once, at the end)
**Design:** compare against the same links as Phases 3–7.
- `pnpm tsc --noEmit`, `pnpm lint`, `pnpm test` all green.
- e2e (only these): `layout.spec.ts`, `stash.spec.ts`, `projects.spec.ts`, plus `offline.spec.ts` / `sync.spec.ts` only if Phase 1 touched what they cover. Fix real failures; update selectors/testIds that changed by design.
- Visual check with Playwright (`chromium.launch({channel:"chrome"})`) against the mockups for: Floss Stash + Ordering, Beads Ordering, Fabric Stash, a project page in Planning / To buy / Stitching, the finish dialog, the replace dialog — in **Sand and Dark** (and spot-check Royal). Screenshots go to the scratchpad, temp scripts deleted afterwards.
- Final report (short): changed areas, what was deleted, deviations from the mockups + why (from the progress file), what broke in mobile, open questions.

---

## 3. Acceptance checklist (tick all)
- [ ] No `lateOrders`, `orderedAt` writes, "Received all", order dates anywhere (outside mobile).
- [ ] UI is thin: components are layout only, logic in `core/` + `use*.ts`; `ui/thin.test.ts` green; new pure logic unit-tested.
- [ ] Notes under the entities work, optional field only, no layout shift (8b).
- [ ] One dot language (`StatusDot`) and one meter (`StockMeter`) used in Gallery, Stash, Ordering, project page, dialogs.
- [ ] Row ⋯ is hover/focus-only at the right edge in every table; no actions column; keyboard reachable.
- [ ] Stash view has no default filter; Ordering has To order / On its way only; no prices.
- [ ] Project page: strip, one materials table per kind with From chip + State actions, To buy chip mode with total, phase-aware, fabric card, reservation line, swap row + Undo.
- [ ] Leftovers: one table, linked steppers, kit first; no fabric leftovers (the piece is used up).
- [ ] Replace dialog D1–D5 as approved.
- [ ] en + uk texts complete; 6 themes look right; CLS 0; tsc/lint/test + the named e2e green; no change to `.xbird` or production tables. Each goal committed per phase; progress file complete.

---

## 4. The `/goal` prompts (four goals, one after another; paste as is)

Common to all four (already in the text of each): read `CLAUDE.md`, §0–§1 of this plan and `docs/archive/REDESIGN-TABLES-PROGRESS.md`
first; mockups are design only; UI is thin; commit each green phase locally, no push; never touch `src/ui/mobile` or `index.html`.

**Goal 1 — removal and shared parts (Phases 1, 2)**
```
/goal Implement docs/archive/REDESIGN-TABLES-PLAN.md Phases 1 and 2. First read CLAUDE.md, the plan's §0–§1 and create
docs/archive/REDESIGN-TABLES-PROGRESS.md. Design source: docs/mockups/stash-tables-2.html and project-tables-2.html (design only — rebuild
with the kit, never copy their HTML/CSS). Thin UI: components are layout only; logic in core/ and use*.ts hooks. Mobile may break;
ignore it. After each phase: tsc + lint + ui/thin.test.ts + touched unit tests green, one screenshot vs the mockup, commit locally
(no push), update the progress file. At the end run full `pnpm test` and the e2e specs named in the plan for these phases.
Finish with a short report.
```
**Goal 2 — stash and ordering (Phases 3, 4)**
```
/goal Implement docs/archive/REDESIGN-TABLES-PLAN.md Phases 3 and 4 (Phases 1–2 are done; check the progress file). Same rules as Goal 1:
mockups are design only, thin UI (core/ + hooks, layout-only components), kit parts only, layout never shifts, busy→toast via
useChange, kit motion only, en+uk texts, mobile may break (ignore), commit each green phase locally, no push, update the progress
file. End: full `pnpm test` + e2e layout, stash. Short report.
```
**Goal 3 — project page, leftovers, replace dialog (Phases 5, 6, 7)**
```
/goal Implement docs/archive/REDESIGN-TABLES-PLAN.md Phases 5, 6 and 7 (earlier phases are done; check the progress file). Same rules as
Goal 2. Fabric leftovers are removed outright (the chosen piece is used up). End: full `pnpm test` + e2e layout, projects, stash.
Short report.
```
**Goal 4 — notes, texts/docs, final check (Phases 8b, 8, 9)**
```
/goal Implement docs/archive/REDESIGN-TABLES-PLAN.md Phases 8b, then 8, then 9 (earlier phases are done; check the progress file). Same rules
as Goal 2. Notes: optional `note` field only; no change to .xbird or production tables (stop and write the question otherwise).
Phase 9: full tsc, lint, test, the named e2e, the visual comparison in Sand and Dark. Final short report: changed areas, deleted
code, deviations from the mockups, what broke in mobile, open questions.
```
