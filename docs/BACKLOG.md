# пташечка — Backlog

> What is **not built yet**. What *is* built is in `SPEC.md`; where it lives in the code, in `ARCHITECTURE.md`.
> When an item is built: describe it in SPEC (its own §15.x), then move it out of here to `DONE.md`.
> Rearranged 2026-12-07 (`dev` after v2.5.1: the stash, projects and shopping work is not released yet). Section
> numbers (§15.x) are SPEC's.

**Effort** (one person with the assistant, tests included): **XS** a few hours · **S** about a day · **M** 2–4 days ·
**L** 1–2 weeks · **XL** several weeks. **Files**: anything that changes `.xbird` files or stored data follows
RELEASING.md's compatibility rules (optional fields only, or ask first).

**How this file is ordered.** Open work goes from "do first" to "most out of scope":
1. Before the next release — bugs found on the dev preview
2. Quick wins
3. Bigger features
4. Big reworks
5. The mobile app (last), with what it needs first

Then the details of the older items (B1–B31). What's built is in `DONE.md`, oldest first.

Not code, but don't forget: **write to Yulia** — special stitches are released (v2.5.0).

---

## 1. Before the next release — bugs on the dev preview

These are in the stash / projects / shopping work that isn't released yet. Easiest first within each group.

**Projects**
- **B42** A kitted project on a wooden or plastic base: there is no way to change the base. — S
- when i specify the needed materials manually there i won't be writing 1.5m. i will be like '1 skein'. so when i finish - i wont't automatically want to substract the 1 skein and then return the remaining 6.5m as 'leftovers''. so there shall be a mechanism to mark 'acually used' or smth.


**Floss, Beads, Fabrics pages and forms**
- **B48** Brand field: one dropdown that picks an existing brand or creates a new one. Today it works but looks
  different from other dropdowns. Make it a shared component and use it in every form (see B64). — S
- in stitcher mode the quick filter 'my own' is not usefull i suppose. i fid not use it once. DEBATABLE 

**Editor**
- **B51** Changing the fabric colour takes up to 20 seconds to show. Find out why. — S
- allow selecting real world facrics in the editor when we added the mapping for dmc to every fabric. 

---

## 2. Quick wins

New:
- **B53** Always show "about N days to finish": divide what's left by the user's average pace, or by 400 crosses a
  day when there's no history yet. — XS–S
- **B54** Paste a picture (Ctrl / Cmd + V) wherever the app asks for an image. — S
- **B55** Sort projects "by readiness": the ones missing the least first. — S
- **B56** Prices: set a price per floss type and per bead pack, see the total for a project and for the shopping
  list. — S–M

Older (details below):
- **B1** Bug: Pattern Keeper doesn't read our blends — S
- **B2** Finished size for several counts in the print PDF — S
- **B7** The installed app opens `.xbird` / `.oxs` files from the computer — S
- **B6** Charm-shaped icons for Mill Hill Treasures — S
- **B8** More chart checks — S–M
- **B30** Zooming without redrawing the whole chart each step — S–M
- **B9** More sections on the account page — S–M

---

## 3. Bigger features

New:
- **B57** A **checklist** under a project (and pattern) for anything. Mill Hill kits have one-off items; adding each as
  its own bead isn't useful — they belong to that pattern alone. The shopping list gets the same: custom items. — M
