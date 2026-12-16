# Totals rework: a proper floss, bead and fabric calculator — design (built 2026-11-30: SPEC §15.67)

> Written 2026-11-30 for BACKLOG "10) rework the totals". Replaces the SPEC stubs §15.19 (fabric type), §15.20 (floss
> usage, plastic and wooden bases), §15.21 (finished size) and §15.22 (skeins and bead packs) once built.
> **Effort:** M (about 4–5 days with confetti and the New dialog). **Files:** new optional fields only — no `XBIRD_VERSION` bump.

## What's wrong today
- Floss = "stitch-strand units", 3600 per skein on 14 ct (`core/calculator/classicSkeins.ts`). It's one rule of thumb
  scaled by count: fabric thickness, the back of the work and the ends you throw away aren't in it.
- No ease (запас), no tails, no metres. Every brand's skein is treated the same (Madeira's is 10 m, not 8).
- Beads: a count only — no packs, no spare.
- Fabric: the side panel adds 3″ a side, the PDF adds 5 cm a side. Nobody can change either.
- No idea of the base: a wooden blank 3 mm thick takes **about twice** the floss of Aida at the same count.

## 1. The base — part of "This pattern uses"
The fabric moves out of the New dialog's left column into **This pattern uses** (`PatternUsesForm`, the same form
in the New dialog and the side panel). So a preset keeps the fabric too ("wooden ornaments": wood, 14 ct, DMC, no
beads). Real fabrics later (BACKLOG 14) replace this one row.

| Base | Counts offered | Thickness (default, mm) | Margins (default) |
|---|---|---|---|
| **Fabric** (Aida, evenweave, linen) | today's list | 0.6 | 5 cm a side |
| **Plastic canvas** | 7, 10, 14 first, then the fabric list | 1.2 | 0 |
| **Wood** | 14, 16 first, then the fabric list | 3 | 0 |

- Wooden blanks are sold by count (14 and 16 are the real ones). Other counts stay pickable — harmless if unreal.
- 7 and 10 are new count values (plastic canvas): `FABRIC_COUNTS` grows, `importedCount` keeps them.
- The row: **base** (three-way switch) · **count** · **colour** swatch. The colour comes along because a real fabric
  will bring its own.
- **Thickness** (mm) is not in the row: it starts at the base's default and is changed in Fabric & size.
- Plastic and wood: no "cut fabric" — the panel says **Blank at least W × H holes** (stitches + 1) instead.

## 2. Floss: how one stitch is measured
Each stitch is worked on its own (a cross finished before the next — the most floss-hungry way, so a safe estimate).
For one strand:

> **length = front + back + holes × thickness**

with `a` = one cell in mm (25.4 / count; over 2 already folds into the count) and `t` = the base's thickness.

| Stitch | Front | Back | Holes |
|---|---|---|---|
| Full cross | 2·√2·a | 2a | 4 |
| Half cross | √2·a | a | 2 |
| Three-quarter | 1.5·√2·a | 1.5a | 3 |
| Quarter, petite | ½·√2·a | ½a | 2 |
| Backstitch (per line) | its length | its length | 2 |
| Special stitch | its lines | their length | 2 per line |
| French knot | 3 mm a wrap | a | 2 |
| Floss + bead | as its stitch + 2 mm through the bead | — | — |
| Bead on a grid point | a half cross + 2 mm | — | — |

Then, per thread (blend parts go to each of their threads, as now):
1. × strands of the key entry.
2. **Tails** — the start and end of every length you cut never become stitches: ÷ (1 − tails %). Default **15 %**.
3. **Ease** — your own spare: × (1 + ease %). Default **10 %** (the "10 %" in the backlog item).
4. **Metres** = the six-strand floss as it comes off the skein: strand length ÷ 6.
5. **Skeins** = ⌈metres ÷ the brand's skein length⌉: DMC 8 m, Anchor 8 m, Madeira 10 m, Dimensions 8 m,
   Avrora 8 m (it usually comes in kits, not by the skein), own colours 8 m.

**Sanity check** (2 strands, a full cross, defaults):

