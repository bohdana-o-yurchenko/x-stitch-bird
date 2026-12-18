# Architecture review — second, 2026-11-30 (before the release)

> The same four checks as the first review below (2026-11-24), run again on `dev` after special stitches, "This
> pattern uses", presets and the key form's rework. Goals unchanged: no freezes; a new feature is new code, not edits
> everywhere; tests that catch regressions before a release.

**In short:** speed held; tests grew and now guard themselves; the registries took one more step, but a new *kind* of
entry still touches many files — special stitches showed it.

## 1. Freezes — measured the same way (`pnpm test:perf`, a production build, CPU 4× slower, median ms)

| | 500×650 Nov 24 | 500×650 now | 1000×1000 Nov 24 | 1000×1000 now |
|---|---|---|---|---|
| drawing with the pencil | 15 | **15** | 15 | **16** |
| hovering | 20 | **20** | 21 | **21** |
| panning | 19 | **19** | 22 | **22** |
| zoom, per wheel step | ~66 | **64** | — | **67** |
| long tasks while drawing | 0 | **0** | 0 | **0** |

- Nothing regressed. Still open from the first review: zooming draws the whole chart each step; the PDF chart export
  runs on the main thread (with progress and Cancel).
- New: hovering showed 1–2 long tasks at its start (87 ms on 500×650, 216 ms on 1000×1000). Profiled: it isn't the
  hover — it's the pattern just opened (the test hovers right after loading): its first full drawing (~150 ms) and the
  counts for the totals (~117 ms), once per opening; after a 2-second pause, none. BACKLOG B31.

## 2. New features as new code — the kind-name branches

Places that branch on a kind's name (`t === "back"` and the like), outside tests: **~100 (Nov 24) → 123 (before this
review) → 116 (now)** — core 53, editor 29, ui 20, render 14.

- **Done in this review:** a `floss` trait in the kind registry (`core/entryKinds/registry.ts`: counted by cells, by
  line length, per point, or none). The key labels (`core/labels/keyLabel.ts`) and the shopping list
  (`core/calculator/classicSkeins.ts`) now ask it instead of naming backstitch, special stitches and knots — two of
  the four files the first review left open.
- **Where kinds are still named, and whether that's right:**
  - per-kind drawing — the PDF key and chart (`chartPdf.ts` 9), How to stitch (`howTo.ts` 7), key icons
    (`render/keyIcon.ts` 7): each kind looks different, so a lookup table of drawers per kind is the next step,
    not a trait;
  - what may share a cell (`occupancy.ts` 7) and swapping (`swap.ts` 3): rules about kinds — fine as they are;
  - the key form (`KeyEntryForm.tsx` 15) and its actions (`editor/actions/keyEntries.ts` 14): the largest; the
    form's sections could each be a component chosen by the kind's `fields`;
  - `.oxs` palette names (`exportOxs.ts` 6): other apps' words per kind.
- **The special stitch as the test case**: one entry kind, one layer, one tool and a picker were new files, as
  planned — but labels, the PDF key, How to stitch, the shopping list, OXS export and import, occupancy, swapping,
  the key form and its actions each needed edits too (about 15 files beyond the new ones).

## 3. Found while checking: `.oxs` round trip of special stitches (fixed)

This app's own `.oxs` read special stitches back as loose backstitch lines under a special-stitch entry. Now each
line carries `stitchwork_special` (and the first, where the stitch is and which), your own stitches' drawings ride in
the properties, and they read back as special stitches; other apps still get plain backstitch — OXS has no element
for special stitches (checked against Ursa's format page and XSPro's additions). The reader check gained them too:
.oxs #73–#75 (Smyrna over 1 and 4 cells, the Rhodes heart), and two samples on the PDF chart (SPEC §15.51, §15.58).

## 4. Tests

| | Nov 24 | now |
|---|---|---|
| unit tests | 946 → 1078 | **1266** |
| line coverage (core, editor, persistence, render) | 91% | **96.1%** (branches 87%) |
| e2e | 98 | **106** |

- **New tests** for what had none or little: the reader check's helpers (`editor/readerChecks.ts` 0 → 100%), heavy
  jobs in a worker and their fallback (`editor/heavy.ts` 10 → 89%), arriving from the patterns page
  (`editor/arrival.ts` 21 → 100%), the tip of the day's memory and its account API (`editor/tips.ts` 67 → 100%,
  `persistence/cloud/accountTips.ts` 53 → 100%), the pattern actions (`editor/actions/pattern.ts` 79 → 96%), the
  `.oxs` special stitch round trip.