- **B58** **Fabrics, next step** (the feature isn't ripe yet):
  - fabrics need their colours; find the DMC match for each catalogue fabric by hand;
  - a project can say what it's really stitched on: "the pattern calls for 14 ct plastic, I used 16 ct wood";
  - a custom wooden base that I ordered (shows in shopping like other orders). — M
- **B59** **More icons**, matching Pattern Maker; `.oxs` export that keeps them so other apps show them. — M
- **B60** **Floss and bead matching rework**: use existing conversion tables between brands; for beads, draw the bead
  with its finish (matte, metallic, …) instead of a flat colour. — M–L
- **B25** More thread brands — now asked for: **all Kreinik lines and every DMC type** (details below). — L in total

Older (details below):
- **B10** SVG chart export — M
- **B13** Brand tools: convert the key, discontinued DMC, … — M
- **B27** Stash: what's left from the plan (fast entry, "have equivalent", notes) — M
- **B12** Autofill on colour-block charts — M
- **B14** Proofread tracking — M
- **B16** Keyboard data entry — M
- **B17** Backstitch outline between colours — M
- **B18** Text / alphabet tool — M
- **B20** Symbols from uploaded pictures — M
- **B15** Second-screen window — M
- **B29** Each stitch kind as one "card" (code only) — M
- **B31** Opening a big pattern without a pause (code only) — M
- **B22** PCStitch `.pat` import — M–L
- **B23** Other apps' PDFs: part stitches, knots, beads; more apps — M–L
- **B26** Specialty stitches beyond fixed blocks — L
- **B19** Read-only share links — M, but needs a privacy decision first
- **B28** `.saga` import — unknown; out if the files are protected

---

## 4. Big reworks

- **B62 Billing** (the rest of B62; built: SPEC §15.95) — payments for Pro: the provider (UAH and foreign cards,
  recurring), the FOP setup, the pages to pay and cancel; payments only set the `account_plans` row (§15.68). A short
  pricing section on the landing page once Pro can be bought. Pro's longer version history (~3 months) still to do. — L
- **B63 Audit of browser storage.** For signed-in users: what do we keep in the browser and why? Needed before B68. —
  S–M


GOAL 
- **B64 UI review: shared components.** One component for each kind of thing — dropdowns, dropdowns that can create
  (B48), tables, switches, button groups, menus, placeholders, loaders, previews. Things that are the same must look
  the same. — L
- **B65 Skeletons and animations everywhere.** Wherever something appears or hides — a skeleton while it loads, an
  animation when it comes and goes. One set of animations, smooth and the same everywhere. — M–L


- **B66 Bird pictures.** A finished-project animation (a custom gif), a bird for empty pages, a bird for error
  pages. Needs the drawings first. — M
- **B67 Test projects and the stash by real use.** It probably won't be very friendly at first; actual use will show
  what to change. — ongoing
- **B21 Opening without the internet** — built on the `offline-app` branch, not merged (details below). Merge it
  before or as part of B68. — M–L
- **B68 Local-first app: fast, optimistic, works offline.**
  - The app always reads and writes a local database in the browser (IndexedDB, or SQLite in the browser); a sync
    engine sends changes to the server in the background. Every action shows at once.
  - Should be doable: the server has one table for items plus users' JSON.
  - Hard part: **merging** — whole stashes and whole projects changed on two devices, or offline and then online.
  - Covers: "the whole app works offline", the installed local app, and bugs like B52. — XL

---

## 5. The mobile app (last)

- **B69 A mobile app for the stitching side** — projects, progress, the stash, shopping. Same data model, same sync
  engine, same server. — XL

**What it needs first**
1. **B68** — the local-first data and sync engine. This is what makes the app "easy": same model, same engine, same
   server.
2. **B63** and **B21** — storage audited, offline working on the web.
3. The model in `core/` (stash, projects, calculator, progress) usable outside the web app, with no browser-only parts.
4. **B67** — projects and the stash settled by real use, so the app isn't built on something about to change.
5. **B64 / B65** — the design settled (components, animations), so the app follows one look.
6. **B62** — plans decided: what's free and what's Pro on mobile, and how app stores take payments.
7. Sign-in that works in an app (Google, email code).

features: 
app appears when a usrs tries to share a oxs and or xsd and or pdf : there are difernt screens like 'create new project, attach to existing project'
sharing a progress file also shows 'attach to existing project'

---

## Details of the older items

### B1. Bug: Pattern Keeper doesn't read our blends — S
**Found 2026-11-19** (checked in the app): in the PDF for Pattern Keeper (§15.10) the blend rows aren't recognised —
Pattern Keeper doesn't see the blends' threads. They can still be added by hand in Pattern Keeper, so the chart is
usable, but not "nothing has to be typed in".

**Today** (`src/core/formats/pdf/patternKeeper.ts`, the thread list): a blend is a row of the one Number · Name ·
Strands · Stitches table, its number cell "DMC 310 + DMC 321", name "Black + Christmas Red", strands "1+1".

**A layout Pattern Keeper reads correctly** (another designer's PDF, 2026-11-19): blends in a **separate table** after
the threads, with a heading line "Blend Stitches. Use one strand of each of DMC1 and DMC2 for these stitches." and
the columns **Symbol · DMC1 · Name1 · DMC2 · Name2** — one thread per column, numbers without the brand word,
right-aligned.

**Fix**
1. Take blends out of the thread table; after it, a blend table laid out as above (ruled like the thread table, the
   symbol on the blend's colour block in the first column; a Stitches column at the end if Pattern Keeper accepts it
   — try with and without).
2. Brand: the sample has DMC only, the brand in the header ("DMC1"). For a blend of other brands try "Anchor1" /
   the brand word in the cell; if Pattern Keeper can't read it, leave such blends out of the PK chart and list them in
   *About this chart* (as other untrackable stitches are).
3. Check in Pattern Keeper on a test pattern with 2–3 blends (thread + thread, two of the same brand); then update
   §15.10 ("Verified in Pattern Keeper") and the `patternKeeper.test.ts` expectations.

### B2. Finished size for several counts in the print PDF (§15.21) — S
The cover shows the size on the pattern's own count only (`chartPdf.ts`, the cover block).
- A small table: 11, 14, 16, 18, 20, 22 ct, and 28 and 32 over 2 — in cm and inches.
- Optionally the fabric to buy, with a margin (the calculator's margin, §15.67).
- Both languages. The real fabric's name (§15.69) can go beside it.

### B6. Charm-shaped icons for Mill Hill Treasures (§15.24) — S
Treasures are drawn as a large round bead (radius 0.48). Charm shapes — heart, star, flower, leaf, … — per series
or per item, in the key, the chart and the PDFs. Needs a shape per Treasure (from the catalogue's names); vector
paths like the drawn symbols (§2.5).

### B7. Open .xbird / .oxs files from the computer in the installed app — S
Not built on any branch (checked 2026-11-24).
Undecided extra from §15.50: the manifest's `file_handlers` + `launchQueue` (Chrome / Edge), so double-clicking a
`.xbird` opens it in пташечка. The file then goes through the usual Open work file path (asks before replacing,
§15.25 / §15.43). Not in Safari. Small on its own; most useful together with B21.

### B8. More chart checks (§15.4) — S–M
Chart checks today: empty cells, lone stitches, near symmetry. Not checked:
- **Backstitch**: lines that end in the middle of nowhere close to another line (a gap of one cell), the same line
  twice, a line on top of another of a different colour.
- **Knots**: a knot exactly on top of another.
- **Beads**: a bead between cells next to a bead in a cell; beads on empty fabric inside a stitched area.
- **Key entries** used once or not at all (the key's counts show them already — maybe a finding is still handy).
Each is opt-in like the others; same results list, stepping and Ignore. Nothing stored.

### B9. More sections on the account page (§15.38) — S–M each
There is one section, **Account**. Possible ones:
- **Preferences** kept in the account (every device): language, theme, toolbar options, default fabric count and
  brands for a new pattern.
- **Profile picture** (S).
- Password — **not needed** while sign-in is Google or an email code; drop unless a password sign-in is added.

### B10. SVG chart export (§15.27, ranked 2nd) — M
A vector chart, sharp at any size: the same drawing as the PNG chart images (colour / colour + symbols / symbols),
the symbols as paths (they exist for the PDF). Pattern ▾ › Export › Chart images. One file per view.

### B12. Autofill on colour-block charts — M
Autofill (§15.11) matches printed symbols. Charts without symbols (colour blocks) could use each cell's mean
colour: matched against the colour of the examples given for each key entry, with the same "sure / unsure" rule.

### B13. Brand tools (rest of §15.8) — M
Built: brands per pattern, DMC / Anchor / Madeira / Dimensions / Avrora / CXC catalogues, Anchor's "≈ DMC …", own
threads in any brand, OXS brand prefixes (§15.28, §15.42); the Floss / Beads colour panel shows each colour in the
other brands (conversion chart, else nearest by CIEDE2000), lighter / darker and similar colours. Still open:
- **Convert key to brand…** — replaces every thread with its equivalent, keeps symbols and chart; a version is
  taken first (§15.7).
- **Show equivalents as**: none | DMC | Anchor | … — a second line in the key ("≈ DMC 310"): the official table
  first, else the nearest colour (ΔE76), labelled "≈ by colour".
- **Discontinued / renumbered DMC** codes with their replacements; flagged in the picker ("discontinued — use 3xxx").
  The same for beads helps B50.
- **Shopping list grouped by brand**, with skein length per brand.
- Picker search across all brands ("403" → hits in every brand, with a brand tag).

### B14. Proofread tracking — M
"Mark region as proofed" while checking a copy against the paper chart: select a region → proofed (a soft tint or
hatching, toggled like the ambiguous marks of §15.5); a count "1 240 of 9 800 cells proofed". Stored as an optional
field (like `amb`), so old files open as before. Discussed: not yet.

### B15. Second-screen window — M
The chart (or a photo) in a separate browser window on a second screen, following the main one. Live editing across
windows exists (§15.34) and could carry it; or a lighter view-only window via `BroadcastChannel`. Discussed: not yet.

### B16. Keyboard data entry — M
For copying charts fast: a cursor on the grid, type a key entry's symbol or shortcut to put a stitch and move on;
run-length entry ("12 × A"). Discussed: not yet.

### B17. Backstitch outline between colours — M
Draw backstitch along the borders of a colour area (or between all colours in a selection) automatically, in a
chosen thread. Idea offered 2026-11-14, not discussed further.

### B18. Text / alphabet tool — M
Type text and put it on the chart in a stitch alphabet (a few built-in sizes). Needs alphabets we may use (drawn
ourselves or openly licensed). Idea offered 2026-11-14.

### B19. Read-only share links — M
From §15.25 ("later"). A link that shows a pattern read-only, without an account. **Decide first**: the privacy
policy and the support page say today that the app can't publish or share patterns, and designers' copyright
matters — would need the policy rewritten, links that can be revoked, and probably only for one's own designs.

### B20. Symbols from uploaded pictures — M
Drawn symbols exist (§2.5). Uploaded ones: small pictures used as symbols on the chart, in the key and in the PDFs.
OXS has no way to carry them (falls back to a font symbol). Optional field in `.xbird`.

### B21. Opening without the internet — installed app, phase 2 (§15.50) — M–L · **built, not merged**
Built on the **`offline-app`** branch (one commit, `51735bd`, SPEC §15.53 there): a service worker that saves every
page and file of the build ahead, a "new version — Reload" prompt, a start that doesn't wait for the sign-in check,
calm offline account pages. **Left**: merge into `dev` (it branched off before v2.2, so expect conflicts — and
§15.53 is now the landing page, so the section needs a new number), check offline in the installed app, release.
Then move this item to Done. See B68: the local-first rework builds on it.

### B22. PCStitch `.pat` import (§15.27, ranked 3rd) — M–L
Older and needs more reverse engineering than `.xsd` (KXStitch reads it too). Same rules as the `.xsd` import
(§15.56): import only, real samples, simplified and reported.

### B23. Other apps' PDF charts, further (§15.46–15.48) — M–L
Read today: Pattern Maker, FlossCross, this app's own older PDFs — whole crosses, beads and backstitch.
- **Part stitches**: half, quarter, three-quarter, petite — symbols much smaller than the rest are counted and left
  out now.
- **Knots and beads** drawn as other apps draw them.
- **More apps**: WinStitch, MacStitch, PK-ready files — each needs real sample PDFs (kept private).

### B25. More thread brands — data (§15.8) — L in total, S–M per brand
Built in: DMC, Anchor (445), Madeira (369), Dimensions, Avrora (123, no colour names), CXC, from openly licensed data
(§15.28). Asked for by users (2026-11-16): **Palmira, Kreinik, Rainbow Gallery, Weeks Dye Works**; also Cosmo and
vintage lines on old paper charts (J&P Coats). Asked for 2026-12: **all Kreinik lines** and **every DMC type**
(not only stranded cotton).
- Per brand: codes, names, a screen colour, an equivalent table where published — **only from openly licensed
  data** (the stitchmate.app library may not be reused). Until then people add them as their own threads.
- Loading is no concern (~5–20 KB compressed per brand, loaded when first used).
- Hand-dyed lines (Rainbow Gallery, Weeks Dye Works) are variegated — one colour only approximates them; they need
  a variegated look.
- **Kreinik**: codes and names from Kreinik's inventory form
  (https://kreinik.com/PDF/KREINIK_HOME_INVENTORY_2024.pdf — a list, not a colour chart; screen colours still
  needed); DMC → Kreinik metallics: https://www.kreinik.com/PDF/DMC_FLOSS_TO_KREINIK_METALLICS.pdf. The first plan
  was Blending Filament, Very Fine #4 Braid and Fine #8 Braid only — now all lines. Metallic: a flat colour
  approximates (perhaps a sheen in the key).
- Ids `brand:code`, resolved like `dmc:`; old files unaffected; blends may mix brands. OXS: brand prefixes as §15.42.

### B26. Specialty stitches beyond fixed blocks — L
**Built (2026-11-29 – 30, released in v2.5.0):** special stitches that are a fixed block of straight stitches —
Smyrna crosses, upright cross, Rhodes, Rhodes hearts, Algerian eye, and your own drawn in the app (SPEC §15.58,
§15.62, §15.65, How to stitch §15.66). **Still open:** stitches that aren't a fixed block of straight lines — a long
stitch of any length, lazy daisies (a loop), bullion knots, couching… Each is a new kind of mark: the layer
(optional field in `.xbird`), drawing, the tool, OXS (where it has them), the PDFs, the calculator. Also an idea from
§15.61: breaking a placed special stitch into plain backstitch. Discussed: not yet.

### B27. Stash: what's left from the plan — M
The stash, projects and what to buy are built (§15.70–15.72, the old plan is SPEC §16). Not built yet:
- **Fast entry**: a typed list (`310 2, 3865, 498 1.5, anchor 403 1`); "add all of this pattern's key to my stash";
  CSV import and export.
- **Have equivalent** marks (Anchor 403 for DMC 310, via B13's tables) — and whether it counts as "don't buy" by
  default or only when accepted for that project.
- **Notes and locations** (box, bobbin card #) in the stash's form — stored already, not asked.
- Other supplies later: needles, specialty threads, hoops and frames.

### B28. `.saga` import (Cross Stitch Saga) — effort unknown
Undocumented; no public spec or open-source reader; converters exist only as closed services. Saga imports XSD, XSP,
PAT and OXS, so its format holds the same things (full / half / quarter / petite / oblong, backstitch, long stitch,
knots, beads). Needs real sample files. **Check first**: designers sell patterns as `.saga` — if the files are
encrypted or otherwise protected, we don't break that (a legal line, whatever the purpose); plain files only.
M if plain and structured; out if protected.

### B29. Each stitch kind as one "card" — M · code only (ARCHITECTURE-REVIEW, second review §2)
No visible change; makes the next kind of stitch (B26) mostly new code instead of edits all over. Adding special
stitches needed new files *and* edits in about 15 others, because many places ask "is it a backstitch? a knot? a
bead?" (116 such places, 2026-11-30).
- **Drawing**: each kind brings its own drawing in one place — its key icon (`render/keyIcon.ts`), its square in the
  PDF key and its marks on the PDF chart (`core/formats/pdf/chartPdf.ts`), its How to stitch pictures
  (`core/formats/pdf/howTo.ts`); those ask the kind to draw itself instead of knowing every kind.
- **The key form** (`ui/dialogs/key-entry/KeyEntryForm.tsx`, 15 such places; its actions
  `editor/actions/keyEntries.ts`, 14): each part — colour, strands, stitch type, placement, wraps, symbol / line
  style, special stitch — a small component; a kind's `fields` (`core/entryKinds/registry.ts`) pick which show.
- Done towards it already: the `floss` trait (how a kind's floss is counted) — labels and the shopping list ask it.
- Check: the contract suites (`render/entryKindContract.test.ts`) and the e2e key-form tests, unchanged.

### B30. Zooming without redrawing the whole chart each step — S–M
Each wheel step redraws the whole chart: 64–67 ms with the CPU slowed 4× (about 16 ms on a normal computer) —
smooth on most machines, jerky on weak ones (`pnpm test:perf`, 2026-11-30). While zooming, stretch the image already
drawn; redraw it sharp once the wheel stops (~150 ms). Check with `pnpm test:perf` (the zoom figure) and that the
chart is sharp after zooming.

### B31. Opening a big pattern without a pause — M
Measured 2026-11-30 (`pnpm test:perf`, 1000 × 1000, CPU 4× slower): right after a pattern opens there are one or two
long tasks — 230 ms together (roughly 60 ms on a normal computer), once per opening; after a 2-second pause, none, so
it isn't hovering. A CPU profile shows what it is:
- **the first full drawing** of the new chart into the cached image (`render/ChartRenderer.ts` → `ContentTracker`
  sees a new pattern → "all"), about 150 ms;
- **the counts** for the totals and the shopping list (`ui/side/useUsage.ts`: `computeUsage` + the calculator, in a
  React `useMemo` once editing settles), about 117 ms. (Since §15.67 the shopping list is in the worker; check what
  is still on the main thread.)
Fix: the counts in the worker that already serializes for autosave (`workers/jobs.worker.ts`), the panel showing the
last figures until they come; the first drawing in tiles over a few frames, the visible part first. Small gain (once
per opening), some risk.

---

## Parked and rejected
Kept in SPEC §15.12 (decisions): AI / ML features (rejected), scan calibration in reference windows (rejected —
the underlay does it), `.xsd` **export** (parked: proprietary, undocumented). Print PDF options were rejected there
too, but are built since 2026-11-24 (§15.10c).
