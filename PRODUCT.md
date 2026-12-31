# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two roles, equal; each is judged by its own work (confirmed 25 Dec 2026). One account may have both and switch.

- **The designer** (дизайнерка): turns a paper chart into a digital one, or draws their own. Long, precise sessions at a
  laptop, with the mouse, shortcuts and a photo or PDF of the chart beside the grid.
- **The stitcher** (вишивальниця): has projects in progress and a stash. Checks what is missing, buys and receives
  materials, logs today's crosses. Laptop, phone and tablet: at home, in the hand while stitching, in a shop.

Floss, Beads and Fabrics serve both. No role given means designer. Admins also have Usage and Access.

## Product Purpose

пташечка takes a cross-stitch or bead design from paper or an idea to a finished piece: chart, key, materials, stash,
shopping, progress. Live at https://www.x-stitch-bird.app.

Current goal: the existing app gets the approved redesign without losing what people rely on. No number or date for
success is decided.

## Positioning

All four are the core (confirmed 25 Dec 2026):

- **Paper chart to digital.** Autofill reads the symbols off a photo of the chart, block by block, learning from cells stitched
  by hand. The person accepts or declines what it found.
- **Chart to finished piece.** The design, the project, its materials, the stash, what to buy and the progress are linked.
- **Ukrainian first.** Ukrainian is the default language, in stitchers' own words; English is complete too.
- **Free and open, local first.** AGPL-3.0-or-later. Changes are kept on the device first and synced behind. Files open in
  other apps (.oxs, PDF for Pattern Keeper).

## Operating Context

- **Beside the app**: paper charts, photos and PDFs of them, kits, floss skeins, beads, fabric pieces, reader apps
  (Pattern Keeper, Хрестики, Ruta Stitch).
- **Files in**: .xbird, .oxs, .xsd (import only), PDF charts, pictures. **Out**: .xbird, .oxs, PDF to print, PDF for Pattern
  Keeper, PNG, CSV.
- **Signed out**: the editor with one design, kept in this browser. Projects, the stash and the design list need a free account.
- **Phone and tablet**: stitching only. The editor, My designs, Special stitches and App check say "Open this on a laptop".
  These screens are not released: today a phone sees "mobile is coming", a tablet gets the laptop pages.
- Works offline once installed; two devices or windows may change the same thing.

## Capabilities and Constraints

- **No feature is lost silently.** Anything the app has today that is missing on the canvas and not dropped in
  `docs/redesign-decisions.md` goes on a list and is dropped only after the owner says so. Small drops are fine, drastic
  regressions are not.
- **The redesign adds no features**: looks, layout and wording only.
- **Old files and stored data always open.** `.xbird` and stored records only gain optional fields; anything else stops for a
  warning first.
- The editor is redesigned last. Order: shared parts, web, phone.
- Plans: **Free** does everything (20 designs, 150 MB); **Pro** gives room (500 designs, 2 GB). There are no payments yet.
- Floss and bead colours are the content: the interface must not tint or compete with them. The chart's symbols and the PDFs
  keep their own fonts.
- Existing stack: Next.js, React, next-intl, zustand; Neon behind it. Layers: `CLAUDE.md`,
  `docs/ARCHITECTURE.md`; UI rules: `docs/UI.md`.
- **Words**: a design (дизайн; never схема, never "pattern") is the chart; a project (проєкт) is stitching it; the key; the stash (запаси); in focus
  (у фокусі); to buy, ordered, received. "Обліковий запис", never "акаунт". Through one / two threads: "через одну" / "через дві".

**Undecided**: the landing's look in dark themes; items marked OPEN in `docs/redesign-decisions.md`.

## Brand Commitments

- The name is **пташечка**, lower case, in Ukrainian in both languages. The bird is a white stork (лелека), white and black with a red beak and legs, in every theme.
- Voice: short, plain, neutral; hints don't address the reader. Same words for the same thing everywhere.
- A theme is two choices, named after DMC colours: light or dark (B5200, 310) and a colour (937 green, 797 blue, 550 violet, 3350 rose, 900 orange). 937 light is the default.
- Sample makers in examples: VDV, Чарівна Мить, Dimensions. Never Russian brands.
- **Binding references for the redesign**, newest decision wins:
  1. `docs/redesign-decisions.md`: what was decided
  2. `docs/redesign-style.md`: the rules, and which part to use
  3. The canvas [Пташечка — redesign, impeccable](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe): every screen

## Evidence on Hand

- `docs/SPEC.md`: what the app does. `docs/redesign-inventory.md`: 146 surfaces with states and test ids, checked by
  `scripts/redesign-coverage.mjs`.
- Real content: the demo pattern (`src/core/pattern/demo.ts`), floss and bead catalogues (`src/core/catalog/data/`), help pictures
  (`public/help/`), icons (`public/icons/`). Pictures of today's screens: `docs/redesign-pictures/` (not in git).
- Credits owed: `NOTICE.md`.
- **None on record, never invent**: testimonials, user numbers, press, ratings, prices of Pro.

## Product Principles

1. **Each role at its best.** A designer's need never makes the stitcher's screen heavier, nor the other way round.
2. **The person decides, the app prepares.** Autofill proposes, the app suggests; what can be undone offers it.
3. **One thing, one way, one place.** The same thing looks, reads and works the same everywhere, and is said once.
4. **Nothing is lost.** Not work, not files, not a feature without a decision.
5. **At home in Ukrainian.** Judged in Ukrainian first, then in English.

## Accessibility & Inclusion

- Text at least 4.5:1 in every theme. Touch targets at least 48 px.
- Reduced motion is respected; colour is never the only sign of a state.
- Every button without words has a name and a hint, shown on hover and on keyboard focus.
- Long Ukrainian texts fit, down to 360 px wide.