| Base | mm of floss a cross | Crosses a skein — new | today |
|---|---|---|---|
| Aida 14 | 29 | ≈1,660 | 1,800 |
| Aida 18 | 23 | ≈2,100 | 2,314 |
| Plastic canvas 10, 1.2 mm | 44 | ≈1,090 | 1,286 |
| Wood 14, 3 mm thick | 54 | ≈890 | 1,800 |
| Wood 16, 3 mm thick | 51 | ≈940 | 2,057 |
| Wood 14, 4 mm thick | 64 | ≈750 | 1,800 |

Aida 14 lands in the usual "1,600–2,000 crosses a skein" — the model holds; wood is where today's numbers are badly off.

## 3. Beads
- Same **ease %**: beads to buy = ⌈beads × (1 + ease)⌉.
- **Packs** = ⌈beads to buy ÷ beads a pack⌉ — Mill Hill has its pack sizes in the catalogue (500, 450, 250…).
- Preciosa is sold by weight: beads only, with "sold by weight" (grams need beads-per-gram data — later).
- Beads alone (no floss) are sewn with beading thread: not counted; one note says so.

## 4. Fabric: design + margins = what to cut
In Fabric & size (and the PDF's Materials page):
- **Design** W × H cm (in)
- **Margins** [5] cm a side — one number field (plastic / wood: 0 and hidden behind the blank size)
- **Cut** W × H cm (in) = design + 2 × margins

One margin for the panel, the PDF and the CSV — today's 3″ vs 5 cm disagreement goes away.

## 5. The Totals panel
```
Totals & shopping list
  4,210 full · 180 half · 36 backstitch lines · 120 beads        (as now)

  Ease [10] %   ▸ More: tails [15] %

  Floss                 Stitches     Metres    Skeins
  ■ DMC 310                1,904       11.2       2
  ■ DMC 3865                 860        5.1       1
  ■ Anchor 403               212        1.3       1
  ─────────────────────────────────────────────────
  3 threads                2,976       17.6       4

  Beads                    Beads      Packs
  ■ MH 00557 Old Gold        132         1
```
- **Stitches** (not just crosses) = every stitch that uses the thread (crosses, halves, partials, lines, knots, specials); a hover shows
  the split. Blend parts count toward each thread.
- Metres and skeins already include tails and ease; the note under the table says so in one line.
- The PDF Materials page and the CSV get the same columns.

## 6. Where the settings live
On the **pattern**, like everything else (they travel with the `.xbird` and the account copy):

```ts
// core/pattern/types.ts — all optional; absent = the defaults above
base?: "fabric" | "plastic" | "wood";
thickness?: number;   // mm
margin?: number;      // cm a side
ease?: number;        // %
tails?: number;       // %
```
- `PatternUses` (core/presets) gains `fabric: { base, count, colour }`. Presets saved before it read as Fabric,
  14 ct, white — `cleanUses` fills it in; nothing stored breaks. "Like this pattern" copies it.
- Side panel: the same row in **This pattern uses**. **Fabric & size** keeps the count picker too (people look for it
  there) — both run `pattern.setFabric` — and gets thickness, margins and the sizes.
- OXS has no base: export writes only the count (as now); import gives Fabric.

## 6a. The New dialog must not grow
Today at 1280 × 720 it is already too tall — the right column scrolls. Fabric moving right must be paid for:

```
New pattern                                                                   ?
NAME                              │ MATERIALS
[Untitled pattern            ]    │ Fabric  [Fabric|Plastic canvas|Wood]  [14 ct Aida ▾] [■]
SIZE                              │ Floss   [One brand|Several brands|Numbered organizer]
W [80] × H [80] stitches          │         (DMC) (Anchor) (Madeira) (Dimensions) …
≈ 14.5 × 14.5 cm on 14 ct         │ Beads   [No beads|One brand|Several|Numbered]
                                  │         No Bead or Floss + bead in the key.
PRESETS                           │
(•) Simple       Cross & back, DMC│ STITCHES · cross stitch always
( ) Everything   Every stitch…    │ ┌──────────────────────┐ ┌──────────────────────┐
( ) Like this pattern             │ │ Backstitch         ◉ │ │ French knots       ○ │
+ Save as preset…                 │ │ lines between holes  │ │ Knot tab in the key  │
                                  │ ├──────────────────────┤ ├──────────────────────┤
Not sure? Start small — …         │ │ Partial stitches   ○ │ │ Special stitches   ○ │
                                  │ │ ¾, ¼ and petite      │ │ Smyrna, Rhodes, own  │
                       [Cancel] [Create]
```
- **Labels beside, not above:** Fabric / Floss / Beads sit left of their switches — saves a line each.
- **Stitches in a 2 × 2 grid** with one short line each; "Cross stitch — always" becomes the heading's note. Today's
  five rows (~300 px) become two (~110 px).
- Net: about 140 px shorter than today, with Fabric added. Target: the whole dialog fits **1280 × 720 with no
  scroll**, whatever the preset (Everything, with the most brand chips, is the tallest).
- Left column: name, size, the finished size (now "on 14 ct", read from the right), presets. Nothing else moves.
- The side panel's compact form gets the same Fabric row; its stitches stay a list (the panel is narrow).
- Checked by a Playwright test: dialog height ≤ viewport at 1280 × 720 for each built-in preset.

## 7. Code
- `core/calculator/length.ts` — the new calculator (`ShoppingCalculator`); the per-stitch table above is data in one
  place, next to `stitches/registry` and `partialKinds` (their `threadFactor` goes away).
- `UsageUnit` gains `specialLines` (holes for special stitches); everything else is already counted.
- `ShoppingLine` grows `stitches`, `metres`, `packs`; `quantity`/`unit` stay for the CSV.
- `core/catalog`: `skeinMetres` per thread brand.
- `classicSkeins.ts` deleted; `legacyParity.test.ts` keeps the old-app numbers only where SPEC §7.2 still applies.
- Tests: the sanity table above as a unit test (Aida 14 → 1,600–1,800 crosses a skein), wood > 2× Aida, blends,
  ease/tails maths, packs rounding, margins.

## 8. Confetti (part of this work)
Each lone stitch needs its own start and end. On a chart full of scattered stitches, that is where most of the floss goes,
and a flat tails % doesn't see it.
- **Islands:** stitches of one key entry that sit within **2 cells** of each other form one island. That's how far you
  carry a thread on the back. The lone-stitch check (`core/checks`, `reach`) already walks the chart this way.
- **Every island pays at least one start and end:** floss for an island = the larger of
  *its stitches ÷ (1 − tails %)* and *its stitches + 8 cm × strands*.
  So big areas still pay the tails %, and a lone cross pays 8 cm, not the 0.4 cm that 15 % of it would give.
- Counted for crosses, halves, partials and knots (all on cells or points). Backstitch and special stitches keep the
  plain tails %.
- The 2 cells and the 8 cm are fixed in code (no setting); the note under the table mentions them in one line.
- Done on the settled revision like the rest of the usage (never on every stroke); one pass over the chart.
- Test: 100 crosses of one colour in a block vs. the same 100 scattered: the scattered ones need clearly more.

## 9. It must not slow the editor
The new sums cost more than today's (a length per stitch, plus the confetti pass over the whole chart). Rules:
- **Off the main thread.** A `shopping` job in `workers/jobs.ts` — one more line, as the chart checks already run
  there. The main thread only sends the pattern, the same way checks do.
- **Only when someone looks.** Worked out when the Totals section is open (or an export asks); closed, nothing runs.
- **Only when editing pauses** — on the settled revision, as today; a newer request drops the older answer.
  The panel keeps the last numbers, dimmed, until the new ones come.
- The key's per-entry counts (`computeUsage`) and the totals line stay as they are — cheap and already settled.
- Confetti pass: one sweep with typed arrays, no per-cell objects. Budget: a 1000 × 1000 chart under 150 ms in the
  worker.
- Proved by `pnpm test:perf`: stroke latency on a large confetti chart with Totals open ≈ with Totals closed.

## Later (not in this work)
- **My stash** (BACKLOG 13): "you have 1 of 2 skeins of DMC 310" right in this table.
- **Fabric to buy**: round the cut up to sold sizes (fat quarter 50 × 70 cm…) once real fabrics exist.

## Decided (2026-11-30)
1. Wooden blanks are sold by count: 14 and 16; other counts allowed.
2. Avrora: 8 m.
3. Settings per pattern, no app-wide default.
4. The table column is **Stitches**.
5. The fabric belongs to This pattern uses, so presets keep it.
