# Stitchwork — Functional Specification

> Reverse-engineered from `index.html` (single-file vanilla JS app, ~2300 lines) on 2026-11-14.
> Purpose: a reference for future work and a contract for any rewrite (e.g. Next.js). An app built
> from this document should preserve essentially all behaviour of the original. Visual styling is
> **not** part of the contract unless stated; behaviour, data formats, maths and text that ends up
> in exported files **are**.
>
> Source locations are given as `index.html:LINE` for the original implementation.
>
> **How to read it now (brought up to date 2026-11-30).** This file describes the app as it is — пташечка, the
> Next.js app. Sections 2–12 started as the old app's description; where the new app differs, the text now says how
> it works today, and the old app's behaviour is kept only where marked *Old app*. Section 15 adds what the old app
> never had. Where an early part of §15 was later changed, the later section wins and the early one points to it.

---

## 1. Overview

Stitchwork is a browser-based designer for **counted cross-stitch and bead embroidery patterns**.
The user builds a **key** (legend) of thread / bead entries, then paints them onto a rectangular
grid of stitches. It supports:

- Full and half cross stitches, backstitch lines, Mill Hill beads, and "floss + bead" combos
- Thread **blends** (2–3 DMC threads twisted in one needle)
- Custom (non-DMC) threads and beads
- Drawing tools: pencil, line, rectangle, filled rectangle, flood fill, eraser, picker, pan; brush
  size, mirror mode, override mode, undo/redo
- Three chart views: colour, colour+symbols, symbols only
- Thread / bead totals and a skein shopping list
- Converting a photo into a pattern (DMC colour quantisation)
- Floating **reference photo windows** with marker annotations, stitch-grid overlay and progress shading
- Persistence in `localStorage` (autosave + named library), optional cloud storage when running
  inside the Claude artifact runtime
- Export: PNG (3 kinds), CSV shopping list, OXS (Open Cross Stitch XML), native JSON
- Import: native JSON, OXS

No build step, no dependencies other than Google Fonts (Fraunces, DM Sans).

*New app (today):* пташечка, a Next.js app at https://www.x-stitch-bird.app — a landing page at `/uk` and `/en`
(§15.53), the editor at `/<locale>/editor`. Everything above is still there, plus: partial stitches, French knots,
special stitches (built in and your own, with a Stitches page), what each pattern uses with presets for new ones,
several thread and bead brands, an image behind the chart with Autofill, selection, chart checks,
versions, PDF charts (to print, for Pattern Keeper, and read back from other apps), .oxs and Pattern Maker `.xsd`
import, an optional account (patterns, photos, your own threads, special stitches and presets on every device), and
the Floss and Beads catalogue pages. Patterns are stored in IndexedDB and, signed in, in the account (Neon). The native file is `.xbird`.

---

## 2. Static colour data

### 2.1 DMC stranded cotton — `DMC_RAW` (`index.html:304-791`)

- **488 entries**, one per line: `code|name|HEX` (e.g. `310|Black|000000`).
- Codes are strings and include non-numeric ones: `B5200`, `White`, `Ecru`, `01`…`35`, `150`…`3866`.
- File order is significant: it is the "by number" sort order (`order` = line index).
- Each entry becomes a colour object (see §2.4) with `id = "dmc:" + code`, `kind:'thread'`, `brand:'DMC'`.
- `DMC_BY_CODE`: exact-code lookup map.

### 2.2 Mill Hill beads — `BEAD_RAW` (`index.html:795-1333`)

- **527 beads** in 11 series. Series header lines start with `#`; bead lines are `code,name,dmcEquivalent`.
- Series and counts (in file order): Glass Seed 118, Crayon Seed 9, Petite Glass 39, Antique Glass 73,
  Frosted Glass 36, Magnifica 119, Size 8 25, Size 6 36, Pebble 20, Small Bugle 23, Medium Bugle 17,
  Large Bugle 12.
- Bead screen colour = hex of the DMC thread named in the 3rd column; `#B0B0B0` if not found.
- `id = "bead:" + code` (codes are 5-digit strings, e.g. `00557`, `02011`), `kind:'bead'`,
  `brand:'Mill Hill'`, plus `series` and `dmc` fields.
- **The new app's catalogue** (`core/catalog/data/millhill.json`, updated 2026-11-16) holds 1064 beads in 15
  series. Each series has `pack` (beads per package); a row is `[code, name, dmc, pack?, hex?]`.
  - **Packages**, from Mill Hill's Glass Bead Inventory (2010):
    - Glass Seed 500, except the codes marked "+" (250) and "≈" (about 450);
    - Crayon, Frosted and Petite 500; Antique 250;
    - Magnifica 400 (the 2 g pack, 10xxx; a 7 g pack of 1400 has the same colours under 11xxx);
    - Size 8 275, Size 6 100, Pebble 30;
    - bugles: small 135, medium 75, large 40.
    - Economy packs of 1000 (codes starting with 2) are not listed separately.
  - **Added** from the inventory and the 2015 DMC conversion chart:
    - 00777, 40777, 70777 and 80777 Potpourri: a mix, so no DMC equivalent;
    - 02062 Crayon Light Crimson;
    - 02101 Purple.
    - 42101 is now DMC 327, as the 2015 chart has it.
  - **Treasures** (Glass 183, Crystal 85, Metal 1; from Wichelt's catalogue):
    - a name with the size, e.g. "Small Heart Siam, 10.3/10mm";
    - pieces per package, 1–6;
    - no DMC equivalent; the screen colour is read off the maker's product photo, an approximation.

### 2.3 Bead shapes (`BEAD_SHAPE`, `index.html:1358`)

Used when drawing beads. Unlisted series use the default radius `0.4`.

| Series        | Shape                    |
|---------------|--------------------------|
| Petite Glass  | circle r = 0.30 × cell   |
| Size 8        | circle r = 0.44          |
| Size 6        | circle r = 0.47          |
| Pebble        | circle r = 0.50          |
| Small Bugle   | capsule length 0.62 × cell |
| Medium Bugle  | capsule length 0.80      |
| Large Bugle   | capsule length 0.95      |

### 2.4 Colour object (`mkColor`, `index.html:1346`)

Every library/custom/blend/combo colour is normalised to:

```
{ id, kind:'thread'|'bead'|'combo', brand, code, name, hex:'#RRGGBB' (upper-case),
  rgb:[r,g,b], lin:[linear sRGB 0..1], lab:[L,a,b] (D65),
  hue:number   // sort key for "by colour": greys (HSL S<0.12) get 1000+(1-L), else H + L*0.001
  ink:'#1d1a16'|'#fff' // symbol colour on this background: luma(0.299,0.587,0.114) > 150 → dark
  order, series?, dmc?, isBlend?, parts?, isCombo?, thread?, bead? }
```

Colour maths (must be reproduced exactly; used by blending, image import):
- sRGB ↔ linear with the standard 0.04045 / 0.0031308 piecewise curves.
- Linear → XYZ (sRGB matrix, D65 white 0.95047 / 1 / 1.08883) → CIE L\*a\*b\* (ε = 0.008856, κ-linear 7.787·t + 16/116).
- Distance = squared Euclidean ΔE76 (`dE2`); displayed as `sqrt`.

### 2.5 Chart symbols (`SYMS_ALL`, `index.html:1364-1385`)

- An ordered list of ~300 characters: geometric shapes, card suits, arrows, box-drawing,
  stars/asterisks, Latin letters (excluding ambiguous `I O c i j l o p s v w x z`), digits, punctuation, Greek capitals.
- Order matters: the first unused symbol is auto-assigned to new key entries.
- Characters that may render as emoji are suffixed with U+FE0E (text presentation selector).
- **Font probe at start-up** (`usableSymbols`): each symbol is drawn on a 40×40 canvas in
  `600 30px "DM Sans"`; it is dropped if it is a duplicate, has ≤ 4 inked pixels, has coloured
  pixels (emoji), or matches the "tofu" signature of U+10FFFD / U+FFFF / empty string.
- `symNorm(s)`: when loading, a bare single char whose `char+U+FE0E` exists in the list is upgraded.

**Vector symbols (new app, 2026-11-15)** — replaces the ~300 font characters above. Two kinds, in this order:
- **Shapes**, drawn from vector paths (the same paths on the canvas, in the interface and, later, in PDF export), so
  they look the same on every device. Stored as `sym:<name>`. 11 bases (circle, square, triangle, diamond, star,
  heart, hexagon, triangle down, pentagon, triangle right/left), each filled · outline · with a dot · half filled
  left · half filled top, plus 18 marks (⊕ ⊗ ⊞ ⊠, ring, asterisk, 4 arrows, bars, chevrons, slashes, moon, cross).
  Order: filled, outline, dotted, marks, half-filled — most distinct first.
  Added the same day from a hand-drawn sheet (`scripts/symbol-sheet.txt`, 157 non-letter icons minus those
  already present as a shape or a character): 75 more **basic** shapes (dots, bars, corners, chevrons, arrowheads,
  notches, half and quarter fills, …) and 34 **decorative** ones (club, spade, tree, bell, leaves, flower, tulip,
  eye, spiral, sparkles, …). Basic shapes come before decorative ones, so new entries get the plainest free one.
- **Characters** drawn with the bundled DM Sans: digits `1–9`, capitals without `I O`, arithmetic signs
  `+ − × ÷ = < > % #`, some lower case, then `0 Q`. Still probed at start-up; shapes are not.
- Loading: old characters become their closest shape or sign (`●` → filled circle, `✖` → `×`, …); characters
  that are no longer in the list get the next free symbol, so every entry keeps a distinct one. This changes the
  look of old files (allowed, 2026-11-15); the file format stays version 1.
- **Hand-drawn symbols (2026-11-15)** — to match a paper chart's icon exactly without an endless ready-made list.
  The pencil button beside **All…** opens *Draw a symbol*. Two choices, then drag on a 12 × 12 grid:
  - **Shape**: circle, rectangle, triangle (points up / right / down / left), star, line 1 cell thick, line 2 cells
    thick (horizontal, vertical or diagonal, any length — the drag snaps to whichever it is closest to; flat ends),
    arrow (drag from tail to head, any direction).
  - **Paint**: **Filled** (solid ink), **Outline**, or **Cut out** — a negative that removes what lies under it,
    like an eraser. Lines can be filled or cut out, an arrow only filled. (So "filled / outline / negative" for
    every shape, lines included, without twenty buttons.)
  - Shapes are painted in the order drawn; a cut-out removes everything drawn *before* it, and shapes drawn after it
    sit on top again — so a ring with a dot works (ring, then a filled dot) and so does a circle with a star cut out
    (filled circle, then a cut-out star). A cut-out is outlined on the grid with a dashed accent line so it can be
    seen even over empty space; a drawing with only cut-outs is not a symbol yet ("needs something to cut").
  - **A cut-out is white paper** (2026-11-16), not a hole: where it crosses the shapes drawn before it, it shows
    white — never the floss colour under the symbol. When the symbol itself is drawn light (white on dark floss), the
    cut-out shows dark instead, so it never vanishes. Same on the chart, in the key, in the form and in the PDFs; in
    the dark themes the interface's glyphs use the theme's background for it.
  - **Drawing speed** (2026-11-16): a symbol with cut-outs is drawn once per colour, size and screen scale into a
    small picture and stamped on each cell (whole screen pixels, 1:1). Drawing its cut-outs anew on every cell of
    every frame had nearly doubled the cost of panning a chart full of them; now it costs about what letters do.
    Plain drawn symbols are still filled directly (quicker than stamping).
  - **Teaching**: a tip in the dialog spells out the circle-with-a-star recipe, and four examples — ring with a dot,
    circle with a star cut out, square with a round hole, circle with a cross cut out — load a ready drawing to look
    at and change. *Remove last*, *Clear*, and a preview at chart sizes. Opening the dialog on an entry that already
    has a drawn symbol edits that drawing.
  - **Guardrail:** at most **8 shapes**; a box shape is at least one grid cell each way, a line one cell long and
    straight or diagonal, an arrow at least two cells long; the tool can make nothing else.
  - **Storage:** the drawing *is* the symbol string in `KeyEntry.sym` — `draw:` + shapes separated by `;`, each a
    letter (`o O` circle, `s S` rectangle, `p P` star, `t T` triangle — lower case outline, capital filled; `l` line
    1 cell thick, `L` 2 cells; `a` arrow), four grid coordinates in base 13 and, for triangles, the direction
    (`u r d l`); a cut-out has `!` in front of its filled form — e.g. `draw:O00cc;!P22aa` is a circle with a star
    cut out (at most 56 characters). No new field in the file. A string that doesn't parse exactly is not a symbol
    and gets a standard one on load, like any unknown symbol; an older app version does the same with every drawn
    symbol.
    *Changed 2026-11-15:* before the "Cut out" paint existed, an outline drawn over a filled shape cut a hole; now
    only a cut-out does, so such a symbol shows the outline over the filled shape instead.
  - Text lists and CSV show ✎. The Pattern Keeper chart must be text in the symbol font, so there a drawn symbol
    is shown with a spare standard symbol, and the PDF's *About this chart* page says so.
- The key dialog groups the grid: Basic shapes · Decorative · Digits & letters · Signs. CSV and text lists show each shape as its
  nearest Unicode character.

**Backstitch line styles (new app, 2026-11-14).** A backstitch is a line, so its "symbol" is a **line style**,
not a character. The `sym` of a `back` entry holds `line:<name>`, picked from 20 styles in this order (the first
unused one is auto-assigned; once all 20 are taken they repeat):
solid · dashed · long dash · dotted · dash-dot · dash-dot-dot · long-short · sparse dots · short dash ·
dash-dash-dot · double · thick-thin · ticks · wave · zigzag · scallop · circles · squares · chevrons · crosses.
- **Line colour** (2026-11-16, backstitch only): `ink` on the entry, `#RRGGBB`; absent = black. The key form
  offers Black, Red, Green, Blue, Orange, Purple (the PDF's line colours); *since 2026-11-23* no colour of one's own —
  the sample beside the list only shows the colour (an own colour from an older file is kept and shown as "own" until
  changed). The Colour and Both
  views draw the line in its floss colour; the Symbols view and the PDF chart to print in its line colour.
- **Style and colour together are the line's symbol** (2026-11-23): two backstitch entries may share a line style
  when their line colours differ; the same style **in the same line colour** stays unique like any symbol (picking a
  taken one swaps, as in §8). **A new line** in the key form goes through a style's colours first: solid black,
  solid red, green, blue, orange, purple (the six preset colours), then dashed black, and so on. A style is dimmed
  only once all six preset colours have it. Picking a style for a new line whose colour wasn't picked by hand gives
  it that style's first free colour; changing the colour of a new line whose style wasn't picked by hand moves it to
  the first style free in that colour. Lines added by imports get the first style free in their colour. Older files
  are left as they are.
- The two lines of dots keep their dots close, and the dots are bigger than the line is wide (2026-11-16): far
  apart, small dots stopped reading as one line. Dotted: dots almost touching; sparse dots: a little looser.
  Same in the editor and the PDFs.
- The key dialog shows a grid of line samples instead of characters for backstitch ("Line"). Switching the
  entry type between backstitch and anything else swaps the symbol to the other family.
- Files from older versions (and the single-file app) are fixed on load: backstitch entries with a character
  get the next free line style; other entries with a line style get the next free character.
- Places that can only show text (Replace-key list, CSV, check messages) show a short sketch such as `–·–`.
- Patterns repeat per segment and scale with zoom, so a one-cell segment shows at least one repeat.

---

## 3. Data model

### 3.1 Project (`P`, `newProject`, `index.html:1403`)

```
P = {
  id:      'p' + Date.now().toString(36),     // stable identity, used as library key & refs key
  name:    'Untitled pattern',
  w, h:    integers 5..1000 (grid size in stitches)
  count:   fabric count: 11 | 14 | 16 | 18 | 14.01 ("28 ct over 2") | 16.01 ("32 ct over 2")
  strands: default strands for new cross entries (2); updated to last strands chosen when adding
  fabric:  '#F7F4EC' (hex)
  stitches: Uint16Array(w*h)   // key index for thread/combo layer, 0 = empty; index = y*w + x
  beads:    Uint16Array(w*h)   // key index for bead layer, 0 = empty
  back:     [[x1,y1,x2,y2,keyIndex], …]   // backstitch segments in grid units, half-unit precision
  pal:      [null, entry, entry|null, …]   // the KEY. Index 0 is always null. Deleted entries become null (indices are stable)
  blends:   { 'blend:<id>': { parts:[{id:'dmc:310', n:1}, …] } }   // 2–3 parts
  combos:   { 'combo:<id>': { thread:'dmc:…'|'custom:…', bead:'bead:…'|'custom:…' } }
  customs:  { 'custom:<id>': colourObject (kind 'thread'|'bead', brand, code, name, hex, series?) }
}
```

`count` values with `.01` are a hack to distinguish evenweave "over 2" from Aida of the same
effective count; everywhere the count is used numerically it is `Math.floor`-ed.

### 3.2 Key entry (`P.pal[i]`, i ≥ 1)

| `t`        | fields                                   | layer     | meaning |
|------------|------------------------------------------|-----------|---------|
| `'thread'` | `src`, `n` (1–6 or `null` for blends), `st`, `sym` | stitches | cross stitch (single DMC/custom thread or blend) |
| `'combo'`  | `src:'combo:…'`, `n`, `st`, `sym`        | stitches  | floss + bead in the same square |
| `'bead'`   | `src:'bead:…'|'custom:…'`, `sym`         | beads     | bead only |
| `'back'`   | `src` (thread or blend), `n` (1–6 or `null`), `sym` | back | backstitch |

*New app:* two more kinds — `'knot'` (French knot, `wraps`, on grid points, §15.14) and `'special'` (a special stitch:
`special` = its id, floss or blend, strands, line style; layer `specials`, §15.58). Which kinds a pattern offers is
the pattern's own (§15.63: `noBack`, `noKnots`, `noPartials`, `noBeads`, `specialsOn`).

- `st` ∈ `'full'` (✕ full cross), `'half'` (╱, bottom-left→top-right), `'halfb'` (╲, top-left→bottom-right).
- `src` resolves via `getEntry(id)`:
  - `dmc:*`, `bead:*` → static library
  - `custom:*` → `P.customs`
  - `blend:*` → computed blend colour (cached in `blendCache`)
  - `combo:*` → computed combo entry (cached)
- **Blend colour** (`makeBlendEntry`): strand-weighted average in *linear* RGB, converted back to sRGB.
  `code` = part codes joined by `+`; `name` = `"1× DMC 310 + 1× DMC 413"`. Unresolvable → `#CCCCCC`.
- **Combo entry**: `hex` = thread hex; `code` = `threadCode+beadCode`; carries `thread` and `bead` objects.
- **Same key** (`sameKey`): same `src` and `t`, and (for non-beads) same `st` and `n`. Duplicate keys
  are *allowed* but trigger a confirmation (§6.3).

### 3.3 Derived palette cache (`pal`, `refreshPal`, `index.html:1432`)

Rebuilt whenever the key changes. Per index: `hex`, `ink`, `sym`, `t`, `st`, `n` (for blends = total
strands of parts), and for bead/combo: `bhex`, `bink`, `shape`. Missing colour → `#FF00FF`.

### 3.4 Display labels (`keyParts`, `brandCode`)

- `brandCode(e)`: `"DMC 310"`, `"MH 00557"`, `"<Brand> <code>"` for customs, `"Blend 3713+Ecru"` for blends.
- Title / subtitle per entry type:
  - bead: `MH 00557` / `Gold · bead (Glass Seed)`
  - combo: `DMC 3371 + MH 00557` / `2 strands · half cross ╱ · with Gold bead`
  - back (single): `DMC 3371` / `Black Brown · 1 strand · backstitch`
  - back (blend): `Blend a+b` / `<blend name> · backstitch`
  - thread (blend): `Blend a+b` / `<blend name> · cross`
  - thread: `DMC 310` / `Black · 2 strands · cross`
- `keyLabel(p)` = `title + ' — ' + sub` (used in toasts, status bar, tooltips).

---

## 4. Layout & UI regions

Grid layout: header (top), canvas stage (centre), status bar (bottom), side panel (right, 360 px).

### 4.1 Header
Brand mark · editable **pattern name** input (change → `P.name`, trimmed, default "Untitled pattern", autosave) ·
buttons **New**, **Open**, **Save**, **Save to file**, **Load file**, **Image → pattern**, **+ Reference** ·
view segmented control **Colour / Both / Symbols** (default Both) · **Export ▾** menu.

*New app (as of 2026-11-24, `ui/header/Header.tsx`):* one row, left to right:
`[🐦 пташечка] [Pattern ▾] [name] …toolbar… [Transform ▾] … [⌨] [☰] [👤] [▥]`.
- **Logo** — signed in, to My patterns (§15.36); signed out, to the landing page (§15.53). The open pattern is saved
  first.
- **Pattern ▾** (the pattern as a file, §15.45): **New ▸** Blank pattern… · From a photo… · From an .oxs or .xsd
  file… · From a PDF chart… — **Open…** (signed in only: goes to My patterns) — **Download work file (.xbird)…** (asks
  "Work file or .oxs?") · **Open .xbird work file…** — then, under a small **EXPORT** heading in the list itself (no
  submenu since 2026-11-30): PDF chart to print · PDF for Pattern Keeper · Chart images (PNG) ▸ · Preview images (PNG) ▸
  · Shopping list (CSV) · Open Cross Stitch file (.oxs). Items carry a muted second line saying what they do; `▸` opens a submenu on hover or click. Versions, Pattern info and the
  reference pictures are not here: they live in the side panel (§15.32).
- **Pattern name** (`clamp(140px, 13vw, 260px)` wide): Enter or leaving the field renames.
- **Toolbar**, in groups: undo · redo | override · mirror | **Autofill** | draw · eraser · brush size 1–5 | line ·
  rectangle · filled rectangle · fill | partial · ¼ ¾ petite | picker · move | select · magic wand. Brush sizes and
  partial kinds always stay in place; they are dimmed while the active tool doesn't use them, and clicking one
  switches to Draw (sizes) or Partial (kinds). ☰ ▸ Toolbar can hide the line/rectangle/fill group (§15.25); the
  partial group is there when the pattern uses partial stitches (§15.63). While the image behind the chart is being edited, the toolbar is greyed out (§15.15).
- **Transform ▾** — flips, rotations, Mirror from centre… (§15.3).
- **⌨** — every keyboard shortcut, grouped, generated from the keymap (§15.49).
- **☰** — Quick start guide · What's new · Does your app read it? — language · theme · Toolbar · Install the app…
  (laptops) — Something went wrong? · Privacy policy · Source code — Glory to Ukraine.
- **👤** — Sign in, or the account menu (My patterns · Floss · Beads · Account · Sign out, §15.39, §15.57).
- **▥** — show / hide the side panel (K).

No Save button (saving is automatic, §15.25; ⌘/Ctrl+S still saves at once) and no Check button (§15.4). The view
switch is in the zoom box (§4.2). When one row doesn't fit (measured, so it works for every language), the toolbar
moves to its own centred row under the app bar. **Ukrainian is the default language**: `/` opens `/uk`; the browser
language is not used; `/en` is English.

### 4.2 Stage
- Full-size `<canvas>` with rulers (§5).
- Zoom control (bottom-right): `−`, percentage label (`round(zoom/12*100)%`), `+`, fit `⤢`.
- **Mini toolbar** (only when side panel collapsed): expand button, active-key icon (click = expand),
  pencil, eraser, picker, pan, override, undo, redo. *New app:* removed — the tools are in the header and the
  panel's toggle is a header button.
- *New app:* the zoom box, bottom-right, stacked: **Colour / Both / Symbols** on top; below, left to right: the
  **edit image** toggle (only when there is an image behind the chart, §15.15), the **layers** button (show / hide
  kinds of stitches, §15.16), `−` % `+`, fit `⤢`.
- *New app:* other bars over the chart: the **selection bar** (top, while something is selected or pasted — flip,
  rotate, Clear cells, Replace key…, Crop to selection, Deselect; while pasting Place / Cancel, §15.6), the
  **Autofill bar** (§15.11) and the **live banner** "Being edited in another window" (§15.40). Trackpad pinch (Ctrl + small pixel deltas) zooms ~5× faster per delta unit than a mouse wheel notch
  (`exp(-0.012·d)` vs `exp(-0.0025·d)`).
- *New app:* the side panel's width can be dragged at its left edge (280 px … min(720 px, 60 % of the window));
  remembered in this browser; double-click the edge for the default 360 px.

### 4.3 Status bar
`Column X · Row Y` (1-based) of hovered cell, labels of what's in that cell (stitch and bead
`keyLabel`s joined by `  ·  `), fixed hint text (`Space = move · O = override · Esc ends a backstitch line · 1–9 pick key entries · K hides the panel`),
grid size `W×H`, save status (`Patterns save in this browser` / `…to your account` / `Saved HH:MM`).
*New app:* the **active key entry** (icon, code, details — dimmed while Autofill is the tool) · `Column X · Row Y` in
the chart's own numbering (§15.2) · what is in that cell (stitch, partial stitches, bead, "marked ambiguous") ·
`⚑ N ambiguous` (only when there are marks, §15.5) · the image-editing hint (only while editing it) · `W × H` · where
the work is saved (§15.25). The fixed hint is gone (shortcuts are behind the header's ⌨).

### 4.4 Side panel
1. **Tool row**: pencil, line, rect, filled rect, fill, eraser, picker, pan | brush size select (1×1…5×5) | override toggle, mirror toggle | undo, redo | collapse.
   *New app:* the tool row moved to the header (§4.1); brush size is one-click buttons **1 2 3 4 5** (with the
   Partial tool: one-click quarter / three-quarter / petite buttons). The side panel now starts with a
   **Drawing with** card: the tool that will act (icon, name, shortcut key — a held tool such as Alt = picker or
   Space = move shows in accent colour with "while … is held"; with a backstitch, knot or special stitch entry the tool’s name says that),
   its options (brush size, partial kind, override, mirror), and the active key entry (icon, code and strands, then its type and colour name, Edit). Every line stays one line: only
   its end — the colour’s name — is cut, whole in the hint.
   The entry is dimmed when the tool doesn't use it (picker, eraser, move, select). The panel is hidden and shown with
   the header's ▥ button or K (not from the card).
2. **Key header**: "Key", count text (`N entries` / `1 entry`), *new app:* the highlight eye (V, §15.16), **+ Add to
   key** button.
3. **Key list** (§7).

*New app:* after the key, **one section at a time**, chosen in the icon bar along the panel's bottom (§15.32):
References · Chart checks · Totals & shopping list | Fabric & size · This pattern uses (§15.63) · Pattern info · Versions. Items
4 and 5 below describe the old app's two fixed sections; their content now lives in *Fabric & size* and *Totals*.
While a key entry is added or edited, its form takes the whole panel (§8).

4. *Old app:* Collapsible **Fabric & size**: fabric count select (11/14/16/18 ct Aida, 28 ct over 2, 32 ct over 2),
   *new app:* 11/14/16/18 ct Aida and 20/24/25/28/32/36 ct over 1 (`FABRIC_COUNTS`; 31 over 1 became 32 — like the over-2 ones, still shown and kept where used); "28/32 ct over 2" are no longer offered but still shown
   (and kept) for a pattern that already uses them. The same list is in the New dialog and accepted from OXS.
   The side panel scrolls as a whole when its sections don't fit; the key list shrinks first (to 180 px).
   fabric colour picker, **Resize…** button, size info (§7.3).
5. *Old app:* Collapsible (open by default) **Totals & shopping list** (§7.2).

### 4.5 Shared widgets
- **Modal**: title, body (string HTML or element), footer buttons `{label, primary?, id?, action?}`.
  An action returning `false` keeps the modal open. Clicking the backdrop closes it. Optional `wide` (820 px).
  Only one modal at a time.
- **Toast**: bottom-centre, auto-hides after 2.6 s.
- *Old app:* **Export menu**: dropdown anchored under the Export button. *New app:* menus are the header's dropdowns
  (§4.1); they close on an outside press or Esc.

---

## 5. Chart canvas rendering (`draw`, `index.html:1510`)

Coordinates: `RULER = 26` px gutter on top and left. Cell (x,y) top-left in screen px =
`(RULER + offX + x*zoom, RULER + offY + y*zoom)`. Canvas is DPR-scaled. Rendering is batched with
`requestAnimationFrame` (`render()` coalesces).

Order of drawing:
1. Stage background `#E9E2D5`.
2. Fabric rect: `P.fabric`, or white in *Symbols* view.
3. Only cells within the visible range are drawn (culling).
4. **Stitch layer**, per cell with `stitches[i]`:
   - full: fill cell with colour (colour views only).
   - half: diagonal line clipped to cell; colour views → colour, width `max(1.2, 0.34z)`;
     symbols view → `rgba(0,0,0,.38)`, width `max(1.2, 0.07z)`. `half` = ╱, `halfb` = ╲.
   - combo: when its symbol is **not** shown (Colour view, or `z < 9`), additionally draw the bead shape at 80 %
     radius (bugles unchanged) on top. When the symbol is shown, no bead is drawn — the symbol appears as-is,
     exactly like a plain cross stitch of the same `st`.
   - Symbol drawn if view ≠ colour, `z ≥ 9`, and **no bead in that cell**:
     full → `ink` colour (or dark in symbols view) at 68 % size; half → dark with white halo, 56 % (combos included).
5. **Bead layer**: bead shape — radial gradient highlight (white → hex → hex darkened 35 %), dark outline
   `max(1, z/14)`, centre hole (for non-bugles, `z ≥ 6`). Symbols view: white fill. Symbol at 50 % if `z ≥ 9`.
6. **Preview** of line/rect shapes at 55 % alpha.
7. **Grid** (if `z ≥ 5`): thin lines (skipping every 10th); then bold 10-line major grid and outer border (always).
8. **Backstitch** segments on top of grid. Colour = entry hex, darkened 45 % if luma > 215 (so white is visible);
   symbols view → `#1d1a16`. Round caps. *(New app, 2026-11-14:)* one-strand width `w1 = max(1.5, 0.105·z)`.
   - **Colour** view: solid line in the entry colour, width `w1 × f(strands)` with
     `f(n) = 1 + 1 + ½ + ¼ + …` (n terms): 1 → 1×, 2 → 2×, 3 → 2.5×, 4 → 2.75×, 5 → 2.875× — the second strand
     doubles the width so 1 vs 2 is obvious; each further strand adds half of what the previous one did.
   - **Symbols** view: the entry's line style (§2.5) in `#1d1a16`, width `w1` (strands are not shown).
   - **Both**: the line style in the entry colour, width by strands.
9. Backstitch drawing affordances (active entry is backstitch and tool is a draw tool): rubber-band line
   from chain end to hover point (55 %), hover-point dot, ring at chain end. Accent colour `#B5452F`.
10. **Mirror** guide: dashed vertical line at centre.
11. **Hover cursor**: accent rectangle sized to brush (pencil/eraser) or 1×1; hidden for pan and backstitch drawing.
12. **Rulers**: numbers every 10 (every 20 if z < 4, every 50 if z < 2) and tick marks; red triangles marking
    horizontal & vertical centre.

### 5.1 Viewport
- `fit()`: zoom = clamp(floor(2·min((CW−RULER−30)/w, (CH−RULER−30)/h))/2, 2, 40), centred. Key `0` / ⤢.
- `zoomAt(f, sx, sy)`: zoom clamp 2..60, keeps the point under the cursor fixed. `+`/`=` ×1.25, `-` ×0.8.
- Wheel: **Ctrl/⌘+wheel or a real mouse wheel** (deltaMode≠0, or integer |deltaY|≥50 with no deltaX) → zoom by
  `exp(-clamp(deltaY*(deltaMode?33:1), ±120)*0.0025)`. Otherwise (trackpad) pans; Shift+wheel pans horizontally.
- *New app (2026-11-16):* **a two-finger move stays a move.** When the page is busy for a moment, the browser hands
  over several trackpad steps as one big whole-number step — which looks exactly like a mouse wheel notch, and used
  to zoom the chart suddenly in the middle of a move. So once a trackpad's small steps arrive, every step within
  300 ms belongs to the same move; a mouse wheel used on its own still zooms, and a pinch (Ctrl) always zooms.
  The same rule serves the photo windows (§11.3).
- *New app (2026-11-16):* the editor page has `overscroll-behavior: none`, so two fingers sideways never trigger the
  browser's back / forward swipe (which froze the chart mid-move) or the page's rubber-band bounce.
- Pan: middle or right mouse drag, Pan tool, or hold Space.
- Canvas resizes with a `ResizeObserver`.

---

## 6. Editing

### 6.1 Global edit state
`tool` (default pencil), `activeK` (selected key index, 0 = none), `view`, `mirror` (off), `brush` (1),
`override` (off), `chain` (current backstitch polyline), undo/redo stacks.

### 6.2 Tools

All painting requires an active key entry; otherwise toast:
"Add something to your key first — click “+ Add”" (empty key) or "Pick an entry in the key first".

| Tool | Key | Behaviour |
|------|-----|-----------|
| Pencil (`pencil`) | P, B | Paint brush-sized square (centred, offset `floor((size-1)/2)`) at each cell; drag interpolates with Bresenham so no gaps. |
| Line (`line`) | L | Drag; preview; on release paint Bresenham line (1-cell wide, brush ignored). |
| Rectangle (`rect`) | R | Drag; outline of the bounding box. |
| Filled rect (`frect`) | Shift+R | Drag; filled box. |
| Fill (`fill`) | F | 4-connected flood fill on the active entry's layer (beads layer for bead entries, else stitches), replacing cells equal to the start value. Not available for backstitch (toast "Fill doesn’t apply to backstitch — use draw or line"). No-op if target already equals the active entry. |
| Eraser (`eraser`) | E | Two modes, chosen by where the press starts. **On a backstitch line** — pointer within `backR = clamp(6 / zoom, 0.2, 0.45)` grid units of a segment (or of its mirror image when Mirror is on): while hovering, those segments are highlighted with a thick translucent accent stroke (`rgba(181,69,47,.5)`, width `max(7, 0.32z)`) and the cell cursor is hidden; press/drag deletes **only backstitch** within `backR` of the pointer — crosses and beads are untouched. **Anywhere else**: clears **both** stitch and bead layers within brush, and also deletes backstitch segments whose distance to the pointer (grid units) ≤ `0.3 × max(1, brush/2)`. Either way one stroke = one undo step. *New app (2026-11-23):* a third mode, checked first like the picker's order — **on a knot or a bead between cells** (within the backstitch radius, at least the picker's 0.25): hovering outlines that knot / bead (no cell cursor) and the stroke deletes only knots and beads between cells; the crosses in the cells around the point stay. |
| Picker (`picker`) | I, or hold Alt/⌥ | Selects the entry under the pointer: backstitch within 0.25 units (topmost/last) wins, then bead, then stitch. Toast "Picked …" or "Nothing here to pick". *New app (2026-11-23):* knots and beads between cells come first and are taken **anywhere on them as drawn** — a bead's whole circle (its series' size) or a bugle's whole length, a knot's dot — plus a few screen px (at most 0.15 of a cell; a knot reaches 0.35 of a cell at most), never less than 0.25. The eraser's knot mode uses the same reach. Hidden kinds of stitches (§15.16) are skipped. *New app (2026-12-31):* on a special stitch all its lines light up as under the eraser. |
| Pan (`pan`) | H / hold Space | Drag to pan. |
| *New app:* Partial (`partial`) | Q cycles the kind | Quarter / three-quarter / petite at the nearest corner (§15.13). |
| *New app:* Select (`select`) | S | Drag a box; Shift adds (§15.6). |
| *New app:* Magic wand (`magicWand`) | W | Connected cells of one entry; Shift+click: all of it (§15.6). |
| *New app:* Autofill (`autofill`) | Shift+F | Reads a 10 × 10 block off the image behind the chart (§15.11). |

- Selecting a key entry while on eraser/picker/pan switches to pencil (except during a held-Alt pick).
- **Hold Alt/⌥ = temporary picker**: Alt keydown (not auto-repeat-sensitive) switches to the picker and remembers
  the previous tool; the tool stays picker while Alt is held, so several picks are possible. On Alt keyup or
  window blur the previous tool returns — or pencil, if something was picked while the previous tool was
  eraser or pan. An Alt+left-click on the canvas always picks, even if the keydown was missed. The moment Alt (or Space) goes down,
  what the tool before showed under the pointer goes and what the held one shows comes; a backstitch line begun keeps its start.
- Switching to a tool other than pencil/line/rect/frect ends the backstitch chain.
- Cursors: pan/space → grab, picker → copy, otherwise crosshair.

**Mirror**: every painted cell `(x,y)` also paints `(w-1-x, y)`; backstitch segments are mirrored
around `x = w/2`; eraser also erases mirrored backstitch.

**Override** (`occupied` rules, `index.html:1581`). With override **off**, only "empty" cells take paint:
- bead entry (in a cell): occupied if it has any bead, stitch or partial stitch — a bead in a cell takes the whole
  cell. *New app (2.0):* the old app let a bead sit on a stitch; it no longer does.
- combo entry: occupied if it has any stitch **or** any bead.
- thread entry (crosses and partials): occupied if it has any stitch, the partial rules (§15.13), **or a bead** —
  nothing is stitched behind a bead.
- A bead **between cells** (§15.14) is a point, not a cell: it goes on top of anything in the cells around it.
With override **on**, everything is painted and replaces what is in the way: a bead clears the stitches under it, a
stitch clears the bead. Painting a combo always clears the bead layer in that cell. A cross and a bead that already
share a cell (older charts, other apps' files) stay as they are, and stay together when moved, pasted or mirrored.
Flood fill also respects occupancy. Toggling shows a toast explaining the mode.

### 6.3 Backstitch drawing
When the active entry is a backstitch and the tool is pencil/line/rect/frect:
- Points snap to the nearest **half** grid unit, clamped to `[0,w]×[0,h]`. *New app (2026-11-23):* a press further
  off the chart than the edge's own snapping reach (¼ cell) adds nothing — no line and no chain start clamped onto
  the edge; the same for knots and beads between cells (a drag out stops at the last point on the chart).
- First click starts a chain. Each subsequent click adds a segment from the chain end and moves the end.
- Press-drag-release from the chain end also adds one segment (drag = one segment).
- Chain ends on: Esc, double-click, right-click, tool switch, key entry change, undo.
- Zero-length segments are ignored. Each segment is its own undo step.

### 6.4 Undo / redo
- Snapshots store copies of `stitches`, `beads`, `back` (not the key). Max 60 undo levels; any new action clears redo.
- One stroke = one undo step. A pencil/eraser stroke that changed nothing is dropped from the stack.
- Shape tools snapshot on release only if they paint ≥ 1 cell. Fill snapshots only if something changed.
- *Old app:* undo/redo history is **cleared** by: loading a project, creating new, resizing, deleting a key entry.
  *New app:* every change to the pattern is an undo step — resizing, transforms, deleting a key entry (with its
  stitches), editing the key, Replace key; the history (60 steps) is cleared only when another pattern is loaded
  (open, new, a file) or the pattern is replaced by its copy from another window (§15.34).
- Shortcuts: Ctrl/⌘+Z undo, Ctrl/⌘+Shift+Z or Ctrl/⌘+Y redo. Buttons disabled when stacks are empty.

### 6.5 `changed()` pipeline
After any edit: mark dirty, re-render chart, re-render reference windows, and (debounced 300 ms)
re-render key panel and autosave.

### 6.6 Keyboard shortcuts (ignored while focus is in input/select/textarea or a modal is open)
`Ctrl/⌘+Z`, `Ctrl/⌘+Shift+Z`, `Ctrl/⌘+Y`, `Ctrl/⌘+S` (save to library) · `Space` (hold to pan) ·
`Esc` (end chain) · hold `Alt/⌥` (temporary picker) · `K` (toggle side panel) · `O` (override) · `1`–`9` (select the n-th non-null key entry) ·
`P`/`B` pencil · `L` line · `R` rect · `Shift+R` filled rect · `F` fill · `E` eraser · `I` picker · `H` pan ·
`+`/`=` zoom in · `-` zoom out · `0` fit. Window blur releases Space.

*New app — the whole keymap* (`editor/shortcuts/keymap.ts`; the ⌨ panel lists it):
- Tools: `P`/`B` draw · `L` line · `R` rectangle · `Shift+R` filled rectangle · `F` fill · `Shift+F` Autofill ·
  `E` eraser · `I` picker · `H` move · `S` select · `W` magic wand · hold `Space` move · hold `Alt/⌥` picker.
- Drawing: `Shift+1`…`Shift+5` brush size · `Q` partial kind · `O` override · `M` mirror mode · `1`–`9` key entries ·
  `Esc` ends a backstitch line.
- View: `+`/`=` · `-` · `0` fit · `V` highlight · `K` side panel · `Ctrl/⌘+G` go to cell.
- Marks: `A` mark / unmark the cell · `Shift+A` next mark (§15.5).
- Selection: `Ctrl/⌘+A` all · `Ctrl/⌘+D` or `Esc` none · `Ctrl/⌘+C X V` · `Delete`/`Backspace` clear cells ·
  arrows nudge (Shift: 10) · `Enter` places, `Esc` cancels what is pasted.
- History and saving: `Ctrl/⌘+Z` · `Ctrl/⌘+Shift+Z` · `Ctrl/⌘+Y` · `Ctrl/⌘+S`.
- Image behind the chart: `U` edit / behind · `Esc` ends editing · arrows nudge 0.1 cell (Shift: 1) · `[` `]` turn ·
  `Ctrl/⌘+Z` undoes the image's last change while editing.
- Autofill's review: `Enter` accept · `Esc` decline.

*New app (2026-11-23):* **every keyboard layout.** A key that types a letter of another alphabet (Ukrainian: З where
P is, Я where Z is) is read by its physical key, so P, E, Ctrl/⌘+Z … work without switching to English; a Latin
letter is taken as typed (AZERTY keeps its own letters). **Each computer's key names**: tooltips, hints, the guide,
the "Drawing with" card and the ⌨ panel name the keys as that keyboard shows them — ⌘ ⌥ ⇧ on a Mac (⌘Z, ⌘⇧Z),
Ctrl / Alt / Shift elsewhere (Ctrl+Z, Ctrl+Y) — never both at once (messages use `{undo}`, `{redo}`, `{alt}`,
`{copy}`, filled by `keyNames` in `editor/shortcuts/keymap.ts`).
**Brush size from the keyboard** (2026-11-23): **Shift+1 … Shift+5** set the brush size (by the digit row's physical
keys, so the symbol Shift types there doesn't matter); from a tool without a brush it switches to Draw, like the size
buttons (command `draw.pickBrush`). The size buttons' tooltips and the ⌨ panel show the keys. 1–9 still pick key
entries.

---

## 7. Key panel

### 7.1 Key list (`renderKey`, `index.html:1730`)
One row per non-null `P.pal` entry in index order:
- *Old app / early new app:* collapsible side-panel sections remembered per browser (`stitchwork.sections`).
  *Now:* one section at a time from the panel's bottom bar (§15.32; `stitchwork.panelSections`,
  `stitchwork.openSection`, `stitchwork.sectionHeight`).
- **Long keys (2026-11-15):** from 10 entries on, the key gets a row of tools — a search box (thread or bead
  number, "dmc 310", or part of a colour name; blends and floss + bead match by any of their parts), an order
  (As added · By number · Most used) and **Group by type** (on by default): collapsible groups Cross stitch ·
  Backstitch · French knots · Floss + bead · Beads, each with its count. Only the view changes: key order, the
  chart and the 1–9 shortcuts (their badges stay on the same entries) are untouched. Order and grouping are
  remembered per browser (`stitchwork.keyView`). Shorter keys stay a plain list.
- Key icon (canvas, 30 px) rendered in the current view mode: a stitch/bead/backstitch sample with symbol.
  *New app (2026-11-15):* a stitch icon sits on the fabric colour unless the floss would vanish on it (ΔE < 16,
  e.g. white or ecru on white fabric) — then on a contrasting grey (or light) tile, so full and half crosses stay
  distinguishable everywhere icons are shown (key, key form, status bar, PNG key). Swatches and icons have an
  outline that shows around white and around black in every theme; line-style samples use the theme's text colour.
  *(New app:)* the backstitch icon is a diagonal line drawn exactly like on the chart (§5 step 8): solid and
  strand-sized in Colour view, the line style in Symbols view, no character.
- Title (with shortcut badge `1`…`9` for the first nine rows) and under it (*new app, 2026-12-31*) type, strands, colour name;
  a narrow row cuts only the name. The type is left out when the whole key is of one type, and, grouped, when the heading says
  it (a half cross, which special stitch and a knot’s wraps are still said).
- Usage count (`—` if 0) with unit `stitch`/`stitches`, `beads`, or `lines` (backstitch segments).
- Edit ✎ and delete ✕ buttons; *new app:* also **Duplicate** ⧉ (opens the form with a copy of the entry).
- Click → set active; ✎ → edit form (no double click, no hint, redesign 4b). Active row is highlighted.
- Empty state: "Your key is empty." + explanation + **+ Add** button.

**Delete entry**: if used, confirm modal "Delete <title>?" — "It’s used N times on the chart. Deleting the
entry removes those stitches too." Deletion clears all its cells / segments, sets `P.pal[i] = null`,
clears undo history, deselects if active, toast "Entry deleted".
*New app:* always asks, used or not ("Delete <title> from the key?"; "…those stitches are deleted too. You can undo
this."). A version is saved first, and the deletion is one undo step — the history is not cleared.

### 7.2 Totals & shopping list (`keyRows`, `index.html:1714`)
- Counts: **full** = cells of thread/combo entries with `st='full'`; **half** = the rest of thread/combo cells;
  **backstitch lines** = number of segments; **beads** = bead cells + combo cells.
- Thread consumption in "stitch-strand units":
  - cross / combo thread: `cells × strands × (0.5 if half else 1)`
  - blend: each part `cells × partStrands × factor`
  - backstitch: `totalSegmentLength × 0.42 × strands` (blend: per part with its strands)
- **Skeins** per thread = `max(1, ceil(units / (3600 × floor(count)/14)))`.
- Threads and beads are aggregated by underlying colour id (blend parts and combo threads count toward
  their base thread) and sorted by library order.
- Display: `To buy · N threads, ≈S skeins`, list `DMC 310 × 2 · …`, bead list `MH 00557 Gold: 12 · …`,
  and the note "Half crosses count as half the thread of a full cross; blend parts count toward each thread."
- *New app:* the counts stay; what to buy is worked out anew — metres, skeins, ease, tails, bases, packs (§15.67).

### 7.3 Fabric & size
- Fabric count change → `P.count`, re-render key, autosave. Fabric colour → `P.fabric`, re-render chart & key.
- Size info: `Grid W × H` · `Finished a″ × b″ (c × d cm)` with `a = w / floor(count)` (1 decimal) ·
  `Cut fabric ≈ (a+6)″ × (b+6)″` (rounded). *New app:* the base, thickness, the design's size, margins and what to cut
  (§15.67).
- **Resize…** modal: width, height (5..1000; a number outside is put back in range when the field is left), anchor "Keep design centred" (offset `floor((new-old)/2)`) or
  "Keep top-left". Cells outside are cropped; backstitch is shifted and segments with any endpoint outside
  are dropped. *Old app:* clears undo history. *New app:* one undo step (a version is saved first); then fits view.
- *New app:* the **Fabric & size** section (§15.32) has three groups — **Fabric** (count, colour, the finished and
  cut sizes) · **Grid size** (Resize… · Extend canvas… · Crop to content, §15.3) · **Numbering** (first column, first
  row, label every 5 or 10, Number from centre, §15.2).

### 7.4 Side panel collapse
`K`, the collapse button or mini-strip expand toggles the panel; the canvas and reference windows re-layout.
*New app:* `K` or the header's ▥ button; there is no mini strip. The panel's width is dragged at its left edge
(§4.2).

---

## 8. Add / edit key entry dialog (`keyDialog`, `index.html:1796`)

> **New app (2026-11-15):** a form docked in the side panel instead of a modal, so the chart and reference
> windows stay visible and usable. Colours are "lines" — one for a single floss, 2–3 for a blend, floss + bead for
> a combo — each with its own strands; one searchable list fills the highlighted line (type a number, Enter).
> Deleting an entry always asks, used on the chart or not, and names it.
> When the form closes, the key list is back where it was scrolled to (and the side panel too) — invisibly, before
> it is drawn. If the list was at its very bottom and an entry was added, it moves on just enough to show it
> (2026-11-16).
> **Kinds (2026-11-30):** only the ones the pattern uses — Cross, then Back, Knot, Floss+bead, Bead when on, and
> **Special ›**, which slides in a picker of special stitches; no selector at all for cross stitch alone (§15.65).
> On the chart an entry becomes only a kind placed the same way (§15.61). The type list below is the old app's.

Wide modal titled **Add to key** / **Edit key entry**.

**Type** segmented control: *Cross stitch*, *Backstitch*, *Bead*, *Floss + bead*.
- When editing an entry that is already used on the chart, the type can only change within the same layer
  (cross ↔ floss+bead); otherwise toast "This entry is already on the chart — only cross stitch ↔ floss + bead can be swapped".
- Switching to Backstitch on a new entry sets strands to 1; switching back resets to `P.strands`.

**Colour area** depends on type:
- Cross / Backstitch: *Single thread* | *Blend* toggle.
  - Single: **thread pick list** (§8.1).
  - Blend editor: 2–3 rows, each a text input with datalist of all DMC + custom threads (`"310 — Black"`;
    parsing uses the part before ` — `, case-insensitive), a strands select (1–3), and remove button (only
    when 3 rows). "+ Third colour" adds a row.
- Bead: **bead pick list**.
- Floss + bead: thread pick list ("Floss") and bead pick list ("Mill Hill bead") side by side (shorter lists).

**Options**:
- Stitch (cross / combo): *✕ Full cross*, *╱ Half cross*, *╲ Half cross*.
- Strands (not for bead, not for blends): 1–6.
- Symbol: button showing the current symbol; toggles a grid of all usable symbols. Symbols used by other
  entries are dimmed with tooltip "Already used — picking it swaps". Default = first free symbol.
  *New app (2026-11-15), compact form:* entry type is one pill switch with short names (Cross · Back · Knot ·
  Floss+bead · Bead; full names on hover); stitch is a row of icon buttons with the chosen name beside it; the colour list is shorter and denser, with "+" for a custom
  colour on the search row. Symbol is one row — the current symbol and the next five free ones (two line styles)
  — plus **All…**, a popover with tabs Basic · Decorative · 123 ABC · + − × (used ones dimmed; picking closes it).

**Preview**: 44 px key icon + title/sub. Shows "Choose a floss and a bead." / "Choose two different threads
for the blend." and disables OK when incomplete (blend needs every slot filled and all distinct).

**Duplicate warning**: if an identical key exists — "Same colour, strands and stitch as <sym title> already in
your key. You can still add it with its own symbol." The OK button becomes "Add anyway"/"Save anyway"; the first
click arms confirmation, second click commits.

**Commit**:
- Blends and combos are deduplicated: an existing `P.blends` entry with the same multiset of `id×n` is reused;
  an existing combo with the same thread+bead is reused; else a new `blend:`/`combo:` id (`Date.now` base36) is created.
- Symbol swap: if another entry already has the chosen symbol, it receives the edited entry's old symbol
  (edit) or the first free symbol (add).
- Edit: replace entry in place (index unchanged → chart follows); moving a used entry to another layer is
  refused; converting to combo clears beads under its cells. Toast "Entry updated — the chart follows".
- Add: append; for cross/combo with strands, `P.strands` = chosen strands; select it; switch to pencil if the
  current tool isn't a draw tool. Toast "Added — draw with it now".

Defaults for a new entry: Cross stitch, single DMC 310, blend slots DMC 310 + DMC 413 (1 strand each),
bead MH 00557, strands = `P.strands` (2), full cross.

*New app:* the types are **Cross · Back · Special · Knot · Floss+bead · Bead**; a special stitch entry also has
**Which** (§15.58), a bead entry **Placement** (in a cell / between cells, §15.14), a knot **wraps**. The blend
finder went with the redesign (2026-12-26).

### 8.1 Pick list (`pickList`, `index.html:1774`)
*New app:* one tab per brand of the pattern (§15.28, §15.30) or the numbered organizer (§15.52); **+ Brand**; **+** on
the search row adds a colour of your own (brand, code, name, colour — §15.28), ✎ changes one, ⧉ duplicates any colour
into one of your own. *Since the redesign (2026-12-30)* one button beside the search has the brand and its series ("DMC", "DMC · Étoile"): its
list is the tree of the Floss and Beads pages — a brand takes all of it, a series only that, and both close the list (opened again, the brand’s
series are under it); the brand again takes the series off; ✕ for a brand the key doesn't use, a field to add one. One brand in the design: the button has only its series, and
isn't there when it has none. Always by number. The rest of this section is the old app.
- Search box. Matching (case-insensitive): code **starts with** query, or name **contains** query, or (beads)
  `"dmc " + dmcEquivalent` starts with query, or series contains query.
- Threads: sort toggle **By number** (DMC first in file order, then customs) / **By colour** (`hue` key).
- Beads: series filter: *All series*, each series with count `Glass Seed (118)`, *My beads* (customs only).
- Rows: swatch (beads round with shading; blends diagonal stripes; combos thread + bead dot), code, name,
  `· ≈ DMC xxx` for beads, series or brand tag. Selected row highlighted and scrolled into view (when no query).
- "Nothing matches." empty state.
- **+ Custom thread / + Custom bead** inline form: Brand (default `Anchor` / `Mill Hill`), Code (required —
  toast "Enter a code"), Name (default `Custom`), colour (default `#7A9CC6`). Creates `custom:<base36 time>`
  in `P.customs` and selects it.

---

## 9. Persistence

### 9.1 localStorage keys
| Key | Content |
|-----|---------|
| `stitchwork.current` | Serialized current project (§9.3), written by **autosave** 600 ms after changes. No refs. |
| `stitchwork.library` | `{ [projectId]: { name, updated (ms), w, h, data: JSON string of §9.3 } }` |
| `stitchwork.refs.<projectId>` | **Legacy / fallback only** — see IndexedDB below. |

**IndexedDB** database `stitchwork` (v1), object store `refs`, key = project id, value = array of serialized
reference windows (§11.4). Used because photos + marks quickly exceed localStorage's ~5 MB.

**New app (2026-11-16): saved patterns and the draft moved to IndexedDB** (database v5). localStorage holds ~5 MB for
the whole site and one 1000 × 1000 pattern is ~1.75 MB, so the library is now in the stores `patterns` (id → file)
and `patternMeta` (id → name, size, date, designer — what My patterns lists without loading every pattern).
- **Moving in**, once, the first time the library is used: every pattern in `stitchwork.library` is copied in (one
  already there and newer is kept); then `stitchwork.libraryMoved` is set. The old key is **kept untouched as a
  backup** and no longer written — only deleting a pattern removes it from there too.
- **Draft**: `{ savedAt, doc }` in the store `drafts` (key `current`) on every autosave, and in `stitchwork.current`
  too while it fits (that write surely finishes when the page closes; a draft too big for it removes the stale small
  copy). On start the newer of the two is used; a bare file in `stitchwork.current` (earlier versions) counts as oldest.

*Since 2.0 (§15.37):* `stitchwork.library` from 1.2.1 and earlier is no longer read; the moving-in step above is gone.

*New app — localStorage keys in use (2026-11-30):* `stitchwork.current` (draft copy), `stitchwork.editedPattern`
(§15.25), `stitchwork.guideSeen`, `stitchwork.tipSeen.<tour>`, `stitchwork.seenVersion` (§9.8–9.9),
`stitchwork.theme`, now `xbird.look` (§15.18), `stitchwork.toolbar` (§15.25), `stitchwork.sideWidth` (§4.2), `stitchwork.panelSections`,
`stitchwork.openSection`, `stitchwork.sectionHeight` (§15.32), `stitchwork.keyView` (§7.1), `stitchwork.checks`
(§15.4), `stitchwork.autofillView` (§15.11), `stitchwork.printOptions` (§15.10c), `stitchwork.patternsView`
(§15.36), `stitchwork.largePhotoOk` (§15.33), `stitchwork.pictureSync`, `stitchwork.accountRevs` (§15.33–15.34),
`stitchwork.readerChecks`, `stitchwork.checkPage` (§15.51), `stitchwork.sections` (a `Section` folded where it shows on its own, `ui/side/Section.tsx`),
`stitchwork.tips` (§15.60), `stitchwork.mySpecials` / `stitchwork.mySpecialsSynced` (§15.62), `stitchwork.myPresets` /
`stitchwork.myPresetsSynced` / `stitchwork.lastPreset` (§15.64).

All storage access is wrapped in try/catch; quota failures are silent except where noted.

**Flush on leave**: on `pagehide` and when the page becomes hidden, the current project is written to
`stitchwork.current` immediately and any pending reference-window save is written, so a refresh right after an
edit loses nothing.

### 9.2 Boot
1. Try to load `stitchwork.current`. 
2. Otherwise create a 60×60 project and seed the **demo** (`seedDemo`, `index.html:2290`): a heart of DMC 321
   (2 str) with DMC 498 (3 str) outline, a blend row (3713 + Ecru), a half-cross row (DMC 310, 1 str),
   three combo cells (DMC 3371 + MH 00557, half), four MH 02011 beads, a backstitch box (DMC 3371, 1 str),
   and an unused DMC 3865 entry.
3. Set up canvas observer, fit, select pencil.

*New app — the demo is a great tit (2026-11-23), then a stork (2026-12-29):* see §15.53. The old app's heart stays in `index.html`.

*New app — automatic saving:* the open pattern is written as a draft 0.6 s after each change (as before), and into
the saved patterns — and the account, signed in — **5 s after editing stops, at least every 30 s** while it goes on
(about a second when another window follows it, §15.34), plus right away when the page is hidden. A pattern that was
just opened, a restored draft, the demo and an untouched new pattern are not saved until they are edited (§15.49).
The status bar says where the work is (§15.25). ⌘/Ctrl+S still saves at once, with a toast.

### 9.3 Native JSON format (v3) (`serialize`, `index.html:1905`)
```json
{
  "app": "stitchwork", "v": 3,
  "id": "p…", "name": "…", "w": 72, "h": 72,
  "count": 14, "strands": 2, "fabric": "#F7F4EC",
  "pal":   [ {"t":"thread","src":"dmc:310","n":2,"st":"full","sym":"▼"}, … ],
  "blends": { "blend:…": {"parts":[{"id":"dmc:3713","n":1},{"id":"dmc:Ecru","n":1}]} },
  "combos": { "combo:…": {"thread":"dmc:718","bead":"bead:02077"} },
  "customs": { "custom:…": {"id","kind","brand","code","name","hex","series"} },
  "s": "0*73,20,4,20,…",   // RLE of stitches
  "b": "…",                // RLE of beads
  "back": [[x1,y1,x2,y2,k], …],
  "refs": [ … ]            // only in file exports (§11.4)
}
```
- `pal` is **compacted**: null entries are removed and indices remapped (file index = position + 1; index 0 implicit).
- RLE: comma-separated tokens `value` or `value*count`.
- **Load** (`load`): rejects if `app !== 'stitchwork'` or no `w` ("Not a Stitchwork pattern file").
  Defaults: count 14, strands 2, fabric `#F7F4EC`. Normalises symbols (`symNorm`). Drops malformed backstitch.
  **v1 compatibility**: `pal` items `{id, sym}` → bead entry if the id is a bead, else thread full cross with
  `n = d.strands||2` (or `null` for blends).
- After load: refresh palette, clear chain & undo, sync header/fabric inputs, rebuild datalists, render key,
  keep the previously active index if still valid else select the first entry, fit, then switch reference
  windows to this project (from the file's `refs` if present, otherwise from localStorage).

### 9.4 Library: Save / Open / New
*New app:* there is no Save button and no Open dialog. **Open…** (Pattern ▾, signed in) goes to My patterns
(§15.36); signed out there is one pattern (§15.37). **New** is the New dialog of §15.63 (name, size 80 × 80 by
default, fabric, presets, and what the pattern uses); replacing an edited pattern signed out asks "Keep this pattern?" (§15.25). The
list below is the old app.
- **Save** (button or Ctrl/⌘+S): `P.name` from the input; body `{name, updated, w, h, data}`.
  If `data.length > 240000` → toast "Pattern is too large to save online — use Save to file" and abort.
  Cloud first if available (§9.5) → "Saved “name” to your account" and status `Saved HH:MM`; quota error →
  "Storage is full — delete an old pattern first". Otherwise `stitchwork.library[P.id]` → "Saved “name” in this
  browser"; on failure "Could not save here — use Save to file instead".
- **Open** modal "Open a pattern": lists cloud items (ordered by `updated` desc, limit 200, 10 s timeout →
  "Couldn’t reach your saved patterns right now.") merged with local items (local only if id not in cloud),
  sorted newest first. Each row: name, `W×H · <locale date time>` (+ ` · this browser` for local), delete 🗑
  (no confirmation; toast "Deleted"). Click → load, toast "Opened “name”". Empty: "No saved patterns yet. Use Save to keep your work."
- **New** modal: Name, Fabric (11/14/16/18 ct), Width, Height (80×80 default, 5..1000; a number outside is put back in range when the field is left; W and H letters before the fields), checkbox
  "Start with the same key (threads, beads, symbols)" (unchecked by default) — copies `pal`, `blends`, `combos`, `customs`.
  Warning "Unsaved changes to the current pattern will be lost — save first if you want to keep it."
  New project gets a new id; `strands` carried over.

### 9.8 Quick-start guide (new app, 2026-11-14)
A guided tour for making a **перенабір** (an e-copy of a paper chart). It opens by itself on the **first visit only**
(flag `stitchwork.guideSeen` in localStorage, set as soon as it opens, so a reload never shows it again) and any time
from **☰ ▸ Quick start guide** (uk: "Як зробити перенабір"). Signed in, that it was seen is remembered in the account
too (2026-12-23), so it doesn't open again on another device.
- The screen is dimmed except for the elements the step talks about (pulsing outline). When a step is about a menu
  option, the guide **opens the menu (and its submenu) itself** and outlines that option; open menus stay undimmed.
  The card (460 px, roomy) sits beside the highlights — right, left, below or above, never on top of them — with the
  step counter, a title, **2–4 short bullet points**, sometimes a tip, and Skip / Back / Next. Names of buttons and
  options are **highlighted** in the text. Keys: → or Enter next, ← back, Esc closes (and closes the menu).
- Steps (messages `guide.*`): welcome · 1 New pattern — Pattern ▾ ▸ New ▸ Blank pattern, the size, the fabric (tip:
  From a PDF chart / From an .oxs file) · 2 the key — + Add (tip: the paper key in References ▸ Open in a
  window…) · 3 chart behind the stitches — References ▸ Put behind the chart…, 4 corners, trace; a scan beats a photo
  (tip: the edit-image button / U and its frame) · **4 Autofill** — stitch a few cells of each symbol, Autofill
  (Shift+F), click the lined-up block, Accept or Decline (tip: only what it's sure about; check the result) · 5 Colour /
  Both / Symbols · 6 undo, hold Alt/⌥ to pick, S to select / copy / paste / move, Override (O) (tip: the ⌨ button) ·
  7 automatic saving; download the .xbird now and then when signed out · 8 Versions (🕘 in the side panel's bar) ·
  9 Pattern info (name, author) and Pattern ▾'s Export items · 10 Does your app read it? (☰ opened on the item, **Open the
  check**) · Voilà.
- Highlight targets are `data-guide` attributes (menu, app-menu, add-key, views, toolbar, tool-<id>, override,
  underlay-edit, side-<section>, saved, match-bar …); a missing target (e.g. side panel hidden) just isn't
  highlighted.

### 9.9 Feature tips, app versions, "What's new", .xbird format version (2026-11-15)
- **Feature tips** — one-step or two-step tours (same look as the guide, labelled "Tip"), each shown **once**, right
  after the feature is first used and only when nothing else is open (key `stitchwork.tipSeen.<tour>`;
  signed in, remembered in the account too):
  - *Image behind the chart* — after the first one is added and the straighten dialog is closed: highlights the
    edit toggle in the zoom box (frame, ↺ ↻, Ctrl/⌘+Z).
  - *Photo window* — after the first window is opened: what to put there (the key, or the chart scan instead of the
    canvas), then highlights the window's **Marker** and **Shade stitched** buttons.
  - *Key symbols* (2026-11-16) — the first time the form is opened to add an entry (not to edit one): every entry has
    a symbol (the row, All…); draw your own with the pencil when none matches the paper chart; most useful with
    Autofill, which works best when every symbol looks exactly like the paper chart's. Outlines the symbol row and the
    draw button.
  - *Autofill* (2026-11-16) — the first time it is picked, three steps: before you start (a key, the image behind the
    chart, a few cells of each symbol stitched by hand — Autofill only sees the symbols it has learned from them; tip:
    make every symbol look exactly like the paper chart's, drawing your own where needed);
    line the block up first (image editing, U); helpful, not perfect (only what it's sure about, may still be wrong,
    check every block, it gets better as you mark).
  - *Autofill's results* (2026-11-16) — the first time it shows what it found: the bar (faint suggestions, Accept /
    Enter, Decline / Esc, advice on Decline), then **Symbols only** and the hold-to-see-under eye.
  - *Your own threads and beads* (signed out, the first time one is made — §15.39) and *Will your app read this
    .oxs?* (after the first .oxs export — §15.51).
- **App version** = `package.json` `version` (semver). **☰ ▸ What's new** lists the user-facing release notes
  (`src/core/release/changelog.ts`, uk + en). It opens by itself once after an update (`stitchwork.seenVersion` older
  than the app's version); brand-new users don't get it (the intro guide instead); signed in, the version seen is
  remembered in the account too. Release steps:
  `.claude/skills/release/RELEASING.md`.
- **.xbird format version** — every downloaded file has `"xbird": 1` (`XBIRD_VERSION`); files without it are 1. A file
  with a higher number (from a newer app) is refused with "made by a newer version — reload the page". Breaking
  changes need a version bump plus a migration step — see `.claude/skills/release/RELEASING.md` "Compatibility rules".

### 9.6 Image store (new app, 2026-11-14)
The single-file app kept pictures as base64 data URLs inside its records (reference windows: photo and marks), so
every window move or marker stroke rewrote megabytes, and photos were re-compressed when added. The new app:
- IndexedDB store **`images`** (database version 4): `id → { blob, created }`. The id is a content hash
  (`img:` + the first 16 bytes of SHA-256, hex), so the same picture is stored once.
- Records refer to pictures by id: reference windows `{ image, marks, … }`, the underlay `{ image, straighten.source }`.
  Marks are stored as a PNG when they change (end of a stroke, undo, clear) — not on window moves.
- Pictures nobody refers to any more (closed windows, replaced underlays, old marks) are deleted 10 s after start-up,
  except ones saved within the last hour (their record may not be written yet).
- **Migration:** records written by earlier versions (data URLs in `src` / `marks`, also the old localStorage
  `stitchwork.refs.<id>` copy) are moved into the image store the first time they are read, and rewritten.
- Pattern files (`.xbird`, §9.7) are unchanged inside: pictures still travel inline as data URLs (`refs[].src`, `refs[].marks`,
  `underlay.src`, `underlay.straighten.src`) and are stored as Blobs when the file is opened.

### 9.7 Pattern files: `.xbird` (new app, 2026-11-14)
Our own file is downloaded as **`<pattern name>.xbird`** (`text/plain`). The contents are the same native text format
as before (v4, §9.3, plus `refs` and `underlay`) — only the extension and type changed, so the file reads as "a
пташечка pattern" rather than a generic data file. The interface never says "JSON".
- Opening (file chooser, drag and drop) accepts `.xbird`, `.oxs`, and older `.json` / `.xml`; files are told apart
  by content (XML → OXS), not by extension, so a renamed file still opens.
- Optional fields added since, absent meaning what it always did: the layers `part`, `knots`, `amb` (§15.13,
  §15.14, §15.5) and `specialStitches` (§15.58), `underlay`, `meta`, `grid`, `spent`, `samples`,
  `brands` / `onlyBrand` / `beadBrands` / `onlyBeadBrand` / `noBeads` (§15.31), `specialsOn` / `specialDefs` (§15.58),
  `noPartials` / `noKnots` / `noBack` (§15.63), `versions`, `saved` (§15.43). The special-stitch and "uses" fields
  (2.4.x → next) are optional too: older files open as before.

### 9.5 Optional Claude-runtime capabilities (`index.html:1930`)
*Old app only.* The new app has none of this: the account is its own (§15.23), and every download is a standard
browser download (the fallback with Copy is kept for when that fails).
If `window.claude.use` exists, the app requests `db`, `user` and `downloads`:
- `cloud = db.collection('data/users/' + userId)`, documents keyed by project id, same body as the local library.
- `downloads.save({filename, data})` is used for all exports (§10).

Outside the Claude runtime (`downloads` is `null`) exports use a standard browser download (`downloadFile`):
a `Blob` with the right MIME type (`application/json`, `application/xml`, `text/csv;charset=utf-8` with a UTF-8
BOM so Excel shows symbols correctly, `image/png`) and a temporary `<a download>`; toast "Downloaded <filename>".
Only if that throws does the old fallback modal appear ("Downloads aren’t available here…" with textarea + Copy,
or for PNG "right-click the image to save it").

---

## 10. Export (`doExport`, `index.html:1976`)

File base name `safeName()` = `P.name` with characters other than `\w`, `-`, space removed, trimmed, spaces → `-`;
fallback `pattern`.

| Menu item | Output |
|-----------|--------|
| Chart image — colour + symbols (PNG) | `<name>-chart.png`, mode `both` |
| Chart image — symbols only, for printing (PNG) | `<name>-chart.png`, mode `sym` |
| Preview image — colour blocks (PNG) | `<name>-preview.png`, mode `color` |
| Shopping list (CSV) | `<name>-shopping-list.csv` |
| OXS — Open Cross Stitch | `<name>.oxs` |
| Stitchwork pattern file (JSON) | `<name>.json` (= §9.3 **plus** `refs`) |
| Load a .json or .oxs file… | opens file picker (§12) |

**Save to file** button opens a chooser modal with the JSON and OXS options and their descriptions.

*New app — Pattern ▾, under its EXPORT heading* (§15.45, §4.1): PDF chart to print (§15.10b–c) · PDF for Pattern Keeper (§15.10) · Chart
images (PNG) ▸ colour + symbols / symbols only / symbols for printing, some in colour · Preview images (PNG) ▸ colour
blocks / stitched · Shopping list (CSV) · Open Cross Stitch file (.oxs). The work file is **Pattern ▾ ▸ Download work
file (.xbird)…** (`<name>.xbird`, §9.7), which first asks "Work file or .oxs?". Opening files is in Pattern ▾ (Open
.xbird work file…, New ▸ From an .oxs or .xsd file…, From a PDF chart…), not in Export.

### 10.1 PNG chart (`chartCanvas`, `index.html:1989`)
- Cell size: colour mode `clamp(floor(2400/max(w,h)), 4, 12)`; chart modes `clamp(floor(4800/max(w,h)), 16, 24)`.
- Margin `M`: 16 (colour) / 40 (charts). White background, fabric (or white) under the grid.
- Stitches, beads drawn as on screen (symbols always, since z ≥ 16). Chart modes add thin grid `rgba(0,0,0,.3)`,
  bold 2 px grid every 10 and border, column/row numbers every 10, red centre triangles.
- Backstitch on top.
- **Symbols for printing, some in colour** (Pattern ▾ ▸ Chart images ▸ "Chart image — symbols for printing, some in colour", file `…-chart-print.png`, 1.3.1): the symbols-only chart with exactly the PDF symbol chart's inks (`symbolColours`, §15.10b) — a few entries red, green or blue where many different symbols mix; the key shows the same inks.
- Chart modes append a **key** below: heading `"<name>  —  key"` (Fraunces 20 px), then used entries only in
  columns of 420 px (`keyCols = max(1, floor((w*z + 2M - 40)/420))`), 34 px rows: 26 px icon with border, title,
  and `sub (count)` truncated to 58 chars.
- Canvas width = `max(w*z + 2M, 420 + 2M)` for charts.
- **Stitched preview** (Pattern ▾ ▸ Preview images ▸ Preview image — stitched): the colour preview with crosses as embroidered thread —
  a full cross covers ~95% of its cell (each leg 0.39 of the cell either side of its diagonal, cut at the cell's
  edges); each leg two twisted strands, shaded round across; the top leg (╲) brighter, casting a soft shadow on
  the bottom one (╱), which sits a little in shade; half crosses one leg, lit like a top leg. A faint hole at every cell corner of the fabric. Beads, partial
  stitches, backstitch and knots as in the colour preview. Cells `clamp(floor(3600/max(w,h)), 10, 28)`, file
  `<name>-stitched.png`.
- Every PNG ends with the footer line of the CSV and PDFs, in the interface language: "Generated by пташечка ·
  https://www.x-stitch-bird.app/en" / "Створено в застосунку пташечка · …/uk" (12 px, 28 px strip below).

### 10.2 CSV
All fields double-quoted (`"` escaped as `""`), `\n` line endings:
```
"Symbol","Item","Details","Count"
"▼","DMC 310","Black · 2 strands · full cross","123"   ← one row per USED key entry
                                                          (blank line)
"To buy"
"","DMC 310","Black","2 skeins"
"","MH 00557","Gold","12 beads"
```

### 10.3 OXS export (`toOXS`, `index.html:2020`)
XML, `UTF-8`. Structure:
```
<chart>
  <format comments01…comments13 (fixed text; "Exported by Stitchwork")/>
  <properties oxsversion="1.0" software="Stitchwork" software_version="1.3"
     chartheight chartwidth charttitle author="" copyright="" instructions=""
     stitchesperinch stitchesperinch_y (= floor(count)) palettecount (= items excl. cloth)/>
  <palette>
    <palette_item index="0" number="cloth" name="cloth" color=fabric … comments="aida" strands="2" symbol="0" …/>
    <palette_item index="n" number name color printcolor blendcolor comments strands symbol="n"
                  dashpattern="" bsstrands bscolor> [<blend number name color strands/>…] </palette_item>
  </palette>
  <fullstitches> <stitch x y palindex/> … </fullstitches>
  <partstitches></partstitches>
  <backstitches> <backstitch x1 y1 x2 y2 palindex objecttype="backstitch" sequence/> … </backstitches>
  <ornaments_inc_knots_and_beads> <object …/> … </ornaments_inc_knots_and_beads>
  <commentboxes></commentboxes>
</chart>
```
Rules:
- Only **used** key entries are exported. Each non-bead key entry = its own palette item (so the same thread at
  2 strands and 1 strand become two items). Bead colours are de-duplicated by bead id.
- Thread: `number`=code, `name`=name + `" (backstitch)"` / `" (half cross)"` suffix, `strands`=n, `comments`="".
- Blend: `number`=codes joined `+`, `name`=`"Blend 1x3713 + 1xEcru"` (+suffix), `color`=mixed hex,
  `blendcolor`=hex of 2nd part, `strands`=sum, `comments`="blend", `<blend>` children per part.
- Combo: `number`=`beadCode+threadCode` (e.g. `00557+310`), `name`=`"00557 + 310"`, `color`=thread,
  `blendcolor`=bead, `strands`=n, `comments`="blend", `<blend>` children: bead (1 strand), thread (n).
- Bead: `number`=code, `name`, `color`, `strands=1`, `comments`=`"bead <series>"`.
- Full crosses → `<stitch>`. Half crosses → `<object objecttype="tent" direction="2">` for ╱, `"1"` for ╲.
  Beads → `<object x1=x+0.5 y1=y+0.5 objecttype=…>` where type is `bead3mm` (Size 8), else `bead` — *since
  2026-11-23 Petite Glass, Size 6 and Pebble are plain `bead` too (they were `bead2mm`, `bead5mm`, `bead6mm`, which a
  reader app skipped, leaving the colour in its key as floss with 0 stitches; this app still reads them).* Combo beads are **not** emitted as separate objects.
- Attribute values XML-escaped (`& < > "`). Colours upper-case hex without `#`.

---

## 11. Reference photo windows (`index.html:2156-2281`)

Floating, draggable, resizable windows layered over the app (multiple allowed). Opened via **+ Reference**
(file picker) or by image→pattern with "keep as reference".
*New app:* opened from the side panel's **References ▸ Open in a window…**, by dropping a picture or PDF and choosing
*Floating photo window*, by image → pattern with "keep as reference", and by a PDF chart read in (§15.48). A window can
hold a PDF, page by page (§15.41). The photo is kept **as it came** (§15.33), not as a 1600 px JPEG; the marks layer is
at most 2400 px. Closing a window **deletes its picture** from the pattern and asks first, always ("Delete the picture
“name”?"); hiding it is References ▸ Hide.

### 11.1 Window state
`{id, name, src (JPEG data URL, longest side ≤ 1600 px, q=0.86, white background), x, y, w (≥240), h (≥170),
min (minimised), op (opacity 0.3–1), view {s, tx, ty}, tool 'pan'|'marker'|'eraser', color (#16A34A),
size (4|8|14|24|40 px, default 14), grid (bool), showSt (bool), marks (PNG data URL or null)}`.
New windows cascade from the stage's top-right (28 px offset per window).

### 11.2 Window chrome
- Header: drag handle `⠿`, title (double-click → inline rename; Enter commits, Esc cancels), opacity slider,
  minimise `—` (hides toolbar/body), close `✕` (confirm "Close “name”? Its marks will be deleted too." if it has marks).
- Toolbar: Pan, Marker, Eraser, colour, size, Undo mark (≤ 6 levels, image-data snapshots), | Grid overlay,
  Show stitched squares, Fit photo, Clear marks (confirm).
- Resize grip bottom-right. Clicking a window brings it to front. Windows are clamped to the viewport
  (at least 80 px visible horizontally, header inside vertically) on move/resize and on window resize.

### 11.3 Canvas behaviour
- Photo drawn with pan/zoom (`view`); right/middle drag or Pan tool pans.
- *New app (2026-11-16):* the wheel works **as on the chart** (§5.1, one shared rule): a trackpad pinch, Ctrl/⌘ +
  wheel or a real mouse wheel zooms around the cursor (scale 0.02–40); two fingers on a trackpad move the photo;
  Shift + wheel moves it sideways. The window takes the gesture itself, so the browser never zooms or scrolls the
  page — also after the window was minimised and opened again.
- Marker draws round strokes on a separate full-resolution `marks` canvas (line width = size / scale);
  eraser uses `destination-out`. Marks are displayed at 50 % opacity.
- **Show stitched** shades every cell that has a stitch or bead with `rgba(181,69,47,.38)`, mapping the pattern
  grid onto the whole photo (`cellW = imgW / P.w`, `cellH = imgH / P.h`).
- **Grid overlay**: pattern grid over the photo (minor lines when cells ≥ 4 px on screen, major every 10 and border);
  shows `Column X · Row Y` for the pointer on the photo; and **mirrors the chart hover**: the hovered chart cell is
  outlined in accent with dashed crosshair lines.
- Re-rendered whenever the chart changes or (for grid windows) the hover cell changes.

### 11.4 Persistence
- Any change → debounced 700 ms save to IndexedDB `refs[P.id]` (+ autosave); an empty list deletes the record.
  If IndexedDB fails, falls back to localStorage `stitchwork.refs.<P.id>`; if that fails too, warn once:
  "Reference photos are too big to remember in this browser — use Save to file (.json) to keep them".
  After a successful IndexedDB write the legacy localStorage key is removed (one-time migration).
- Switching project saves pending refs, removes all windows, and restores the new project's refs (from the
  loaded file's `refs` if any, else IndexedDB, else legacy localStorage). Restoring is async; until it finishes
  saving is disabled (`refsReady`) so an empty window list can never overwrite stored refs, and a stale restore
  is discarded if another project was opened meanwhile.
- Saved marks are drawn back in asynchronously; until they are (`marksReady`), serialization re-uses the stored
  marks data URL instead of reading the still-empty canvas (this used to wipe marks on refresh).
- Included in JSON file exports as `refs`. Not included in the library body or `stitchwork.current`.

---

## 12. Import

### 12.1 Load file (`#fileJson`, accepts `.json,.oxs,.xml`) — `loadPatternFile`
A leading UTF-8 BOM is stripped. Content starting with `<` → OXS import; otherwise JSON `load`. Success toast
"Loaded <filename>" (+ OXS report), failure toast "Couldn’t read that file — it should be a Stitchwork .json or
an .oxs". Then autosave.
*New app:* Pattern ▾ ▸ Open .xbird work file… (and New ▸ From an .oxs or .xsd file…, §15.46, §15.56) reads `.xbird`,
`.oxs`, Pattern Maker `.xsd` and older `.json`, told apart by content. Failure: "Couldn’t read that file — it should be
a .xbird pattern, an .oxs or an .xsd". Opening a .xbird of a pattern already here asks first (§15.43).

**Drag & drop** anywhere on the window: while files are dragged over, a full-window dashed overlay reads
"Drop a .json or .oxs pattern, or a picture". On drop:
- a pattern file (`.json/.oxs/.xml` extension or json/xml MIME) → `loadPatternFile` (takes priority if several files);
- else an image → modal "What should this picture be?" with *Cancel*, *Open as reference* (reference window, §11)
  and *Turn into pattern* (image → pattern dialog, §12.3);
- else toast "Drop a .json or .oxs pattern, or a picture".

*New app:* the overlay and toast read "Drop a .xbird or .oxs pattern, or a picture". A pattern file (.xbird, .oxs,
.xsd) opens as above; a picture asks "What should this picture be?" — *Floating photo window* · *Image behind the
chart* · *Turn into pattern*; a PDF the same without *Turn into pattern* (§15.41).

### 12.2 OXS import (`fromOXS`, `index.html:2061`)
- Requires `<properties>` with positive `chartwidth`/`chartheight`. Title → name (default "Imported pattern").
  `stitchesperinch` → count, coerced to 14 unless one of 11/14/16/18.
- Palette item `index="0"` or `number="cloth"` → fabric colour.
- **Code resolution** (`oxsResolve`): strip prefixes `DMC`, `Mill Hill`, `MH` (with optional `-:#`). Threads: DMC
  lookup case-insensitive, also with leading zeros stripped; aliases `blanc`/`wht` → White. Beads: numeric codes
  zero-padded to 5 digits. Unknown → a new custom colour (brand `Thread`/`Bead`, colour from file or `#999999`).
- Palette item classification:
  - 2 parts (from `<blend>` children or `number` containing `+`) where exactly one is a 5-digit bead code → **combo**.
  - ≥ 2 `<blend>` children → **blend** (strands per part, min 1).
  - otherwise single thread; strands clamped 1–6 (default 2), `bsstrands` for backstitch (default 1).
  - If any `<object objecttype="bead…">` uses this palindex → also resolved as a bead.
- Key entries are created on demand via `keyFor` (re-uses identical entries): per palette item and usage
  (full / half / halfb / back / bead).
- Stitches:
  - `<fullstitches><stitch>` → full cross.
  - `<partstitches><partstitch>` direction 3 → ╱ half, 4 → ╲ half; other directions (quarters) → full cross only
    if cell empty, counted as "simplified".
  - `<object objecttype="bead*">` → bead at `floor(x1), floor(y1)`; `"tent"` → half (direction 1 → ╲, else ╱);
    other objects counted as simplified.
  - `<backstitch>` with objecttype `backstitch` → segment; others/NaN → simplified.
- Report suffix: `"N quarter stitches or ornaments simplified or skipped"`.

### 12.3 Image → pattern (`importDialog` / `convertImage`, `index.html:2120-2154`)
Modal "Turn a picture into a pattern" with live preview canvas (pixelated, scaled ≤ 500×300) and
`W × H stitches · N colours`. Inputs (recompute on change):
- Width (stitches) 10 up to 1000, less for a tall picture so the height stays within 1000; default `min(100, imageWidth)`; height = `round(imgH/imgW × width)`.
- Max colours 2–60, default 20.
- Use: *DMC threads* | *DMC + my blends* (blends already in the current project are candidates).
- Background: *Stitch everything* | *Leave lightest colour unstitched*.
- Checkbox "Keep the photo open as a reference window (with the stitch grid)" (default on).

Algorithm:
1. Draw image scaled to `w×h` (high-quality smoothing).
2. For each pixel with alpha ≥ 128: nearest candidate by ΔE76 in Lab (results cached by 6-bit-per-channel RGB key).
   Transparent pixels stay empty.
3. While distinct colours > K: remove the least-used colour; reassign its pixels to the nearest remaining colour.
4. "Leave lightest": remove the colour with the highest L\*.

On **Create pattern**: a **new project** "Image pattern" (count 14, strands = current `P.strands`, blends copied)
is created; each colour becomes a full-cross thread entry (strands = `P.strands`, `null` for blends).
Toast "Pattern created — N colours". Optionally opens a reference window with the photo and grid enabled.

---

## 13. Messages (user-facing strings)

All toasts/modals listed in the sections above should be kept verbatim; they are part of the UX.

---

## 15. Features beyond the original app, and the backlog

> Brainstormed 2026-11-14 with **e-pattern mappers** in mind: people who turn paper charts into faithful digital
> copies. Constraints for all of it: plain JS in the browser, no server, **no AI / ML**.
> The sections below keep their numbers (code and ARCHITECTURE refer to them). Sections marked *implemented*
> describe how the app works; what is still open is in **`docs/BACKLOG.md`** (§15.0). Cleaned up 2026-11-16;
> the backlog moved out 2026-11-18.

### 15.0 Backlog — moved to `docs/BACKLOG.md`
This file describes what is built. What is still open — ranked by effort, with the details that were here (§15.8's
remaining brands, §15.19–15.22, §15.27, the ideas of §15.12 and the stash, §16) — is in **`docs/BACKLOG.md`**
(items B1–B28), reviewed against the code 2026-11-18.

Implemented: §15.1 metadata, §15.2 numbering and Go to cell, §15.3 transforms and mirror modes, §15.4 chart checks
(empty cells, lone stitches, near symmetry), §15.5 ambiguous marks, §15.6 selection, §15.7 snapshots, §15.8 in part
(brands per pattern, Anchor and Madeira — §15.28), §15.10 / §15.10b PDFs, §15.11 symbol matching in a block, §15.13
fractional stitches, §15.14 French knots, §15.15 underlay, §15.16 highlighting, §15.17 work time, §15.18 themes,
§15.23 accounts and cloud storage (with §15.25–15.40: signed in / out, My patterns, threads and beads, pictures in
the account, live editing, limits, the account page), §15.24 Mill Hill Treasures, §15.28–15.31 brands and own
threads & beads, §15.32–15.50 (layout, PDFs as references and as charts, .oxs round trip, installing as an app),
§15.51 the reader check, §15.52 the numbered organizer, §15.53 the landing page, §15.54–15.55 usage counts and the
Stats page, §15.56 `.xsd` import, §15.57 the Floss and Beads pages, §15.58 special stitches, §15.59–15.60 help pages
and the tip of the day, §15.61 swapping kinds on the chart, §15.62 the Stitches page, §15.63–15.64 what a pattern uses
and presets, §15.65 the key form showing only that, §15.66 How to stitch in steps, and the drawn symbols of §2.5.

### 15.1 Pattern metadata (implemented)

> *Checked against the OXS spec (2026-11-14):* OXS `<properties>` has only `charttitle`, `author`, `copyright` and
> `instructions` for text info (plus size, stitches per inch, palette count, software). We write the pattern name,
> the designer (as author), copyright and instructions; Хрестики shows the name and author. The **Pattern info**
> dialog therefore shows those four first ("Goes into the .oxs file", with the pattern name editable there too)
> and folds the rest — publisher, source, year, issue/page, digitised by/on, notes — under "More — kept only in your
> .xbird file". The "Designer" field is labelled "Author (designer)".
- `P.meta` holds optional strings: `designer`, `publisher`, `source` (book / magazine / leaflet title),
  `sourceYear`, `sourceRef` (issue, page, chart number), `copyright`, `notes` (e.g. "mapped with permission"),
  `instructions` (multi-line), `mappedBy`, `mappedDate`.
- UI: a **Pattern info…** button next to the pattern name opens a form modal. Empty fields are fine.
- Where it shows up:
  - JSON (`meta`).
  - OXS: `author` = designer, plus `copyright` and `instructions` (all currently written as `""`, §10.3).
    OXS import reads them back.
  - PNG chart: a second heading line, `Designer · © …`.
  - CSV: a "Pattern info" block **appended at the end**, so the first row stays a clean header.
  - PDF cover page (§15.10).
  - **Open** list: the designer is shown under the name.

### 15.2 Grid numbering + Go to cell (implemented)
- `P.grid = { x0: 1, y0: 1, label: 10 }` sets the number of the first column and row, and the ruler label
  interval (10 or 5). An option **Number from centre** labels the centre cell `0` and counts outwards, which some
  publishers do.
- Major grid lines stay 10 cells apart and **align with the numbering**.
- Used in the rulers, the status bar, the PNG/PDF exports, and the reference-window grid read-out.
- **Go to cell** (Ctrl/⌘+G): type `col, row` in the paper's numbering. The chart centres on that cell and
  flashes it.

### 15.3 Whole-chart transforms & mirror modes (implemented)
*Where (2026-11-24):* the header's **Transform ▾** has the flips, rotations and Mirror from centre…; **Crop to
content**, **Extend canvas…** and **Resize…** are in the side panel's Fabric & size ▸ Grid size (§15.32).

A **Transform ▾** menu (or a section in Fabric & size) with:
- **Flip horizontal** and **Flip vertical**.
- **Rotate** 90° clockwise, 90° counter-clockwise, 180°. A 90° rotation swaps `w`/`h`.
- **Mirror from centre**: copy left → right half, right → left, top → bottom, bottom → top, or top-left quarter →
  all four. With an odd size, the centre column/row is kept. Confirm first if the target half already has stitches.
- **Crop to content** (bounding box of all layers plus a margin) and **Extend canvas** (add N cells on each side
  separately, which Resize can't do).
- Each operation is **one undo step** and doesn't clear history.

Rules:
- **Half-cross direction — flips and rotations.** Direction is stored on the key entry (`st`), not on the cell. A
  **Flip** or a 90° **Rotate** turns ╱ into ╲, so the cell is re-pointed to a key entry with the same colour and
  strands and the opposite direction (`sameKey`). If none exists, one is created with the next free symbol, and a
  toast reports "N new key entries for mirrored half crosses". 180° keeps the direction.
- **Half-cross direction — mirroring.** **Mirror from centre** and **mirror drawing** do *not* change direction:
  the mirrored cell gets the **same key entry** (same direction, same symbol), and no key entries are created.
  Only positions are mirrored (cells, backstitch and knot points, partial-stitch corners).
- **Backstitch.** Coordinates are transformed (e.g. `x → w − x`). Beads and ambiguous marks (§15.5) move with
  their cells.
- **Mirror drawing mode.** The mirror button cycles: off → ↔ (vertical axis, current behaviour) → ↕ (horizontal
  axis) → 4-way. The guides are drawn for each active axis. Mirrored half crosses keep the same entry and
  direction (rule above).

### 15.4 Chart checks (implemented 2026-11-16)
A **Chart checks** section in the side panel (collapsible like the others, closed at first) that looks for likely
mistakes in a copied chart. It runs on demand, never by itself, and never changes the chart.

**Choosing checks** — every check is **opt-in** (all off at first); the choice and options are remembered in the
browser (`stitchwork.checks`):
- **Empty cells** — holes in the stitching: a group of **1 to N** empty cells (N = 1, 2, 3 or 10; default 3) that touches no
  other empty cell, and not the chart's edge. "Empty" means no cross, half cross, partial stitch or bead; the
  groups are 8-connected (cells touching at a corner belong together), so a gap in a diagonal line of empty cells
  is not reported. Typical cause: a cell skipped while copying.
- **Lone stitches** — a group of **1 to N** stitches (N = 1–2, default 1) of one colour with no other stitch of that
  colour around it (8 neighbours). Same colour = same thread or blend, whatever the stitch type or strands. Options:
  *also when it stands alone on empty fabric* (off: by default only stitches inside other stitches are reported,
  where a stray cell is most likely a typo). Beads are not checked.
  *Options laid out and a wider reach (2026-11-23):* with the check ticked, three labelled lines under it —
  **Group size** (*a single stitch* / *up to 2 stitches together*), **None of its colour** (*touching it* — the 8 cells
  sharing a side or a corner, as before — / *within 2 cells* / *within 3 cells*: no stitch of that colour in the
  5 × 5 or 7 × 7 square around each cell of the group), and the *alone on empty fabric* tick — **on at first** since
  2026-11-23 (a stray stitch on bare fabric is as likely a typo; untick it for scattered designs). Remembered with the
  other options (`lone.reach`, 1 at first); a choice saved earlier stays as it was.
- **Near symmetry** — for designs that are symmetric left–right or top–bottom: the app looks for the mirror axis
  near the middle (within 5 cells, on a grid line or through a cell's middle) where most mirrored pairs of cells
  match. If 90–99.9% match, the pairs that don't are reported (both cells); a half cross matches its mirror image
  (╱ ↔ ╲), as in §15.3. Designs that are clearly not symmetric (below 90%) report nothing.
  *Backstitch too (2026-11-23):* each line is checked against its mirror image (same place mirrored, same thread);
  a mirrored pair of lines counts as one pair, a line on the axis as its own pair. A line without its twin is
  reported as the cell at its middle (a line on a grid line: the cell on its side towards the axis) ↔ that cell's
  mirror.
  *Beads and knots too (2026-11-23):* beads in cells are compared cell by cell like crosses (a pair of cells with a
  bead on either side is one pair); beads between cells and French knots like backstitch — the same entry at the
  mirrored point; one without its twin is reported as the cell at that point ↔ its mirror.

**Run checks** (disabled until a check is chosen) lists what was found.

**Results**
- **Grouped by check**: "Empty cells · 4", "Lone stitches · 12", "Near symmetry (left–right) · 3"; each group can
  be folded. Each finding is one line in the chart's own numbering ("Column 12, row 40", "2 cells", for symmetry
  "Column 12, row 40 ↔ column 49, row 40").
- **Stepping through**: ‹ and › step through all findings in order, with "3 / 19" between them; clicking a line
  jumps to it. The chart centres on the finding (zooming in if needed, as Go to cell) and draws a ring around it;
  all other findings show a thin outline, so clusters are visible at a glance.
- **Ignore** (✕ on a line) hides a finding for this session.
- After the chart changes, the results stay but a note says "The chart has changed — run again"; nothing is
  re-run behind your back.
- Nothing is stored in the pattern or its file.

**Not checked (yet)**: partial stitches in near symmetry; knots and beads in the other checks; unused or rarely used key entries — BACKLOG B8.

### 15.5 Mark cell as ambiguous (implemented)
Hard requirement: **no footprint when unused**. There is no toolbar button, no panel, no prompt, and no change to
any existing behaviour.
- `A` toggles the mark on the hovered cell. There is no free-text note in v1 — just the flag.
- Display: a small accent corner triangle in the cell's top-right, drawn at `z ≥ 6`. Marks never affect painting,
  fill, the picker, counts or totals, and the mark stays when the cell is painted (the mapper may paint a best
  guess and come back later).
- Status bar: `⚑ N ambiguous` appears **only when N > 0**. Clicking it (or `Shift+A`) jumps to the next mark.
  Hovering a marked cell adds "marked ambiguous" to the cell labels. **Clear all marks** is in a small popover on
  that status item.
- Data: `P.amb` = sorted array of cell indices. It is in JSON v4 and in undo snapshots, and is remapped by resize,
  transforms and selection moves. It is **never** exported to PNG, PDF, OXS or CSV.

### 15.6 Selection, copy/paste, move, flip/rotate (implemented)
**Making a selection**
- **Select** tool (`S`): drag a marquee; Shift+drag adds to the selection.
- **Magic wand** (`W`): click to select contiguous cells of the same key; Shift+click selects every cell of that
  key.
- Ctrl/⌘+A selects all; Esc, Ctrl/⌘+D or the **Deselect** button on the selection bar removes the selection
  without changing anything.
- The selection is a cell mask drawn with marching ants. It carries stitches, beads, ambiguous marks, and
  backstitch segments whose both endpoints lie inside the selection's outline.

**Operations**
- **Clear cells** (Delete/Backspace) erases everything in the selected cells. (The button was called "Delete",
  which read as "delete the selection".)
- Ctrl/⌘+C / X / V copy, cut and paste.
- Drag inside the selection to move it. Arrow keys nudge it 1 cell (Shift = 10).
- Flip H/V and rotate 90° within the selection, using the §15.3 rules.
- **Replace key…** (X → Y) and **Crop to selection**.

**Floating content** (paste or move)
- It follows the pointer or arrow keys. Enter or click commits; Esc cancels.
- It respects **Override** (§6.2): with override off, only empty cells take paint.
- Each commit is one undo step. Mirror drawing mode does not apply.

**Clipboard**
- In memory, and kept across project switches. Pasting into another project maps key entries with `sameKey` and
  appends missing ones, including their blends, combos and customs.
- Not built: a copy on the system clipboard for pasting across tabs (the clipboard is this tab's only).

**Replace key…** (on the selection bar) opens "Replace key in selection": two lists that look like the key — on the
left the entries the selection has (with how many of each), on the right what one can become (entries of the same
kind of stitch); arrows move in a list, typing searches, Enter replaces. Only the selected cells change; one undo
step, a version saved first.

### 15.7 Automatic snapshots — minimal versioning (implemented)
- Storage: IndexedDB `stitchwork` v2 gets a new store `snaps`, keyed `[projectId, time]`. The value is
  `{time, reason, w, h, data (serialize string, no refs), thumb (small PNG)}`.
- **When**:
  - every 5 minutes while edits are happening (only if something changed since the last snapshot)
  - **before destructive operations**: deleting a key entry, resize, transforms, mirror from centre, key brand
    conversion (§15.8), and anything that replaces the current project (Open, New, file/OXS import, image →
    pattern)
- **Retention**: keep the last 10, then one per hour for 24 h, then one per day for 14 days. Cap at **30** per
  pattern (§15.35; was 50). When the quota is hit, drop the oldest.
- **UI**: the side panel's **Versions** section (§15.32; 🕘 in the bar) — the time spent, then `time · reason · W×H`
  with thumbnails. **Restore** first snapshots the current state, then loads the chosen one (same project id). Also
  saved before: Replace key, crop, extending the canvas, opening a file over a pattern (§15.43); signed in, versions
  from every device join (§15.34).
- Lost undo history and "New" without saving become recoverable.
- **In .xbird files** (2026-11-15): the pattern's versions travel along as `versions: [{time, reason, doc}]`,
  oldest first (`doc` is the pattern file of that version, without pictures or nested versions; thumbnails are
  redrawn on import). Opening the file adds them to this browser's versions of the pattern — ones already there
  (same time) are kept — and the usual retention applies. `.oxs` exports never carry versions.

### 15.8 Multi-brand threads (partly built — see §15.28)
Built: thread brands per pattern, the **DMC**, **Anchor** and **Madeira** catalogues with Anchor's DMC equivalents,
own threads in any brand (§15.28), brand prefixes in OXS (§15.42). Still open — converting a key to another brand,
equivalents shown in the key, discontinued DMC codes, the shopping list by brand (BACKLOG B13) and more brands' data
(Kreinik, Palmira, … — BACKLOG B25).

### 15.10 PDF chart export — Pattern Keeper–compatible (implemented; works in Pattern Keeper since 2026-11-15)
**Pattern ▾ ▸ PDF for Pattern Keeper.** A multi-page A4 PDF that the Android app **Pattern Keeper** can import
to track stitching. This is *not* Pattern Maker's native `.xsd` (§15.12).

**What Pattern Keeper needs** (no public spec — its designer page says to test in the app; these come from
third-party guides): chart symbols are real text from an embedded font, one glyph per cell, with ordinary (not
private-use) character codes; the grid is vector lines; the key is text (symbol, brand + number, name); pages are
portrait with about 60 stitches across. It tracks **full crosses only**.

**What counts as trackable** (decided 2026-11-15): a full cross in one floss (any number of strands), or in a blend
of exactly two flosses with one strand each. Everything else is left out of the Pattern Keeper chart: half crosses,
quarter / three-quarter / petite stitches, other blends, floss + bead, beads, backstitch, French knots.

**The file**
1. *Chart for Pattern Keeper* — symbols only (never colour), only trackable stitches; up to 60 columns per page,
   rows in multiples of 10, no overlap, column and row numbers in the margins, thin cell lines and heavy lines
   every 10 following the chart's numbering (§15.2).
2. *Thread list for Pattern Keeper* — laid out like the key of a WinStitch PDF that Pattern Keeper imports with its
   thread numbers (a sample chart, compared 2026-11-15): a **ruled table** (outline, a line under every row, lines
   between columns) with bold headers **Number · Name · Strands · Stitches**; first column a block of the thread's
   colour with the chart symbol on it (white on dark colours); brand and number as two separate words at a fixed
   tab ("DMC", "310"; blends "DMC 310 + DMC 321"); strands and stitch counts right-aligned. All text is in
   **embedded** fonts (a Latin cut of DM Sans, regular and bold), as in the sample — no built-in PDF fonts.
   Two earlier layouts imported without thread numbers: plain rows with headers Symbol · Number · Name · Strands ·
   Stitches in built-in Helvetica, then the same without the Symbol and Stitches headers.
   When something was left out, a page *About this chart* lists it.
3. Nothing else (since 2026-11-16): the chart with everything on it is the separate *PDF chart to print*
   (§15.10b) — the picture pages that used to follow here meant nothing to other apps (Хрестики, Ruta Stitch
   read no symbols from them).

**Before exporting**, when something is left out, a dialog lists it by kind with counts and points to the PDF
chart to print for the full chart. With nothing trackable at all, a toast says so and nothing is exported.

**Text is English** (embedded DM Sans; Cyrillic letters, e.g. in pattern names, from embedded Onest).

**Verified in Pattern Keeper (2026-11-15):** the grid, the symbols and the thread numbers are read; nothing has to
be typed in. **Blends are not read** (checked 2026-11-19): Pattern Keeper doesn't see the threads of a blend row —
they can be added by hand there. Bug: BACKLOG B1.

### 15.10b PDF chart to print (implemented 2026-11-16)
**Pattern ▾ ▸ PDF chart to print** (since 2026-11-24 through the Print dialog, §15.10c) — the chart for people to read and stitch from, separate from the Pattern
Keeper PDF. All vector (symbols from the embedded symbol font, hand-drawn symbols as paths with their cut-outs,
colours, lines), A4 portrait, in the interface language (see Language below).
1. **Cover**: name, designer and copyright, size in stitches and on the pattern's fabric (cm and inches), the
   contents with page numbers, and a **page map** — every chart page as a numbered box, the shared cells grey.
2. **Symbol chart**: crosses, half crosses (a thin diagonal and a smaller symbol), quarter / three-quarter / petite
   stitches (shaded corner and a small symbol), beads (a circle with the bead's symbol; a bead's symbol replaces the
   stitch's under it), floss + bead (the stitch plus a small bead dot), blends. Symbols are black, except where many
   different symbols are mixed: there some are printed **red, green or blue** (at most these three) so neighbours
   look different at a glance — see *Symbol colours* below.
3. **Symbol chart key**, straight after it: the symbol chart's entries with their symbols in the inks the chart
   uses.
4. **Symbols on colour**: the same on the thread colours, over the fabric colour; symbols in each colour's own ink
   (white on dark); a half cross's symbol sits on a small white disc in dark ink so it reads on floss and fabric.
5. **Colour chart with backstitch**: the cells **pale** (74% towards white, still their colour), symbols in grey,
   so the **backstitch stands out**: each backstitch entry in its **line colour** from the key (§2.5: black
   unless the user chose red, green, blue, orange, purple or their own), **thick** (from 0.21 of a cell for 1 strand,
   +0.05 per strand up to 4 — thicker than 2 strands on screen) and in its **line style**, drawn by the same code as
   on screen; the style's pattern grows with the line so dashes and ornaments stay readable. French knots: bright
   dots, one colour each in key order (red, green, blue, orange, purple, teal, magenta, brown, sky, dark red), with
   a dark outline.
6. **Key**: every used entry — thread colours for stitches and beads; backstitch and knots in the bright colour
   (and line style) they have on the colour chart — brand and number, details, count with its unit.

**Symbol colours** (`symbolColours.ts`): every cell shows one symbol (its bead's, else its stitch's, else its first
partial stitch's). For each pair of entries count how often their symbols touch (1 for a side, ½ for a corner).
Choose black / red / green / blue per entry to keep low: *the touching between entries of the same colour* + *0.9 ×
the cells of entries that are not black*. So an entry is coloured only when it touches other black symbols more
than about once per cell — speckled, mixed, detailed areas — while a big area such as a background stays black
(its border is short compared with its size); the most used entry is always black. Solved by local search: entries
in order of how mixed they are each take their cheapest colour, repeated until nothing changes; ties go to the
colour used least.

**Language** (2026-11-16): the interface language — English or Ukrainian (`chartPdf.*` messages; the key's labels
and counts as in the app, with their plural forms; numbers written the language's way). Text is DM Sans with
Onest for Cyrillic letters, switching font letter by letter, both embedded (Latin and Cyrillic cuts); ╱ ╲ print
as / \.
**Footer** on every page of both PDFs: "Generated by **пташечка** · https://www.x-stitch-bird.app/en · Glory to Ukraine" and a drawn Ukrainian flag (blue over yellow; the fonts have no emoji). The CSV ends with the same line and the 🇺🇦 emoji, the PNGs with the line and a drawn flag; the main menu ends with the same words and flag, not clickable.
Before 1.3.1: "Generated by **пташечка** · https://www.x-stitch-bird.app/en"
("Створено в застосунку **пташечка** · https://www.x-stitch-bird.app/uk"), the address a clickable link (the
bare address opens the app in Ukrainian, so English links to /en); the Pattern Keeper PDF's is always English. The
shopping-list CSV ends with the same line. The address per language is `app.url` in the messages.

**Pages**: about **40 stitches across** (cells ≈ 4.6 mm; up to 6.4 mm for small charts), as many rows as fit.
Neighbouring pages **share 2 rows or columns**: on both pages those cells are shaded grey (a grey background on
the symbol chart, a see-through grey over the colours), so the pages can be laid over each other. Each page shows
its column and row ranges, the chart's own numbering every 10, a small page map with this page filled, and
centre marks below and right of the grid.

### 15.10c Print settings for the PDF chart (2026-11-24)
**Pattern ▾ ▸ PDF chart to print** opens a **Print** dialog first: settings on the left, the real pages on the
right. The file is **planned** after each change (a moment after the last one): every page counted and named,
nothing drawn — a 1000 × 1000 chart plans in about a third of a second. Only the page looked at is **made**, as a
PDF of its own, and drawn by pdf.js, so the preview is what prints. ‹ › and "page 3 of 14" step through it; the
page count is big. Opening a chart in the list turns the preview to its first page.
*Since 2026-12-30:* while the preview is made again the old page stays in its place, paler from the change on, a wheel over it after 0.5 s; after a
setting the count of pages is paler too, till it is known.

**Presets** on top fill everything below (changing anything by hand leaves no preset highlighted — nothing is added
or moves; paper and orientation are kept):
- **Full pattern** — symbol chart (contrast) and its key, colour chart, muted chart with bright backstitch and its
  key; cover, contents, instructions, materials.
- **For me** — one contrast chart with bright backstitch, large cells (6 mm), its key; cover, contents, instructions.
- **Black & white** — the crosses alone, then the crosses with black backstitch (its key after the first);
  cover, contents, instructions, materials.
- **Large print** — one black-and-white chart with black backstitch, extra large cells (8 mm), its key.

**Charts** — a list (at most 8), each its own chart in the file, in list order. *+ Add chart*; on each: duplicate,
move up / down, remove. One is open at a time; its settings:
- **Crosses** (and half crosses, partial stitches, beads): *B&W* — black symbols on white; *Contrast* — black
  symbols, some red / green / blue where crowded (§15.10b *Symbol colours*); *Muted* — symbols in grey on pale
  colours, so backstitch stands out; *Colours* — symbols on the thread colours.
- **Backstitch** (backstitch and French knots — shown only when the pattern has either): *Hidden*; *B&W* — black, in
  the line styles; *Contrast* — the line colour from the key, knots each in a bright colour; *Colours* — the thread
  colours. Lines are thick (thicker with more strands), a little thinner over symbols than over muted colours.
- **Cell size**: *Auto* (about 40 stitches across, bigger for small charts up to 6.4 mm), *Extra small* 2.5 mm,
  *Small* 3.5, *Normal* 4.6, *Large* 6, *Extra large* 8 — each with "≈ N stitches across".
- **Shared rows between pages**: 0, 2 or 3.
- **Key on every page** (on): under the grid, the entries the page uses, as the chart shows them; the room for it is
  the most any page of the chart needs, so its pages stay the same size; the columns are as wide as the longest label.
- **Key after this chart** (on): the chart's own key — its entries (the lines only when it shows them), each icon as
  on that chart — brand and number, details, count. A contrast chart's key says some symbols are red, green or blue.

The chart's title says both: "Black and white chart · black backstitch", "Colour chart" (lines left out of the
title when the pattern has none).

**Also in the file**: **Cover** — the pattern's name (large, up to two lines), "Designed by …" and ©, the pattern's
**picture** as large as the page allows (a picture of the cells: each its bead's colour, else its stitch's, else its
first partial stitch's, else the fabric — enlarged up to 16 × for small patterns so it stays sharp — with backstitch
and knots drawn over it in their thread colours, a thin frame), and under it the size in stitches, cm and inches;
**Contents** — what is on which page (each part with its page range; not the cover nor itself) and how the chart
pages fit together (the first chart's page map); **Instructions** (only when
Pattern info has some — else greyed, with where to write them), **Materials** — the fabric (count, the design's
size in cm, the piece to cut with 5 cm spare on each side) and what to buy: the shopping list of the CSV (§10.2,
same calculator and its note), each line a swatch, brand and number, name, quantity. Order in the file: cover,
contents, instructions, materials, then the charts each followed by its key. The cover's picture is the file's one
picture; everything else is vector.

**Paper**: **A4** or **US Letter**, **portrait** or **landscape**.

**On every page** but the cover (always; the cover has them large): a header with the **pattern name** in bold and **designer · ©** after it
(cut short with … when long), and the page number of the whole file at the right of the footer ("5 / 23").

**Instructions pages**: the Pattern info *Instructions* text, a page or more. Line breaks are kept; an empty line
starts a new paragraph; a line starting with "- ", "• " or "* " is a bullet with a hanging indent; "# " a bold heading.

**Download PDF** makes every page — a few at a time with a pause between, so the app stays responsive — over the
preview: "Making the PDF…", a progress bar, "page 340 of 1,789", **Stop**. Done: the file is saved
(`<name>-chart.pdf`) and the dialog closes; stopped: nothing is saved, the dialog stays. Measured on 1000 × 1000
(40 colours, backstitch, Full pattern): 1,789 pages, 48 MB, about 22 s; the symbol chart alone 600 pages, 6 s.
Made in the browser, not on a server: patterns stay on the device (also signed out), and a file this size is over
what a server function can send back.

The settings are remembered **per browser** (localStorage `stitchwork.printOptions`), not in the pattern, so
`.xbird` files don't change; settings of an older shape read back as the default. Not built yet: a one-page colour
overview of the whole chart.

### 15.11 Autofill: symbol matching in one 10 × 10 block (implemented; a toolbar tool since 2026-11-16)
**Why per block.** Even straightened, a photo of a paper chart is never exact: pages bend, print drifts. Mappers
line the photo up **block by block** (the 10 × 10 squares between the heavy grid lines), with the underlay's edit
frame (§15.15). So matching works the same way: only inside the block you have just lined up, never over the whole
chart. Plain image arithmetic, no AI (§15.12).

**Flow** — **Autofill** is a tool in the toolbar, in a group of its own before the drawing tools (Shift+F). Not "Magic wand": that is the
selection tool. It needs the image behind the chart, shown and loaded; otherwise a toast and the tool stays as it was.
1. Line the photo up on a block, as today. Stitch one cell of each symbol in the block the app hasn't seen yet.
2. Pick **Autofill** (toolbar, Shift+F, or *Autofill* in the image's panel). Instead of single cells, the
   10 × 10 block under the pointer is shown in the look of the image's edit frame: a light accent wash, a white halo,
   a dashed accent outline and the 8 accent handles. A hint bar says to click the block. The chosen block keeps the
   frame with a solid outline.
3. **Click the block** you lined up. Only the **sure** proposals appear, faintly (the entry at half strength), and
   **Accept** / **Decline** show just above the block (below it at the top of the view), with the count
   ("38 symbols found · 4 left empty"). While reviewing, the chart takes no drawing.
4. **Accept** (Enter) writes the proposals into cells still empty, as one undo step. **Decline** (Esc) drops them.
   Either one goes straight on: the next block can be clicked at once. Unsure and blank-looking cells stay empty.
- **Pointing at Decline** (or focusing it) pops a tip in the accent colour, its arrow on Decline, with two pieces of
  advice: line the image up on this block more closely (U), then try again; stitch a few more cells by hand — Autofill
  learns from what you mark. No click.
- The bar stays whole inside the chart area: near the right edge it slides left instead of going under the side panel.
- **Paused while the image is edited**: the pointer edits the image, a block being reviewed is dropped, the hint bar
  says Autofill waits. Back to stitching mode, it carries on.
- Another tool ends it; removing the image switches to Draw; another pattern opens with Autofill still picked.
- **The chosen floss is idle** in Autofill: still marked, but dimmed (with a tooltip) in the key list, the "Drawing
  with" card and the status bar — Autofill reads symbols off the image, it doesn't draw with the floss.
- **Alt** (the held picker) steps Autofill aside: the toolbar shows the picker, the block and the bar hide. Released
  without picking → Autofill again; after picking a colour → Draw, with it. Clicking an entry in the key while in
  Autofill (or the eraser) also goes on to Draw. (Any held tool — Alt, Space — shows in the toolbar while held.)
- **The proposals' own view** (2026-11-16), next to Accept / Decline: **Symbols only** — one click, on or off —
  switches the faint proposals between colour + symbols and symbols only, without touching the main view switch.
  The first time it follows the main view (Symbols → symbols only, otherwise colour + symbols); after that the last
  choice is kept in this browser (`localStorage` `stitchwork.autofillView`). **Hold to see under** (an eye) hides the
  proposals while it is held down, to look at the image under them.
- Toasts: no image under the chart; block not on the image; nothing learned yet; no empty cell in the block.

**Teaching — no separate step.** The examples are the cells already stitched, read off the photo:
- in **the clicked block**, at the current alignment — so it works from the first block;
- plus the **learned library**: every click adds the block's stitched cells (a cross, combo or bead alone in its
  cell), up to 8 per key entry, the newest. It is saved with the pattern (`samples` in the .xbird file, optional:
  `"thread|dmc:310|full": [base64 20 × 20 grey patches]`) and not part of undo. It is keyed by what the entry is,
  not its index, so it survives key edits; entries with no examples can't be proposed.

**How a cell is matched**
1. Through the underlay's placement (crop, rectangle, rotation — `gridToImage`), each cell of the block is cut out
   of the photo as a 20 × 20 grey patch (each pixel averages 2 × 2 points). Cells partly off the photo are skipped.
2. **Centred first** (2026-11-16): the symbol is moved to the middle of its patch — the centre of its ink, leaving
   out the grid lines (rows and columns inked nearly end to end), at most 5 px. Without it a cell more than 2 px out
   of line only matched the entry with the most examples, one of which happened to sit the same way: a T was read as
   a Y. Examples are stored as photographed; centring happens when comparing.
   Then the middle 16 × 16 is compared, normalised (minus its mean, divided by its spread), so faded or uneven
   print still matches.
   **Guarding empty cells** (2026-11-16): a misaligned photo slides grid lines and the edges of the neighbours'
   symbols into an empty cell. So the print is measured without the grid lines (rows and columns inked nearly end to
   end): a cell with less than 30% of a symbol's typical print is blank, and a symbol is proposed only when the cell
   has at least 55% of the print of that symbol's own examples. Before, a few empty cells per block could be given a
   symbol; real symbols are found as before. A cell with less ink than 30% of the examples' typical ink is **blank**.
3. Each patch is compared with every example by normalised cross-correlation, allowing a shift of up to 2 px each
   way. Per entry the best example counts.
4. **Sure** when the best score ≥ 0.6 **and** beats the next entry by ≥ 0.1 (≥ 0.72 when only one entry has
   examples); otherwise unsure → left empty.

**Limits (v1)**: full and half crosses, floss + bead and beads (anything one per cell); not partial stitches,
backstitch or knots. Works on printed symbol charts; weak on handwritten or blurred ones. Colour-block charts (no
symbols) could use the patch's mean colour instead — later.

### 15.12 Parked / rejected / not yet discussed
- **Rejected**: AI / ML-based features.
- **Rejected 2026-11-16**: scan calibration in reference windows (the former §15.9) — not needed; the underlay with
  its edit frame (§15.15) is how scans are lined up.
- ~~**Rejected 2026-11-16**: options for the print PDF (Letter paper, how many rows pages share).~~ Built after all
  on 2026-11-24, with much more: the Print dialog (§15.10c).
- **Parked**: exporting Pattern Maker `.xsd`. The format is proprietary, binary and undocumented.
- *(A scan underlay inside the chart canvas was rejected at first, then specified and built as §15.15.)*
- **Not yet discussed** — keyboard entry, specialty stitches, uploaded symbol pictures, proofread tracking, a
  second-screen window: BACKLOG B14–B16, B20, B26.

### 15.13 Fractional stitches — quarter, three-quarter, petite (implemented)
Goal: several partial stitches can share **one cell**, so a mapper can reproduce exactly what the paper chart
shows. The commonest case is a cell split along its diagonal into two colours, which smooths curves and edges.
*Per pattern (2026-11-30):* a pattern may not use them (`noPartials`): then the toolbar has no Partial tool —
side panel ▸ This pattern uses (§15.63).

**Terminology** (please confirm it matches how you think about them)

| Stitch        | Thread path                                        | Typical chart drawing                  |
|---------------|----------------------------------------------------|----------------------------------------|
| Quarter       | one leg from a corner to the cell centre           | small triangle / corner of the cell    |
| Three-quarter | a half-cross diagonal + a quarter leg from the other corner | large triangle (half the cell) |
| Petite        | a tiny full cross in one quadrant (over 1 thread of evenweave) | small square in a quadrant  |

Combinations that must fit into one cell:
- up to 4 quarters or petites, one per corner, in different colours
- two three-quarters in different colours, split along the same diagonal
- one three-quarter + one quarter in the free corner
- a half cross + a quarter

**Data model.** Store *stitches*, not areas:
- A sparse layer `P.part`: `Map<cellIndex, [{kind:'q'|'t'|'p', c:0..3, k}]>`, where `c` is the corner
  (TL, TR, BR, BL) and `k` is the key index.
- A three-quarter is identified by the corner of its short leg. Its long leg is the diagonal that does not touch
  that corner, so nothing more needs storing.
- Why this model: it maps 1:1 to OXS `<partstitch>` (both directions), to thread usage (quarter ≈ 0.25 of a full
  cross, three-quarter ≈ 0.75, petite ≈ 0.5) and to Pattern Keeper's fractional stitches. A grid of 4 squares or
  4 triangles per cell can't represent both the diagonal split and corner quarters cleanly.
- Sparse because fractional stitches are rare compared with full crosses. JSON v4 field: `part: [[i, kind, c, k], …]`.

**Decisions (as built, 2026-11-14)** — the questions asked in the draft, with the answers the app implements:

1. **Key entries.** Today, stitch type lives on the key entry (`st`), so a ╱ half cross of DMC 310 is a separate
   entry with its own symbol. Paper charts normally draw a three-quarter or quarter with **the same symbol as the
   colour's full cross**, inside a triangle. Proposal: fractional stitches use the colour's existing cross entry,
   and the kind is stored per cell.
   - Do you agree?
   - Should half crosses then stay as they are (separate entries)?
2. **Which kinds in v1?** Quarter + three-quarter only, or petite too? Petite matters mostly on evenweave or linen.
3. **Placement.** Proposal: a **Partial** tool (or a modifier on the pencil). The pointer's nearest corner chooses
   `c`. A toggle or key cycles Quarter → Three-quarter → Petite, and there is a live preview of the triangle or
   square under the pointer. Drag paints along cells, with no brush size. Is that the feel you want, or should
   the kind belong to the key entry?
4. **Coexistence with full and half crosses.** Proposal: a cell holds **either** a full or half cross **or**
   partials, except that a half cross + quarter is allowed. With override off, partials only go into free corners;
   with override on, they replace what is there. *2.0:* a bead in a cell takes the whole cell (§6.2).
5. **Erase / pick / fill.** Proposal: the eraser removes the partial under the pointer's corner (brush > 1 clears
   whole cells), the picker selects its entry, and fill ignores partials.
6. **Rendering.**
   - Colour view: filled triangle or square.
   - Symbol view: a smaller symbol (~45 %) inside the triangle or corner, with a thin diagonal line showing the
     split.
   - Exports: PNG and PDF as on screen.
   - Does that match the paper charts you map?
7. **Counting.** Proposal: totals show separate quarter, three-quarter and petite counts, and the per-entry usage
   count shows full and partial counts separately (e.g. `120 + 14¾`).
8. **Transforms (§15.3).** Flips and rotations remap corners: a horizontal flip swaps TL ↔ TR and BL ↔ BR.
   Nothing ambiguous here.
9. **OXS.**
   - Export `<partstitch>` with directions for quarters and three-quarters, and `palindex1`/`palindex2` for split
     cells.
   - Import maps them back. Today they are "simplified" (§12.2).
   - Petite has no clear OXS form; this needs checking against real files.
   - *Implemented (fixed 2026-11-14 after testing in Хрестики / Ruta Stitch):* three-quarters as `<partstitch>`
     (direction 2 = split along ╱, 1 = along ╲). Quarters and petites as `<object>`s **on the half grid**: x1/y1 is the
     top-left of the quarter of the cell they cover (top-left quarter of cell (x, y) → (x, y), bottom-right →
     (x + 0.5, y + 0.5)); quarters `objecttype="quarter" petit="false"` (Cross Stitch Pro's mark for a diagonal
     quarter), petites `objecttype="petite"`. The first version wrote whole-cell x1/y1 plus a private `corner`
     attribute, so readers drew 4 quarters (or petites) of one cell on top of each other in the top-left corner.
   - Import reads both, plus Ursa's plain `objecttype="quarter"` (a miniature cross → petite) by its half-grid point.

### 15.14 French knots (implemented)
*Per pattern (2026-11-30):* a pattern may not use them (`noKnots`): then the key form has no Knot tab (§15.63, §15.65).
- **Key type** `'knot'`: `src` (thread or blend), `n` strands, `sym`. An optional `wraps` value (1–3) is shown in
  the subtitle, e.g. `DMC 310 / Black · 2 strands · French knot, 2 wraps`.
- **Position**: points snapped to the **half grid**, exactly like backstitch endpoints. That gives cell corners,
  edge midpoints and cell centres, which covers how charts place knots. Stored as
  `P.knots: [[x, y, k], …]` (JSON v4 `knots`).
- **Tools**:
  - Pencil places a knot; dragging places one per half-unit passed, and the same point is never placed twice.
  - The eraser removes knots within its radius. The picker picks knots first, together with backstitch.
  - Mirror drawing and transforms move knots like backstitch points.
  - Override off: no second knot on the same point.
- **Rendering**: drawn above stitches and backstitch as a filled circle (r ≈ 0.2 cell) with a dark outline and a
  small highlight. In symbol view: a black dot, or the entry's symbol at small size if it has one (see question 1).
- **Totals**: a knot count, and thread usage ≈ a fixed allowance per knot × strands.
- **Exports**:
  - OXS `<object objecttype="knot" x1 y1 palindex>`. Import maps knot objects, which today are "simplified".
  - PNG and PDF draw them; the key lists them.

**Decisions (as built, 2026-11-14):** knot entries may have a symbol (shown in Symbols view; otherwise a dark dot);
placement is on the half grid. Still open, moved to §15.12: long stitches and lazy daisies.

**Beads between cells (2026-11-16).** A floss + bead entry has a 4th stitch next to the full and half crosses:
**Between cells** (`st: "point"`), for a bead or a Treasure tacked on a grid point instead of sitting in a cell.
A plain bead entry has **Placement**: *In a cell* (the default, no `st`) or *Between cells* (`st: "point"`); on the
chart it is the bead alone (no floss shown), and it counts as a bead.
- Placed exactly like a knot: same half-grid points, same tools, eraser, picker, mirror and transforms, stored
  with the knots (`knots: [[x, y, k]]`, `k` the floss + bead entry). Only floss + bead has it; switching such an
  entry to a cross stitch makes it a full cross. An entry on the chart can't move between cells and points.
- Drawn as the bead centred on the point over a short tacking stitch in the floss, with its symbol.
- Counts as beads (not knots) in the totals; the shopping list adds the bead and half a cross of floss each.
  Pattern Keeper's list of what it can't track counts them as floss + bead.
- PDF chart to print: on every chart, like beads in cells; in both keys as a bead.
- OXS: not as knots (readers showed them as French knots of a blend). A floss + bead between cells is its tacking
  stitch: a short backstitch through the point (one cell's diagonal, kept inside the chart) in the floss + bead's
  blend palette item, named "… (bead between cells)". A plain bead between cells is a bead object at its point.

### 15.15 Chart underlay — a reference image behind the stitches (implemented 2026-11-14)
Goal: put a scan or photo of the paper chart **on the chart canvas itself**, line it up with the grid, then stitch
over it. One underlay per pattern.

**Two modes**, switched by the **Behind stitches** toggle (or `U`):
- **Edit mode** (toggle off) — for placing the image. The image is drawn **above** the stitches at its opacity, with
  a dashed outline and 8 handles (corners and edge midpoints). Chart tools are paused: the pointer edits the image,
  and the toolbar shows it — greyed out, not clickable, its tool shortcuts ignored (2026-11-16).
  The rest of the image outside the chart is still visible, so it can be dragged in from anywhere.
- **Behind mode** (toggle on) — for stitching. The image is drawn **under** the stitches (after the fabric, before
  crosses, partial stitches, beads, grid, backstitch and knots), clipped to the chart. It cannot be touched; every
  tool works as usual.
- A newly added underlay starts in edit mode. `Esc` in edit mode switches to behind mode.

**Editing** (edit mode). Two sub-tools: **Move & resize** (default) and **Crop**.
- Drag inside the image: move it. Arrow keys move by 0.1 cell, Shift+arrows by 1 cell.
- Move & resize, corner handles: resize from the opposite corner, **keeping the aspect ratio**; hold Shift to resize
  freely. Edge handles: stretch one side (free).
- Crop, any handle: trims that side of the image. The visible part keeps its position and scale — only the edge
  moves. A crop can never go past the image's own edges, and nothing gets smaller than 1 cell.
- Precise values in the side panel: X, Y, width, height of the visible part in cells (decimals allowed).
- **Fit to chart**: scale the visible part to fit the chart, keep aspect, centre it.
- **Reset crop**: show the whole image again at the current scale.

**Edit toggle** (replaced the floating alignment pad, 2026-11-15): a small icon button at the left end of the zoom
box's bottom row — on the far side from "fit to screen", which it was confused with — shown whenever the pattern
has an image behind the chart. Pressed = edit mode; same as `U` and the "Behind stitches"
checkbox. No setting to switch it on.

**Zoomed-in edit frame** — in edit mode, Move & resize sub-tool, when the image covers the middle of the view and any
control a corner can't stand in for is out of reach — the middle handle of any of its 4 sides, or its ↺ ↻, off screen
or under the rulers (a corner in view isn't enough: it stretches both ways at once) — a frame is drawn in the middle of
the view: 320 × 220 screen px, dashed accent outline, 8 handles, transparent inside. It is a screen tool: panning
slides the photo under it. The image's own handles in view keep working beside it (↺ ↻ first, then the frame, then
the image's handles). While a drag is under way the frame stays shown or hidden as it was when the drag began. Not
shown when the whole image is in view, when it isn't under the middle of the view, or in Crop.
- **Stretch**: drag a side (anywhere along it) or a corner; the frame follows the pointer and the photo under the
  dragged side moves exactly with it. It works like pulling the photo's own side: the **photo's** opposite side (or
  corner) stays where it is, not the frame's (fixed 2026-11-15 — it used to scale around the frame's opposite side,
  so the photo grew both ways). Corners scale both axes, aspect kept; Shift = free. Smallest frame 40 px. Use: drag a
  grid line of the scan onto the chart's grid line.
- The frame keeps its new size and place until edit mode is turned off; turning it on again starts a fresh frame.
- Inside the frame (and anywhere on the image) dragging moves the image, as before.
- **Grabbing a side** (fixed 2026-11-15): everything around the frame is the photo, so a press that misses the
  frame moves the photo. The sides and corners therefore take presses within **14 px** on either side of the line
  (it was 8, corners and midpoints only outside the line's ends); the side or corner under the pointer is drawn
  solid and thick, and the cursor follows every pointer move (it used to update only when the pointer entered
  another chart cell — zoomed in, a stale resize cursor could sit over a spot that would move the photo).
- **Rotation** (2026-11-15) for slightly tilted scans: `rotation` in degrees (clockwise, ±45°) around the middle of
  the image. In edit mode (Move & resize) two round **↺ ↻** buttons sit above the middle of the image's top edge
  (turned with it; shown when on screen) and above the edit frame; each click turns by **0.2°** (fixed). The image
  turns around the image's middle (edge buttons) or the frame's middle (frame buttons), so what you look at stays put.
  Also `[` / `]` in edit mode (around the middle of the view) and the side panel's **Rotation (°)** field with ↺ ↻
  and **0°** reset. Handles, crop and the frame work in the image's own turned axes; after every resize, crop,
  stretch or turn the point that should stay put (opposite side, pinned side, pivot) is put back exactly.
  Straightening resets the rotation to 0. Stored in the underlay (and in .xbird files).
- **Ctrl/⌘+Z in edit mode** undoes the image's last change (drags, frame stretches, nudges, panel values; up to 50
  steps); leaving edit mode clears that history. Chart undo is unaffected.

**Straighten (4 corners)** — for photos and scans that aren't a perfect rectangle (taken at an angle, tilted,
slightly trapezoid), like a phone document scanner. Opens automatically after adding an image, and from
**Straighten (4 corners)…** in the side panel. (Replaced the 3-point alignment of the first version,
which could only move and stretch.)
1. A full-screen editor shows the **original photo** with 4 round corner handles (top-left, top-right,
   bottom-right, bottom-left) joined by an outline; outside the outline is dimmed.
2. Drag each handle onto a corner of the chart's grid on the photo (best: the outer border, or a big block of
   10-lines). Grab radius 24 px. While dragging, a **loupe** (4× magnified, with a crosshair) appears in the corner
   of the view away from the handle. Arrow keys nudge the last-touched corner by 1 photo pixel (Shift: 10).
3. Below the photo: **Marked area** `columns × rows` (default: the previous values, else the pattern's size) and
   **Its top-left corner is at column / row** (1-based, default 1/1). The predicted grid is drawn over the photo
   through the perspective transform — every cell line when cells are over 6 px apart, plus bold 10-lines — so a
   wrong count or corner is visible before applying.
4. **Straighten** (disabled while the outline crosses itself) warps the marked area into a flat picture, off the main
   thread: output size ≈ the photo's own resolution per cell (≥ 4 px per cell), at most 4096 px on the longer side,
   JPEG 0.92, bilinear sampling, white outside the photo. The underlay becomes that picture, uncropped, placed
   exactly on `columns × rows` cells at the given column/row. **Use as it is** closes without changes; **Reset
   corners** puts the handles back near the photo's edges.
- The original photo, the corners, the size and the position are kept, so reopening the editor continues from the
  previous corners, and straightening is always redone from the original (never from an already-warped picture).
- Afterwards the zoomed-in edit frame fine-tunes; a page that is bent (book spine) isn't fixed by 4 corners.

**Side panel** — *today inside the References section (§15.32)*; *first* a section "Image behind the chart" (only when one exists): Behind stitches toggle, Show/hide, opacity slider
(10–100 %, default 50 %), Move & resize / Crop (edit mode only), X / Y / W / H fields, Fit to chart, Reset crop,
Replace image…, Remove.

**Adding**: the side panel's References ▸ **Put behind the chart…**, or drop a picture and choose **Image behind the chart**. The file
is stored **as it is** (no re-compression); only photos over 6000 px on the longer side are scaled down once (JPEG
0.92). It is fitted to the chart and the straighten editor opens. Replacing keeps the placement (rect) and resets the
crop to the whole new image.

**Not part of the chart**
- Never exported to PNG, PDF, OXS or CSV; never counted; not part of undo/redo or snapshots.
- Not affected by resize or transforms (it is reference material; re-fit it if needed).
- Shown in all three chart views.

**Data**: `{ image, imageW, imageH, crop: {x, y, w, h} (image px), rect: {x, y, w, h} (grid units), opacity,
behind, visible, tool, straighten?: { source, sourceW, sourceH, corners: 4×{x, y} (source px), cols, rows,
at: {x, y} } }`. `image` and `straighten.source` are ids in the image store (below).
- Saved per pattern in the browser like reference windows (IndexedDB, own store), debounced, flushed on page hide.
  The record is small; the pictures live in the **image store** (§9.6), so nudging never rewrites a picture.
- Included in pattern files (`.xbird`) as `underlay`, next to `refs`, with the pictures inline as data URLs: `src` (the shown
  picture) and `straighten.src` (the original photo). Files from before straightening (only `src`) still load.
- Not in the draft (`stitchwork.current`) or the library — they stay small.

---

### 15.16 Stitch highlighting (implemented 2026-11-14)
Idea from Pattern Maker v4 (Professional). Toggle with the eye button in the key panel's header or **V**.
- While on, the **active key entry** is drawn at full strength and everything else (crosses, partial stitches,
  beads, backstitch, knots) at 15 % opacity; fabric, grid, underlay and overlays are unchanged. Picking another
  entry moves the highlight. With no active entry, nothing is faded.
- View-only: not saved, not in exports or undo.

**Show or hide whole kinds (2026-11-23).** A button with a layers icon in the view box (next to the zoom) opens
a small box headed **Show on the chart**, with **Show all** on the header's right — a text link, greyed out while
nothing is hidden, always there so the box never changes size. Below, a tick per kind the chart has: *Crosses* (whole
and half), *Fractional stitches*, *Backstitch*, *French knots*, *Beads* (a bead alone or floss + bead, in a cell or
between cells). A hidden kind stays listed even when the chart no longer has any, so it can be shown again; an empty
chart has no button. Click elsewhere or Esc closes the box. While something is hidden the button is outlined in the
accent and its tooltip says how many kinds are hidden. A hidden kind isn't drawn (a cross with a hidden bead shows
its symbol), and the picker and eraser leave it alone — erasing crosses doesn't take beads you can't see. View-only
like highlighting: not saved, not in exports or undo; works together with highlighting.

### 15.17 Time spent on a pattern (implemented 2026-11-15)
- Counted automatically while the user works on the pattern: any pointer press, drag, wheel or key in the app
  (drawing, adding to the key, setting up references and the underlay, filling in dialogs). Only moving the mouse
  doesn't count.
- The time between two actions counts when they are at most **3 minutes** apart; a longer gap is a pause and
  none of it counts. Switching to another pattern starts afresh.
- Nothing to start, stop or edit. Shown read-only as **Total time spent on this pattern** in Pattern info and in
  Versions, with "counting now" while it runs.
- Saved with the pattern (`spent`, whole seconds; draft, library and .xbird); not part of undo; restoring a
  version keeps the time spent so far. Not in .oxs.
- Time spent alone (looking around, zooming, a key — no edit) is **not an unsaved change**: it goes into the draft at
  once and to the saved patterns / account with the regular save (5 s after it stops, at least every 30 s), but the
  page never asks "leave with unsaved changes?" over it, and closing the page doesn't rush it up (a save still on its
  way would keep the window as the editor — §15.34). Reopened, the draft brings it back.

### 15.18 Colour themes (implemented 2026-11-15; ten looks since 2026-12-26)

- **☰ ▸ Theme** is two choices: light or dark, named by two flosses (B5200 Snow White, 310 Black), and one of five
  colours, each named by its floss number in both languages: 937 (green), 797 (blue), 550 (violet), 3350 (rose),
  900 (orange). Changing one keeps the other. Picking applies at once and keeps the menu open. Nothing chosen: 937, light.
- A look is only its colours (`src/app/globals.css`); words are at least 4.5 : 1 on every ground and the edges of
  controls 3 : 1, in all ten (`src/ui/theme/looks.test.ts`).
- Remembered per browser (`xbird.look`: `937-light` … `900-dark`), applied before the first paint so nothing flashes.
- **The themes before** (`xbird.theme`) are read while there is no `look`: `terracotta` → 900 light, `olive` → 937 light,
  `royal` → 797 light, `rose` → 3350 light, `dark` → 550 dark, `black` → 797 dark. The old key is never written: a tab
  of the old version still open saves `terracotta` over any value it doesn't know, so the choice has a key of its own.
- Only the interface is themed: panels, menus, buttons, the stage around the fabric, the rulers and the marks. The chart
  itself — fabric colour, floss and bead colours, symbols, grid — stays exactly the same, so what you see is what you
  stitch; only a transparent cloth (§15.69) takes the look's tone. Its letters and signs keep their own font (DM Sans, `--font-chart`), as in the PDF; the interface is in Fixel.
- Exported PNGs don't depend on the theme.

### 15.19 Intended fabric: name, type, count — the base and count are built (§15.67); real fabrics: BACKLOG
### 15.20 Floss usage rework, and plastic and wooden bases — built: §15.67
### 15.21 Finished size for several counts in the print PDF — backlog (BACKLOG B2)
### 15.22 Skeins and bead packs in the shopping list — built: §15.67

### 15.23 Accounts and cloud storage with Neon; sign-in; pattern gallery (built 2026-11-16 – 2026-11-18)
**Built (step 1):** Neon project `still-rain-82314870` (eu-central-1), branch `production`; `neon.ts` declares Auth and
a private `assets` bucket.
- **Sign-in** (header, "Sign in"): Google, or a code by email (the first sign-in creates the account). Managed Better
  Auth through the app's own `/api/auth/*`. Signed in: an initial in the header, with the email and Sign out.
- **Patterns in the account** (Postgres table `patterns`, `db/migrations/001_patterns.sql`, `node scripts/db/migrate.mjs`):
  while signed in, every save to the library also goes to the account (toast says so), with a small colour preview in
  the bucket (`users/<id>/previews/<pattern>.png`). *Then* the Open dialog listed both; *now* My patterns does
  (§15.36). API: `/api/patterns` (list), `/api/patterns/[id]` (GET, PUT, DELETE), `/api/patterns/[id]/preview`
  (PUT png, GET → short-lived signed link); every route checks the session and touches only that user's rows.
- Signed out, nothing changes: everything stays in the browser.
**Built since:** the gallery — My patterns (§15.26, §15.36, §15.37); moving this browser's patterns into the account
(§15.25, §15.26); own threads and beads in the account (§15.28, §15.30); pictures in the account (§15.33); several
windows and devices (§15.34); limits (§15.35); deleting an account (§15.38). Production on Vercel, own domain
trusted for sign-in. Own email sender and own Google OAuth app: set up (confirmed 2026-11-24, was BACKLOG B5).

**Plan as discussed** (kept for the record; built as above):
A big turn: patterns are stored on a server under a user account, not only in the browser.
- **Sign-in**: Neon Auth (email code or magic link, Google). Without signing in, the app works as now, in the
  browser.
- **Storage**: Neon Postgres for patterns, versions and settings; pictures (references, underlays, previews) in
  object storage. The `persistence` ports (ARCHITECTURE) already separate storage from the editor, so a server
  adapter fits behind them.
- **Gallery page**: the user's patterns as cards with a preview picture, name, size and last change; open,
  rename, duplicate, delete.
- **Moving in**: on first sign-in, offer to upload what is in this browser. Nothing in the browser is deleted, and
  nothing that touches stored data ships without a warning first.
- **Hard parts**:
  - working offline, and conflicts when two tabs or devices change the same pattern;
  - limits on picture size;
  - deleting an account and all its data;
  - server costs.
- Unlocks the stash (§16).

### 15.24 Mill Hill Treasures in the bead list (implemented 2026-11-16)
In the catalogue (§2.2): 269 Treasures in three series, each with pieces per package and a colour from the photo.
Drawn as a large round bead (radius 0.48) for now. Charm-shaped icons (heart, star, flower, leaf): BACKLOG B6.

### 15.25 Signed out vs signed in; the header's menus (decided 2026-11-17)
**Signed out** — the whole editor, one working pattern kept in this browser; to keep work elsewhere, the work
file (.xbird). Starting a new pattern asks first: *Download .xbird* · *Sign in to keep it* · *Replace it* (never
discarded silently). People who saved several patterns in this browser before keep them, openable; on their first
sign-in they're offered a move to the account (*since §15.37 signed out is strictly one pattern*). **Signed in** — any number of patterns, saved to the account, on
any device; My patterns (a page with previews); versions in the account; My threads. Later: photos in the account,
read-only share links.

**Header** (built 2026-11-17; *as it is today: §4.1* — Versions, Pattern info and the pictures moved to the side
panel (§15.32), Export into Pattern ▾ (§15.45), shortcuts to ⌨ (§15.49)): `[🐦 пташечка] [Pattern ▾] [name] …tools…
[Transform ▾] [🖨] [☰] [👤] [▥]`.
- **Pattern ▾** — working on it: New ›, Open… (only signed in, or when other patterns are saved in this browser),
  Download work file (.xbird), Open .xbird work file…, Versions…, Pattern info…, Image behind the chart…, Photo in a
  floating window…. No "Save": saving is automatic (Ctrl/⌘+S still saves at once).
- **🖨 Print & share** — the finished chart: PDF chart to print, PDF for Pattern Keeper, Chart images (PNG) ›,
  Preview images (PNG) ›, Shopping list (CSV), Open Cross Stitch file (.oxs). *Since 2026-11-18 (§15.45) these are
  in Pattern ▾ (under Export); the 🖨 button is gone.*
- **☰** — Quick start guide, Keyboard shortcuts (the list that used to sit under the ⓘ button), What's new,
  Language (Українська · English), Theme, Privacy policy, Glory to Ukraine 🇺🇦.
  **Toolbar** (2026-11-17): *Hide line, rectangle and fill tools* — off by default, remembered in this browser
  (`stitchwork.toolbar`); only the buttons go, the tools and their shortcuts still work. (*Hide fractional stitches*
  was here till 2026-11-30: partial stitches are the pattern's now, §15.63; a stored value is ignored.)
- The guide holds the menu its step talks about open (`menuReveal: { menu, path }`).

**Saving** (built 2026-11-17): the draft in this browser 0.6 s after every change; the saved patterns — and the
account, signed in — 5 s after editing stops, at least every 30 s while it goes on; everything at once when the
page is hidden. Signed in, leaving with changes not yet in the account sends them and the browser asks first. A
save cut off (tab closed) is caught up on the next sign-in: browser copies newer than the account's go up. The
account's preview picture is redrawn at most once a minute. The status bar says where the work is: *Saving…* ·
*✓ Saved to your account* · *✓ Saved in this browser* · *Saved in this browser — your account gets it once you're
back online*.
**One working pattern, signed out** (built 2026-11-17, `editor/keepPattern.ts`): commands that put another pattern
in place of the open one (`replacesPattern`: New, from a picture, open a work file, open a saved one) first ask
*Keep this pattern?* — **Download it, then continue** · **Sign in to keep it** · **Replace it** · Cancel — when the
open pattern has edits since it was opened or made (remembered across visits, `stitchwork.editedPattern`). The
replaced pattern then leaves this browser's saved patterns; an untouched one leaves without the question.
Never asked, never removed: signed in; patterns in this browser on the first start with the rule
(`stitchwork.keptPatterns`, so earlier libraries stay); patterns that reached the account. The question comes after
"Create" or picking a file, so cancelling a dialog never loses anything. Signing in with work open puts it into the
account at once.
**Next:** My patterns (§15.26).

### 15.26 The main page: My patterns (built 2026-11-17, redesigned the same day)
`/[locale]/patterns` (`ui/home`, `editor/library.ts`). The editor's logo and name lead here, and so does **My
patterns** in the account menu; the open pattern is saved first. The editor stays at `/[locale]`, so links in
exported files keep working. *Since §15.53 the editor is at `/[locale]/editor`, and `/[locale]` is the landing page
(old editor links are sent on). Signed out, this page gives way to the editor (§15.39).*
- **Header** like the editor's: logo, the sections as tabs (*today:* Patterns · Floss · Beads · Stitches · App check,
  and Stats for admins — §15.51, §15.55, §15.57, §15.62), ☰, account. *Since 2026-12-01 one bar serves all the main
  pages* (route group `app/[locale]/(pages)`, its layout `ui/home/PagesShell.tsx`): made once, it stays put going from
  tab to tab, and only the page under it changes (scrolling on its own, back at the top on each page). Signed out
  (Stitches, App check) a link to the editor takes the tabs' place. Until the session is known, the bars (these and
  the editor's) show what this browser had last time (`ui/account/accountHint.ts`, set before the first paint) —
  the tabs or the link, and a quiet placeholder of the avatar's or Sign in's size — so nothing moves when it's known.
  Signing out from any of them takes the account's patterns out of this browser.
- **Continue stitching**: the pattern last worked on (the editor's draft) — big preview, name, size in stitches and
  in cm on its fabric, when it was edited, **Continue →**. Signed out, one line under it invites to sign in.
- **All patterns** (the others) as cards: the preview fills the card (crisp, its size shown while pointing at it),
  name, when it was edited ("3 days ago", in the page's language); ⋯ → Open · Delete… (asks; *more actions since
§15.37*). Signed in, a pattern
  only in this browser says so (⚠); a banner offers **Move to my account**. **+ New ▾**: Blank pattern · From a
  picture… · Open work file… (the file is picked here and handed to the editor, `editor/startRequest.ts`). Search and
  sorting (recent, name) from 9 patterns on. Nothing yet: the bird, and the three ways to start.
- A card opens the pattern in the editor (`/?open=<id>`, after start-up and the session check; the one already open
  isn't reloaded). Previews: the account's picture when it has one, else drawn from the pattern in this browser.
- Downloading a work file stays in the editor (it holds the photos and versions).

**Signed in, the account is home** (2026-11-17): this browser keeps the open pattern and the 10 most recent of the
account's as a cache (`trimCache`, on sign-in); never a copy newer than the account's. **Signing out** first lets
changes reach the account, then takes the account's patterns out of this browser (shared computers) — and the draft
when it's one of them; the editor then shows the demo. Patterns only here stay. Nothing is taken out when the
account can't be reached.

### 15.27 Importing other apps' patterns: Saga, Pattern Maker, PCStitch — backlog
Rule: other apps' files are **imported only, never written**; out goes .xbird or OXS (open, documented). Built: OXS
import (§15.42), Pattern Maker `.xsd` import (§15.56) and other apps' PDF charts (§15.46–15.48). The rest, ranked
2026-11-18 — SVG chart export (B10), PCStitch `.pat` (B22), `.saga` (B28) — is in BACKLOG.

### 15.28 Thread brands per pattern; your own threads (decided 2026-11-17)
**Brands** (built): a pattern has thread brands, by name (`Pattern.brands`, optional in the file — absent means DMC;
`core/pattern/brands.ts`). Usually one; some charts mix (Mirabilia: DMC + Kreinik). Chosen in the New dialog (chips;
"Start with the same key" keeps the old brands too) and in the picker: one tab per brand, **+ Brand** adds one (a
known brand or a new name), **×** removes one — only while no key entry uses it, never the last. A brand the key
uses always shows. Built-in catalogues: **DMC**, **Anchor** (445, with the DMC equivalent of 342 shown as "≈ DMC …") and **Madeira**
(369), **Dimensions** and **Avrora** (123 — numbers and colours, no names: the name line stays empty), **CXC** (DMC's numbers and colours without 01–35, a brand of its own so the stash tells them apart; also read as "СХС") — Anchor and Madeira from KXStitch's open colour schemes (GPL-2.0-or-later), the equivalents from convertfloss
(MIT); `scripts/catalog/import-kxstitch.py`, credits in NOTICE.md. Built in like DMC (~10 KB compressed for both):
colours are there at once, nothing to wait for. Mill Hill for beads, with their own picker. Other brands only from
openly licensed data — the stitchmate.app colour library may not be reused (its terms forbid copying it); until
then people add the threads they need as their own. OXS: other brands go out with the brand in the name ("Anchor
Black"); an OXS number or name starting with Anchor / ANC / Madeira comes back as that brand's colour.

**Your own threads** (built 2026-11-17: table `threads`, `/api/threads`, `editor/threads/inventory.ts`, the
**Threads** page `/[locale]/threads` next to Patterns — *since §15.57 the **Floss** page, the whole catalogue*): one form — brand (picked from the
pattern's and known brands, or a new one), code, name, colour — in the picker (+, and ✎ to change one; the key
follows) and later on the Threads page. A thread can be your own in a built-in brand (a DMC shade not in the list)
or in a brand of your own (Weeks Dye Works). Every pattern keeps a copy of the ones it uses, so shared files are
whole. **Signed out**: they live in their pattern only. **Signed in**: an inventory in the account, in every
pattern; on sign-in the ones in this browser's patterns join it (matched by brand + code). Deleting — only on the
Threads page; patterns keep their copies. Brands of your own can be renamed or deleted there; built-in ones can't.
The Threads page: brands on the left (with counts; ✎ rename and 🗑 delete for your own brands, while pointing at
one), your threads and beads as swatches on the right; **+ Thread**, **+ Bead**, a click changes one (brand too) or
deletes it (asks). Signed out the page explains and invites to sign in. In the editor, signed in, the picker lists
the inventory's threads in their brand's tab, its brands under **+ Brand**; a picked one is copied into the pattern.
**Duplicate** (2026-11-23): any thread or bead in the picker — built-in (DMC, Anchor, Mill Hill, Preciosa …) or your
own — has ⧉ on its row (shown while pointing at it); on the Threads / Beads pages the panel's ⋯ has it, and
its dialog (**Duplicate**). It opens the add form for one of your own with the same brand, name and colour and an
empty code to type (in a numbered organizer: the next free number); nothing is added until it's saved.

### 15.29 Free software: AGPL-3.0-or-later (2026-11-17)
пташечка is licensed under the GNU Affero General Public License, version 3 or later (`LICENSE`; copyright Bohdana
Yurchenko). Third-party fonts, colour data and libraries with their licences: `NOTICE.md`. As the licence asks of a
program used over a network (§13), the app links to its source: ☰ ▸ **Source code** (AGPL-3.0) and
the landing page's footer. A paid subscription for the account (storage, sync) later is compatible: the code stays
free, the hosted service is what's paid for. Outside contributions: decide on a contributor agreement first if the
code might ever be offered under other terms too.

### 15.30 Bead brands: Mill Hill, Preciosa; your own (2026-11-17)
Beads come in brand tabs like threads, but all of them always (no per-pattern choice): **Mill Hill** (series filter),
**Preciosa** Rocailles (finish filter), then bead brands of your own. **Preciosa**: 619 colours / 565 codes in 56
finishes from Preciosa Ornela's own sample cards — codes, finishes and article numbers read from the PDF, each colour
measured off its printed bead strip (`scripts/catalog/import-preciosa.py`; credit in NOTICE.md). A code comes in
several finishes (13600 plain, 13600 matt): the id carries the article number unless it's the plain one
(`preciosa:13600`, `preciosa:13600/33139001`). No package count (sold by weight). **Toho**: no official colour chart
found to build from (retailers' charts are theirs; Toho's site isn't ours to copy) — until one is, Toho beads are
added as your own, in a brand "Toho". Your own beads have a page of their own, **Beads** (`/[locale]/beads`), next to
Patterns and Threads — the same page as Threads (brands, add, change, delete); built-in brand names (DMC, Anchor,
Madeira, Mill Hill, Preciosa) can't be renamed or deleted. In the bead picker **+ Brand ▸ New brand…** shows the
new brand's tab and opens the form for its first bead (a bead brand exists through its beads).

### 15.31 Threads & beads of a pattern (2026-11-17; chosen in "This pattern uses" since 2026-11-30, §15.63)
Which floss and bead brands a pattern uses — not in Pattern info, which is about the design and its author. Stored in
the pattern: `brands`, `onlyBrand`, `beadBrands`, `onlyBeadBrand`, `noBeads` (all optional; `core/pattern/brands.ts`
`materials`). Chosen in the New dialog and the side panel ▸ **This pattern uses** (§15.63): how they come — **One
brand**, **Several brands**, **Numbered organizer** (§15.52), for beads also **No beads** — then the brands as chips.
(The first form, 2026-11-17 — *Start from*, a summary line with *Change ▾*, checkboxes in `MaterialsForm.tsx` — is
gone.)
- **Threads**: one brand (`onlyBrand`) → the key form shows no brand tabs, and your own threads (**+ Custom** or a copy)
  go into that brand (the form shows the brand, not a choice). Several → tabs, + Brand, × (removing only while unused), your own threads in
  any brand, new brands.
- **Beads**: **No beads** → the key form has no Bead and no Floss + bead tab (until 2026-11-30 Bead stayed there,
  greyed). Beads can't be turned off while the key has some.
- A brand the key uses can't be removed. **Like this pattern** (New dialog, §15.64) copies the key and the open
  pattern's threads & beads and fabric exactly as they are; anything the key doesn't depend on can still change.
- Patterns from before (none of the fields): several thread brands as they were, every built-in bead brand.

### 15.32 One home per thing: menus act once, the side panel shows the pattern's state (2026-11-17)
**Rule:** a menu *does* something once (create, open, save out, turn the chart); the side panel *shows* the open
pattern's state, to look at and tweak while working. Nothing is in two places.
- **Pattern ▾** — the pattern as a file: New ›, Open…, Download work file, Open work file….
- **Transform ▾** — the chart's orientation: flips, rotations, Mirror from centre.
- **Side panel** — "Drawing with" and the key, then **one section**, chosen in the bar along the bottom
  (`ui/side/SidePanel.tsx`; editor state + `editor/panelSections.ts`, remembered per browser) — one at a time, so
  the key keeps plenty of room: an icon puts its section in place of the one there; the shown one's icon takes it
  away. The section folds under its header; unfolded, its height is set with the **handle** above it (double-click:
  default 320 px) and content that doesn't fit scrolls inside; the key list takes the rest and scrolls on its own;
  when room runs out the section gives way first. Every section starts with the same space under its header; its name shows at once on pointing (`data-tip-instant`). The bar has two groups, a thin line between:
  used while stitching (References, Chart checks, Totals) · about the pattern (Fabric & size, This pattern uses,
  Pattern info, Versions); the panel follows the same order. Every section is laid out the same way: groups with a
  small heading, rows of label and control, switches for on / off, rarely used details folded. Sections:
  **References** (photos in floating windows first — listed, shown / hidden, removed, **Add a photo window…** — then
  the image behind the chart: switches for Behind stitches and Show with the opacity, Move / Crop and the hint while
  editing, Adjust — rotation, Straighten, Fit, Reset crop, the exact position folded — then Autofill, Replace,
  Remove; or **Add an image…**), Chart checks, Fabric & size (groups Fabric · Grid size
  — **Resize… · Extend canvas… · Crop to content** — · Numbering), **This pattern uses** (§15.63), **Pattern info** (the fields that go into OXS, then the app's own folded unless filled; saved as you leave each; the name is changed
  in the header), **Versions** (the time spent on the pattern, then the copies with Restore), Totals & shopping list (the time
  spent as one small line, the counts as small tags, then what to buy, a line
  each). Adding a picture behind the chart, or asking for a section elsewhere (a guide step, `file.versions`,
  `pattern.editInfo`), brings it in unfolded. Resize and Extend canvas stay dialogs (they ask for numbers).

### 15.33 Pictures in the account: never lost (2026-11-17)
The goal: a photo, a marking or the image behind the chart, once attached, is never lost. For the work the app is
made for, the photos' quality is the point — so they are kept **as they came, never scaled down or re-encoded**.
- **Photos as they came.** A photo window keeps the original file (before: a 1600 px JPEG). The marks layer over it
  is at most 2400 px on its long side (each undo step holds a copy of it) and is stretched over the whole photo;
  marks made over smaller photos keep their exact size. The image behind the chart is kept as it came too (before:
  scaled to 6000 px). A photo over 24 megapixels is used after a word that the app may pause for a few seconds with
  it, longer on a tablet or phone (Cancel / Use it, with "Don't ask again").
- **Into the account, while signed in.** Every change to a pattern's photo windows or underlay also goes up, a couple
  of seconds after it settles: first the pictures (photo, marks, underlay, its straighten source), each once — its
  id is its content hash — then the small records that use them. The browser sends a picture straight to storage
  through a signed form (any size up to 200 MB; the app's own server takes only a few MB), and the account records it
  only once storage really has it. The account refuses records that use a picture it doesn't have, so it never points
  at a missing one. Storage: the `assets` bucket, `users/<id>/pictures/<hash>`; records on the pattern's row (`refs`,
  `underlay`, `pictures_rev`; `db/migrations/003_pictures.sql`); table `pictures` lists what storage has.
- **Nothing waits silently forever, nothing is overwritten unseen.** A change not sent yet (offline, signed out, the
  tab closed) is remembered in this browser and goes up on the next change, on signing in or when the connection is
  back. The account counts revisions: a change made over an older one (another device changed it since) is merged —
  windows from both kept, this browser's version of one both have — never just replaced. Unsent changes here are never
  replaced by the account's.
- **On another device** opening the pattern brings its windows and underlay, with their pictures checked against
  their ids, into that browser; it then works offline like any other.
- **Signing out** takes a pattern's windows out of this browser only when the account surely has them.
- **Clean-up**: pictures no pattern uses any more (old marks, replaced photos, deleted patterns) leave storage a day
  after they were added at the earliest.
- API: `/api/patterns/[id]/pictures` (GET; PUT `{ refs, underlay, base }`, 409 `{ current }` or `{ missing }`),
  `/api/pictures/[id]` (GET → short-lived link, POST → signed upload form, PUT → confirm).

### 15.34 One pattern in several windows or devices (2026-11-18)
Signed in, the same pattern can be open in several windows, browsers or devices. Nothing done in one is lost or
replaced unseen by another.
- **One window edits at a time; the others follow it.** A following window shows the editing window's changes within
  a few seconds (while another window follows, the editing one saves to the account about a second after each change;
  windows check in every 2 s with others around, every 6 s alone, not at all while hidden). It can look around (move,
  zoom, the picker, photo windows, printing), but changing the pattern only makes the bar wave: "Being edited in another
  window. Its changes show here as they're made. [Edit here]"; the toolbar's tools that change it are off (`disabled`)
  and the bar says why (2026-12-26, `editor/tools/waiting.ts`; all of them while the image behind the chart is edited).
  **Edit here** takes over: the window that was editing
  saves its last changes first ("Taking over…"), then follows in turn. A window that's gone (closed, asleep, offline)
  is not waited for; when nobody edits, the first window to check in does.
- **A window says when it goes**: leaving the editor for another page in the tab (My patterns, Account), it stops
  checking in and — once its last save is in — tells the account it has gone; closing or reloading the tab says so
  too (unless a save is still on its way). So the editor opened next, or the page reloaded, edits at once; without
  this the window left behind went on "editing" unseen. One that can't say so counts as gone after 15 s. It says so
  even before its first check-in (its first save may already have made it the editor).
- **The same pattern is the same, however it's written**: copies are compared as the editor reads them, with their
  keys in one order (the account's database keeps its own order; older copies keep empty info fields) and the time
  spent left out. So a reload, or the account's copy coming back unchanged, never asks which version to keep.
- **Revisions.** Every save names the account revision it was made over (`patterns.rev`); one made over an older
  revision is refused and comes back with the account's copy. Then: the same content — nothing to do; nothing changed
  here — the account's copy is shown; **changed in both places** (e.g. work done offline while another device went on)
  — "Changed in two places": both versions side by side, *Go on with this one* / *Go on with that one*. The one not
  chosen is kept in Versions ("The other version (not chosen)" / "This window's version (not chosen)"), so nothing is
  lost either way; choosing this window's version makes it the account's (it takes over the editing first).
- **Versions from every device in one history.** Versions are whole snapshots, so two histories join by time: each
  browser's go up to the account (`pattern_versions`, gzip), the account's come down, and every place thins the joined
  history the same way (§15.7). Opening the pattern or the Versions section brings them together.
- **Offline**: changes are kept in this browser and marked; they go up when the connection is back, over the revision
  they were made on — so they either simply go up or lead to the question above.
- Signed out, or a pattern only in this browser: nothing changes.
- API: `/api/patterns/[id]` PUT with `x-base-rev` / `x-window` (409 `{ rev, doc }`), GET answers `x-rev`;
  `/api/patterns/[id]/live` (`checkIn`, `claim`, `release`); `/api/patterns/[id]/versions`. `db/migrations/004_live.sql`.

### 15.35 Limits per account (2026-11-18)
Sized to the Neon free plan (1 GB Postgres for the whole project, production and `dev` together; 5 GB object storage;
5 GB of network transfer a month). Signed out nothing is limited: everything stays in the user's own browser. Over a
limit nothing is lost — the work stays in the browser, and the app says what to remove (`src/server/limits.ts`).
- **20 patterns** in the account (pro: 500). A new pattern is **stopped before it's made** wherever it starts — the
  editor (New, From a picture, From a PDF chart, opening a file the account doesn't have), the patterns page (New ▾,
  Duplicate), a project (a file → Open and edit, a chart from the kit's photo) — with the room dialog: "No room for a
  new pattern — Your account holds 20 patterns. Delete one to make room.", **OK** and **Manage patterns** (2026-12-14,
  quick wins QW5). Changes to the 20 always go. The account checks again on every save: a pattern that reaches it
  without room anyway (made on two devices offline) is kept in this browser, a toast says so once, and the status bar
  reads "Saved in this browser — your account is full". My patterns ▸ Move to my account stops when it fills.
- **150 MB of space** (pro: 2 GB), one pool (B62): photos, their marks, images behind the chart (and their straighten
  source) that the account's patterns use, and projects' photos and pattern files — each counted once; pictures
  uploaded within the hour count too (on their way). Old marks and removed photos don't. **Soft, capped** (D3): while
  the space is under its limit, the last picture or file may take it over by at most **5 MB** (`OVERSHOOT`); once at or
  over the limit nothing new goes in. A picture or file that doesn't fit is stopped before it's added, with the room
  dialog: "No room for this file — Your account uses 148 of 150 MB, and this needs 12 MB. Remove a reference or delete a
  pattern to make room." The account checks again on every upload (413 `{ error: "quota", used, max }`); one that
  reaches it without room anyway stays in this browser, with a notice. The rule is written once, in
  `core/access/room.ts`, for the server and the app.
- **Offline too** (QW5): the app knows the room on this device — the account's last reading, kept with the account's
  data here, plus the new patterns waiting to go up and the pictures on their way (`editor/room.ts`) — so every stop
  above works offline, and the meter, the account menu and the Account page show the numbers offline ("Counted on this
  device · last checked 14 Dec, 10:20"). Never read on this device and offline: the Account page says so, with Try
  again. Deleting a pattern offline frees no room until the account has the delete.
- **Versions**: at most **30 per pattern** everywhere (was 50; latest 10, hourly for a day, daily for two weeks), and
  at most **25 MB per account**: past it, the oldest versions of the least recently changed patterns go first.
- The account menu shows the use: "Patterns: 3 of 20 · Photos: 42 of 150 MB" (`GET /api/usage`, kept on the device).
- Room at the limits: about 26 accounts all at the maximum, a few hundred in realistic use; past that the Launch plan
  (Postgres $0.35/GB-month, object storage $0.023/GB-month).

### 15.36 The patterns page: Open leads there; gallery and list (2026-11-18)
- **Pattern ▾ ▸ Open…** goes to the patterns page (My patterns) instead of a dialog; the editor's changes are saved
  first. The Open dialog is gone.
- **No footer** on the working pages (redesign 3.7a): its links — the source, support, privacy — are in ☰. Only the
  landing page has one.
- **Gallery | List**, remembered in this browser:
  - *Gallery* — as before: the picture, the name, when it was changed.
  - *List* — one row per pattern: the picture; the name, designer and where it's kept; **Size** (stitches, and cm on
    its fabric count); **Stitches** (colours, stitches, beads and backstitch lines); **Time spent** (and the last
    change); **Takes up** (the pattern file in KB, its photos — how many, MB with their marks — and versions).
  - A compact list was considered and left out: with at most 20 patterns in an account, gallery and list cover it.
- Signed in, the heading says what the account holds: "2 of 20 patterns · 0.1 of 100 MB of photos in your account".
- The figures: one function for browser and account (`core/pattern/stats.ts`). Patterns in this browser are counted
  here (their photos and versions here); for those only in the account the server keeps the figures, worked out at
  every save (`patterns.stats`, `db/migrations/005_stats.sql`; older rows filled in when first listed), so the list
  never downloads whole patterns.

### 15.37 Opening without a jump; signed out = one pattern; one bar; actions on every pattern (2026-11-18)
- **The editor opens what was asked for first.** What to open is read once, before anything shows — `?open=<id>`,
  `?new=1`, a picture or work file picked on the patterns page, or nothing (the pattern last worked on) — and handed
  to the editor's start-up (`editor/startRequest.ts`, `Editor.init(intent)`). A picked pattern is loaded straight away
  (from this browser, or from the account once the session is known); the pattern last worked on is shown only to
  resume. Until the first pattern is in, the page shows the bar and an empty workspace — never another pattern.
  Signed out (`?new=1`, `?new=pdf`) the pattern last worked on shows first, as replacing it may need asking.
- **A new pattern started from outside the editor** (2026-11-23; signed in: New ▾ on the patterns page — blank, a
  photo, an .oxs/.xsd, a PDF chart, a work file): the editor shows only once the new pattern is in. Until then the
  page is the bar and its steps (the photo's settings, the PDF's steps, the questions about the file) — no other
  pattern behind them, not the last one, not the demo. Given up (Cancel, a file that can't be read) it's back to the
  patterns page, with what went wrong said there (`editor/arrival.ts`).
- **Signed out there is one pattern** (assumed from now on: no signed-out browser keeps more). So: Pattern ▸ Open…
  only signed in; the patterns page signed out shows that one pattern (Continue), New and the invitation to sign in,
  no list. Gone: reading libraries saved in localStorage by 1.2.1 and earlier, "kept for good" in the one-pattern
  rule (signed out, replacing an edited pattern still asks first), and tracking whether there are other patterns.
- **One bar on every page** (`ui/common/appBar.module.css`, `AppBrand`): the same height, padding, colour and logo in
  the editor, on My patterns, Threads and Beads, and while a page loads — going between them nothing moves.
- **The same actions on the Continue card, the gallery and the list** (⋯): Open · Download .xbird (the pattern with
  its photo windows, image behind the chart and versions — this browser's and the account's — without opening the
  editor) · Rename… · Duplicate ("Tulips (copy)", its photos shared, not its versions; counts toward the 20) ·
  Photos… (each photo window and the image behind the chart with its picture, size and Remove, and Remove all —
  frees its room in the account; the pattern stays) · Keep in my account (one only in this browser) · Delete… (asked
  first: Cancel · Download .xbird, then delete · Delete). Signed out: Download, Rename, Photos.
- **The list, redone**: a 240 px picture (1.2 × a gallery card's); the name as the title, Open and ⋯ beside it; the figures as label / value
  lines — Size (stitches · cm on its count) · Stitches (colours · stitches · beads · backstitch lines) · Time (spent ·
  edited …) · Space (pattern KB · photos MB · versions). The Continue card shows the same lines.

### 15.38 The account page (2026-11-18)
- `/account`, reached from the account menu (Account, under My patterns): like most apps' settings — the sections in
  a navigation on the left (on a phone, a row on top), the chosen one on the right. For now one section, **Account**;
  more to come (preferences, a profile picture, password…).
- **Account**: who is signed in (email, name, member since), and **Delete account** — what it deletes (the
  patterns, their photos and versions, your own threads and beads, on every device), that it can't be undone, to
  download what to keep first, and that patterns kept only in this browser stay. Deleting asks first: the account's
  email typed to confirm (any case) — Delete my account stays off until it matches.
- Deleting (`DELETE /api/account` `{ email }`, checked against the session): the account's files in storage
  (`users/<id>/`: photos, marks, previews), then the user — and with it, by the database's cascades, its sessions,
  patterns, versions, pictures and windows, threads and beads. This browser's copies of the account's patterns go too;
  then the page says it's done and offers My patterns, signed out.
- Signed out, the page invites to sign in. The privacy policy names both ways to delete (here, at once; or by email).

### 15.39 Signed out: the editor only; every brand from the start (2026-11-18)
- **Signed out there is only the editor.** My patterns, Threads, Beads and Account are for signed-in users: signed
  out they give way to the editor (`ui/account/useSignedInOnly.ts`; nothing of them shows meanwhile), and the logo is
  just the logo. The privacy page stays open to all. Your own threads and beads live in their pattern then; seeing
  the pages they get once signed in is part of the reason to sign in.
- **The account menu** (signed in): My patterns · My threads · My beads (*now Floss · Beads*, §15.57) · Account, then Sign out — the same in the
  editor (which saves first) and on the other pages.
- **Every brand from the start**: the demo has every thread brand (DMC, Anchor, Madeira) and every bead brand (Mill
  Hill, Preciosa), so the picker shows how much is there. A new pattern starts from a preset — Simple, DMC only, by
  default (§15.64); the side panel ▸ This pattern uses changes it. Patterns made before keep theirs.
- **A tip, signed out, the first time a thread or bead of your own is being made** (`ownColours`): it's kept inside
  this pattern — and in its .xbird file; with an account it's kept for good, in every pattern, on every device, with
  pages of its own (My threads, My beads).

### 15.40 Space bars on the account page; a proven sign-in; the live banner (2026-11-18)
- **Account ▸ Space in your account**: patterns ("3 of 20") and photos ("42 of 100 MB") as bars — teal while there's
  room, amber from 80 %, red when full — and what to do: remove photos from a pattern (My patterns ▸ ⋯ ▸ Photos) or
  delete patterns (⋯ ▸ Delete), downloading them first as .xbird files to keep them. From 80 % the note says
  "Almost full." in an amber box.
- **Sign in**, the way most apps do it (it was too easy to type the code and hit Cancel, right under it): one column,
  the logo and a title; Continue with Google (with its G); "or"; the email and **Continue with email** under it, full
  width. Then "Check your email — we sent a 6-digit code to …": a big code field that signs in by itself once all six
  digits are in (typed or pasted), Sign in under it, Use another email · Send a new code (after 30 s). No buttons at
  the bottom: ✕, Esc or a click outside closes. A wrong code: said under the field, the field cleared for another
  try; nothing ever stays stuck on "Signing in…".
- **My patterns ▸ "Account storage: 35%"**, by the heading (the pattern count beside it is gone — it didn't match
  the account's): one number for how full the account is — its closer-to-full limit, patterns or photos, as that one
  is what stops you — with a small bar, amber from 80 %, red when full; both limits on hover; it opens the Account
  page.
- **"Being edited in another window"** (§15.34) is a banner across the top of the chart, hard to miss: an amber card,
  an icon, a bold title, the line under it and **Edit here**. Taking over shows a spinning wheel: "Taking over… The
  other window is saving its last changes."

### 15.41 PDFs as references, page by page (2026-11-18)
A chart often comes as a PDF of several pages. A PDF can be added wherever a photo can — behind the chart
(References ▸ Add, or dropped on the editor ▸ Put behind) or as a photo window — and its pages are gone through one
at a time.
- **Pages**: "‹ Page 3 of 12 ›" — in References for the image behind the chart, in the window's own bar for a photo
  window. Drawn in the browser by PDF.js (Apache-2.0, NOTICE.md; loaded only when a PDF is opened) at 4600 px on the
  page's long side (about 400 dpi on A4), "Drawing the page…" meanwhile.
- **Each page where it was**: behind the chart, every page keeps its own placement — position, crop, turn and
  straightening; going back to a page puts it exactly where it was left (straightened again the same way). A new page
  starts fitted to the chart. In a window, every page keeps its own marks.
- **Stored**: the PDF itself — as it came, counted toward the photos' 100 MB, synced to the account (its pages'
  marks too). The page shown is drawn from it: kept in this browser only, drawn again wherever it's missing (another
  device, a work file).
- **Work files (.xbird)**: a PDF travels inside (`pdf.src`), with its pages' places and marks; the page shown goes
  along as an ordinary picture, so older versions still show that page.
- Straightening, Autofill and the rest work on the page shown. A PDF can't be turned into a pattern (drop ▸ no such
  choice).

### 15.42 .oxs: brands named, and this app's own files read back exactly (2026-11-18)
- **Brands in numbers**: a pattern that keeps to the brand other apps assume — DMC threads, Mill Hill beads — names
  colours by code alone ("310"). Otherwise (several brands, or a single other one) every colour's number starts with
  its brand, threads and beads apart: DMC 310 · ANC 403 · MAD 2400 · MH 00557 · PREC 00050 — a brand of one's own in
  full ("Kreinik 032"); blends and floss + bead name each part so ("DMC 310+Kreinik 032"). The colour's name is its
  name alone.
- **This app's own details**, which other apps ignore: each palette item says exactly what it stands for (its key
  entries with their symbols, the colours of one's own, blends and floss + bead it uses — `stitchwork`), a bead
  between cells says where it is (`stitchwork_x/_y`), the chart its brands (`stitchwork_materials`). Read back, the
  pattern is the same: size, fabric, info, brands, the key in its order with its symbols, own colours, every stitch,
  bead, knot and line. Key entries the chart doesn't use aren't in an OXS. **Always a new pattern** (a new id).
  *Fixed 2026-11-23:* one bead colour used both in cells and between cells is **two key entries** (they live on
  different layers; `sameKey` tells them apart by `st`) — before, the bead between cells took the cell's entry and was
  drawn in a cell. One palette item holds both; each entry carries its place in the key (`i`) so the order comes back
  as it was (older files: the items' order).
- **Other apps' files** (or ours edited elsewhere): brands read off the numbers — "ANC 403"/"Anchor 403",
  "MAD …", "MH 00557", "PREC 00050"; a number naming a brand the app doesn't know ("Kreinik 032") is a thread of
  one's own of that brand — never DMC 32; a bare number is DMC (Mill Hill for beads), as every app takes it.
- **Own threads and beads from a file** join the account's (signed in) as before — now with a word: "Added to your
  own threads & beads: Kreinik 032, Toho 11-21".

### 15.43 A .xbird of a pattern one already has; beads in a cell take the cell (2026-11-18)

**.xbird of a pattern already here.** A .xbird keeps its pattern's id. Signed in, opening one whose pattern is in My
patterns (this browser or the account) never replaces it silently:
- **Just as it is here** (same content): that pattern opens — "“Rose” is already here, just as in the file — opened it".
- **Otherwise** a dialog: "You already have this pattern" — "This file is an **older** / **newer** / **another**
  version of “Rose”." — buttons **Cancel** · **Replace mine** · **Add as a new pattern** (default).
  - Older / newer: the file's `saved` time (ms; written into every .xbird since 2.0 — the download time from the
    editor, the pattern's last save from My patterns) against when one's own was last saved. A file without it:
    "another version". Older apps ignore the field; the .xbird format version stays 1.
  - **Replace mine**: one's own goes into its Versions first ("Before loading a file"), then the file's content takes
    its place under the same id (the file's versions join the history).
  - **Add as a new pattern**: a new id, named "Rose (from file)"; one's own stays as it was.
  - **Cancel** (Esc, outside): nothing is loaded.
- Opened from My patterns' "Open file": the editor shows first, then asks (Cancel leaves the pattern shown).
- Signed out there is one pattern; opening a file replaces it as before. .oxs files always come in as a new
  pattern (§15.42).

**Beads in a cell take the cell** (§6.2): with override off a cross, half cross or partial stitch isn't put under a
bead in a cell, and such a bead isn't put on a stitch; with it on, the new one replaces the other. A bead **between
cells** still goes on top of anything. Cells that already hold both (older charts, other apps' files) stay as they
are and move, paste and mirror together.

**Edit frame** (§15.15): shown also when a corner of the image is in view, as long as a side's middle handle or the
rotate buttons are out of reach.

### 15.44 A PDF of several pages: picking the page to start with (2026-11-18)

Adding a PDF (behind the chart or in a photo window, also by dropping it):
1. it is read; **one page** → as before: behind the chart its corners are lined up straight away (the straighten
   dialog), in a window it shows;
2. **several pages** → "Which page to start with?": every page as a mid-sized preview (drawn as they scroll into view,
   a spinner until then), page 1 picked; click picks, double-click picks and goes on. The note says the pages can be
   switched any time later — "in References (‹ Page 2 of 12 ›); each page keeps its own placement" behind the chart,
   "in the window's bar …; each page keeps its own marks" for a window;
3. **Line up page N** (behind the chart) → that page drawn sharp, then the straighten dialog; **Show page N** (a
   window) → the window on that page. **Cancel** (Esc, outside): nothing is added.
Only the page picked is drawn at full size (§15.41); previews are never stored.

### 15.45 Export back in Pattern ▾; the work file and the .oxs say which is which (2026-11-18)
- **Pattern ▾**: New ›, Open…, — Download work file (.xbird)…, Open work file…, — **Export ›**: PDF chart to print,
  PDF for Pattern Keeper, — Chart images (PNG) ›, Preview images (PNG) ›, — Shopping list (CSV), Open Cross Stitch
  file (.oxs)…. The 🖨 button is gone; the guide's last step opens Pattern ▾ › Export. (Since 2026-11-30 Export is
  no submenu: its items are in Pattern ▾ itself, under an **EXPORT** heading — §4.1.)
- **Download work file (.xbird)…** opens "Work file or .oxs?": what each is for (.xbird: this app, everything in
  it; .oxs: other cross-stitch apps, key and chart only), that neither is for printing — *PDF chart to print* and
  *PDF for Pattern Keeper* are in Pattern ▾ under Export. Buttons: Cancel · Save .oxs · **Save .xbird**. **Open Cross
  Stitch file (.oxs)**, under Export, saves straight away — picked there, it's meant (2026-11-19). "Keep this
  pattern? — Download it" saves the .xbird straight away (it's already said there).

### 15.46 New ▸ from an .oxs or a PDF chart; this app's PDFs carry the pattern (2026-11-18)
- **New ›** (Pattern ▾, and My patterns' + New ▾): Blank pattern…, From a photo…, From an .oxs file… (the file
  picker shows .oxs only; read as in §15.42), From a PDF chart…. My patterns' PDF item opens the editor on
  `?new=pdf`, which starts with the explanation below.
- **From a PDF chart…** first says what it is: *not* adding a PDF as a reference to trace — it reads the pattern
  itself, the chart and the key; it needs a PDF Pattern Keeper can read or one made by a cross-stitch app; a scan or
  a PDF made from photos won't work; if it doesn't: a blank pattern, the PDF in a floating window for the key and
  behind the chart to trace, then Autofill. Cancel · **Choose a PDF…**. Replacing the open pattern asks first like
  any other (§15.25, "Keep this pattern?").
- **This app's PDFs** (PDF chart to print, PDF for Pattern Keeper) carry the pattern as an attachment,
  `<name>.xbird` — the pattern without photos and without learned photo examples. Viewers list it; chart apps
  ignore it. Read back, the very same pattern: own threads and beads, blends, symbols, every stitch, bead, knot and
  line — **always a new pattern** (a new id), as with an .oxs.
- **Any other PDF**: read as another app's chart (§15.47), then its steps (§15.48). Nothing read: "No pattern could be
  read" — it may be a scan, made from photos, or from an app not read yet — and the way to trace it.
- **Planned 2026-11-18, built in §15.47–15.48** (part stitches, knots and beads of other apps, and more apps:
  BACKLOG B23): reading other apps' PDFs — symbols as text (Pattern Maker, WinStitch, MacStitch,
  PK-ready files, this app's older PDFs), as stamped pictures (FlossCross) or drawn shapes; pages placed by their
  edge numbers; the key's rows matched to the symbols. Then the steps: the grids found (untick the ones that don't
  fit — only when the size or overlaps don't add up), faded cells (asked only when found), the key (rows not matched
  set up by hand; Open in the editor only once every symbol has a valid entry), success — with *Keep the PDF as a
  reference* (behind the chart, already lined up), ticked. Half and quarter stitches, knots and beads of other apps
  later. Test PDFs of other people's designs stay out of the repository.

### 15.47 Reading another app's PDF chart (2026-11-18)
`core/formats/pdfChart`: what each page draws (`extract.ts`, from pdf.js: every character with its box, every
stamped picture with a key of its pixels, straight strokes, filled upright rectangles), then:
- **Grids**: symbols — characters of one font and size, or pictures of one size — on a square lattice (the same
  step across and down, most of them on it). The grid's own lines, where drawn, give its edges and cell boundaries;
  else its symbols do. Symbols much smaller than the rest (part stitches) are counted and left out for now.
- **Placing**: the numbers along a grid's edges — the row of numbers nearest each edge (a page heading further out
  isn't numbering; a number by a corner belongs to the edge it is further out from), over the middle of a cell or on
  the line after it — say which columns and rows of the whole chart it shows. A single grid without numbers is the
  chart; more than one: those without numbers aren't placed. Grids showing the same cells (overlaps, an overview
  page) agree or count as conflicts; a faded cell gives way to the same cell shown in full.
- **Size**: the grids' extent; when the PDF states a size ("125 x 125 stitches", "89w X 119h") up to three less and
  every symbol fits, that size (frames often take in an empty row or column).
- **Key**: a symbol drawn outside the grids, alone, followed on its line by a thread: a brand and number (DMC, ANC /
  Anchor, MAD / Madeira, MH / Mill Hill beads, PREC / Preciosa; "DMC310"; BLANC); a number the catalogue lacks is
  settled by the colour's name ("DMC 1 White"); a brand as a column heading covers rows giving the number alone;
  two threads joined by + a blend; so are a symbol's rows of threads one under another with the symbol halfway down
  them (Pattern Maker: "1 DMC 772" over "1 DMC 3053", up to four) — rows nearer another symbol of the column are
  that one's, and they aren't a backstitch list. Brands the app doesn't know aren't guessed.
- **Backstitch**: strokes over a grid thicker than its lines (an eighth of a cell or more), ends on cell corners or
  halves, not in a style the grid itself is drawn in (three or more lines across half the grid); one line style per
  ink and width. Its thread: the only thread a key lists without a symbol; else the nearest key thread by colour —
  not when printed plain black or grey (many charts print every line so).
- **Result**: name (the PDF's title, else the biggest line on page one), size, fabric count ("Aida 14", "14 count"),
  whole crosses and beads, backstitch; then the steps (§15.48).
- Read so far: Pattern Maker (symbols as characters on colour-filled cells; its black backstitch needs its thread
  set), FlossCross (symbols as pictures, an overview page), this app's own PDFs made before they carried the pattern.
  Tests: a chart made by the tests in another app's manner (`tests/support/otherAppChart.ts`, also
  `tests/fixtures/other-app-chart.pdf`); other people's charts only in `tests/fixtures/private` (not committed).

### 15.48 A PDF chart's steps; the PDF kept behind the chart, lined up (2026-11-18)
"Reading the PDF…", then one dialog (`PdfChartDialog`), each step only when there is something in it to settle —
nothing: straight to *Pattern read*. Back goes to the step before; Cancel adds nothing.
1. **The grids found** — when they don't add up: cells shown differently, grids without numbers (left out, can't be
   ticked), or another size than the PDF states. Every page with a grid, drawn, the grids outlined; per grid a tick,
   "Page 2 · columns 15–30, rows 1–20"; unticking puts the chart together again ("Together they make 16 × 20").
2. **Faded cells** — when cells are shown only faded: "Leave them empty" (default) · "Stitch them like the rest".
3. **The key** — when a symbol or a line style has no thread. A wider dialog, as tall as the screen allows and always
   that tall (rows opening and closing don't make it grow and move); on the left **PDF | Chart** (PDF first) — the PDF
   itself, to read the key from: ‹ Page 5 of 6 ›, − 200% + (the percentage: back to the page's width). It opens at
   the first symbol to set up — its row of the key (or, not in the key, its cell in the chart; a line style: the key's
   list of threads without symbols, else one of its lines), zoomed to 200%, scrolled to it — and from then on **stays
   where the user puts it** (2026-11-19): opening another row doesn't move it, the row is marked where it is when on
   the page shown — a key row as a band across the page from its symbol; the Chart tab and back finds it where it was
   left. A row clicked stays where it was in the list, though one above it closes. *Chart*: the chart as it will be (each cell its thread's colour,
   unsettled ones a dot on white, the symbol being set up standing out). On the right, per symbol its picture as the PDF draws it,
   its key row's text, its cells, its thread. Choose…: Thread / Bead, a brand's catalogue searched by number or name
   (Enter takes the first), "Closest to its colour in the PDF" when the chart fills cells; or leave the symbol out
   (its cells empty). Backstitch line styles alike (threads). **Next** only once every one is set or left out; once
   shown, the key stays a step.
4. **Pattern read** — "Snowy Owl: 30 × 20 stitches, 3 colours, 2 backstitch lines."; part stitches left out are
   said. ☑ **The PDF goes behind the chart, lined up, and into a floating window** — always (ticked and greyed: said,
   not a choice; updated 2026-11-18): the PDF stored once, as the underlay (§15.41), behind the stitches, each chart
   page placed over the cells it shows (its grid cut out, no straightening — `linedUpPages`), the page with the
   biggest cells shown first; and as a floating window (§15.41) on the key's page. No room in the account for it:
   said (§15.35), the pattern opens without it. **Open in the editor**: a new pattern.
Own threads (brands the app doesn't know) are set up in the editor afterwards. Fixed on the way: a PDF page behind the
chart whose picture can't be loaded is drawn again once, not over and over.

### 15.49 Something went wrong?; the privacy policy brought up to date; shortcuts back in the header (2026-11-18)
- **☰ ▸ Something went wrong?** ("Write to us — a problem, or a wish"), next to the privacy policy, opens `/[locale]/support`
  in a new tab: write to bohdana.o.yurchenko@gmail.com (a **Write an email** button: mailto with "пташечка <version>: "
  as the subject); what helps (what you did / expected / got, a screenshot, the version, browser and device, the
  work file); **Using пташечка** — free software as is, no warranty (AGPL), keep a copy of what matters; you are
  responsible for the patterns you make — respect a designer's copyright, usually a copy for your own stitching only;
  the app can't publish or share patterns, they stay in your browser or your own account, we don't look at them; a
  link to the privacy policy.
- **Privacy policy**: what an account keeps now names versions, photos, scans and PDFs with their marks, and your own
  threads and beads; a section **Who can see your patterns** (private to the account; not looked at; accessed only to
  run the service, to look into a problem the user reports and asks to be checked, or when the law requires);
  removing a photo or PDF on its own (its window, or the image behind the chart), not the "⋯ ▸ Photos" there isn't.
- **Keyboard shortcuts**: a ⌨ button in the header, left of ☰ (no longer in ☰); the panel opens under it, wider and
  airier (each row's keys beside it, dashed row lines); ⌨ again, Esc or a click outside closes it. The guide's
  tools step points at it.
- **Guides for 2.0**: *New pattern* gets a tip — a PDF from a cross-stitch app or an .oxs: New ▸ From a PDF chart /
  From an .oxs file (both highlighted); *The key* and *Chart behind the stitches* take a photo, scan or PDF (a PDF of
  several pages: pick one, switch later) and say a scan beats a photo — it lines up exactly and Autofill reads it far
  better; Autofill's tip and its "before you start" ask for a scan or PDF; the photo-window tip is "A photo, scan or
  PDF in its own window", with its pages turned by ‹ › in the window's bar.
- **Release 2.0.0**: notes in `src/core/release/changelog.ts` (grouped, short: big features in a line each, the small
  ones as "many smaller improvements and bug fixes"), `package.json` 2.0.0.
- **☰ on the other pages** (My patterns, threads, beads, account): the editor's ☰ without what is the editor's only
  (guide, What's new, toolbar) — language, theme, Something went wrong?, privacy, source code, Glory to Ukraine; the
  language picker is no longer in their bar. My patterns' empty state offers *From a PDF chart…* too.
- **Placeholders aren't kept** (fixes "a default heart pattern gets created"): the demo, and the empty pattern a new
  one starts from, are placeholders — nothing of them is kept, no draft and no saved pattern, however long they're
  looked at (time spent on them isn't counted), until they're edited — a stitch, or a picture added behind the chart
  or in a photo window. Before, looking around the demo for a few
  seconds drafted it (My patterns then offered it as *Continue stitching*) and saved it to the account. Starting
  something new (`?new=…`, a picture or file handed over) with nothing worked on here starts from an empty pattern —
  no key, no stitches — not the demo.

### 15.50 Installing пташечка as an app, on laptops (2026-11-18)
- **Manifest per language**: `/[locale]/manifest.webmanifest` (`src/ui/install/manifest.ts`), linked from the
  layout's metadata. One app (`id: "/"`) whichever it was installed from; it opens in that language (`start_url`
  `/uk` or `/en` — `/` would always be Ukrainian). Own window (`standalone`), the default theme's background, icons
  192 / 512 and a maskable 512 (the bird smaller, on the background — the plain one's beak and tail reach the edges),
  `src/app/apple-icon.png` for Safari. The 192 / 512 are the logo's large drawing on nothing, by `scripts/app-icons.mjs`
  (2026-12-30); the maskable one and Safari's need a ground and still show the blue tit. Shortcuts on the
  app icon: New pattern (`?new=1`), My patterns.
- **Title bar follows the theme**: `applyLook` sets `<meta name="theme-color">` to the look's `--bg`.
- **☰ ▸ Install the app…** (editor and the other pages), only on laptops (fine pointer, hover, ≥ 1024 px wide) and
  not in the app's own window: Chrome / Edge with their prompt kept (an inline head script catches it — it comes once,
  maybe before ☰ exists) — the dialog's **Install** shows it; without it (used already), the dialog points at the
  browser's install button; Safari 17+ on a Mac: **File ▸ Add to Dock…**; Firefox and phones / tablets: no item. The
  dialog says what it gives (a window and an icon of its own, the same patterns and account) and that **it still
  needs the internet to open**.
- **Not yet**: opening without the internet (BACKLOG B21); opening .xbird / .oxs files from the computer (file
  handlers, undecided — B7).

### 15.51 Does your app read it? — test files to check reader apps (2026-11-19)
Apps read our files differently (one skips some bead sizes, another shows ¼ stitches as petites — `docs/IMPORT-PARITY.md`).
`/[locale]/check`, for everyone, signed in or not:
- **Three test files**, one per tab: the **.oxs** (75 samples), the **PDF for Pattern Keeper** (26: what it tracks,
  and — marked *should be missing* — what it leaves out on purpose), the **PDF chart to print** (36: every stitch,
  bead and line on its three views; the key, cover, pages). Each sample sits in a box with its **number drawn on the
  chart** — backstitch digits in DMC 310 on the .oxs chart, whole crosses of DMC 3799 on the PDF charts (Pattern
  Keeper carries nothing else); 5 empty cells all round each chart (the .oxs's #72 sits on its bottom edge, its box
  reaching down to it; #75, a 5 × 5 Rhodes heart, reaches into the margin below its row); checks of the whole file (key, pages) come last, numbered on. The charts are built by
  `core/readerCheck` (`oxsSuite`, `pkSuite`, `pdfSuite`); sample ids never change once released (marks are stored
  by them), new samples go at the end. The .oxs is also `tests/fixtures/oxs-showcase/showcase.oxs`, described in
  `showcase.txt` (`oxsShowcase.test.ts`).
- **Special stitches** (2026-11-30): .oxs #73 Smyrna cross over 1 cell, #74 over 4 cells, #75 Rhodes heart; the PDF
  chart *smyrnas* and *rhodesHeart*. OXS has **no element for a special stitch** — neither Ursa's list of object types
  nor XSPro's additions (checked 2026-11-30) has Smyrna, Rhodes or any other — so they go as their lines, plain
  `<backstitch>` to other apps, the palette item named "… (Smyrna cross over 1 cell)"; what's checked is how an app
  shows those lines. This app reads them back as special stitches (§15.58).
- **The page**: what it's for and three steps (download · open in your app · go by number); the tabs; the check's
  bar — the app's name (suggestions per file), **Download**, progress (fine / with issues), **Results**, **Clear
  the check**; the chart as this app shows it (zoom, fit; nothing to edit) beside the list, under headings. A number
  picked on the chart opens its item in the list, and an item picked in the list rings its box on the chart, each
  brought into view. The open item: how the file writes it, **All good** / **Issues** (with an optional note of
  what's wrong); "all good" moves on to the next item not marked yet.
- **Results** open by themselves once the last item is marked (and from the bar any time): how many are fine, then
  what the issues have in common, by what each item tests (its tags — "your own beads", "bead sizes"): first what
  fails wherever it was checked ("Doesn't work: bead sizes (3 of 3)"), then what fails in part ("Issues with ¼
  stitches: 1 of 5") — as few lines as explain every issue — "Everything else works", and the items with issues and
  their notes. **Copy results** copies it as text.
- **Kept**: signed out, in this browser, one check per file — clearing it is how another app gets checked (the page
  says so, with Sign in). Signed in, in the account (`reader_checks`, migration 006, `/api/checks`), as many as wanted
  (up to 30): the .oxs tab lists them (app · progress) with **Check another app** and **Delete this check**. On
  signing in, this browser's checks move into the account.
- **Reached from**: the editor's ☰ ▸ Does your app read it? (a new tab); signed in, the top bar's **App check** tab
  on the other pages (their ☰ doesn't have it); the quick-start guide's step 10 (☰ opened on the item, **Open the
  check**); a tip after the first .oxs export, from wherever it was saved (`exportAs`), with the same button.

### 15.52 Numbered organizer (2026-11-19)
Every brand and every custom thread is global (§15.28): made anywhere, offered everywhere. A **numbered organizer** is
the opposite: for kits whose floss (or beads) comes in an organizer and is only a number — 1, 2, 3 … — with no brand
to name. Its colours belong to one project only.
- **A way of coming, not a brand**: in **This pattern uses** (the **New** dialog and the side panel, §15.63), floss and
  beads each have **One brand · Several brands · Numbered organizer**, the organizer with a one-line hint. It is
  either / or: with the organizer there are no brand chips, no *＋ Your own* and no brand tabs; with brands there is no
  organizer. Floss and beads choose
  apart. The organizer is stored as the reserved brand name `Numbered organizer` (`ORGANIZER`, `core/catalog/catalog.ts`)
  alone in `brands` / `beadBrands`, with `onlyBrand` / `onlyBeadBrand` set (§15.31); its colours are ordinary `customs`
  of that brand. Typing that name (or its translation) as a brand of one's own is refused.
- **Locks**: **Numbered organizer** is greyed while the key uses brand floss; the brand modes are greyed while the
  organizer has any number (threads and beads counted apart). Leaving the organizer returns to the brands chosen
  before (all built-in ones if none).
- **No brand, no name, no "yours"**: an organizer colour is a number and a colour. In the key, the shopping list and the
  CSV it reads as the bare number (`brandCode`: `3`, not `Custom palette 3`); it has no name, so there is no "Custom" /
  "Своя" label, no "yours" tag, no name field in its form, and no brand line in its form.
- **Stays in the project**: its colours never join the account's inventory, are never saved to it and never offered in
  another pattern (`editor/threads/inventory.ts`). Starting a new pattern from this one's key copies them, and the
  copies are independent.
- **Numbers**: the form offers the next free number (1, 2, 3 …); a number is taken once per kind (case and spaces
  aside). A colour can't be moved into or out of the organizer by editing. With an empty organizer the picker opens
  straight on the form for its first number.
- **Import**: in the PDF chart's key step, each symbol or line the reader couldn't match has a **Numbered organizer**
  tab — a number and an approximate colour; the same number is one colour in the pattern. Once a row of a kind uses the
  organizer, the other rows of that kind are offered only it (and the reverse: brand rows hide the tab). An **.oxs** with
  colours no brand here has asks once — *My own threads* (as before) or *Numbered organizer* (the number as it is, the
  file's colour, no name). This app's own files are read back exactly and aren't asked. Only bare numbers go to the
  organizer: a colour whose number names its brand ("Kreinik Blending Filament 032", from an .oxs or an .xsd) is
  always one's own thread under that brand, with the file's name (2026-12-08).
- **Default floss**: in an organizer project the key form starts on its first number, and on nothing while the
  organizer is empty (§15.31).
- Not done: an .oxs with some colours matched and some not still mixes brands and the organizer for that file (the
  unmatched ones all go to the organizer); the organizer can't be turned into a real brand later.

### 15.53 Landing page (2026-11-23)
`/uk` and `/en` are a **landing page** for newcomers; the **editor moved to `/uk/editor`, `/en/editor`**.
- *Redesigned 2026-12-29* (the canvas's `S7-landing-web`): it speaks to **designers and stitchers**. The headline is *From
  paper to fabric*; always light, in the colour of the theme this browser has stored (550 dark shows 550 light), else the default.
- **Two ways in**, at the top and at the end: **Open the editor** (no sign-up) and **Start a project**
  (`/start?sign-in=1&for=project`: the sign-in in the words of a project, then Projects, or home for who lacks that role). A
  phone, and a tablet once its screens are released, has only *Start a project*, with "The editor is on the laptop", and other
  words in parts 3 and 4. **The stitcher role isn't given by itself yet**: until who gets it is decided, a new account
  coming this way ends on My designs, so the page isn't to be released before that (redesign-build-plan.md, B5 and L20).
- **Seven parts** on one red thread: a crooked photo, Autofill, the editor, files (with the link to the check of one's app,
  §15.51), the stash and what to buy, crosses a day, a month in pictures. Then the two ways again and the footer.
- **One stork's crosses build every picture** (2,975 in four colours; all counts on the page are the design's own): held in place
  while the texts pass, they fly to the next picture as the page is scrolled, and only then. The thread sews itself as far as
  one has scrolled. The paper on the first screen is pulled back by the red button, by hand or with ← →; the page
  opens with that once, about 2 s. Less motion asked for: every part has its finished picture, nothing moves.
- **Every width**: the first screen always fits the window, headline to buttons; wider than the page, paper and lake go to the
  edges; under 1000 px and on an upright tablet one column, the picture held at the top; a phone on its side has the text
  beside a still picture.
- **No reader app is named** but Pattern Keeper: the others are "your embroidery app".
- **The logo** leads here when signed out — in the editor and on the check page (before, it led nowhere signed out,
  §15.39); signed in it leads to My patterns, as before.
- **Code** (`src/ui/landing/`): the words are the server's (`Landing.tsx`, `beside.tsx`); `firstScreen.ts` sizes the first screen
  before the first paint; `scene/` draws (`flock` the crosses, `scenes` where they stand, `flight` between two, `painter`,
  `thread`, `layout`, `page`); the editor's window is made of the editor's own parts, loaded apart (`EditorParts.tsx`).
- **Static**: the page uses no account, and of the storage only the theme's colour (`look.ts`). Texts are in `landing` in the messages.
- **Who skips it** (`src/proxy.ts`): a request with the sign-in session cookie (only its presence is checked), and the
  editor's old links `/uk?open=…`, `/uk?new=1`, `/uk?new=pdf` go on to the editor, keeping the query. The installed app
  starts at `/<locale>/editor` (manifest `start_url` and the *New pattern* shortcut); one installed earlier, still
  opening on `/<locale>`, is sent on by a line of script when it runs standalone.
- **The start design** (`src/core/pattern/demo.ts`, its chart `stork.ts`; since 2026-12-29) is what a first visit opens:
  "Лелека" ("Stork" in English), the stork by a lake with a heart on a thread in its beak, 112 × 126, 11 entries. It has
  every kind of stitch: full crosses (DMC 310, 321, 3846), half crosses (3846, the water's lower rows), a blend (739 +
  3821, the sun), ¾ and ¼ stitches (the sun's edge) and petite ones (the reeds' tips), backstitch (310 the leaves, 321
  the thread), French knots (310, the reeds), beads (MH 02097, drops), floss + bead (310 + MH 02014, the eye) and a
  special stitch (the Rhodes heart, 321). A design begun from an earlier start design stays what it is.
- **The great tit** (`tests/support/chickadee.ts`), the start design till then, is what the e2e tests open the editor on
  (`openEditor`). A синичка on a branch, in a frame, 60 × 60, 13 entries. Its **Kreinik 002 Gold** (`DEMO_KREINIK`) is a thread of the pattern's own: in the designs
  begun from it, like an organizer colour, it stays in the pattern and never joins a signed-in account's threads
  (`editor/threads/inventory.ts`).
- **Links into the editor** use `EDITOR` (`src/i18n/navigation.ts`): My patterns (Continue, Open, New), Account,
  Does your app read it?, privacy and support's *back*, and signed-out visits to signed-in pages (§15.39).

### 15.54 Feature usage counts (2026-11-23)
Our own count of which features are used — instead of Vercel's custom events (paid). Not important data: some may be
lost, and it may be minutes out of date.
- **What is counted**: every command run from a **button or menu item** (`useCommand`, a *click*) or a **shortcut**
  (`ShortcutManager`, a *key*; also held Space / Alt as `tool.hold:pan|picker`), and dropping files on the editor.
  A feature is the command id, with its argument where that names the thing used (`tool.select:fill`,
  `file.export:oxs`, `draw.pickBrush:3`… — the list is `ARG_NAMED` in `core/usage/featureUsage.ts`). Commands run by
  other commands or at start-up are not counted. Signed in or not is noted at the time of use.
- **In the browser** (`editor/usage.ts`): one `Map` from "signed in · click/key · feature" to a number — counting is
  one map update. The counts go up **10 minutes after the first one**, and **when the page is hidden or closed**
  (`Editor.flush`), in one `navigator.sendBeacon` to `POST /api/stats`; then they start again from zero. A failed send
  just loses them: nothing is retried, kept or shown.
- **On the server** (`app/api/stats`, `server/usage.ts`): no sign-in needed, nothing about the sender kept. Signed in
  as an **admin** (§15.55), the batch is dropped (204, nothing written): the author's own heavy use would tilt the
  numbers (2026-11-30). Signed out, an admin's use is counted like anyone's.
  The batch is checked (feature names by pattern, ≤ 400 rows, each count ≤ 5000) and added in **one upsert** to table
  `feature_usage` (migration 007): one row per **UTC day × feature × signed in**, with `clicks` and `keys`.
- **Reading it**: the **Stats** page, for admins (§15.55).
- **Privacy policy**: one paragraph under *Analytics and cookies* (uk + en).

### 15.55 Roles; the Stats page (2026-11-23)
- **Admin role**: the sign-in service's own `role` column on `neon_auth."user"` (Better Auth's admin feature; new
  users get `user`). An admin has `admin` there, set by hand in the database:
  `update neon_auth."user" set role = 'admin' where email = '…';` — sign out and in again so the session carries it.
  The same role also opens the sign-in service's own admin calls (list or ban users…) for that account.
- **Who sees it**: the **Stats** tab, after *App check* in the main pages' bar, shows only when the session's role is
  admin (`ui/account/useIsAdmin.ts`). The page `/stats` sends signed-out visitors to the editor and anyone else to
  My patterns. The server checks the role in the database itself (`server/roles.ts`): `GET /api/stats` says 401 signed
  out, 403 to non-admins. The page is not indexed.
- **The page** (`ui/stats/StatsApp.tsx`): days — **All time · 7 days · 30 days · 90 days · Dates…** (from / to, UTC);
  who — **Everyone · Signed in · Signed out**; search by feature. A summary (total, clicks, shortcuts, features), then
  one table: feature (its argument in accent colour), clicks, shortcuts, total, and a bar of the total whose darker
  start is the shortcuts' share. Any column sorts (total, most first, by default). One request per range of days;
  who and search work on what was loaded.

### 15.56 Pattern Maker `.xsd` import (2026-11-23)
Pattern Maker for Cross Stitch (HobbyWare, v4) saves `.xsd`: binary, no published specification, the company gone.
**Import only** — `.xsd` is never written (§15.12); out goes .xbird or OXS.
- **Where**: New ▸ *From an .oxs or .xsd file…*, Open work file, My patterns' New, and drag & drop. Told apart by its
  first two bytes (`10 05`), not the name — a W3C XML Schema `.xsd` still goes the OXS way and is refused there.
  Always a new pattern, like an .oxs; colours no brand here has ask the same question (§15.52).
- **Read** (`core/formats/xsd/readXsd.ts`): size, fabric count and colour, title / author / company / copyright /
  notes (UTF-8 or Windows-1251), the palette (brand id, number, name, RGB, blends of 2–4, bead flag, strands per stitch
  kind, the colour's notes), the default strands, the stitch grid (scrambled with a per-file key and run-length packed),
  halves / quarters / petites, and the lines and points: backstitch, straight stitch, French knot, bead, special stitch.
- **As a pattern** (`importXsd.ts`):

  | Pattern Maker | here |
  |---|---|
  | full cross; petite, quarter | `full`; petite / quarter partials |
  | half (either way) | `half` / `halfb`; with a quarter of its colour on a free corner: a ¾ |
  | backstitch, straight stitch | backstitch lines, each with its own strands (two entries when they differ) |
  | special stitch (Smyrna cross…) | a special stitch (§15.58): built-in when the drawing matches, else the pattern's own; off whole cells, its lines |
  | French knot | knot |
  | bead in a cell's middle / on a grid point | the cell's bead / a bead between cells (its own key entry) |
  | brand: DMC, Anchor, Madeira, Dimensions, Avrora, Mill Hill, Preciosa | the catalogue's colour (`resolveCode`, as for OXS) |
  | any other brand (Kreinik…) | a colour of one's own under Pattern Maker's brand name |
  | blend | a blend, each part with its strands |
  | title, author, company, copyright, notes | name (else the file's name), designer, publisher, copyright, instructions |
  | the colours' notes ("ecru half cross st. 2 strands") | lines after the instructions: "00123 Cream: …" |
  | symbols (Pattern Maker's own fonts), curves, rotation of beads | our symbols; curves counted as simplified |

  Anything that doesn't fit (two halves in one cell, a petite over a half) is left out and counted in the
  *loaded* toast's "simplified".
- **Checked** against three real files and their PDFs (crosses + backstitch; blends + petites; Mill Hill beads,
  straight and Smyrna stitches): every count, colour and strand matched. Older Pattern Maker (v3) files are refused.
- **Not known yet**: the half's direction bit (no sample had halves), which byte of a special stitch picks its
  drawing when there are several (every sample had one).

### 15.57 Floss and Beads: the whole catalogue (2026-11-23)
- **My threads / My beads become Floss / Beads** (tabs, account menu): every colour of every built-in brand (DMC,
  Anchor, Madeira, Dimensions, Avrora, CXC; Mill Hill, Preciosa), your own among them with a small accent dot. Brands on the left
  (built-in first, then your own — those can be renamed or deleted), All brands last; DMC (Mill Hill) shown first.
- **Only mine** and **In my patterns** are switches at the top of the brands (they apply to all of them and combine;
  brands with nothing left hide). In my patterns reads your saved patterns once (`library.colourUses`).
- **Finding a colour**: search (number, name, `dmc 310` — a colour's chart equivalent, `#hex`), ten **colour
  families** as one pill of dots, the chosen one named in it (reds … whites, greys & blacks —
  `core/catalog/colourInfo.ts` `familyOf`). On Beads the chosen brand's **series** (Mill Hill's series, Preciosa's
  glass) are a branch under it in the brands (a choice beside the search on a phone). Sorts: by code, name, **colour** (by family
  round the wheel, then light to dark within each), **light to dark**. Views: gallery and compact (the large list is gone).
- **Tools**: the title (brand · series) with how many, the view and + Floss / + Bead; under it search, families, sort.
- **Scrolling**: from 720 px the page itself doesn't scroll — the brands, the list and the panel each scroll on
  their own, so nothing beside the list moves while it scrolls.
- **Any colour can be duplicated** into one of your own; your own are changed or deleted: all in the **⋯** of its panel.
- **A colour's panel**: from 1100 px wide a column of its own beside the list, always there and not closable (the
  page is wider then) — nothing covers the list or moves; it shows the colour looked at last (kept in this browser),
  else the list's first; another colour fades in. Narrower, it slides in over the list at the right and closes (✕, Esc); on touch a sheet from the bottom. The arrow
  keys move the pick round the grid: swatch, brand and number, name,
  hex (click copies), family, series and pack size, RGB · **In other brands** (floss: one per brand; beads: DMC floss
  and the other bead brand) — from the maker's conversion chart (the catalogues' DMC equivalents) marked *chart*, else
  the nearest by colour marked *very close / close / rough* (CIEDE2000 < 3 / < 6 / more) · **Lighter & darker**: the
  shade ladder of the same hue and colourfulness, one per step of lightness, this one marked · **Similar in {brand}**:
  up to 6 that look close (CIEDE2000 < 6, each said *very close* < 3 or *close*); none: said so, with the one nearest
  (*rough*) · **In your patterns**: the saved patterns that use it (picture, name, size — opens it) (blends' parts and floss + bead count), read
  once when a panel first opens (`library.colourUses`). Every colour named there opens in the panel.

### 15.58 Special stitches: their own kind of entry (2026-11-29; first built as backstitch "stamps" 2026-11-24)
- **A key entry kind of its own**: **Special** (`t: "special"`), next to Cross, Back, Knot, Floss+bead, Bead — not a
  kind of backstitch any more. A special stitch is a fixed block of cells and the straight stitches in it, **in sewing
  order** (each from where the needle comes up to where it goes down), placed with one click. Configured like
  backstitch: floss or blend, strands, line style and line colour (line styles shared with backstitch). Key label
  "… · 2 strands · Smyrna cross over 4 cells"; the key icon, the PDF key and the "Drawing with" card show its drawing.
- **Built in** (`core/specials/builtIn.ts`, ids never change), drawn for **evenweave or linen over 2**: a chart cell
  is two threads each way, so the fabric's holes are the half grid (cells' corners, middles of sides, middles). The
  fabric count model is unchanged (a cell is a stitch). Smyrna cross over 1 cell (`smyrna1`, over 2 threads) and over
  4 cells (`smyrna2`, over 4), upright cross (1×1, over 2), Rhodes stitch (2×2, over 4), **small Rhodes heart** (3×3
  cells, 8 stitches; from a needlepoint chart, a hole every thread read as half a cell, numbered as there: worked round
  from the bottom left, the upright one down the middle last, from top to bottom), **Rhodes heart** (5×5 cells, 13
  stitches; drawn by the user in the app, order and directions as drawn) — and Algerian eye (2×2, over 4). (A rice stitch was
  built in for a while and taken out: its order wasn't sure.) Uk names other than the Smyrna crosses ("Прямий хрестик", "Стібок
  Родос", "Маленьке серце Родос", "Серце Родос", "Алжирське вічко") not confirmed by the user yet.
- **On or off per pattern** (`Pattern.specialsOn`; absent = off): one switch, *Special stitches*, in the New dialog
  and the side panel ▸ This pattern uses (§15.63). On is **all of them**, built in and your own — no picking which
  (`setSpecialsEnabled`, `everySpecialId`); can't be turned off while the key uses some. In the key form they're
  picked from tiles behind **Special ›** (§15.65). (Until 2026-11-30 each was turned on by itself, from a *Special
  stitches* list dialog and chips; that dialog is gone.)
- **Your own** (**＋ Draw your own**, the key form picker's last tile, or the Stitches page's **＋ Draw a new one**;
  `SpecialEditor.tsx`): name, size 1–12 × 1–12 cells, *Start from* a built-in one.
  Drawn **one stitch at a time, as it's sewn**, on the half grid: a click where the needle comes up, a click where it
  goes down (or a drag from one to the other) — that stitch is done and the next starts afresh wherever (not from
  where the last one went down, unlike backstitch on the chart); Esc or a right-click lets go of a stitch begun.
  Drawn stitches never catch the pointer, so a stitch may start or end on any point. Each stitch is drawn as a thread
  (`common/SpecialDiagram.tsx`, everywhere a stitch is shown): thick with the cell, round-ended, a light sheen along
  it, coloured by sewing order in a gradient of the interface's accent — the first deep, each next lighter, the last
  always the same light tint that still reads on the paper — with a dot where the needle comes up, an arrowhead in its
  colour and to its thickness where it goes down, and its number. A stitch picked or pointed at in the list turns ink
  while the others step back. In the list beside it rows are **dragged** to change the order (pointing at a
  row lights its stitch up); each row also turns its stitch the other way round (⇄) or takes it away (✕, or Delete
  for the picked one). **Play** shows it being sewn. Esc with no stitch begun closes. The size is typed as in the
  New dialog — "W [ ] × H [ ] cells", held to 1–12 on leaving the box; stitches that no longer fit go only then. Kept in the pattern (`Pattern.specialDefs`, copies travel with the `.xbird`) **and in your
  library** for every pattern (`editor/specialsLibrary.ts`: this browser, `stitchwork.mySpecials`, and the account
  when signed in, §15.62); the same drawing again is the same stitch. Changing one the chart has keeps its size (the size fields are disabled, said so).
- **Placing**: the draw tools place the active special stitch entry with the block's middle under the pointer, kept
  inside the chart; its lines follow the pointer before a click. A drag places the next one wherever the last no
  longer covers. Mirror modes place mirror images. A block already holding one keeps it unless overriding. One click is
  one undo step. **Turning**: while a special stitch is the active entry, the toolbar's brush sizes become **↺ 90° ↻**
  (quarter turns, `specialTurn`); **R** / **Shift+R** turn too (R is the rectangle otherwise). **Never resized.**
- **On the chart a special stitch is one thing**: the eraser pointed at one of its lines lights up all of its lines
  (as it lights up a backstitch line) and a press takes it whole; the brush over one of its cells takes it too. The
  picker picks its entry, a
  selection moves, copies, flips and turns it; flipping or turning the chart turns them with it. They're a chart group
  of their own (**Special stitches** in show / hide). Totals count them.
- **Swapping**: on the chart, an entry may become another special stitch of the same size (the placed ones follow);
  not one of another size, nor another kind.
- **Exports**: drawn and exported as their lines — `.oxs` backstitch (palette name "… (Smyrna cross over 4 cells)";
  OXS has no element for special stitches), PDF chart lines, Pattern Keeper as lines. This app's own `.oxs` reads back
  as special stitches (2026-11-30): each line carries `stitchwork_special` (which stitch), the first also
  `stitchwork_block` (x, y, w, h), `stitchwork_def` and `stitchwork_turn`; your own stitches' drawings are in the
  properties' `stitchwork_specials`. Other apps ignore those and get the lines; one that can't be rebuilt here (an
  unknown stitch, off the chart) comes in as backstitch in its colour. Thread used: their lines' length, like backstitch.
- **How to stitch** page in the PDF to print (Print ▸ *Also* ▸ *How to stitch*, on by default; `core/formats/pdf/
  howTo.ts`): after the instructions, a card per kind of stitch the chart has — cross, half cross, ¾, ¼, petite,
  backstitch, French knot, bead, floss + bead, bead between cells, each special stitch — numbered drawings (odd
  numbers: needle up, even: down; a shared hole "1, 4"; many in one hole "2 … 16") and one short line; drawn in
  steps since 2026-11-30 (§15.66).
- **Partial stitches per pattern** (`Pattern.noPartials`): off in the New dialog or the side panel hides ¾ ¼ petite
  from the toolbar for that pattern; can't be turned off while the chart has some. (Now one of the switches of This
  pattern uses, §15.63, with backstitch and French knots.)
- **Pattern Maker (.xsd)**: special stitches come in as special stitches — a built-in one when the drawing is the same
  (any order or direction; the Smyrna crosses of real files), else one of the pattern's own named as in the file
  (plain text, e.g. "Smyrma stitch"); one not on whole cells comes in as its lines (counted as simplified).
- **Files**: the `.xbird` gains optional fields — `specialStitches` (placed: `[x, y, w, h, key, id, …turn]`),
  `specialsOn`, `specialDefs`, `noPartials`; a key entry's `t: "special"` and `special`. Old files open as before.
  Files from 2.4.0 development builds (backstitch with `stamp`, fields `stamps` / `stampDefs`) are upgraded on reading
  (`upgradeStamps` in parse.ts); released versions never wrote them (they were hidden).

### 15.59 Help pages; "?" by titles (2026-11-24)
- **`/[locale]/help`** (`src/app/[locale]/help`, `src/ui/help`): one page per step of making a pattern, in that order —
  Start a pattern · Bring in a chart or a picture · Compose the key · Draw · Check · Fix problems · Export, print, share ·
  Your patterns · Floss and beads · The app (`/uk/help/draw`). Each page is **questions as a stitcher asks them**
  ("Replacing one colour with another — only in an area"), grouped under a few headings, each answered in 2–5 short
  bullets: names of buttons and menu items highlighted, keys as keys, links to other questions. The index has a search
  over every question and answer, then every page with its questions. Static, no account; the same bar as
  the other pages, the pages listed on the left (a row on top on a phone), "Next: …" at the bottom. From 760 px the
  window doesn't scroll: the pages, the text and its contents each scroll on their own under the bar
  (as Floss and Beads); on a phone the window scrolls as a whole.
- **Questions are anchors** (`/uk/help/draw#replace-in-selection`) and their ids **never change once released**: the
  app's "?" links point at them, and a future *tip of the day* will too (docs/archive/HELP-PLAN.md). The texts are
  `content.en.ts` / `content.uk.ts` (not the messages), with the same pages, ids and screenshots in both
  (`help.test.ts`, which also checks every link and screenshot).
- **Screenshots**, cropped to the place with a little around it, at 2×, per language: `public/help/<locale>/<id>.png`,
  taken by `node scripts/help-shots.mjs [ids…]` against a running app (`HELP_BASE`, default :3000; the installed
  Chrome; the demo pattern, renamed for the pictures; its own symbol chart as the "paper chart"). Re-run after the
  places they show change.
- **"?"** (`ui/common/HelpLink.tsx`): a small round link beside a title that opens the help at its question in a new
  tab. On: the "Drawing with" card, the key's header, the key form, each side-panel section's header, the selection
  bar, Autofill's bars, the ⌨ panel, the Straighten dialog and the editor's dialogs (`Modal`'s `help`).
  15 px by titles; 18 px in the thin bars over the chart (selection, Autofill), where it sits among buttons.
  *Since 2026-12-26 every main page and every dialog with a question of its own has one* — the question about the open
  view (`listHelp`), a project's by its progress, materials, diary and files; the map: redesign-decisions.md. None on a
  phone. `help.test.ts` checks that every address written in the app is in the help.
- **On this page** (a help page, from 1180 px wide): its questions on the right, under their headings; the one being
  read is marked — the last question whose top has scrolled above a line just under the bar (at the very bottom of the
  page, the last one). A long list keeps the marked one in view.
- **☰ ▸ Help** first in the editor's ☰ (a new tab) and in the other pages' ☰.

### 15.60 Tip of the day (2026-11-24)
- **What**: a small card in the editor's bottom-left corner — **a shortcut** for something the person does ("Hold ⌥
  and click a stitch…") or **where a feature is** ("Select an area, then Replace key…"). **Show me** points at the
  place for a moment (opening the side panel, its section or a menu first; any click ends it); **Read more ↗** opens
  its help question (§15.59) in a new tab; ‹ › browse the others ("3 / 22"); ✕ or Esc closes; **Show a tip each day**
  (ticked) turns it off and on. **☰ ▸ Tip of the day** brings it any time.
- **When it comes by itself**: once a day (the person's own calendar day), 4 s after the editor is calm — started up,
  the session known, and no dialog, guide, feature tip, key form, Autofill review or pasted piece in the way. Never on
  the first day tips know someone (someone who had seen the quick start guide before tips existed doesn't wait), never
  when switched off, and not when no tip is worth showing.
- **Which tip** (`core/tips/tips.ts`, `TIPS`, most hidden first): each says when it's worth showing, from what the
  person has used — **unused** (news while the feature was never used: Replace key, ambiguous marks, Chart checks…),
  **used** (builds on something: the print presets after a print PDF), **clicked but never by its key** (the
  shortcut: ⌘Z after the undo button, Shift+F after the Autofill button, Shift+1…5 after the brush buttons). The order:
  those not seen yet in list order, then the seen ones, longest ago first — nothing repeats until every tip worth
  showing has been seen. One tip only for signed-in people (the Floss page).
- **What is kept** (`TipState`): the first day, the day of the last tip, on/off with when it was set (of two copies
  the later choice wins), the tips seen and when, and the uses of each feature by click and by key — counted as
  feature usage counting (§15.54) counts them, via its `tap`, but **per person and never sent with the shared counts**.
  In this browser always (`stitchwork.tips`; each write merged with what is there, so two tabs don't lose each
  other's), and **signed in, in the account** too: table `user_tips` (migration 008, one row per user, gone with the
  account), `GET` / `PUT` (and `POST`) `/api/tips`. The browser's and the account's merge on sign-in and on every
  save — tips seen and uses are never lost (the larger count of each, not the sum); saved a minute after a change,
  a couple of seconds after on/off, and when the page goes. The stored state is read again before the daily tip.
- **Privacy policy**: says the account keeps tips seen and feature use for the tip of the day, never added to the
  shared counts.
- Added for 2.5.0: **R** turns a special stitch (turned with ↺ ↻, never with R), Totals' **Ease** and **Tails** (never
  set), a plastic or wooden **Base** (fabric never changed), **Save as preset**; the ☰ ▸ Toolbar tip names the tools
  it hides.
- Texts: messages `tips.items.<tip id>` (`<b>`, `<k>` keys, `{mod}` `{shift}` `{shiftKey}` `{alt}` `{undo}` `{redo}` as
  this computer names them). Tests: every tip has both texts, a help question, and watches commands the app has.

### 15.61 Swapping the kind of an entry on the chart (2026-11-29)
- **Rule** (`core/pattern/swap.ts`): an entry already on the chart may become another kind **placed the same way**,
  so every stitch drawn has somewhere to go:

  | placed | kinds that swap |
  |---|---|
  | in a cell | cross (whole or half) · floss + bead · bead in a cell |
  | on a grid point | French knot · bead between cells · floss + bead between cells |
  | lines | backstitch (alone) |
  | a block | a special stitch — another of the same size only (§15.58) |

  Never across placings: a bead in a cell has no one corner to go to, a knot no cell, a line neither.
- **Partial stitches need floss**: a cross also used for ¾, ¼ or petites can't become floss + bead or a bead (said so).
- **Cells change layer** (cross ↔ bead): the stitches move between the stitches and beads layers in place. Whatever
  can no longer share a cell with the new kind goes, by the same rules as drawing with override (occupancy.ts: a
  bead takes the whole cell, floss + bead needs an empty one, a whole cross no partials); the toast says how many
  went; one Undo brings everything back. A half becoming whole follows the same rule.
- **Key form**: while editing an entry on the chart, the kinds it can't become are greyed, their hint says why; a
  knot switched to Bead or Floss + bead stays between cells.
- **Replace in selection** (§15.6) offers the same targets (a special stitch: the same size) and does the same moves,
  only inside the selection; ¾, ¼ and petites keep their cross there (said so); special stitches take the new
  entry's drawing.
- Not offered: backstitch ↔ special stitch (a special stitch could be broken into its lines — an idea, not built),
  bead in a cell ↔ between cells.

### 15.62 Stitches page; your own special stitches in the account (2026-11-30)
- **`/[locale]/stitches`** (`ui/stitches/StitchesApp.tsx`), for everyone, signed in or not: a **Stitches** tab beside
  Floss and Beads (signed in) and ☰ ▸ **Special stitches** (everywhere). Signed out its bar is the Check page's.
- **Laid out as Floss and Beads** (their styles reused): on the left the groups — **Your own**, **Built in**, **All
  stitches**, each with its count — and above them **In my patterns** (only the stitches saved patterns use: the
  list and the groups' counts alike, a group with none of them hidden unless it's the one shown), under
  them where your own are kept and that they're drawn over 2. In the middle the stitches as tiles (chart, name,
  "3 × 3 cells · 8 stitches", *yours*), a search by name and **＋ Draw a new one**. On the right the picked stitch in a
  panel like a colour's (a sheet on a narrow screen): its chart large and numbered on the stage colour, **Play**, its
  facts, **Make my own from it** (built in) or **Change**, **Make a copy**, **Delete** (asks first; patterns that use
  it keep their copy), its **Sewing order**, and **In patterns** — each saved pattern that uses it, with its picture,
  opening in the editor (`library.specialUses`, like `colourUses`).
- **Kept** like one's own floss and beads: signed in, in the account (table `user_specials`, migration
  `009_specials.sql`; `/api/specials`, `/api/specials/[id]` PUT / DELETE; at most 200; `server/specials.ts`), with a
  copy in this browser the editor reads at once (`editor/specialsLibrary.ts`). At sign-in (editor or page) the
  account's come down, ones drawn here signed out go up, one deleted on another device goes here too; signing out
  takes the account's out of this browser. Signed out: this browser only. A pattern keeps its own copy of each one it
  has on, so changing one here never changes a pattern.
- **The stitch editor** (`SpecialEditor.tsx`) has the large dialogs' frame (Print's): settings on the left — *The
  stitch* (name, size, start from) and the stitches list (fills the height; Play, Undo, Clear) — and the stitch on a
  stage on the right, drawn as large as the stage allows, so the dialog is one size for every stitch; the three hints
  under the stage.
- The PDF's How to stitch drawings show the half-grid holes too when a stitch uses them.

### 15.63 What a pattern uses: one model, the New dialog and the side panel (2026-11-30)
- **One model** (`ui/threads/PatternUsesForm.tsx`): a pattern says which **materials** and which **kinds of stitches**
  it uses; the key form and the toolbar show only those. Nothing else turns a feature on or off.
  - *Materials* — first (in the New dialog framed: the heart of a pattern). **Floss**: how it comes, as one row of buttons — **One
    brand** (the usual; the key form then has no brand tabs), **Several brands**, **Numbered organizer** (§15.52) —
    then, for a brand or brands, the brands as chips: one picked, or several ticked, and **＋ Your own** to name one.
    **Beads** the same with **No beads** first (`noBeads`: no Bead or Floss + bead tab).
  - *Stitches*: **Cross stitch** (whole and half) — always; **Backstitch** (on in both presets; off: no Back tab,
    `Pattern.noBack`, 2026-11-30), **French knots** (adds the key's Knot
    tab; `Pattern.noKnots`), **Partial stitches** (adds ¾ ¼ petite to the toolbar; `noPartials`), **Special stitches**
    (adds Special — all of them, built in and your own, no choosing; `specialsOn`). In the New dialog each a row with
    one line saying what it adds; in the side panel a plain switch, the line in its hint.
  - What the pattern has stays (knots on the chart, partial stitches, beads, special stitches and brands the key
    uses; a mode the key's colours rule out is greyed), its hint saying why.
- **New dialog** (§9.3): wide, two columns. Left: name, size (W × H), fabric, the finished size, then **Presets**
  (§15.64) and *"Not sure? Start small — you can add or remove any of this later in the side panel, under “This
  pattern uses”."* Right: the form — always there, always editable, all of it in view; what sits under each row of
  modes (brand chips or a hint) keeps one height, so changing it never moves the dialog. The patterns page's New uses
  it too.
- **Side panel ▸ This pattern uses** (was *Threads & beads*): the same form, applied at once (`pattern.setBack`,
  `pattern.setKnots`, `pattern.setPartials`, `specials.setEnabled`, `pattern.setMaterials`), and **＋ Save as preset…**
  under it — in the panel's own density (`compact`), as flat as its other sections (Fabric): MATERIALS and STITCHES
  as headings with dividers, the modes and chips a little smaller, each kind a plain switch with its name (what it adds,
  or why it stays, in its hint), no "Cross stitch · Always" row; Save as preset a small button in a group of its own.
- **Files**: two new optional fields, `noKnots` and `noBack`; older files read as before (everything they had stays on).
  Presets saved before backstitch could be off read as backstitch on.
- ☰ ▸ Toolbar no longer hides partial stitches (§15.25). The key form shows only the kinds the pattern uses (§15.65).

### 15.64 Presets for a new pattern (2026-11-30)
- A preset is a name and what a pattern uses (§15.63) — its fabric too (base, count, colour: §15.67), not its size
  (`core/presets/presets.ts`). Presets saved before the fabric was part of them read as 14 ct white Aida.
- **Built in**, few: **Simple** (cross & backstitch, DMC, no beads; the default) and **Everything** (every kind,
  every brand). **Like this pattern** (its key and settings) is offered when a pattern is open; it isn't a preset.
- **Yours**: in the New dialog's list under *Yours*, a radio row each; ✕ (on hover) deletes, a double-click renames.
  **＋ Save as preset…** (New dialog, under the list; side panel ▸ This pattern uses, under the form) names the
  settings in place — Enter keeps, Escape drops; greyed while the settings already are a preset (built in or yours),
  or with 30 already. Picking a preset sets the form; changing the form unpicks it.
- **Kept** like your own special stitches (§15.62): signed out in this browser (`stitchwork.myPresets`); signed in in
  the account too (`user_presets`, migration 010; `/api/presets`, `/api/presets/[id]` PUT/DELETE — stored as
  cleaned), synced at sign-in and when the New dialog opens; ones saved signed out go up at the next sign-in; signing
  out leaves only those never in the account.
- The New dialog opens on **the preset last used** to create a pattern (`stitchwork.lastPreset`, this browser), else
  Simple.

### 15.65 The key form: only what the pattern uses; special stitches picked from tiles (2026-11-30)
- **Kinds**: the key form's tabs are only the kinds the pattern uses (§15.63): **Cross**, then **Back**, **Knot**,
  **Floss+bead** and **Bead** when on — and with cross stitch the only kind, no selector at all (with special stitches
  on there is one: Cross · Special ›) — nothing greyed or pale for being off (greyed now means only "a stitch on the
  chart can't become that", its hint saying why). An entry's own kind is always there.
- **One selector** at the top of the form, the same pill row, in three states:
  1. choosing a kind: **Cross · Back · Knot · Floss+bead · Bead · Special ›** — Special ›, the last when special
     stitches are on, slides the **picker** in over the form (0.2 s; none with reduced motion);
  2. a special stitch picked: **‹ Other kinds · Special stitches ›** — the right half picked (that's where the entry
     is); › slides the picker in; ‹ Other kinds goes back to the kind it was (greyed once the stitch is on the chart,
     its hint saying why). Under it the stitch as a card of its own — its drawing, name and size; nothing to click;
  3. the picker: **‹ Back · Special stitches** — the right half picked, no arrow (that's where you are); Back goes
     where it came from, the entry as it was. Under it every special stitch as a tile — its drawing in the chosen
     colour, its name, its size — built in, then *Your own* (the pattern's and your library's), then **＋ Draw your
     own** (the stitch editor; the one drawn is picked). A stitch on the chart: tiles of another size greyed.
- One from your library comes into the pattern when picked.
- No per-pattern list to turn single special stitches on (the old dialog is gone): on is all of them. `specialsOn`
  stays in files as it was. `specials.open` opens the stitch editor.

### 15.66 How to stitch, step by step (2026-11-30)
- The PDF's **How to stitch** page (§15.58) draws each stitch in **steps**, side by side: one picture when there's no
  more to it (half cross, quarter, French knot, bead, bead between cells), a step per stitch up to five (cross: two
  legs; three-quarter; petite; floss + bead; backstitch: three), and a special stitch of more than five in five even
  stages (`stepsOf`).
- In each step what earlier steps sewed is dark (`#2B2723`), the step's own stitches in colour (`#C2452D`, a mid grey
  printed black and white) with their numbers — numbered as in the whole stitch; *Step 1*, *Step 2*… under each. The
  bead shows in the last step. The legend says *in colour: this step*.
- Laid out in rows of five columns, in order: a stitch takes a column per step, beside the others while they fit; a
  row is as tall as its longest note; as many rows to a page as fit.

### 15.67 The floss, bead and fabric calculator; plastic and wooden bases (2026-11-30)
Design and its reasoning: `docs/archive/backlog/totals-calculator.md`. Code: `core/calculator` (its own module, no UI).
- **Base** (`Pattern.base`, absent = fabric): **Fabric** (Aida, evenweave, linen), **Plastic** canvas, **Wood**en
  blank. Each has a thickness (0.6 / 1.2 / 3 mm; `thickness` overrides, 0.1–10) and its counts first: fabric today's
  list; plastic 7, 10, 14; wood 14, 16 — then the fabric list (an unusual count is allowed). 7 and 10 are new count
  values (`CANVAS_COUNTS`); imports keep them. Labels: fabric counts keep their names ("14 ct Aida"), others "N ct".
- The base and count are part of **This pattern uses** (§15.63) with the fabric's colour — one row: *Base* (Fabric ·
  Plastic · Wood), the count, a colour swatch — so presets keep them (§15.64). Another base keeps the count when it
  offers it among its own (any count on fabric), else 14. The New dialog's left column no longer has the fabric; its
  finished size says "on N ct".
- *Fabric*: Base, Count, **Thickness** (mm), Colour. *Grid & size*: the **design** in cm (and inches) first; on fabric a
  group **Cut** = design + 2 × margins, with **Margins** (cm each side, `margin`, default 5, 0–30); on a blank instead
  "A blank of at least (w + 1) × (h + 1) holes" (no margins). Thickness, margins, ease and tails are each a stepper:
  − and + (0.1 mm, 0.5 cm, 5 %) or typed, kept on Enter or leaving; left empty, the default is back.
- **Floss**, per key entry, one strand (`stitchPaths.ts`): every stitch worked on its own — front + back in cells ×
  one cell (25.4 / count mm) + holes × thickness: full cross 2√2 + 2 cells, 4 holes; half √2 + 1, 2; three-quarter
  1.5 (√2 + 1), 3; quarter and petite (√2 + 1) / 2, 2; a line (backstitch, each line of a special stitch) 2 × its
  length, 2; French knot 1 cell + 3 mm a wrap (2 unless set), 2; floss + bead: its stitch + 2 mm (on a grid point: a
  half cross + 2 mm); beads alone: none.
- **Tails** (`tails`, default 15 %, 0–60): every length loses its start and end — floss ÷ (1 − tails). **Confetti**:
  stitches of one entry on or in cells within **2 cells** of each other (any direction) are one island
  (`islands.ts`); each island costs at least its stitches + **8 cm** a strand (`START_END_MM`). Lines and special
  stitches: the tails % only.
- Per thread: × the entry's strands (a blend's parts with their own; floss + bead: its thread), summed over entries,
  × (1 + **ease**) (`ease`, default 10 %, 0–100). **Metres** = six-strand floss (÷ 6), shown with one decimal, never
  0 when used. **Skeins** = whole skeins of the brand's length: DMC, Anchor, Dimensions, Avrora, CXC 8 m, Madeira 10 m,
  any other 8 m. **Stitches** = every stitch made with the thread (crosses, halves, partials, lines, knots, specials;
  each part of a blend counts them).
- **Beads**: the count × (1 + ease), rounded up; **packs** by the catalogue's beads per pack (Mill Hill), none for a
  brand sold by weight (Preciosa: "—").
- On 14 ct Aida with 2 strands a skein covers about 1,660 crosses (the usual 1,600–1,800); a 3 mm wooden blank of the
  same count about 890.
- **Totals & shopping list**: the counts as before; *To buy*: **Ease** [10] %, ▸ More: **Tails** [15] % with a line on
  what it is; a table *Floss · Stitches · Metres · Skeins* with a swatch and code per thread and a footer (threads,
  metres, skeins); a table *Beads · Count · Packs*; one note (each stitch on its own, through the base; six-strand
  metres; tails and ease included).
- **Not on the main thread**: the list is the `shopping` job of the worker (`workers/jobs.ts`), asked for only while
  the Totals section is shown and each time editing pauses (the settled revision); until the answer for the chart as
  it is arrives, the last one stays, dimmed. About 60–90 ms for a 1000 × 1000 chart (in the worker).
- **PDF** ▸ Materials: the fabric line (fabric: count, design, cut with the margin; blank: base, count, thickness,
  design, holes), the note, then **Floss** and **Beads** apart, each under its heading with its own column titles —
  *Stitches · Metres · Skeins*, a total line (threads, metres, skeins); *Count · Packs* ("—" sold by weight) — and per
  row the colour, code, name. A heading never ends a page (`buyPages`). **CSV** ▸ To buy: code, name, skeins, metres, stitches; beads, packs; then the note.
- `.xbird`: `base` (when not fabric), `thickness`, `margin`, `ease`, `tails` — optional; nonsense is dropped on
  reading. OXS keeps only the count.

### 15.68 Who may use what: plans and roles (2026-12-01; roles only since 2026-12-02)
Design: `docs/archive/backlog/fabrics-stash-projects.md` (A). Code: `core/access` (the rules), `server/access.ts` + `gate.ts`.
- **Roles** (§15.79), one line each in `ROLES` (`core/access/access.ts`): `design`, `stitch`, each with what it gives without Pro (`free`).
  *Since 2026-12-29* everyone has both: an account nothing was ever said about stitching for is given it as a row the
  first time it is seen (`whoIs`), accounts from before too. An admin gives and takes them on the Access page; stitching
  taken away stays as an ended row (until 1970), so it isn't given back. `rolesOf(who)`: the ones given; none given — designing; an admin with none given —
  both (an admin given some has just those, as anyone — so an admin can try one role on themselves).
- **The features that were** (*My stash*, *Projects*, given by hand before the roles) are gone: the stash, projects
  and their progress are the **stitching** role's. A grant of anything that is no role is ignored (and dropped the next
  time the admin saves that account).
- **Levels** (*since 2026-12-03*): `use`; `read` — looking and removing: stitching without Pro (projects, their
  progress, the stash and shopping can't be changed, and the pages say so; projects and the stash can be deleted); `none` — without the role nothing shows, and
  what was kept stays. Designing needs no plan. Admins are no exception.
- **Plan** per account (`account_plans`: free or pro, optional end) and **roles** (`feature_grants` — the table's old
  name: one role for one account, optional end, a note). Ended ones don't count. Absent: free; no role.
- **Limits by plan** (§15.35): `PLAN_LIMITS` — patterns, photos, versions; Pro has the same numbers for now (lifting
  them is a number change). Saving a new pattern, a photo's room and the versions' room read the account's plan.
- **The server decides**: a role's routes start with `gate(role, "use" | "read")` — 401 signed out, 403
  `{ error: "role" }` without it; `/api/items` gates each kind by its `role` (stash, project, progress: `stitch`).
  `GET /api/account/access` gives the browser its plan and every role's level; `useRole(id)` (`ui/account`) only
  hides what isn't the user's (`none` until the answer comes).
- **Access** page (`/access`, a tab for admins, beside Stats): search accounts by email; per account the plan
  (Free · Pro, and *Until* for Pro), a note, a checkbox per role (*Дизайн*, *Вишивка*), **Save**.
  `GET /api/admin/access?q=`, `PUT /api/admin/access/[id]` — admins only.
- Payments, when they come, only set the plan row.

### 15.69 Real fabrics; one's own fabrics; a pattern's fabric (2026-12-01)
Design: `docs/archive/backlog/fabrics-stash-projects.md` (B). Code: `core/fabrics`, `ui/fabrics`.
- **Catalogue**: a maker's fabric of one count — its series, "Lugana 25 ct" — in each of its colours (`Fabric`: maker,
  fabric name, type Aida / evenweave / linen, count, colour number and name; the maker's article number, for
  ordering, when known). Ids `fabric:<maker>-<fabric>-<count>/<colour>` (*since 2026-12-09 — material dropped, the
  type says it; the article number no longer in the id*). Built in: **Zweigart** — 13
  articles from the maker's own shop (Perl-Aida 11, Stern-Aida 14, Aida 16, Fein-Aida 18, Aida extra fine 20, Lugana
  25, Brittney 28, Murano 32; linen Dublin 25, Cashel 28, Belfast 32, Edinburgh 36, Newcastle 40), every colour
  number they come in; **DMC** Aida 14 / 18, evenweave 25, linen 28 in the colours seen on sale. Data:
  `scripts/catalog/fabrics/lines.csv` + `colours.csv` → `scripts/catalog/import-fabrics.py` →
  `core/fabrics/data/fabrics.json`. Permin, Übelhör (Eva, Monica) and Thieffry: to add the same way.
- **Colour through DMC** (`Look`): one DMC number, a blend of up to three in equal parts (mixed like strands of a
  floss blend — `mixHex`), or, only when no DMC fits, a colour of its own. So a fabric "like DMC 550" is drawn exactly
  as the app's DMC 550. Makers publish no DMC equivalents: each is a judgment, kept in `colours.csv` with *checked*.
  DMC's own fabrics carry their floss number. Unknown yet: drawn hatched, "Its DMC match isn't known yet".
- **Fabrics page** (`/fabrics`, tab *Fabrics* after Beads; account menu *My fabrics*): the Floss / Beads page's
  layout — makers left with their articles as branches, *Only mine*; the list (gallery / compact; the card names the
  article), search, colour family, **type** and **count** filters, sort; the panel: swatch, article, colour, type ·
  count (per cm), the article number to copy, **Looks like** (the DMC swatches, *blend*, "not yet
  compared with the real fabric"), the same colour in the maker's other articles, the article's other colours.
- **Your own fabrics** (signed in): *+ Add fabric* or *Duplicate…* — maker, fabric, type, count (5–60), colour
  number and name, and **Looks like**: *Like DMC* (a number; *+ blend* for up to three) or *Own
  colour*. Stored in the account (`user_items`, kind `fabric`, at most 300).
- **A pattern's fabric**: Fabric & size ▸ *Real fabric* — *Pick…* lists every fabric (those of the pattern's count
  first), search, maker, type; on evenweave and linen *over one thread* or *over two* (25 ct over two = 12.5 ct).
  *Use this fabric* sets the base (fabric), the count and — when known — the colour, and names the fabric
  (`fabricRef`: id and name, optional in `.xbird`). Changing the count, colour or base by hand drops it; *Clear* too.
  The PDF's Materials names it before the fabric line. Not in the New dialog (nobody picks it when starting).
- **Counts**: any count now works exactly (12.5); only the legacy codes 14.01 / 16.01 mean 14 / 16 (`perInch`).
- **Either / or (2026-12-15)**: the side panel's *Fabric & size* is split in two — **Fabric** (`ui/side/FabricPanel`)
  and **Grid & size** (`ui/side/GridPanel`: design size, margins / cut or a blank's holes, grid size, numbering — as
  before). Fabric is one of two, never both: **Generic** (base fabric / plastic / wood, count, thickness, colour) or
  **From the catalogue** (a real fabric: its name, swatch and count; *Change…*). Choosing the catalogue opens the
  picker first; picking sets base fabric, the count, the colour and the usual thickness (the pattern's own dropped).
  Back to Generic lets the fabric go and keeps its count and colour. The side panel's *This pattern uses* no longer
  shows the base row (the New dialog still does). In `.oxs`: `xbird_fabric` on `<properties>` (JSON: exact count,
  base, thickness, margin, `fabricRef`) — `stitchesperinch` stays the whole count for other apps; a broken or missing
  attribute leaves the plain OXS reading. A project (§15.88) may take any real fabric or any blank whatever the
  pattern names; a real fabric there also takes the usual thickness, and *Other base* ▸ Fabric on a named fabric means
  any fabric of that count (the name let go).
  Later the same day: the New dialog no longer picks the colour (base and count only); its left column says the colour
  or a real fabric is chosen in the side panel ▸ Fabric. One count list for fabric, plastic and wood (`CountSelect`,
  no "Aida" in the names: "14 ct", "28 ct over 1"); switching the base keeps the count. 7 and 10 ct are no longer
  offered (a pattern or file with them keeps its count). Fabric has its own icon (a piece of cloth with a cross); the
  Generic / From the catalogue switch is a tray (`look="pill"`).
- **A transparent cloth (2026-12-30, redesign G8)**: a new design has no real fabric, so its cloth has no colour of its own:
  on the screen it takes the look's tone (`--chart-cloth`, one per look, light in the dark ones too). Optional field
  **`clearCloth`** in `.xbird`, the account's copy and `xbird_fabric` of `.oxs`, only ever `true`; `fabric` beside it holds
  `#F7F4EC`, which older apps show. No format, schema or migration for it. Turned on by what begins a design (New with any
  preset or like this one, the start design, a photo, a PDF chart, another app's file that says no cloth colour), never by
  `createPattern`: a file without the field keeps its colour in every look. It counts only while there is no `fabricRef`
  and `fabric` is that cream (`isClear`, `core/pattern/cloth`): an app that doesn't know it may have given another. Set in
  the side panel ▸ Fabric ▸ Generic, *Transparent* by *Colour*; a colour by hand or a real fabric turns it off. Shown in the
  editor's chart and the key's icons; PDF, PNG, `.oxs`, shared and saved pictures are cream: they can't depend on a look.

### 15.70 My stash (2026-12-01)
Design: `docs/archive/backlog/fabrics-stash-projects.md` (C). Code: `core/stash`, `editor/stash.ts`, `ui/stash`. The
stitching role's (§15.68, §15.79).
- On **Floss, Beads, Fabrics**: the quick filter **My stash** (how many colours / fabrics), a small spool in the
  corner of each card that has some (the amount on hover; in the compact list the amount as a column), and a **My
  stash** section in the panel.
- **Floss**: *+ skein · + 1 m · + 0.5 m*, with − beside each that has some; the amount in words (*2 skeins ·
  1.5 m*). No "leftovers" for floss (decided 2026-12-01): a short length is half a metre; leftovers saved before read
  as 0.5 m each. Usable metres = skeins × the brand's skein (DMC 8 m, Madeira 10 m) + loose metres.
- **Beads**: seed beads *+ pack · + 30 beads* (a few left over, counted as 30); beads that come ≤ 40 a pack (Treasures, pebbles,
  bugles) by piece: *+ 1 bead · + pack*; **Preciosa** by weight: per size (6/0, 8/0, 10/0, 11/0; 10/0 first) *+ 5 g ·
  + 10 g · + 30 beads*, ≈ 13 / 42 / 91 / 130 beads a gram (a table credited to Preciosa — to check against its
  infocard).
- **Fabric**: pieces, each its own entry with its size: *+ piece* **25 × 35 · 35 × 50 · 50 × 70** cm, or *Other
  size…* (cm only); ✕ removes a piece.
- With projects (§15.71): *booked for projects: 0.7 m · free 16.3 m*.
- Kept in the account (`user_items`, kind `stash`, ≤ 5000): one entry per floss colour, per bead colour (and Preciosa
  size), per fabric piece. A change shows at once and is saved 0.4 s later (taps in a row are one save); an entry left
  with nothing is removed. Without the role any more: the server lets one read and remove one's own only.

### 15.71 Projects (2026-12-01; redesigned the same day)
*Tables, finishing and replacing redrawn 2026-12-16: §15.106 holds where this differs.*
Designs: `docs/archive/backlog/fabrics-stash-projects.md` (D), `docs/archive/backlog/projects-redesign.md`. Code: `core/projects`,
`editor/projects.ts`, `ui/projects`. The stitching role's (§15.68, §15.79). Laid out like My patterns. What a project is
stitched on: §15.88 (one field, `fabric.from` says where it comes from); what else it has to get: §15.104.
- **Projects page** (`/projects`): the statuses at the left (in another order, what narrows the list), every project in the middle, the ones in focus at the right (§15.77,
  the layout §15.83; since 2026-12-30). Each project as My designs' card or row. Empty: a title, a line, *+ Project*, no panels.
- **Its picture**: its pattern's preview; a project without a pattern, its own photo (the kit's — fills the box).
- **⋯** (card, row, its page): *Rename…*, *Kit…*, without a pattern *Add / Change the photo…*, *Make the pattern
  from its photo…* (the editor's From a photo start with it), *Link a design…* (one of my designs, picked as in New project — searched, those in the stash first: its needs from
  then on); *Finish…*; *Delete…*.
- **New project**, a dialog in steps: *From my patterns* (their cards, search, recent first; a double click goes on)
  or *Not in пташечка* (a kit or a paper chart: its photo, name, kit, fabric — count, *Real fabric…*, size — and the
  floss and beads typed as a list, `310 2,5, 3865, anchor 403 1`: DMC (Mill Hill for beads) unless a brand is said,
  which holds; the amount after the number — metres of floss, beads; none: listed, nothing counted; *+ skein* adds
  the brand's skein; ✕); then **Materials**: name, kit, *from the kit / from my stash* for fabric, floss, beads.
  Started from a pattern (*Start a project…* in its ⋯ on My patterns, and in the editor's Pattern ▾): straight to
  Materials. Each project then opens on its own page.
- **A project's page** (`/projects/<id>`): *← Projects*; on top as the big card: its picture, status (kicker), name,
  facts, chips, **Open the pattern** (none: *Add / Change the photo…*), the status as a switch, ⋯. Then **Materials ·
  What to buy (N)**. *Materials*: per category its name, *from the kit / from my stash* and a summary in one row
  (*12 colours · 2 from the stash · 1 missing*); *Fabric*: what to cut on which count (the real fabric's name), from
  the stash a piece big enough of that count, or "no piece big enough — to buy"; *Floss* / *Beads*: a table — colour
  (swatch, code, name), needed (metres and skeins / beads), *from the kit / from my stash* (a click switches that
  colour; a category's switch resets its colours; a kit's extra shown as *from the kit + 2 m*), the stash's word
  (*short 1.2* / *from the stash ✓* / *has 17 m*), ⋯ *Add from my stash…* (a kit that was short). Projects without a
  pattern: *Change the colours…*. *What to buy*: §15.72's lists for this project.
- **Needs** come from the pattern's shopping list (§15.67: blends split, beads, the fabric cut), kept with the project
  and read again when the pattern changed since (open projects); typed ones (`needs.manual`) are never recalculated.
- **Booking**: the queue (§15.73) — what was ordered for a project first, then stitching, then planned and paused as
  arranged; *Хочу вишити* and finished ones take nothing.
- **Finish…** (the status switch, or ⋯): lists what comes out of the stash (floss from loose metres first, then skeins
  opened — the rest of an opened skein stays as metres; beads from loose ones, then packs, grams, leftovers; the
  fabric piece used up); when floss came from the kit, **Next**: *What's left of the kit's floss* — each kit colour
  from **0** (a kit's floss isn't the pattern's totals: nothing is guessed), − / + by 0.5 m; **Add to my stash** puts
  them in, **Skip** doesn't. Either finishes — all in one save. Deleting a project leaves the pattern and the stash.
- **Changes** apply to the project as it is by then and are saved one after another, each with the latest — clicks in
  a row never undo each other.
- Stored in the account (`user_items`, kind `project`, ≤ 300; optional `patternId`, `image` — a picture of the
  account, counted in the photo room and kept while a project names it).
- **Look** (2026-12-02, after the print dialog and New pattern): every block is one **card** (`ui/projects/Card.tsx`)
  — a head with its name in small capitals, a short summary, actions on the right — then its body; tables edge to
  edge. The Projects page has a title with *Statistics* and *+ Project* on the right; the big card shows the bar
  and how far; *What to buy*, *How the queue works* and each queue group (*Stitching · Next · Want to stitch ·
  Finished*, folded) are cards; ★ *Starred* is a toggle button. **A project's page** is two columns, like the print
  dialog: on the left its picture, name, facts, **Open the pattern** ★ ⋯, then labelled groups — *Status* (the path
  it follows, one row each, the current one marked, *№ 1 in the queue*), *Done* (§15.74's summary), *Where it comes
  from* (fabric, floss, beads: *from the kit / from my stash*); on the right *Materials · What to buy · History*, each
  part a card (History: *Done* with the chart and *+ Add a day*, *Per week*, *What if*, *Days* with ✎ and the bin).
  One column on a phone. The shopping list and My stats use the same title row and cards (the stats' figures one
  card, a cell each; the years a segmented switch).

### 15.72 What to buy (2026-12-01)
*Tables, finishing and replacing redrawn 2026-12-16: §15.106 holds where this differs.*
- **Shopping list** (`/projects/buy`; and each project's *What to buy* tab): the Totals section's tables, one shared
  component — *Floss · Short, m · Skeins* with a total line, *Beads · Beads · Packs*, then *Fabric* (what to cut); each
  row says which projects it's for; *All N open projects* or one of them. **Copy the list** (text) and **Download
  CSV**.
- An equivalent in the stash (Anchor 403 for DMC 310) doesn't count as having it (decided 2026-12-01).

### 15.73 The queue, orders, «Хочу вишити» (2026-12-01)
Designs: `docs/archive/backlog/queue-and-orders.md` (the logic), `queue-ux.md` (how it shows). Code: `core/projects/plan.ts`,
`editor/queue.ts`, `editor/orders.ts`, `ui/projects/QueueView.tsx`, `changes.ts`, `BuyLists.tsx`.
- **Statuses**: *Хочу вишити* → *Заплановано* → *Вишиваю* ⇄ *На паузі* → *Завершено*. A new project is *Хочу
  вишити* unless *Заплановано* is picked in the dialog's last step. *Хочу вишити* sets nothing aside and isn't
  bought for: its colours say what they *would* lack of what's left (dashed, grey — *бракувало б 2 м*).
- **Supply** of a colour = in the stash + **on its way** (ordered). **The queue**: those being stitched always first,
  then planned and paused as arranged (`rank`), each taking what it still wants — after what was **ordered for** it
  (pins). Each project's place (*№ 2*) shows on its cards, rows and page (*№ 2 у черзі · Заплановано*).
- **Projects page**: the groups are the statuses, in the queue's order; dragging and ⋯ — §15.77.
- **A colour's state** (project tables): *✓ є* · *🚚 в дорозі 4 м* · *📌 для цього* · *бракує 3 м* — and, when an
  earlier project has it, *є, але для «Маки» (№1)* (a link). ⋯ *Відкріпити* (a pin off: the queue decides).
- **Ordering** (every shopping list): *Замовлено…* opens in the row — the amount preset to what's to buy, − / +,
  skeins or *в метрах*; beads in packs, beads (big ones) or grams (Preciosa); *OK*. It goes **В дорозі** (a table
  under the list: *Отримано* → into the stash, ⋯ *Скасувати замовлення*). Ordered from one project's
  list, what it lacked is pinned to it (📌 *«Ялинка»*); from the all-projects list, the queue decides.
- **Every change says what it did**, in a toast with *Скасувати* (8 s): *«Маки» — № 1 у черзі · DMC 310 тепер для
  «Маки» (було для «Ялинка»)*, *Замовлено 1 моток DMC 310*, *DMC 310 — у запасах*; the rows that changed flash once;
  rows go to their new places, the one that passes others over them (not with reduced motion).
- **The stash panel** (Floss, Beads): who each colour is for — *📌 4 м для «Ялинка»*, *6 м для «Маки»*, *вільно 4 м*,
  *в дорозі 1 моток*.
- First visit after this: a card *Як працює черга* (four lines with the marks), *Зрозуміло* (once; signed in,
  remembered in the account).
- Stored: `Project.rank`, `Project.pins` (metres / beads per colour), status `wish`; a stash entry's `ordered`
  (skeins / metres; packs / beads / grams) — all optional.

### 15.74 Stars, crosses, progress and its history (2026-12-01)
Design: `docs/archive/backlog/projects-progress.md`. Code: `core/projects/progress.ts`, `editor/progress.ts`,
`ui/projects/Progress.tsx`, `ui/charts`.
- **★** on a project's page and in its ⋯; *★ Обрані* on the Projects page shows only those; a ★ chip on its cards.
- **Crosses in all**: a pattern's own count (every kind of cross, kept with its needs); a project without one: typed
  in the New project dialog or ⋯ *Хрестиків загалом…* (optional).
- **Progress**, one entry a day, each **that day's crosses** (totals are sums: deleting a day takes its crosses
  away). *Записати вишите…* — **+ сьогодні** (crosses that day), **загалом** (done altogether: turned into that day's
  increase), or **%** (with a total, turned into crosses; without one, kept as a share); any past day; optional time
  (*Записувати час*, remembered in this browser) and a note. Under the project's title: a thin bar, *7 300 з 410 000
  · 1,8 % · +320 сьогодні* — crosses first, the percent with as many decimals as it takes to move — and the forecast.
  Cards show the percent.
- **Forecast** (stitching projects with a total): the pace — crosses a day over the last 4 weeks and over the
  project, calendar days, paused spans left out — gives *≈ буде готово 14 вересня 2031 (листопад 2030 – вересень
  2031)*; with under a week or 3 entries: *ще замало записів*. **What-if**: *по [500] на день → готово …*, and the pace
  to finish by the year's end.
- **Історія** (a tab): the chart — crosses by day, the forecast dashed ahead (its range a light band; a forecast years
  away runs out at the chart's edge so the days stay readable), paused spans grey; hover: the day, its crosses, the
  total; a click scrolls to the day — then *Хрестиків за тиждень* (bars), the pace, days stitched, the best day; the
  days newest first (*+300 · 7 620 · 1,9 % · 95 хв · «дах»*, ✎ change, 🗑 delete with *Скасувати*), *+ Додати запис*;
  status changes among them: *Почато*, *На паузі*, *Відновлено*, *Завершено* (`Project.events`).
- Stored: kind `progress` in `user_items`, one row a day (`progress:<project>:<day>`), `parent` = the project
  (migration 011): one project's days read together, removed with it. `Project.starred`, `stitches`, `events`;
  `Needs.stitches`.

### 15.75 My stats (2026-12-01)
- **Статистика** (a page of its own in the bar; `/projects/stats`, `/projects/stats/2025`, `/projects/stats/2025-11`,
  `/projects/stats/all`): **a month, a year and all time are one page** (since 2026-12-30), the period kept in the address.
- **The panel at the left**: *Місяць | Рік | Увесь час*, the period with ‹ ›, and seven numbers, always in this order: crosses,
  finished, days stitched, the longest run of days, crosses a day on average, the best day, crosses an hour (only days with
  time logged). All time has no ‹ ›, but the line keeps its place: another period moves nothing. In a window under 920 the
  panel stands on top, the numbers three in a row.
- **The graph**: *Хрестиків за день* in a month, *Хрестиків за місяць* in a year and in all time. A bar is stacked by project,
  its number over it (where they would touch, only over what is pointed at), ✓ where something was finished; the weekends of a
  month on a soft band. A month of the year leads to that month, a day to the project stitched most.
- **Проєкти місяця / року / Проєкти**: every project with crosses in the period, most first — its colour, crosses and days; one
  being stitched its percent, only in a period with today in it; one being stitched without a cross there stands last, without a
  colour. *Завершено*: what was finished, with the fastest (crosses a day) from two on. Then the colours used most (finished
  projects' floss: swatches, skeins in all) and the fabrics, when something was finished.
- **Pointing**: at a project of the period (not at one in *Завершено*: the graph is out of sight there) — its part of every bar stands on the line, with its number, the rest pale; at a bar
  — what was stitched then, the other projects pale. The same by keyboard: the bars are one stop, ← → between them; Esc gives it back.
- **A project's colour**: the first of eight that no earlier project stitched in the same year has, so it is one colour in a
  month, its year and all time; two projects of different years may share one; grey only for a ninth in one year.
- **What belongs to a period**: crosses by the day logged; started / finished by their dates; colours, skeins, fabrics by the
  finish date. A project finished long ago is added with *+ Проєкт* and the status *Завершено* — its crosses count on its finish
  day (not as a day of stitching).
- Nothing logged: the numbers and a line of words, no graph. Can't be read: only that, with *Спробувати ще раз*.

### 15.76 Pictures to share (2026-12-01)
- *Поділитися…* on My stats (**Мій 2026 у вишивці**: the crosses big, finished, days, the run, the pace, the finished
  projects' pictures, the colours used most) and on a project (its picture, *7 300 з 410 000 хрестиків*, the percent
  and a bar, *≈ буде готово …*; finished: **Завершено!**, its crosses, the days it took).
- Story (1080 × 1920) or square (1080 × 1080); each part can be left out; light, in the app's colours and fonts,
  *пташечка*, the day and *x-stitch-bird.app* small at the bottom. **Зберегти картинку** (PNG) and, where the device can,
  **Поділитися** (the share sheet). Nothing is published; only the picture leaves the app.
- A year and all time (2026-12-29): one thing under another — the numbers, the months as bars with their letters (all time: the
  last two years), up to three finished pictures, the colours as dots; little to show yet: the stork in the free place. A
  month: its numbers and its calendar, beside each other in a square; a day has up to four pictures (more: three and "+N").
  What doesn't fit a size is off and says so. The picture fills once as the dialog opens; what is saved is always whole.

### 15.77 Projects the way stitchers use them (2026-12-02)
Design: `docs/archive/backlog/projects-v3.md`.
- **Clickable cards**: a card or a row (My patterns and Projects) opens what it shows from anywhere on it — its name
  stretched over it, the border darker on hover; no *Відкрити* button. ⋯ stays on top.
- **Statuses**: *Хочу вишити → Зібрано → Заплановано → Вишиваю ⇄ На паузі → Завершено*. *Зібрано* (gathered) sets
  materials aside like *Заплановано*. Who gets the stash first is fixed by status — stitching, paused, planned,
  gathered — and inside one, as arranged; a project that changes status goes to the end of its new one. Each status
  has a hint (neutral voice), shown under the current step of a project's status path and in the New project dialog.
- **In focus (★)**: only a project being stitched, at most three (a fourth asks which one leaves); pausing or finishing
  takes the star off (★ on its page and in ⋯). At the right of Projects as cards — picture, name, what is missing and the days left, bar and
  **Додати хрестики** (opens today's crosses, §15.82, in a small panel; added to the day's). None starred: the stitching ones last logged;
  none being stitched: a line says what will stand there.
- **Projects list** (since 2026-12-30): *Групувати: за статусом | за готовністю | за виробником*, as *Список | Галерея*; groups fold (finished
  folded, until opened — kept in this browser, `closedGroups`); a group with nothing in it isn't drawn.
  - **By status, the statuses at the left**: all seven with their hints and how many of all the projects each has (a search doesn't change that). A press
    opens the group, brings it to the top of the list and tints the name at once; a status
    with nothing in the list: nothing happens. The one being read is tinted as the list scrolls; none with nothing found, while loading.
  - **By manufacturer or readiness, filters at the left** (since 2026-12-31), as on Floss: the statuses as switches, one at a time, under them the tree of that
    order, *Усі виробники* / *Усі проєкти* first. One pressed: only its projects, without a group's name, which is the page's title. A status and a manufacturer
    work together, each counted within the other (a search doesn't change that); a 0 stays in its place. Another order keeps the status and drops the other; back to *За статусом*
    nothing is narrowed and the list goes to that status. A long tree scrolls by itself, the statuses stay. *Скинути фільтри* clears the search and both. Not kept after the page is left.
  - **Dragging**, only by status: onto a status at the left, or onto the rows of its group: the project takes that status at the end
    of its group, with Undo (onto *Завершено*: finished, then the congratulations). Between two rows of its own group, above one or under it: its
    place in the queue (⋯ *Вище / Нижче в черзі* do the same). Nothing moves meanwhile: the others' groups pale, only the name it would go to is tinted.
    Held at the list's upper or lower edge, the list scrolls (`useEdgeScroll`; by our own hand, as Safari scrolls only the page).
- **A project's page**: the name, the manufacturer and (no pattern) the crosses are edited where they are; ⋯ keeps
  the photo, linking a pattern, Delete. *набір | запаси* is in each material card's head. Not started: materials and
  what to buy; started (stitching, paused, finished): its progress first (bar, + сьогодні, Share), then the chart,
  the days, and the materials folded to one line. Nothing to buy: ✓ *Усе є — можна починати!* (+ *Почати вишивати*).
- **Manufacturer** (`maker`): the project's own; taken once from the pattern's designer when made.
- **Buying in the row**: *Замовлено* (one click) — the amount to buy goes on its way, the row tinted with 🚚, the
  amount with − / + and *Отримано* in it; received — green ✓ until the page is left. No order form, no separate list.
- **New project**: one question *Набір чи запаси?* sets all three sources. Without a pattern: name, manufacturer,
  crosses, photo; a kit asks nothing more (its card offers *Взяти з запасів…* for one colour), from the stash the fabric
  and the colours are typed — floss in skeins or metres, the amount final (nothing added).

### 15.78 The stash, projects and patterns together (2026-12-02)
*Tables, finishing and replacing redrawn 2026-12-16: §15.106 holds where this differs.*
- **A colour's card** (Floss, Beads): under *Мої запаси* a bar — set aside | free — and what's on its way; when an
  open project lacks the colour, *Бракує для «X»* (lowering the amount below what's set aside shows there at once).
  The projects (§15.79: while stitching; designing, the patterns) in the queue's order, each
  with its status, its need and what it has — set aside, on its way, 📌, missing, would lack, *з набору*, stitched with
  an equivalent — then *Використано: «X» (year) — amount* for the finished ones. A fabric's pieces say *для «X»* or
  *вільний*, and who lacks one.
- **Stash filters** (Floss, Beads; one at a time, counts): *У запасах · Купити* (the queue lacks it — also when there's
  none of it) *· В дорозі · Відкладені · Вільні · Закінчились* (a finished project took it from the stash, none left).
  Fabrics: *У запасах · Купити · Відкладені · Вільні*.
- **What can be stitched from the stash**: the New project picker shows *із запасів 18 з 23* (colours the stash has
  free) and sorts by it (§15.79: no longer on My patterns).
- **An equivalent stands in**: a project's colour ⋯ *Замінити на…* — the other brands' chart equivalents (else the
  nearest close one) and close colours of its own brand, the stash's first. Since 2026-12-08 the dialog is a small
  Floss / Beads page (`ui/projects/SubDialog.tsx`): *Муліне | Бісер*, the brands (a bead brand's series as branches)
  with *У запасах*, a search; above the list, while nothing is searched or chosen, the **best matches** (the above,
  then near colours of the stash, at most 8, each with *Узяти*); the list holds every colour of the catalogue and one's
  own, nearest to the pattern's colour first — any can be picked (*Вишити …*). Offered for every colour, the
  pattern's own too (a numbered organizer's, one's own). That colour is then set aside and bought (`subs`).
  *Повернути …* undoes it.
- **A bead as floss, floss as a bead** (2026-12-08): a bead stood in for by floss is stitched as one whole cross in
  2 strands at the pattern's count (`crossMetres`, the calculator's cross with tails and ease) — the line moves to the
  floss table in metres, is booked, bought and finished as floss; floss stood in for by a bead is one bead a cross
  (its metres ÷ one cross's). Worked out in `asStitched` (`core/projects/plan.ts`); a stand-in's kind comes from its
  stash entry, the catalogue, or one's own colours (`noteOwnColours`). Nothing new is stored: `subs` as before.
- **Kept only for colours still needed**: a pattern changed, a colour gone — its own switch, a kit's extra, its 📌 and
  its equivalent are dropped (an order pinned to it is free again).

### 15.79 Design or stitch (2026-12-02)
Two people use the app: one designs patterns, one stitches them. The switch is part of the app's name on the pages'
bar: **пташечка-дизайнерка** / **пташечка-вишивальниця** (EN *пташечка designer / stitcher*) — the role in the logo's
font and the accent colour, ⇅ beside it, one button of the two; a click rolls the word over to the other, the page and the tabs fading out
and back in around the change (nothing jumps; the tabs always in the middle of the bar on a wide screen) (kept in this browser; drawn right from the first paint — `<html data-mode>` / `data-modes`, like
the account's guess). Who has which is the account's **roles** (grants `design`, `stitch`): everyone has both
(§15.68), an admin can take one away on the Access page (*Ролі: Дизайн, Вишивка*): one role — only its tabs, no switch; both (and an admin given none) — the
switch; none — design, as the app always was. The stitching role is also checked by the server: the stash, projects
and their progress are its (§15.68). A page of the other role reached by a link says whose it is (§15.85).
- **Дизайн**: tabs *Схеми · Муліне · Бісер · Тканини · Стібки · Перевірка застосунку*; the logo leads to My patterns.
  Floss / Beads: *Лише мої*, *У моїх схемах*;
  a colour's card shows the patterns using it and nothing of the stash (redesign 4b). Fabrics likewise.
- **Вишивка**: tabs *Проєкти · Муліне · Бісер · Тканини*; the logo leads to Projects. Floss / Beads / Fabrics: the
  stash's filters; a colour's card shows *Мої запаси* (amounts, the set aside | free bar) and *У проєктах* — drawn as
  the designer's *У ваших схемах*: a row each (picture, name, status · need, its chips), → opens the project; no patterns.
- Switching on a page of the other mode only goes to this one's main page; a link to a page of one mode (a pattern's
  *Почати проєкт*) switches to it. Nothing is locked: a stitcher opens a project's pattern in the editor, a designer
  starts a project from a pattern's ⋯.
- **New project → З файлу схеми** (.xbird, .oxs, .xsd): the file is kept with my patterns as it is, not opened (colours
  no brand has stay the pattern's own), and the project is made from it — its colours and crosses counted.
- My patterns no longer show how much of a pattern the stash has (design); the New project picker still does.
- On the design pages the designer's own work is a **дизайн / design**: the tab and page *Дизайни / Мої дизайни*
  (Designs, My designs), *У моїх дизайнах* on Floss / Beads / Stitches, the account menu and the installed app's
  shortcut. Where it means the chart itself (*на схемі*, *клітинка схеми*, a PDF or paper chart, the image behind the
  chart) and in the editor, the landing page and Projects, it stays *схема / pattern*. The last design's card:
  *Продовжити роботу / Continue working*.
- A colour's card (and a fabric's): equivalents in other brands, shades and similar colours (a fabric's look, same
  colour, other colours of its article) are good to know but not the main thing — folded under one line,
  *Відповідники й схожі кольори*, closed at first (open or closed kept in this browser; it slides). Headings say
  *У моїх схемах* / *У моїх проєктах*.

### 15.80 Stitching only: patterns aren't edited (2026-12-02)
An account with the stitching role alone doesn't change patterns — and is told so plainly, never left guessing:
- **A project's page**: no *Відкрити схему*; in its place *Схему тут не редагують: у вас роль «вишивальниця». Кольори й
  хрестики з неї вже пораховані.* ⋯ has no *chart from the kit's photo*.
- **The editor** (a link, an address): it doesn't start — *Редагування схем — для дизайнерок* with what the stitching
  role is for, *До моїх проєктів* and *Написати нам* (support). Decided in the browser (the role, else this browser's
  guess, waits a moment); the editor otherwise starts as before.
- **The design pages** (Designs, Stitches) reached by a link say they are the designers' (§15.85).
- New project *З файлу схеми* still keeps the file with the account's patterns (to count it) — not opened.
Everyone else — both roles, the designing role, no role, signed out — as before. Not editing patterns is the browser's
(a stitcher's projects still keep a pattern's file in the account); the stitching role's data is the server's (§15.68).

### 15.81 Another app's progress, and finished ones, in every new project (2026-12-02)
New project has three ways in — **my designs** (the designing role only, §15.80), **a pattern file**, **not in the app**
(a kit or a paper chart) — and the same last step for each:
- **Прогрес** (optional): *З Хрестиків чи Pattern Keeper…* — a Хрестики .opgz or a Pattern Keeper .pk_progress (told
  apart by content), read in the browser (`core/projects/progressFiles.ts`):
  - Хрестики — gzipped XML `<chart_progress>`: the chart's title, author, size and count, every stitch done with when
    (`stitched_time`, local time; full and part stitches are crosses; backstitch lines and beads/knots said apart);
  - Pattern Keeper — MessagePack `["PatternKeeperAndroid", "chart_progress", 1, [2, <chart id>, [], <cells>, {}, {}]]`,
    a cell per chart square, null or `[<timestamp>, <flag>]`; its name from the file's (`<chart>_<yymmdd>-<hhmm>`).
  Neither holds the chart's colours or total — those are the pattern's (a design or a file), or typed. An empty name
  and manufacturer are filled from it; the status becomes *Вишиваю*.
- **Стан**: any of the six — *Завершено* too: a project finished before the app is just a new project, finished (the
  separate "finished before" dialog is gone). Started without a
  progress file: *Почато* (and *Завершено* — finished, today by default) dates.
- Made: started the first day stitched (paused / finished the last), and one logged day per day stitched.
**On a project** — ⋯ and the *По днях* card: *Прогрес з файлу…* replaces its progress entirely by the file's (as often
as wanted), with Undo; a project not started yet is being stitched from the file's first day.

### 15.82 Projects, smoothed (2026-12-02)
*Tables, finishing and replacing redrawn 2026-12-16: §15.106 holds where this differs.*
- **Projects page**: no title (the tab says it) — Stats and + New project on the right.
- **A project's page**: its column (with *← Проєкти* on top) stays in view while the rest scrolls (wide screens).
  *Прогрес з файлу…* is in the *Вишито* card's head (and ⋯). The forecast is a line of its own, **Прогноз**, said even
  when there's none: paused, no crosses in all yet, no days yet, too few. Today's crosses: *хрест.* or **%** — the
  percent it's at now (today's crosses are what takes it there); **+10, +100, +500** add to
  the amount, only *Додати* (or Enter) saves; another unit starts it anew. One control everywhere (`LogToday`).
  The materials, once started, fold to one line (*▸ Матеріали · усе є*) that opens in place (kept in this browser).
- **Finishing**: one page, read when it opens (nothing on it changes while it finishes — no flicker): each colour the
  stash gave — *Було · Пішло · Залишиться*, either of the last two changed, the other follows; the kit's floss
  leftovers into the stash; the fabric piece used up or not.
- **Dragging**: dropped onto a row of another status — that status (it was an error).
- English: *Зібрано* is **Kitted**.

### 15.83 My designs and Projects, one layout (2026-12-02)
- **The page** (`ListPage`, since 2026-12-30), as Floss: at the left the statuses (`GroupNav`) or what narrows the list (`Tree`: designers, manufacturers, readiness), the list under its
  head, three cards at the right. The list alone scrolls. Under 1240 px the three lie in a row over the list, their place kept while it loads;
  under 920 the statuses are a strip that stays at the top, four in a row, a tree is behind a filter button by the search, and the whole page scrolls.
  Loading: the head, the names and the panels are in their places, the counts come with the list. Empty, or it can't be read: only that is said.
- **The three** (`TopCard`): a picture of 76, the name (two lines at most, all of it in the hint), what's said of it; under them its
  button and ⋯; a short line between two; all of it opens it. The first one's button is filled. My designs, *Останні*: the three last worked on —
  the one open in the editor first, then the latest changed (size, when changed; *Продовжити*, ⋯). Projects, *У фокусі*:
  §15.77. The list holds them too, and a search doesn't touch them.
- **The designers** (My designs; since 2026-12-31 the tree of Floss): *Усі дизайнери* first, *Без дизайнера* last, with how many designs each has. A press shows only
  theirs, the name is the page's title; the order never changes the panel or what is chosen. A search changes the numbers, not the names. The page opens *За дизайнером*; an order chosen before is kept.
- **Notices**: one look — a card-like row with its action on the right.
- **The list's head**, the same on both: the title, **how many** and "?" · *Галерея | Список* · *+ New*; under them **search** (a design's name and
  designer; a project's name, manufacturer and pattern's name — groups with nothing found go) and the order at the right
  (My designs: **by designer** / recent / by name; Projects: by status / readiness / manufacturer). "Only in this browser" and "Read only" are a line under it.
- **List view** is rows on both, on the page itself with a short line between them — the picture, the name, what it is, ⋯;
  all of the row opens it. In a wide list (its own width) the facts stand in columns, in a narrow one in a line. A project
  (from 700 px): what is missing with the days under it (from 920 a column of their own) · percent · bar; its place in the queue before the picture. A design (from 820): size · colours · crosses · changed.
- **Gallery**: square pictures; under them how much is stitched, the name and a line (a design: its size and when it was
  changed). On a phone the last of an odd number takes the whole row.
- **⋯** in the same order: open first (a project: its pattern, designing only), what's done with it, Delete last.
- **Empty**: the bird, a title, a line, the way to start.

### 15.84 Shopping, a page of its own (2026-12-02) — *deleted 2026-12-14 (mobile plan 1.13): shopping lives in a project's *To buy* tab and the Floss / Beads / Fabrics Shopping views; the text below is history*
- **Покупки** (`/shopping`; `/projects/buy` leads there) — a tab of stitching, laid out as Floss and Beads: the open
  projects on the left as the brands are (each with how many it lacks; *Усі відкриті* at the bottom), the head (*Що
  купити* and how many, Copy, CSV), the lists — each scrolling on its own.
- **Its rows**: fixed columns — nothing moves when a row's state changes; *Замовлено* and *Отримано* in the same place,
  ⋯ (cancel the order) in a column of its own; − / + real buttons; ordering and receiving at once (no slide).
- **A project's page**, as Floss: from 881 px its column and its content scroll on their own; *← Проєкти* above the
  name (the two columns start level).

- **Finishing** (§15.82) in the same cards and colour tables as every list of materials: *Із запасів* (Колір · Було ·
  Пішло · Залишиться) and *Що лишилося муліне з набору* (Колір · Залишилось, − / + as the shopping rows).

- **A project's status** is one button under its name (as StoryGraph's): ● *Вишиваю* ▾, what it means under it; the menu
  has all six, ✓ by the current one. (The six in a column didn't fit the side column.)
- **Dialogs** open over the whole page (into `<body>`, as menus): one opened from a card or a list row was under the
  cards after it. **Menus** open upwards when the button is low and there's more room above.

### 15.85 One bar on every page (2026-12-03)
Help, Support, Privacy and the 404 are main pages: the same bar (logo, tabs, ☰, 👤), so there's always a way home; their
*Back to the editor* is gone. So is the screen that tells a stitcher the editor is for designers. The footer has
Support too.
- **Opening the app** (`/` signed in, the installed app) goes to `/start`, which sends on to the role's main page:
  My designs or Projects; with both roles, the one last used. Signed out: the editor.
- **The pages** (`core/nav/pages.ts`) make the tabs, 👤 (signed in) and ☰ (signed out: Stitches and App check). Usage and
  Access are in 👤, for admins. The guide and the tip on App check point at whichever menu holds it.
- **A page that isn't yours** (`ui/nav/PageGuard.tsx`, one check for every page) says why at its own address: signed out —
  *Sign in to see this page* (replaces §15.39's going to the editor); another role's — whose it is; an admins' page — the
  404. Roles not known yet are never a no.
- **Landing**: the bar has the languages, Help and Sign in, as every page's buttons; the two ways in are in the page (`/start?sign-in=1`: the dialog, then the main page). Signing in elsewhere: Stitches, App check, the editor and a page that
  asked to sign in stay; help, support, privacy and the 404 lead to the main page. The
  installed app's shortcuts, New and Main page, go through `/start?to=…` by role. Another language keeps the whole address.
- **The bar on a narrow screen** (under 960 px): logo, ☰ and 👤 on the first row, the tabs on a second, scrolled sideways.

The map and the plan: `docs/archive/backlog/navigation.md`.

### 15.86 Floss, Beads, Fabrics: the list works (2026-12-03)
- **The list** of Floss and Beads, stitching: a row has its stash — what can be taken on the left, the amount in the
  middle (under it, when some is set aside, a thin bar of it — *set aside · free* is its hint — and in red what the open projects lack), what can be added on the right (`ui/stash/StashControls.tsx`). Nothing to take: its
  place stays empty. − and + are plain words in line (the sign once, the amounts beside it; pointed at, underlined), the same in a colour's panel and on
  Fabrics (there: pieces). Taking a part opens a whole: 1 m of one skein leaves 7 m;
  30 beads come out of a pack, or out of Preciosa's grams. Without Pro: the amount alone. Narrow: under the name. Preciosa: a line per size.
- **A click anywhere on a row** shows the colour in the panel; − and + don't.
- **Nothing found** is the same bird as every empty page (`common/EmptyState.tsx`), with *Clear filters*. The panel's column stays, with an empty state of its own (`threads/EmptyPanel.tsx`).
- **A deleted floss or bead stays deleted.** Opening a pattern that kept a copy used to put it back. Now colours join the
  account only from a pattern new to it (and with one moved into it, §15.25).

### 15.87 Kitting; the shopping tables (2026-12-03)
- **Збираю / Kitting** (`kitting`), between *Хочу вишити* and *Зібрано*: the stash is set aside and what's missing is to
  buy; last in the queue, after the kitted. When nothing is missing or on its way, the project's page offers *Mark as
  kitted*. An older version of the app doesn't know the status: it hides such a project (the data stays).
- **Orders show at once**; the saves follow, one at a time in order; one not saved goes back, with the project's pin.
- **Fabric is ordered too**: a piece (`ordered`) on its way in the stash, the project's from then; the usual cuts it fits
  on, or its very size. Only when the exact fabric is known.
- **Shopping**: fabric, floss, beads — each folds by its name (kept in this browser). Rows of one height whatever their
  state, the columns near the names; a copy button beside Ordered; a row's projects lead to them; − at the
  last one cancels the order. Every table of materials has the same colour cell
  (`common/ColourCell.tsx`).
- **Floss, Beads, Fabrics**: a click on a code copies it (in the list, the gallery and the panel).

### 15.88 A project's own fabric and file (2026-12-03; reworked 2026-12-14)
- **Fabric** — one field, `Project.fabric: ProjectFabric`, always there (`{ from: "kit" }` = as the pattern says, from the
  kit): `from` (`"kit"` · `"stash"` · `"own"`), `base` (absent: fabric; `"plastic"` · `"wood"`), `ref` + `name` (a real
  fabric, catalogue or one's own; the name stays when an own fabric is deleted), `count` (stitches per inch, over two
  folded in; absent: the pattern's), `thickness` (mm; absent: the base's own — the pattern's only while the base is the
  pattern's too), `piece` (the stash piece; `from: "stash"` only), `label` + `state` (a one-off, below). Before, three
  fields could disagree (`fabric`, `sources.fabric`, `piece`) and a piece of another fabric could be chosen under a
  fabric that said otherwise.
- **A piece is its fabric.** Choosing a stash piece makes its fabric the project's (ref, name, count; the base and the
  thickness go) and the floss is worked out again. The piece list has three groups — this fabric · the same count, another
  look · other fabrics (*the floss is recounted*) — each piece big enough *at its own count* (`cutAt`), the smallest that
  fits first; the pieces other projects have are left out. A piece that doesn't fit any more is let go; one on its way
  is asked about. Finishing asks what's left of the piece: it goes into the stash.
- **Another count or base changes the floss**: it scales with the cell and goes through the base's thickness (16 ct on
  3 mm wood takes more than 0.6 mm Aida; 18 ct takes ~¾ of 14 ct's). Every change says so with Undo: *Now on Aida 18 ct —
  floss 12.4 → 9.6 m*. The strands are the pattern's (said under the fabric when the count differs); a kit typed in by
  hand is never recounted (said).
- **Over one / over two** (linen and evenweave of 25 ct and finer): choosing such a piece of another fabric asks, over
  two by default — over two halves the count (36 ct linen → 18).
- **Base** (B42, 2026-12-08): *Base…* beside *Choose fabric…* — the editor's own controls (base, count, thickness) for
  the project alone. Plastic and wood come *with the kit*, or **for this project alone** (`from: "own"`, with a short
  description): a one-off goes *to get → ordered → got it* like a checklist item (§15.104), is listed in the project's *To buy* tab until got, and goes to neither the stash nor Fabrics. Plastic and wood are never from the stash; cloth is
  never one's own (leftovers are real: they go through the stash).
- **Stored** (premobile §4): `Project.fabric` alone says what it's stitched on and where from (`sources` holds floss
  and beads only); no older shape is read — production never had projects. Code: `core/projects/{projects,fabric,extras}.ts`, `ui/projects/useFabricLine.ts`,
  `FabricLine.tsx`, the shared `ui/common/base/`.
- **A pattern file** given to a project (`Project.file`) is kept as it came — not one of one's patterns. Stored with the
  account's pictures (no migration), counted in their room, gone with the project. It's read for its crosses and colours.
  The page has it as a card: *Download* (the very file); with the designing role *Open and edit*, which only then makes a
  pattern of one's own (not when the account is full). That pattern has a card beside it: Edit, .oxs, PDF.
- **The account is full** (*2026-12-29*): said as soon as the file is read; the project is made without the file, its colours still counted from it.

### 15.89 In focus: starred ones pinned (2026-12-03)
The top cards are always up to three: the starred ones first, the places left to other projects being stitched, last
logged first. (Before, one star hid all the others.)

### 15.90 A new project, laid out as a project (2026-12-08)
The New project dialog (`ui/projects/NewProjectDialog.tsx`) after *how* (one of my designs, a pattern file, a kit or
chart not in the app) is one page, laid out as the project's own:
- **Left**: its picture (the pattern's, the file's chart, or — without a pattern — *Add a photo…*), the **status**
  as on the project's page (one button, its menu, what it means under it), started: its dates, and
  *Progress from Хрестики or Pattern Keeper…* — a real button the column wide (it was a faint link, easily missed).
- **Right**: name, manufacturer — picked or typed (`BrandField`, *Add manufacturer «…»*): one's own projects' makers
  and designs' designers first, then the well-known kit makers (`KIT_MAKERS`) — (and crosses, without a pattern); then **Fabric, Floss, Beads** — the project page's
  cards, **each with its own kit | stash** (before: one switch for all). From the kit: *All from the kit.* From the
  stash: with a pattern, what's missing goes to the shopping list; without one, what's needed is typed in the card —
  the fabric's count, cut and real fabric; the colours as a table (`ColourRows`). Under the cards: the materials can be
  added or changed later, on the project's page.
- **ColourRows** (also *Edit colours* and *Take from the stash* on the project's page): each colour as every table of
  materials, its amount typed in the row — floss in skeins or metres (a switch in the table's head), beads — and the
  bin; a click on a colour swaps it (the colour picker, nearest first, the amount kept); *+ Add colour…* opens the
  colour picker (the Floss / Beads browser of §15.78, a double click takes one) and puts the cursor in its amount; a
  line of codes can still be typed ("310 2, 3865 …"). A Create still running shows on its button (§ Modal).

### 15.91 A project's diary, days said at once, a finish to celebrate (2026-12-08)
- **Diary** (`ui/projects/Diary.tsx`), on every project's page (under the materials before it's started; after the
  history once it is): newest first, the day it was **made**, every **change of status** (kitting started, kitted,
  planned, started, paused, resumed, finished — a dot as the status button's) and every **day stitched** (as before:
  its crosses, the running total, time and note, changed or taken out). A status change's day can be put right (✎ →
  a date) or the change taken out (the bin) — **any** of them, the last too: switching to try things out leaves many;
  the status itself stays. The first *started* is the project's start, the last *finished* its finish; the last
  *started* taken out, there's no start (`withEvent`, `core/projects/projects.ts`); said with Undo. A start or finish
  known only by its time — no change of status says it (two on one day keep only the last; projects from before the
  diary) — can be put right too, and such a start taken out; a finish only put right: My stats count finished
  projects by it (`withDate`). The day it was **made** can't be changed.
- **+ Several days…** (the diary's head): from, to (today), crosses **each day** or **in all** (spread evenly, the odd
  ones first, `daysRun`); days already logged stay as they are, at most 550 days at once. A project not being
  stitched yet is from then on, and its start moves back to the first of the days. One Undo takes all of it back.
- **Finished**: once finishing has saved (§15.107), a dialog over the project — on touch a sheet. The picture the project
  shows (the kit's photo or the design) is stitched once more in 2.3 s: cut into 28 × 35 squares, the cloth found by its
  colour, the rest in up to five threads, in the days of the diary (a big day longer; no diary: one even pace), its
  crosses, days and hours counting with it (`core/projects/stitchOnce`; never the pattern). Then a seal with its tick and
  a rain of paper (drawn by the app, no library). A press anywhere goes to the end; with reduced motion it is finished at
  once, with no rain; with no picture there is only the seal. *Поділитися…* opens the share card, *Ура!*, Esc or a press
  beside it closes. The facts under the name say when it was finished.
- Statuses: any can be picked for any project (Kitting too, for a kit whose fabric comes from the stash); kit | stash
  is per category on the page and in the New project dialog (§15.90).

### 15.92 Progress in one card (2026-12-08)
A started project's page had four cards about progress (*Вишито*, *По днях*, *Хрестиків за тиждень*, *А якщо*); now
one, then the diary (§15.91):
- **Вишито**: the bar, how far (+ today's); the forecast, and beside it *what if* — *по [ ] на день → готово …*, its
  placeholder what it takes to finish by the year's end; while it's being stitched, today's crosses typed there.
  Then the chart, **По днях | По тижнях** (the switch once there's more than a week), the pace under it. In its head:
  *Поділитися…* and ⋯ (*Прогрес з файлу…*).
- The diary's head: **+ Додати ▾** — *Один день…* (with its time and note), *Кілька днів…*.

### 15.93 A project's files, as the other cards (2026-12-08)
- **Original file** and **My pattern** (`ui/projects/ProjectFiles.tsx`) look as the page's other cards: a 56 px tile
  (the pattern's preview; for the file, its kind — *.xsd*, *.oxs* — where a picture would be), the name (one line,
  "…") and its facts, what's done with it in the card's head — *Відкрити й редагувати* (its hint on hover) and
  *Завантажити*; *Редагувати* and **Експорт ▾**.
- **Export ▾** is the editor's Export, item for item (`ui/common/exportItems.ts`, the Pattern ▾ menu uses the same
  list): PDF chart (made at once, with the print settings used last — said in its hint), PDF for Pattern Keeper, chart
  and preview images, shopping list (CSV), .oxs — each made from the saved pattern without opening it
  (`Library.exportPattern`; the images by `chartImageOf`, shared with the editor). While one is being made the button
  says so.

### 15.94 Buying from the stash; the Stash and Shopping views (2026-12-09; BACKLOG B61, B45)
*Tables, finishing and replacing redrawn 2026-12-16: §15.106 holds where this differs.*
One stash; buying is something done to a colour, not a place. Code: `core/stash/wants.ts`, `core/stash/typed.ts`,
`editor/wants.ts`, `editor/orders.ts` (`getColour`, `getFabric`, `wantColour`, `wantFabric`, `unwant`),
`ui/stash/StashManager.tsx`, `ui/fabrics/QuickPiece.tsx`.
- **Bought or Ordered**: every to-buy row of a shopping list has **Куплено** (straight into the stash — a shop) and
  **Замовлено** (on its way, as before). Fabric too: a bought piece is in the stash at once (the project's, from its
  list).
- **The shopping list by hand** (`want` items, a list of their own — nothing that sums the stash sees them): a colour
  in a shop unit, or a piece of fabric. From a colour's panel (*Додати до списку покупок*, *Замовлено 1 моток*), the
  Shopping view's amount, a fabric's panel or Shopping row (a cut, then 🛒). On a project's *To buy* tab they are rows
  *у вашому списку* with Bought / Ordered and ⋯ *Прибрати зі списку*; bought or ordered, they leave the list. Pieces
  ordered for no project show there on their way.
- **On its way, on the colour**: in the Stash view the 🚚 chip opens *Отримано · Скасувати замовлення*; the colour's
  panel has the same as buttons.
- **No order dates** (removed 2026-12-16): no *since ‹date›*, no *arrived?* line, no *Received all*; *Received* is per row.
- **Ctrl+Z** (⌘Z) takes back what the toast says was done, while it shows — not from a field being typed in.
- **Views** of Floss, Beads and Fabrics, stitching: **Галерея · Запаси · Покупки** (designing: *Галерея · Стисло*).
- **Запаси** (the Stash view; it was *Стисло*): one amount in a row. A press is one more (a skein, a pack, 5 g). **On the laptop
  (31 Dec 2026) it is held and slid**: up adds, down takes; sideways is what — a skein, 1 m, 0.5 m (packs and 30 beads; big beads
  packs and one bead; by weight 5 g and 30 beads) — and farther how many. The button says the new total; down offers only what
  there is, metres of whole skeins too. Past the first step the column holds. Let go: one change, one toast with Undo. Off to
  the side, back on the button, Escape, or held without a slide: nothing changes. It is relative (`stash.step` with its count),
  so two devices that both add keep both. Phone and tablet follow later: a tap opens − and +, a slide gives an exact amount.
  Typed on it (a digit; on the laptop `+` and `−` too): `+3м` adds, `−1м` takes, never below 0; alone it is exactly that: `2` skeins, `½` / `0,5` half a skein (its metres), `3м`
  metres, `2 + 3м`; beads one number of the brand's unit (packs, beads, grams), leftovers kept. Enter — the next row's
  amount; ↑ ↓; Esc puts it back; not an amount: red, and says how. **Перейти до** [номер] Enter — into its amount; Enter
  there goes back. Saved as typed (a ✓ fades); Ctrl+Z in an untouched amount takes back the sitting's last change;
  *Змінено N кольорів · Скасувати все*. On its way: the 🚚 chip opens *Отримано · Скасувати замовлення*.
- **Покупки** (the Shopping view; `ui/stash/ShopControls.tsx`): a tinted line says the amounts are what's bought, not
  what's there; by default only what matters — what projects lack, what's on the list, what's on its way (*Купити й в
  дорозі (N)* · *Увесь каталог*). A row: *бракує 2 м · для «Маки»* or *у вашому списку*; 🚚 *2 мотки* with
  **Отримано** and ⋯ *Скасувати*; then *купити − [1] + мот.* and **Куплено** / **Замовлено**. The amount starts at what
  projects lack; changing it puts the colour on the shopping list (0 takes it off). Fabric: projects that lack a piece
  (and how big), pieces on the list, pieces on their way; a size (the one a project needs first, then the usual cuts),
  🛒 on the list, Bought / Ordered (for the one project that lacks it). Nothing to buy: *Купувати нічого* and *Увесь
  каталог*.
- **The combined list** (all materials of every open project) is no page any more (mobile plan 1.13): a project's *To buy* tab has its own, the Shopping views the stash's.
- **+ Piece** on Fabrics (with *У запасах* on, or in the compact view): fabric and colour (typed, from a list; the
  picked one at first), width × height, Enter — in the stash, with Undo; the size clears for the next.

### 15.95 Plans: Pro gives room, not rights (2026-12-09; BACKLOG B62)
- **Free can do everything**: stitching's free level is `use` (was `read`), so projects, progress, the stash and
  shopping change without Pro; the read-only notes no longer show.
- **Limits** (`PLAN_LIMITS`): Free — 20 patterns, 150 MB; Pro — 500 patterns, 2 GB; versions 25 MB both. One file
  at most 100 MB (`MAX_PICTURE`).
- **One space**: references, images behind the chart, and projects' photos and pattern files count together (as
  before); `/api/usage` also says what takes it — `references` (what patterns use, and uploads on their way) and
  `projectFiles` (what only projects use) — and the `plan`. Account ▸ *Місце*: one bar in two shades with a legend,
  then *Схеми*; near full, *Більше місця →* (to the plan).
- **Account ▸ План**: Free and Pro side by side (what each gives), *Ваш план* marked; Pro *Скоро* — payments are
  still to come (they will only set the plan row, §15.68).

### 15.96 The stash out and in as a file (2026-12-09)
Code: `core/stash/transfer.ts`, `editor/stashFile.ts`, `ui/stash/StashFile.tsx`.
- **⋯** in the list's head of Floss, Beads and Fabrics (stitching): *Експорт муліне / бісеру / тканин (CSV)*, *Експорт
  усіх запасів (CSV)*, *Імпорт із файлу…* (not read-only).
- **The file**: CSV (UTF-8 with a BOM, opens in any spreadsheet), a header row `kind, brand, code, name, skeins, metres,
  packs, beads, leftovers, grams, size, width_cm, height_cm, note, id` and a row per floss colour, bead colour (and
  Preciosa size), piece of fabric — what one has (orders left out), by kind, brand and number.
- **Reading**: commas, semicolons or tabs; decimal commas; the columns found by their names (ours, Ukrainian — *Бренд,
  Номер, Мотки, Метри…* — and the usual others); no `kind`: the page's. A colour by `id`, else by brand and number in
  the catalogues and one's own (no brand: DMC first; *Blanc* / *White*); a fabric by `id` or its title. A part of a
  skein is its metres; the same colour twice adds up; each fabric row is a piece.
- **The dialog**: the file's name, what it holds (*124 кольори муліне · 3 шматки тканини*), the lines that couldn't be
  read and why (six, then *і ще N*); **Додати до того, що є** (the usual) or **Замінити муліне, тканини** (the kinds in
  the file: what's there becomes the file's — colours not in it go, unless on their way; free pieces go, pieces set
  aside for projects stay). Saved in parts of 250; a toast with Undo for the lot.

### 15.97 One part for each kind of thing (2026-12-08; BACKLOG B64, B48)
Code: `src/ui/kit/` (plain parts), `src/ui/common/` (parts that know the app's data). Audit and the list of what each
part replaced: `docs/archive/b64-audit.md`.
- **The same look and behaviour everywhere**: buttons (default, primary, ghost, danger; md and sm), icon buttons
  (quiet, toolbar, ‹ › pager, ⋯), dropdowns (the browser's own list, the app's look; sm in panels and dialogs, md in a
  page's toolbar), search boxes (focus selects what's typed, ✕ and Esc clear), checkboxes, switches (a setting that
  takes effect at once), radio lists, button groups (joined, a tray, icon tiles, big tiles), tabs, menus, dialogs,
  folds, cards, tables, the brands' column, placeholders, loaders, previews, toasts and tags.
- **Brand field (B48)**: pick a brand from the list or type a new one — the last row says *Add brand «…»*. In the
  Floss / Beads dialog, the key's own-thread form and the fabric's maker. The fabric's DMC look-alike numbers and the
  quick piece's fabric are the same kind of field.
- **Keyboard**: menus open on Enter or ↓ at the first item, ↑ ↓ Home End move, → opens a submenu, ← goes back, Esc
  closes and returns to the button. Dialogs keep Tab inside, give the focus back when they close, and Esc closes only
  the top one (a drawer over the key form). Button groups and tabs: ← → move between choices. The brands' column:
  ↑ ↓ Home End.
- **Placeholders**: an empty page, nothing found, a page that isn't, a page of another role and "couldn't reach the
  server" share one look (the bird, the words, the ways on); in a panel or a list, a small one without the bird.
- **Toasts**: the editor's and the pages' look the same (the pages' keep Undo and ✕).
- **Motion tokens** (`--dur-*`, `--ease-*`) are defined; animations everywhere are B65, their set today is in §15.98.

### 15.98 Never shifts, always the same (2026-12-08; BACKLOG B65)
Code: `ui/kit/Async.tsx` (`AsyncView`), `ui/kit/Skeletons.tsx`, `ui/kit/motion.ts` + `motion.module.css`,
`ui/common/Async.tsx`; test `tests/e2e/layout.spec.ts`, `src/ui/motion.test.ts`. Audit: `docs/archive/b65-audit.md`.
- **Nothing moves when something comes**: while a list, a page or a panel loads, its place shows grey shapes of what's
  coming (tiles, rows, a table, cards) at their size; the content fades in over them. The editor draws its whole bar
  (with the toolbar's second row when needed) before its first paint. Pages keep the scrollbar's lane.
- **When it can't load**: one message in the place of the content — what couldn't be read — and **Спробувати ще раз /
  Try again** (it asks again). My designs that can't be listed say so (before: an empty page).
- **Changes**: the button waits while it runs; a toast says what happened (Undo where it can be undone); a change that
  couldn't be saved says so — own floss, beads and fabrics too (before: nothing).
- **Motion, one set** (redesign, 2026-12-29; tokens `--dur-*`, `--ease-*`; DESIGN.md, Motion): things say where they came from and leave
  faster than they arrive, the ground first, then what is in it. Menus and popovers grow from the corner by their button (230 ms, back 150);
  a dialog flies out of its button and back into it (380, 262), without one it rises by 36 px, as toasts do; sheets and side panels come from their
  edge and go back into it (380, 230); a step deeper slides by 64 px, the old one leaves too; rows go to their places, the one that passes others
  over them; the chosen tint and the line of the top bar are pulled at the press; numbers roll; "can't yet" nudges by 7 px. What
  leaves can't be pressed: the page is free at once. On the chart what is drawn, erased or
  changed is there at once. *Reduce motion*: nothing travels, what comes and goes fades (80 ms in, 60 out).
- **Esc** closes a menu or popover first, then the top dialog only.

### 15.99 My designs and Projects, aligned again (2026-12-08; B65)
- **One head** (`common/ListHead`) on My designs, Projects, Floss, Beads, Fabrics, Shopping and Stitches: the title, how
  many (beside it, not in it), then that page's controls. Search and the order are there from the first paint (disabled
  until the list comes) — no more "search past 8": nothing pops in. Projects' order is a dropdown as My designs'
  (*By status* / *By manufacturer*). Shopping's Copy and CSV are always there (disabled with nothing to buy).
- **One row** (`common/ListRow`) for a design and a project in List view.
- **Stats** is a tab of its own, between Projects and Floss (it was a button by *+ Project*).
- **Account storage** is in the pages' bar, by 👤 (the bar and the percent; what it is on hover) — on every main page,
  since designs, references and a project's files all fill it. Its place is kept from the first paint; on a narrow
  screen it's left to 👤's menu. One reading of the usage for the meter and 👤.
- **Search** says the same everywhere: *Search ‹what's listed›* (designs, projects, floss, beads, fabrics, stitches,
  colours, people, features, help); what can be typed is on hover where it helps ("dmc 310").
- **Nothing pushed down later**: a word after an action is a toast (was a notice above the list); "only in this
  browser" comes with the list; My designs waits for the one to continue (local, a moment) and Projects for its list and
  plan (one skeleton, then all of it), so the cards on top never push the list down. The layout test checks that
  nothing in a list's head moves at all.

### 15.100 Days to finish, a pasted picture, projects by readiness (2026-12-08; BACKLOG B53, B54, B55)
- **Days to finish, always** (B53): where a project has no forecast (not started, paused, too little logged), its
  Forecast line says *≈ N days of stitching* instead — at its own pace when it has one, else at one's **usual pace**
  (crosses a day over all projects, the last 12 weeks, from the first day logged in them; days logged only as a share
  left out; at least 3 days over a week, as a project's pace), else at **400 a day**, said as a first guess. The focus
  cards say *≈ N days of stitching left* the same way, and so does every project not finished whose crosses are known
  — started or not — under its facts on its page and after the chips in the Projects list (its pace on hover; its place
  kept while the days load). Only without a total does the Forecast line still say why there's nothing
  (`core/projects/progress.ts` `usualPace`, `daysLeft`; `ui/projects/Progress.tsx` `useGuess`, `DaysLeft`).
- **A pasted picture** (B54), Ctrl / ⌘ + V, where a picture is asked for: in the **editor** anywhere — as one dropped on
  the page (reference, behind the chart, or a pattern from it — asked as three rows, each with what it means, as New
  project's first step; four buttons in a row didn't fit); the **project page's** photo (no pattern, no file —
  where *Add / Change the photo* is), with a toast and Undo; **New project's** photo of the kit. Not while typing in a
  field when there's text to paste too; a page's not while a dialog is over it. In the editor Ctrl / ⌘ + V waits for the
  browser's paste: a picture in it is taken, else the stitches copied are pasted (a moment later in a browser that sends
  no paste event). Copying or cutting stitches puts a line on the system clipboard, so a picture copied before isn't
  what's pasted next (`platform/files.ts` `pastedImage`, `ui/hooks/usePastedImage.ts`,
  `editor/shortcuts/ShortcutManager.ts` `pasted`).
- **Projects by readiness** (B55): *Group by ▸ By readiness* — *Everything here* (nothing to buy), *Missing something*
  (the fewest missing first, the queue's order among equals), *Materials not known yet*, then Finished (folded). As by
  manufacturer, nothing is dragged there; each shows its status.

### 15.101 Prices (2026-12-08; BACKLOG B56)
- **What one usually pays, set for what's bought — never per colour**: a skein of each floss brand, a pack of each
  Mill Hill series (Preciosa: a gram), a piece of each usual cut of fabric (25 × 35, 35 × 50, 50 × 70 — a need takes the
  smallest that fits; bigger than all: no price). One currency (₴ by default in Ukrainian, $ in English; ₴, €, $, £,
  zł). One record per account (`user_items` kind `price`, id `prices` — a new kind, no migration).
- **One dialog, *Prices…***: the currency, then Floss, Beads, Fabric — the brands and series what's being priced uses,
  any already priced, DMC always; an empty field is no price. Saved behind, said in a toast.
- **The cost line**: on **Shopping** over the lists — *To buy: ≈ 600 ₴* (what's to buy, not what's on its way: paid; on
  the whole list also what's on it by hand); on a **project's page** under its facts — *To buy* and *All materials*
  (everything it needs from the stash, whole skeins and packs — not what comes in its kit). *N without a price* beside a
  sum that misses some; no prices at all: a word that they can be set. *Prices…* by it. Its place kept while it loads.
- Code: `core/stash/prices.ts` (`costOf`, `toBuyLines`, `wantLines`, `needsLines`, `cutFor`), `editor/prices.ts`,
  `ui/prices/` (`PricesDialog`, `CostLine`, `usePrices`).
- **Per project since 2026-12-15** (replaces the above where they differ): prices live in the project
  (`Project.prices`: its own currency, ₴ until one is chosen in either language; `floss` by library brand, `beads` by Mill Hill series / Preciosa's gram, `own`
  by own colour `custom:…`, `fabric` one price for its piece or blank, `items` by checklist id) and sync and merge with
  it. The dialog shows only what the project uses; *All materials* also counts its blank and every checklist thing,
  *To buy* those not got or ordered. Only the project page shows costs. The account's old `price` records stay a kind
  the server keeps (old devices, no migration) but nothing reads them. Code: `core/projects/projectPrices.ts`,
  `core/stash/prices.ts` (`costOf`, `toBuyLines`, `needsLines`, `keysOf`), `ui/prices/` (`PricesDialog`, `useCost`).

### 15.102 DMC's lines: Étoile, Light Effects, Satin (2026-12-09; BACKLOG B25)
- **DMC is one brand with lines** (`series`): *Mouliné Spécial* (stranded cotton, `DMC_STRANDED`), *Étoile* (35, C310),
  *Light Effects* (31 of DMC's 38, E168), *Satin* (60, S310). The codes are DMC's own product ids from its product
  pages (`scripts/catalog/import-dmc-lines.py` → `core/catalog/data/dmc-lines.json`, NOTICE.md). Each is a stranded
  number with the line's letter: its colour and name are the twin's (Étoile's Blanc and Ecru: `dmc:CBlanc`,
  `dmc:CEcru`; x5200 → B5200), and the twin is its DMC equivalent — other brands match it through the twin.
- Light Effects' E130, E135, E940, E980, E990, E1010, E1020 have no stranded twin: left out till they have a colour
  of their own (measured off DMC's photos).
- Ids `dmc:C310`, `dmc:E168`, `dmc:S310` — new ids only; old files unaffected (an older app shows them as unknown).
- `DMC` stays stranded cotton (equivalents, fabrics, imports by name, CXC); `DMC_LINES` the rest; the DMC tab and the
  Floss page have both. The lines are branches under DMC in the Floss page and the substitute dialog, a *All series*
  select in the key form's picker; a line's tag on its rows (stranded has none). Search finds a line by its name
  ("satin"), not stranded by "Mouliné". OXS and PDF keys read the codes (C310, DMC E168); a name alone means stranded.

### 15.103 Series of one's own: floss, beads, fabrics (2026-12-09)
Series (DMC's lines, Mill Hill's series, Preciosa's glass, a maker's fabrics) were shown, but nothing of one's own
could be put in one.
- **Floss and beads**: the form (the key form's picker and the Floss / Beads pages' dialog) has **Series** under the
  brand, optional — one of the brand's (`seriesChoices`: the catalogue's, then one's own in that brand) or a new one
  ("Add series «…»", the brand field's pick-or-type). **＋ while a series is open** (the tree on the pages, the picker's
  series filter) starts in it; **Duplicate** keeps the colour's series (a copy of C310 is in Étoile). A bead with none
  is listed in *Custom*, as before; a thread with none has none. A bead's series also gives its shape (a bead of one's
  own in Bugle Beads is drawn as a bugle).
- **Stored**: in the account, the colour's record (`floss` / `bead` in `user_items`), `series` optional — none is
  absent (a bead's *Custom* is stored as none); in a pattern, its own colours' `series` as before (no `.xbird` change).
- **Fabrics**: *Fabric* (the line) is the same pick-or-type, from that maker's fabrics; picking one brings its type, and
  its count when it comes in one — a new colour needs only its own number, name and look. ＋ while a fabric is open in
  the tree starts in it (maker, fabric, count, type). One's own fabrics have no material or article number (§15.69).
- Code: `core/catalog/colourInfo.ts` (`seriesChoices`), `ui/threads/ThreadForm.tsx` (`formSeries`, `savedSeries`),
  `ui/common/BrandField.tsx` (`what="series" | "line"`), `server/threads.ts`, `ui/fabrics/FabricDialog.tsx`.

### 15.104 A project's checklist (2026-12-14; BACKLOG B57, B58)
Anything a project needs besides floss, beads and fabric — a frame, a Mill Hill charm, a stand — and a base got for it
alone (§15.88). Not amounts: nothing is shared between projects, so nothing is summed or booked.
- **An item**: text (≤ 200; the quantity is part of it, "charm 12203 ×2"), *got it* (ticked), optionally *ordered* (a
  reminder only). `Project.checklist` (≤ 200, in the order added, ids `chk:` + 8 of [a-z0-9]). *To get → ordered → got it*,
  each undoable.
- **The page**: a *To get* card after the materials — the one-off base first, then the items, then the add row (Enter
  adds); the text is changed where it is, ⋯ has *Not ordered* and *Remove*. A finished project's stays as it was.
  **Shopping** lists every item not got under its project (a wished-for project's only on its own list), ticked from
  there too. They count with the materials: the readiness strip, *All*, *To buy* (where the ones got are left out) and the
  project's *N missing* — one ordered is on its way, not missing.
- **Two devices** changing different items both keep theirs: the changes are named and by item id —
  `project.checklistAdd` (at the end, or in place for an Undo), `project.checklistSet`, `project.checklistRemove` —
  never a patch of the whole array. Code: `core/projects/extras.ts`, `core/changes/projects.ts`, `editor/projects.ts`
  (`checklist`), `ui/projects/{useExtras.ts,Extras.tsx}`.
- Later (BACKLOG): custom lines on the shopping list itself, and a checklist on a pattern (`.xbird`).

### 15.105 The phone and tablet UI, the share target, the Android app (2026-12-15; docs/mobile-plan.md, B69 / QW9)
- **One app, two layouts.** The device class is decided before the first paint by media queries (`core/nav/formFactor.ts`,
  `<html data-form>`): **phone** — shortest side under 600 CSS px (a narrow window, or a short one on a touch screen);
  **tablet** — touch, both sides ≥ 600; **laptop** — the rest. A phone and the installed Android app show the same UI —
  it depends on the screen, never on "web or app". The server draws both bars, CSS shows one (no flip).
- **What a phone has**: Projects (groups, large rows, ＋ New project as a full-height sheet), a project (picture, status,
  progress card with the quick log — a big − / + for today's crosses —, To get, to buy, diary, camera photo), Stats,
  Floss / Beads / Fabrics (search, gallery · stash · shopping, filters in a sheet or a tablet's left pane, a stepper per
  colour with Undo, Ordered / Bought / Received), Account and This device, Received. A tablet adds the list beside the
  open project. **Not on mobile**: the editor, Patterns, Special stitches, reader checks, usage, access — each says
  "Open this on a laptop" (no editor code loaded). The Shopping page was deleted (1.13): shopping is a project's *To buy*
  and the stash's Shopping views.
- **Frame and parts**: `ui/mobile/` — `MobileShell` (TopBar, Drawer, sign-in, toasts), one screen per page, only kit parts
  at `size="lg"` (48 px), the laptop's logic (`use*.ts`, `projectEdits.ts`, `useShopActions.ts`) and its dialogs (shared:
  `Modal` is a sheet on a phone); `boundary.test.ts` keeps it off desktop page components. Android back closes the top
  sheet / drawer / dialog first (`kit/overlays.ts`).
- **Offline on a phone**: the same as the web (saved on the device at once, synced behind; no special look). Project
  photos and files are kept on the device (images store, marked pending) and uploaded on reconnect; a pattern deleted
  offline is sent on reconnect; a session that ended while offline asks to sign in again (an overlay) and the queued changes
  go up after it; `navigator.storage.persist()` is asked on install and on the first change and This device says the
  answer. While offline no timer retries; the wait between tries is capped at 5 minutes.
- **The share target**: the installed app takes files from Android's share sheet (`manifest.share_target`: `POST /share`,
  `multipart/form-data`, extensions **and** broad MIME types). The service worker answers it — offline too —, keeps the
  files in `xbird-inbox` (a day), and goes on to `/<locale>/receive?id=…`; never through the server. The **Received**
  screen takes the entry once and tells each file by its bytes: a pattern (*New project from it*, *Attach to a project*),
  another app's progress (*Import into a project…*, *New project from it*), a picture (*Add as a project photo*), or says
  it can't use it. Code: `core/inbox/inbox.ts`, `platform/{inbox,fileKind}.ts`, `ui/install/serviceWorker.ts`,
  `ui/mobile/{useReceived,ReceivedScreen}`.
- **The Android app is the one Chrome installs** (a WebAPK; no APK of our own, no Play listing): manifest with
  `orientation: any`, `display_override`, `launch_handler`, categories and three real screenshots; install from Chrome's
  prompt or *⋮ ▸ Install app*; Android 12 and newer. Google's sign-in is kept on this site so it returns into the app.
  Help has "The app on your phone". Out of scope here: marking stitches on the chart, "open with…", iOS, a Play listing
  (mobile plan Stage 4).
- **Tests**: `tests/e2e/mobile.spec.ts` (phone + tablet projects), `layout.spec.ts` on all three screens (CLS 0),
  `formFactor.spec.ts`, unit tests per part. Still by hand on a real phone: install, offline days, the share sheet, Google
  sign-in in the app, rotate / split screen, low storage, Android 12 and a current one.

### 15.106 The tables redesign: stash, ordering, project materials, finishing, replacing (2026-12-16; BACKLOG, release plan 4–6)
One table language everywhere. Where it says otherwise than §15.70–15.105, this section holds. Plan and mockups:
`archive/REDESIGN-TABLES-PLAN.md`, `mockups/*-tables-2.html`; deviations: `archive/REDESIGN-TABLES-PROGRESS.md`.

**Shared.** One dot (`✓` in hand · `→` on its way · `!` short · `–` free · `+` listed by hand; theme colours, never red /
green) and one meter (in hand solid, on its way hatched, the whole bar = what open projects need: stitching, paused,
planned, kitting / kitted; wished-for and finished ones don't count). Amounts as a shop sells them, under the exact one.
A row's **⋯** shows on hover / focus at the right edge, its place always kept; right-click / long-press opens it.
**No order dates**, no late-orders notice, no *Received all*.

**Floss, Beads, Fabrics** have **Gallery · Stash · Ordering** (stitching). Gallery tiles carry the dot. *Stash*: every
colour the Gallery lists, no default filter — the meter with its words, then − amount + (fabric: its pieces, a set-aside
one locked), ⋯ (add to / take off the shopping list, remove all). *Ordering*: **To order** (short, or listed by hand) and
**On its way** only, skeins / packs / pieces, no prices; the amount's stepper, **Ordered**, **Received**; totals and *Copy
list*. A code pressed here, and in a project's *All* and *To buy*, is copied with its brand (a fabric's: the article; 2026-12-26).

**A project's materials.** A **readiness strip** ("9 of 23 ready · 6 on its way · 8 short", the bar, chips **All** / **To
buy**), one table per kind (Colour · Needs · From · State) and the **fabric as a card**. **From** is a chip with a menu:
Kit · Stash · Replace with another colour… (the fabric's: Kit · Stash / To buy · got separately). **State** holds what to
do: Bought / Ordered, the order's stepper, Received; Cancel the order is in ⋯. In *To buy* every floss and bead row has the stepper
in the amount's column, before it is ordered or bought too (what is lacking to begin with; more can be got to be sure), what is needed under it. *To buy* filters the same tables (column 2
says what to buy, "Together ≈ N skeins", Copy / CSV). The project that got a short colour shows "also needed by «Fox»
(№3)". Planning folds the ready colours into "▸ N ready colours"; stitching shows only what's still open under a compact
strip. Once started, the materials sit under the progress, open while something is still to get (until closed by
hand; then as last left). Switching moves nothing else on the page.

**Finishing** (replaced by §15.107). ~~One row per colour used: Had · Used · Will be left → stash, the two linked.~~
**No fabric leftovers**: the chosen piece is used up (whoever wants the rest adds it by hand).

**Replacing a colour** ("Instead of DMC 310"): Floss / Beads and a search; the colour's figures (needs, in my stash,
short); **Closest to …, the stash first** (4); filters *All brands* and *Only my stash*; the whole list nearest first; a
line saying what the pick gives, Cancel and one **Use …** (double click picks). Across kinds: a bead is a cross in 2
strands. Undo in the toast.

**Notes.** A floss colour, a bead colour and a fabric may each have one note (≤ `NOTE`) — the thing as a whole, not a
stash entry: a Preciosa colour's sizes and a fabric's pieces share it, and it's there whether any of it is in the stash or
not. Its own kind of record (`note`, id `note:‹ref›`, `core/notes/notes.ts`), synced as the shopping list is; the stash's
sums never see it. Typed in the panel's *My stash* (one field), saved on Enter or leaving, with Undo; a grey line under
the name in the Stash rows and Ordering, only when there is one. Emptying the stash keeps it; clearing the text removes
it. In the stash's CSV file (the `note` column of each of the thing's rows; read back as the thing's note), not in `.xbird`.

Code: `core/stash/{coverage,views,shop}.ts`, `core/projects/{readiness,materials,leftovers,swap}.ts`;
`ui/stash/{useStockRows,useOrdering}.ts`, `ui/projects/{useMaterials,useColourTable,useFabricCard,useColourPick}.ts`,
`LeftoversDialog.tsx`; the kit's `StatusDot`, `StockMeter`, `RowMenu`, `Stepper`.

### 15.107 Finishing first, the kit's leftovers after (2026-12-16)
A kit brings more than the pattern needs, and how much is unknown: the finish dialog's *Had · Used · Left* read the
pattern's need as the kit's amount, and was wrong for every kit colour.
- **Finished** (the status menu, or a project dropped on Finished in the list) happens at once, with Undo: what was set
  aside leaves the stash (`takeFromStash`), the fabric piece in hand is used up. No dialog first.
- Then the congratulations (§15.91) — from the list too. When floss or beads came from the kit it has **Add kit
  leftovers…**: a dialog in its place, one row per kit colour (never fabric, never the stash's colours) and one amount,
  **Left**, from 0: floss in metres (no skeins), beads by count, Preciosa's in grams. **Add to stash** adds them to the
  colour's entry (a new one when there's none), with Undo; 0 everywhere adds nothing (the button is off).
Code: `core/projects/leftovers.ts` (`finishStash`, `kitLeftovers`, `addLeftovers`), `ui/projects/{useFinish.ts,
LeftoversDialog.tsx,Celebration.tsx}`.

### 15.108 Sync and what it says (2026-12-23; refactor plan phase 2)
- **Two devices back online** show each other's offline changes without a reload: after sending, the app looks again,
  and 5 s and 20 s after coming back online.
- ***Sync now*** is always in the sync panel (*Try again* when something is stuck); it spins while syncing.
- **Designs changed offline** go up after the next sync from any page, not only the editor. While one waits, the status
  doesn't say *Synced*, the panel counts it, and **Sign out** asks first.
- **One failing change doesn't block the rest.** One the server keeps failing on while others get through is set aside
  in Problems. A write that fails on this device, or a design's news that can't be taken in, is tried again, and what
  waits here still goes up. A change that found nothing to do on another device's newer copy is kept in Problems.
- **Seen once:** signed in, the guide, the feature tips, the queue's card and What's new are remembered in the account
  (§9.8, §9.9).
- **A new version** is announced only when the saved build isn't the one the page runs, once per version. **"Works
  offline"** is said once, when the app is saved and the account's first download (installed, signed in) is done.
Code: `editor/sync/{engine,account,patternCatchUp}.ts`, `editor/seenMarks.ts`, `ui/install/offline.ts`,
`ui/common/{useSync,useWaitingPatterns}.ts`.


## 16. Stash management — built: §15.70–15.72
Not built yet from the plan: fast entry (a typed list, "this pattern's key", CSV), *have equivalent* marks, locations (stored, not asked; notes: §15.106), other supplies (needles, hoops).

### 15.109 What's new on every page, the projects' guide, ids of the controls (2026-12-31)
- **What's new** (§9.9) also opens by itself on every page but the editor and the landing, for someone **signed in**; the
  editor shows it to everyone, as before. Once per version, wherever it is first (the same `seenVersion`, in the account
  too), and only while no dialog is open. Someone new gets none: they start counting from the current version.
- **Projects guide** (uk: "Як вести проєкти") — the editor's guide (§9.8), over the list of projects. By itself the first time
  the list opens (with projects or without; after What's new), once per person: `tipSeen.projects`, in the account
  `seen-tip-projects`. Again: **☰ ▸ Projects guide** on every page but the editor, for someone who has projects; it goes
  to the list first. Steps: welcome · 1 + Project · 2 statuses · 3 search, grouping, views · 4 in focus · 5 inside a
  project · 6 Floss, Beads, Fabrics · 7 Stats · All set. It points by `data-testid` (`guide/pageTours.ts`); what isn't
  there isn't highlighted. Laptop pages only: the phone's screens have none yet.
- **Ids** — every control of the projects' side (Projects, a project, Stats, Floss, Beads, Fabrics) has a `data-testid`,
  the items of ⋯ too; a dialog's buttons get theirs from the dialog's (`<dialog>-ok`, `-cancel`, `-close`).
  `testIds.test.ts` fails on a new control without one.
- **Presses counted** — on those pages each press adds to the feature counts (§15.54) by the control's id:
  `<page>.press:<id>` (`projects.press:project-add-button`), in the admin's Stats page beside the editor's commands. One
  listener in the pages' frames (`hooks/usePressCounts.ts`, `editor/pageUsage.ts`); sent as the editor's: 10 minutes after
  the first, or when the page is hidden. An id never says anything of the person's: a manufacturer's group is
  `fold-maker`, a piece's size `size`. An id is at most 40 characters.
