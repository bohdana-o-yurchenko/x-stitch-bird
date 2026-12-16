# Tables redesign — progress

Plan: `REDESIGN-TABLES-PLAN.md`. Order: 1, 2, 3, 4, 5, 6, 7, 8b, 8, 9.

## Phases
- [x] 1 — Remove order dates and the late-orders notice — `4bd2e63` (tsc, lint, thin, touched unit tests)
- [ ] 2 — Shared parts and tokens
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

## Open questions

## Broken in mobile
