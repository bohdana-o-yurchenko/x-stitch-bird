# Tables redesign — progress

Plan: `REDESIGN-TABLES-PLAN.md`. Order: 1, 2, 3, 4, 5, 6, 7, 8b, 8, 9.

## Phases
- [x] 1 — Remove order dates and the late-orders notice — `4bd2e63` (tsc, lint, thin, touched unit tests)
- [x] 2 — Shared parts and tokens — `9e8f083` + `d79d7b2` (mockup fixes) (tsc, lint, thin, unit; end of goal 1: `pnpm test`, e2e layout/offline/sync/projects/stash and mobile green)
- [ ] 3 — Stash views (Gallery + Stash)
- [ ] 4 — Ordering view
- [ ] 5 — Project page: materials
- [ ] 6 — Finish dialog: leftovers
- [ ] 7 — Replace dialog
- [ ] 8b — Notes under the entities
- [ ] 8 — Texts, SPEC, docs
- [ ] 9 — Final verification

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
- P2: still different — the From menu's hints sit under the label, not at the right; *Received* has no teal tint (decide in P4/P5); the swap row is P5.
- P1: the Ordering view matches F-O only in what was removed; its layout is P4.

## Open questions

- None.

## Broken in mobile
- Nothing fails (tsc, lint, `mobile.spec` 46/46 after P2). Only change there: *Received* says "‹colour› is in the stash" (the first one's name when a fabric had several orders).
