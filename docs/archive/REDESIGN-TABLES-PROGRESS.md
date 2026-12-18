# Tables redesign — progress

Plan: `REDESIGN-TABLES-PLAN.md`. Order: 1, 2, 3, 4, 5, 6, 7, 8b, 8, 9.

## Phases
- [x] 1 — Remove order dates and the late-orders notice — `4bd2e63` (tsc, lint, thin, touched unit tests)
- [x] 2 — Shared parts and tokens — `9e8f083` + `d79d7b2` (mockup fixes) (tsc, lint, thin, unit; end of goal 1: `pnpm test`, e2e layout/offline/sync/projects/stash and mobile green)
- [x] 3 — Stash views (Gallery + Stash) — `tables P3` (tsc, lint, thin, unit; screenshots Sand + Dark)
- [x] 4 — Ordering view — `tables P4` (tsc, lint, thin, unit; screenshots Sand + Dark)
- [x] 5 — Project page: materials — `tables P5` (tsc, lint, thin, unit, projects.spec; screenshots Sand + Dark)
- [x] 6 — Finish dialog: leftovers — `tables P6` (tsc, lint, thin, unit, finish e2e added to projects.spec; screenshots Sand + Dark)
- [x] 7 — Replace dialog — `tables P7` (tsc, lint, thin, unit, replace e2e added to projects.spec; screenshots Sand + Dark)
- [x] 8b — Notes under the entities — `tables P8b` (tsc, lint, thin, unit, note e2e in stash.spec; screenshots)
- [x] 8 — Texts, SPEC, docs — `tables P8` (tsc, lint, unit)
- [x] 9 — Final verification — `tables P9`: tsc, lint, `pnpm test` (1925), e2e layout/projects/stash/mobile 137 passed + 10 skipped; app vs mockup side by side in Sand + Dark, Royal on the same screens

## Found while implementing
- P1: `orderedAt` stays named in the cleaner's known fields, so old entries drop it.
- P1: `src/ui/mobile` is bundled into the web app, so it can't miss an export: `useReceive` stays (mobile only), its toast is per colour ("… is in the stash").
- P1: no e2e spec clicked *Received all* or looked for the banner — none edited.