- **Minimums raised** (`vitest.config.mts`) to just under what there is — core 95% lines / 85% branches, editor 91 /
  80, persistence 85 / 74, render 93 / 84, plus the files above — so coverage can't slip unnoticed before a release.
- **Then the weakest** (same day): selection 61 → 89% of branches (a test file of its own), Autofill's matching 62 →
  88%, the account's pictures 71 → 80% (no room, refused uploads, a download that isn't its picture, a session that
  ended), the key-entry actions 85 → 99% of lines (each kind's draft, the preview colour, own colours), the library's
  "used in" lookups. Now **1266 unit tests, 96.1% of lines, 87.3% of branches**; minimums raised again (editor 94 / 84,
  persistence 87 / 78, selection, matching and the key-entry actions on their own).
- **Weakest still:** `editor/library.ts` (77% of branches), `editor/underlay` (84% of lines), `render/primitives/symbolArt.ts`.
- One unit test failed now and then under coverage only: the time budgets (`editor/perfBudget.test.ts`) — coverage
  instruments the code and slows it. Their budgets now stretch 3× under coverage (`PERF_SLACK`, `vitest.config.mts`).

## Suggested order before the release

1. ~~The weakest branches (selection, matching, pictures), the key-entry actions~~ — done the same day.
2. A drawer table per kind for the PDF key, How to stitch and key icons; the key form's sections by `fields`.
3. After the release: opening a big pattern without a pause (B31), zooming without a full redraw (B30), each kind as
   one card (B29).

---

# Architecture review — 2026-11-24

> Status: **built 2026-11-24** (see *What was done* below). Written at commit `3a1fe3b` (branch `dev`, v2.3.1).
> Goals: no freezes; new features need new code rather than edits to existing code; more tests;
> an extension point for specialty stitches ([`BACKLOG.md`](../BACKLOG.md) item 7: Smyrna in 1 cell and in 4 cells,
> plus your own stitches).

**In short:** the layered structure (core ← render/editor ← ui ← app) is sound, and the 946 unit tests cover 91% of
lines in core, editor and render. Two things work against the goals:

- **Freezes:** the chart canvas redraws every visible cell on every pointer move. Several other jobs scale with the
  size of the whole pattern and run on the main thread.
- **New features need new code only:** the registries hold descriptions, but the behaviour lives in about 100
  `if (e.t === "back" | "knot" | …)` checks in 20 files (`editor/actions/keyEntries.ts` 14, `KeyEntryForm.tsx` 11,
  `core/pattern/keyEntries.ts` 10, `chartPdf.ts` 10, `occupancy.ts` 7, …). Right now a Smyrna stitch would mean
  editing all of them.

## What was done (2026-11-24)

Measured in a real browser, CPU slowed 4× (`pnpm test:perf`), whole chart in view, time from a pointer move to the
frame that shows it (median):

| | 500×650 before | 500×650 now | 1000×1000 now |
|---|---|---|---|
| drawing with the pencil | 165 ms | **15 ms** | **15 ms** |
| hovering | 297 ms | **20 ms** | **21 ms** |
| panning | — | **19 ms** | **22 ms** |
| long tasks while drawing | 126 | **0** | **0** |

- §1 all five fixes: cached chart image with tile / strip redraws and a flat-colour bitmap; derived values once per
  settled revision; history diffs two cells at a time; autosave serializes once per change, in a worker; PDF chart
  reading and chart checks run as worker jobs.
- §2 the seams a new stitch passes through: layers declare their file field, group and lines; placement rules and
  placement tools are tables; entry kinds carry traits (`marks`, `leans`, `beads`) used across core instead of kind
  names.
- §3 stamps: Smyrna over 1 and 4 cells, your own drawn in the key form (SPEC §15.58) — a backstitch entry with a
  `stamp`; new files plus one line in each table. File format: optional fields only, old files open as before.
  *Rebuilt 2026-11-29 as an entry kind of its own* — `special`, layer `specials`, `core/specials/` — with more
  built-in stitches, your own in the account, a Stitches page and a picker in the key form (SPEC §15.58, §15.62,
  §15.65); development files with `stamp` are upgraded on reading. See the note under §3.
- §4 contract suites for every layer and every entry kind / placement; time budgets; tests for the photo window, the
  PNG export, the cached renderer, the change tracker, the job runner. 946 → 1078 unit tests; e2e 97 → 98 (stamps).

Still open:
- Kind names still branch in `core/labels/keyLabel.ts`, `core/formats/oxs/exportOxs.ts` (palette items),
  `core/formats/pdf/chartPdf.ts` (key rows), `core/calculator/classicSkeins.ts` and `KeyEntryForm.tsx` — a new
  *kind* (not a new placement) still needs edits there.
- Zooming draws the whole chart each wheel step (~66 ms at 4× slower CPU).
- The PDF chart export (`chartPdf`) still runs on the main thread (it shows progress and can be cancelled).
- ~~`editor/actions/importExport.ts` and `editor/commands/registry.ts` coverage (62% / 71%)~~ — done 2026-11-24: 96% / 90%, with minimums of 90% / 85% in `vitest.config.mts` (`importExport.flows.test.ts`, `commands/delegation.test.ts`).

---

## 1. Where freezes can come from

Timed with a temporary benchmark (Vitest, Node, not committed). Test pattern: 1000×1000 with 5000 backstitch lines
and 3000 partial stitches. These are JavaScript times only: real canvas drawing costs more and wasn't measured.

| What | When it runs | 300² | 1000² |
|---|---|---|---|
| `ChartRenderer.draw()`: all visible cells, grid, all lines | **every hover move** and every store change | ~3 ms + canvas | same + canvas |
| `History` begin/commit copies and compares **all** layers | every click and every backstitch segment | 1.9 ms | 7–10 ms |
| `groupsIn(doc)` in `ui/stage/Stage.tsx` GroupsToggle | **every docRevision** (each stroke step) | 1 ms | 11 ms |
| `serializePattern`, main thread | draft 0.6 s after edits, library save after 5 s (done again) | 4 ms | 35 ms |
| `computeUsage` (`ui/side/useUsage.ts`) | 300 ms after edits stop | 2 ms | 17 ms |
| `parsePattern` | start-up, opening a pattern | 7 ms | 54 ms |

At 1000² one click costs about 20 ms straight away and about 50 ms shortly after. On a slow laptop that shows up as
stutter.

verified with a small test : on x4 cpu slowdown throttling mode drawing on 500*650 canvas is no longer 'real time'. drawn items apper after a little freeze. it's not usable at all 

### Fixes, by impact

1. **Renderer** (`render/ChartRenderer.ts`, `render/chart.ts`, `ui/stage/ChartCanvas.tsx`):
   - Keep the stitched content on an offscreen canvas, rebuilt only when the document or viewport changes.
   - Draw hover, previews, marching ants and so on, on a separate layer on top. A hover move then costs one image
     copy instead of a full redraw (today every store change calls `renderer.request()` → full `draw()`).
   - While painting, redraw only the cells that changed (the history already knows which ones).
   - Skip backstitch lines and knots that are off screen; `drawLines` currently draws all of them.
   - Avoid the `{ ...style }` object made per cell in `drawCells`.
2. **Derived data cache:** add something like `ed.derived` that works out groups, usage and similar values once per
   revision and only after edits settle. Today `Stage` (GroupsToggle), `StatusBar`, `FabricPanel`, `MaterialsPanel`,
   `ColourPicker`, `ReferenceWindow` all subscribe to `docRevision` and re-render on every stroke step.
3. **History** (`editor/history/history.ts`): copy a layer only when an edit first touches it. Dense layers can
   record just the changed cells. This also removes the `JSON.stringify` key comparison on every commit.
4. **Autosave** (`editor/autosave.ts`): serialize once per revision and reuse that result for the draft, the library
   and live sync. Move the serializing (and parsing at start-up) to a worker.
5. **Other main-thread jobs:**
   - Reading a PDF chart (`readChart` in `editor/actions/importExport.ts`, also inside a `useMemo` in
     `ui/dialogs/PdfChartDialog.tsx`).
   - Chart checks (`runChecks` in `editor/checks/checks.ts`).
   - `matchBlock` (`editor/matching/matching.ts`).
   - The `chartPdf` export.

   `editor/heavy.ts` already has the `inWorker` helper; it can become a general typed job runner.

---

## 2. Making new features "new code only"

- **Behaviour in the registries.** Each entry kind (`core/entryKinds/registry.ts`) becomes an object that carries its
  own label, icon, usage and thread maths, overlap rules, OXS/PDF/PNG export and key-form fields. Each
  `LayerHandler` (`core/layers/types.ts`) gets `draw(...)` and `exportLines(...)`. Then the renderer, exporters and
  `editor/actions/paint.ts` loop over the registries instead of naming layers (`paint.ts` names layers 26 times).
- **Do it file by file.** Each step changes no behaviour and is checked by contract tests (§4).
- **Placement tools.** Make `PLACEMENT_TOOLS` (`editor/tools/registry.ts`) and `ToolManager.showsHoverSquare` read
  the placement from the registry instead of listing tool ids.

---

## 3. Extension point: Smyrna and custom stitches

> **Outcome (2026-11-29):** built, but not as backstitch: a **special stitch** is an entry kind of its own (`t:
> "special"`, placement `block`), on a layer `specials` (`core/layers/specials.ts`), its definitions in
> `core/specials/` (`SpecialDef` with `w`, `h` and `lines`, as sketched below; turns as 2×2 matrices). The file-format
> question was settled as proposed: optional fields only (`specialStitches`, `specialsOn`, `specialDefs`), since the
> app is web-only and only new versions need to read old files. The plan below is kept as it was written.

The idea: each special stitch is a **fixed-size stamp of backstitch lines** placed on an n×m block of cells.

```ts
// core/stamps/types.ts
interface StampDef { id: string; name: string; w: number; h: number;      // size fixed, never changed
                     lines: { x1: number; y1: number; x2: number; y2: number }[] } // half-grid, inside w×h
// built in: smyrna1 (1×1), smyrna2 (2×2); custom ones live in Pattern.stamps
// new layer "stamps": { x, y, def, k, turn?: 0|1|2|3, flip?: boolean }[]
// new entry kind "stamp": colour + strands + def id, placement "block"
```

- **New files only:**
  - the stamp layer handler (resize, transform, select, erase, pick, count, save);
  - the entry kind;
  - `stampTool` (hover preview of the lines, the brush locked to w×h);
  - a dialog for drawing a stamp.
- **Drawing your own stamps:** the dialog can reuse `ChartRenderer` and the backstitch tool on a small w×h chart,
  the same way floating selections already use a small preview pattern.
- **Exports:** OXS, PDF and PNG turn each stamp into plain backstitch lines through one function, so reader apps
  (Хрестики, Ruta Stitch) show them correctly.
- **Why a layer and not plain lines:**
  - totals can say "12 Smyrna crosses";
  - the eraser and picker take a whole stamp;
  - mirroring is handled by the `turn`/`flip` fields.

⚠️ **This changes the file format — decision needed before building.** `stamps` would be a new optional field in
`.xbird` files. Older app versions would open such a file and silently drop the stamps. Under the `XBIRD_VERSION`
rule (`core/formats/json/serialize.ts`, `.claude/skills/release/RELEASING.md`) that probably means bumping the version and adding a
migration step.

note: the app is not being installed now. it's a pure web. so old version won't be opening any new files. but the new version must open old files
---

## 4. Tests

- **Contract tests that loop over the registries.** `core/layers/layerContract.test.ts` already does this for
  layers; extend it to entry kinds. Every kind must draw, label, count, export to OXS and survive a `.xbird` round
  trip. A new stitch kind is then tested automatically.
- **Performance budget tests,** like the benchmark in §1, so regressions fail CI. For example: one click on 1000²
  under 15 ms.
- **Weakest files:**

  | File | Line coverage |
  |---|---|
  | `render/referenceRenderer.ts` | 0% |
  | `render/exportChart.ts` | 26% |
  | `render/primitives/cells.ts` | 60% |
  | `editor/actions/importExport.ts` | 62% |
  | `editor/commands/registry.ts` | 71% |

  The rendering ones can be tested with a canvas stand-in that records the drawing calls.

---

## Suggested order

1. **Performance**, with no visible change, plus the budget tests.
2. **Moving behaviour into the registries**, plus the contract tests.
3. **Stamps:** Smyrna 1×1 and 2×2, then custom stamps (after the file-format decision).