- P2: rules in `core/stash/coverage.ts` (dot, meter parts) and `core/projects/readiness.ts` (colour state, strip counts, card dot). `supplyDot`/`meterParts`, `SourceChip`, `ReadinessStrip`, `StateCell`, `StockMeter` get their first users in P3–P5.
- P2: ⋯ is `RowMenu` + `Table actions`; moved in the Table views (materials, fabric, to-get, To buy). The stash grid rows (`ShopControlsView`, `StashManagerView`, `ThreadList`) have no table row ⋯ yet — done with their rewrite in P3–P4.
- P2: gallery tiles of Floss/Beads/Fabric keep the spool mark until P3 (G states); project cards use `StatusDot` now.
- P2: a project colour's state is dot + text that wraps (the pills overflowed the column with dots); replaced by `StateCell` in P5.
- P2: a finished "all from stash" coverage chip is marked by a ✓ dot, no longer green.
- P2: compared side by side with the mockups (Sand, Dark; parts also in Olive, Royal, Rose, Black). Added `ButtonGroup look="round"` and `MenuItem.danger`.
- P2: From menu amounts (`MenuItem.aside`) and the tinted *Received* (`Button variant="soft"`) match too; the swap row is P5.
- P1: the Ordering view matches F-O only in what was removed; its layout is P4.
- P3: the Stash rows stay the windowed list (`ThreadList`), not a `Table`: a head row, then meter + control per row; `RowMenu` through `data-row`. `StashControls.tsx` and the row's coming chip are gone (Received is in Ordering and the panel).
- P3: rows and lines from `core/stash/views.ts` + `ui/stash/useStockRows.ts`; `editor/orders.takeOut` (Remove from my stash keeps what's on its way).
- P3: fabric needs are matched to free pieces big enough (a chosen piece first), so a fabric can read "covered" while the plan/panel still says a project has no piece chosen.
- P3: narrow list (panel open): the + units keep their place, the − units open over the meter; two piece chips then "+N" (three when wide).
- P3: no default "To buy" filter in any view (Ordering needs every colour).
- P4: Ordering rows are their own list (`OrderingView`, `useOrdering`, `core/stash/views.ts`), with the page's brand, search and stash filters applied.
- P4: only short, listed and on-its-way rows: ordering any other colour is Stash ⋯ → Add to shopping list (replaces quick wins QW2 in this view; `stash.spec` rewritten).
- P4: O1–O3 frames: the button is busy, then "✓ Ordered", then the row moves and the toast shows (`useConfirmFirst`).
- P4: *Change the amount…* opens a small dialog; an order of several units changes the first.
- P4: a by-hand row says what the order leaves over too (O10).
- P4 (end of goal 2): `stitching` counts the role as granted until the account answers, so the list head has its controls from the first paint; `layout.spec` got Floss Stash + Ordering entries. `RowMenu` now has `aria-label`.
- End of goal 2: `pnpm test` green; e2e `layout.spec` + `stash.spec` 75 passed, 8 skipped.
- P3–P4: cut and unit logic lives in `core/stash/shop.ts` (core can't import `ui/`); `shopMath.ts` re-exports it, constants come from `core/stash/stash.ts`.
- Checked against F/B/T Stash and Ordering mockups with seeded data, Sand + Dark; long names and meter lines wrap instead of being cut.
- Checked against the mockup's own Dark theme too. StatusDot: free is "–" (mockup `GL`; was "•"), new `listed` "+" for by-hand rows. Locked chip and "the piece on its way is too small" confirmed with seeded data.
- Every Ordering and Stash write goes through `useChange`, the Ordering row's amount stepper included (it saved quietly before: a failed save said nothing). The side panel's stepper (`useShopControls`) is as it was.
- P5: rules in `core/projects/materials.ts`; rows from `useColourTable` / `useFabricCard`; the old To buy tab (`BuyLists*`, `useBuyList`) is deleted, Copy / CSV stay under the materials in To buy.
- P5: a colour's From menu is Kit · Stash · Replace — no "To buy" (there is no such source for a colour; "stash" already buys what's missing). The fabric card has it (stash, no piece).
- P5: "Remove from the project" only for hand-typed materials (a pattern's colours are counted again).
- P5: the stepper stays on an order made for this project too (with "Set aside for this"); "Add from my stash…" and Unpin stay in ⋯.
- P5: Bought / Ordered / Received of things to get moved into the To get card; the category's kit/stash switch stays in the card head.
- P5: the fabric card has no "two orders" or "on the list by hand" states (a project holds one piece; the list is global).
- P5: the start stitching / mark as kitted offers are buttons in the strip (nothing inserted above).
- P6: `core/projects/leftovers.ts`; beads from a kit are rows too (the old leftovers were floss only). Two needs on one colour are one row (the old code could take it twice).
- P6: the kit `Stepper` got `size="sm"`, `clamp` and `onValue` (the number can still be typed); beads step by 10.
- P6: the dialog's finish goes through `useChange` — toast "“Bird” is finished" with Undo (restores the stash and the status).
- P7: `core/projects/swap.ts` + `useColourPick`; the closest list is 4, those with a free amount first (the makers' charts, close ones, near ones in the stash). Free = the stash less what other projects set aside.
- P7: the new layout is for any dialog with a colour to replace (also the typed projects' swap); adding a colour keeps the brands' tree and series.
- P8b: the data was already there (`note?` on every stash entry, `NOTE` = 200, `stash.note` change, cleaner, CSV file); added the UI and a two-device merge test. No `.xbird` / `SCHEMA` / table change.
- P8b UI to review: a *Note* field in the panel's *My stash* (per entry; fabric: per piece), saved on Enter or leaving, toast with Undo; disabled until there's something in the stash. Designing: the note under the "in my stash" line. Stash rows: one grey line at the foot of the name column; Ordering: after the colour's name. No note on a project line.
- P8: en / uk keys match; uk plurals have one / few / other (other serves "many"); ~40 unused keys removed (the `mobile` namespace left alone). `layout.spec` already had the new heads (P4, P5) — no new pages.
- P9: a started project’s materials sit under progress and diary (SPEC §15.82), now open while something is still to get, so P3’s compact strip and open colours show; closed by hand, they stay closed.
- P9: the finish dialog names a colour beside its code (the mockup: under it) with a small swatch; the replace dialog’s “free” stash mark is an outlined accent tag (the mockup: filled), brands there are a select and a checkbox; a project’s status column is narrower than the mockup’s, so two actions can wrap under the status.

## Open questions

- A note lives with its stash entry: an entry emptied to nothing is removed, and the note with it. Keep such entries instead?

## Broken in mobile
- P3–P4: `useInventoryList.buyByRef` and `useFabricList.shopBy` are kept only for mobile (tsc stays green); drop them with the mobile rebuild.
- Nothing fails (tsc, lint, `mobile.spec` 46/46 after P2). Only change there: *Received* says "‹colour› is in the stash" (the first one's name when a fabric had several orders).
- End (P9): `mobile.spec` 46/46, nothing seen broken; the phone screens don't have the new notes.
