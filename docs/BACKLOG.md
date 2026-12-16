# пташечка — Backlog

> What is **not built yet**. What *is* built is in `SPEC.md`; where it lives in the code, in `ARCHITECTURE.md`.
> When an item is built: describe it in SPEC (its own §15.x), then move it out of here to `DONE.md`.
> Rearranged 2026-12-15 into before / after the next release (`dev` after v2.5.1 is not released yet). Section
> numbers (§15.x) are SPEC's.

**Effort** (one person with the assistant, tests included): **XS** a few hours · **S** about a day · **M** 2–4 days ·
**L** 1–2 weeks · **XL** several weeks. **Files**: anything that changes `.xbird` files or stored data follows
RELEASING.md's compatibility rules (optional fields only, or ask first).

**How this file is ordered.** Two lists:
1. **Before the next release** — what the mobile view needs first, and the mobile view itself.
2. **After the next release** — everything else, roughly from "do first" to "most out of scope".

Then the details of the older items. What's built is in `DONE.md`, oldest first.

Not code, but don't forget: **write to Yulia** — special stitches are released (v2.5.0).

Not code either: **write to Kreinik / Rainbow Gallery** — one company now (Kreinik's PDFs say "Kreinik Threads by
Rainbow Gallery"), so one email for both. Ask to use their colour lists and screen colours in the app (credited in
NOTICE.md). Kreinik's site terms forbid reusing its content commercially without written consent, and Rainbow Gallery
publishes no colour lists at all — so the reply decides B25's Kreinik colours and all of Rainbow Gallery.

---

## 1. Before the next release

### Release plan (decided 2026-12-16)
Release the **web**: fabrics, projects, stash, offline-first. The mobile view is **next week** (not enough budget to finish
it now; leave it off or as placeholders, no half-built UI shipped). In this order:

**Must (data safety, trust)**
2. DONE **B70** — Vercel functions region = Neon region (XS, free; sync makes more requests).
3. ~~**Seen tips saved in the account**, not only the browser (reappearing tips are jarring).~~ done (2026-12-16), `DONE.md`
1. DONE  **Test offline-first thoroughly** — 2 laptops + a tablet. Start with B69's "found while implementing" list (a false
   conflict when two devices order the same colour; a tombstone purged after 90 days never reaching a long-offline device).
4. DONE **Help page and guides** — last, once the screens are final (the tables, notes, finishing and deletes changed)._
5. DONE floating bug: sometimes when i open an existing project it says 'reading the pattern' and no info shows up related to the materials. why??? 
i could not figure out the STR 
6. **Check in Safari: Ordering's rows drawn over the toolbar** (found after v3.0.1) — on Floss / Beads / Fabrics,
   Ordering, pressing Ordered: while the rows slide, the list flickers above the list head and the tools (search,
   filters). Fixed in Chrome only: the rows are clipped to the list (`.scroll` in `threads/threads.module.css` with
   `view-transition-group: contain`, its name inline `LIST_SLIDES`, `::view-transition-group-children(materials-list)
   { overflow: clip }`) — Safari doesn't nest view-transition groups, so nothing clips them there. Options: slide only
   where `CSS.supports("view-transition-group: contain")` (else move at once, `useSlidingList` in `kit/motion.ts`), or
   lift the head and tools above the rows as Projects does with its bars. Related: CSS modules rename
   `view-transition-name`, so `globals.css`' `app-bar` / `status-rail` / `page-footer` rules match nothing in a build —
   check Projects in Safari and in a production build too. — XS–S

Done 2026-12-16 (`DONE.md`): order dates and the late-orders notice removed · the tables redesign (SPEC §15.106) ·
notes on colours and fabrics · deletes with Undo · finishing at once with kit leftovers (SPEC §15.107).

### Prod deploy order (migrations 011–012)
1. **Rehearse** on a Neon branch made from production: run the migrations there, open the app against it, check your
   patterns, floss, presets and tips are all there.
2. **Migrate production**, with production's env loaded: `node scripts/db/migrate.mjs --target <prod host>` → applies
   `011_records.sql` and `012_roles.sql` (one transaction each; a failure changes nothing).
3. **Deploy** the app right after (merge to the production branch). The old app works on the new schema meanwhile.
4. **Re-run 011** to catch what the old app saved between steps 2 and 3:
   `delete from schema_migrations where name = '011_records.sql';` then step 2's command again (the newer wins).
5. **Backfill headers**: signed in as admin, `POST /api/admin/backfill` until `left` is 0.
6. **Roles**: every account has *design*; you too — give yourself *stitch* on the admin page (admins no longer get it
   by default), then to whoever else should have it.
7. **Check**: sign in on two devices, edit something, see it arrive.
8. **Later**, once rollback to v2.5.1 is off the table: move `db/later/013_drop_old_tables.sql` into `db/migrations/`
   and run step 2's command (it refuses while an old row isn't copied — re-run 011 then).

Rollback: redeploy v2.5.1 — the schema change only adds, so it runs; what was saved in the new app meanwhile (floss,
presets…) stays in `user_items`, unseen by it until the next deploy.

**Cheap, if time allows**: B68's SPEC description · NOTICE.md credits. (Library audit done.)

**Next week**: the mobile view, tested perfectly (`mobile-parity-*`).
Done: finished plans moved to `docs/archive/`.

---

**Older list (kept for reference)**

6. **Help screenshots smaller** (S) — `public/help` is 8.5 MB of PNGs (39 per language). Since the help reads offline,
   every browser tab saves one language's pictures (~4 MB) and the installed app all of them. Convert to WebP (or
   compress the PNGs) in `scripts/help-shots.mjs`; `HelpPages` reads the size from the PNG header (`shotSize`) and
   `help.test.ts` checks `.png` — both follow the new format.
7. there is an issue with syncing. i have 2 devices. i do some chnages in each of them offline. then go online. each device clearely sees the changes to be synced (it mentions them in the list of devices)
8. but they are not laoded yet. and i do not have the sync button to force the sync. maybe it's just the progress bar issue. 

test logging out and in into a different account on the same device. will any data get corrupted?


The stash / projects / shopping work and the mobile view (`dev` after v2.5.1, not released yet). The plan:
**`docs/mobile-plan.md`**.

**Before the mobile view**
- ~~**Library audit** — check the libraries the app uses: no Russian ones !!!~~ Done 2026-12-16: none found, see `docs/library-audit.md`.
- DONE **B70 Server next to the database — important, don't forget.** Check that Vercel's functions run in the same region
  as the Neon database (Vercel project settings → Functions → region; Neon project → region). Today it isn't set in
  the code (no `regions` / `preferredRegion`). Every account request pays the distance twice — and B68's sync makes
  more of them. Free to check; if they differ, move the functions' region (audit §19; mobile-plan 1.0). — XS
- **NOTICE.md**
  - Credit **Dimensions, Avrora and CXC**: the lists were given by a contributor (ask her name or handle), with her
    consent to use them.
  - Write down where the base **`dmc.json`** comes from: not recorded. Its colours are the widely shared stranded list
    (the same set as the MIT-licensed `sharlagelfand/dmc` and CrossStitchCreator). For a clean record, re-measure it
    later from DMC's skein photos like the other lines.
- **B68, the description** — describe it in SPEC (its own §15.x): the local database and sync, the sync status,
  offline when installed, the app as one document. — S
- DONE **B67 Test projects and the stash by real use.** It probably won't be very friendly at first; actual use will show
  what to change. — ongoing
- **B7** The installed app opens `.xbird` / `.oxs` files from the computer — optional, the desktop side of the inbox
  (mobile-plan 2.8) — S

**The mobile view — B69** (projects, progress, the stash, shopping; same data model, sync engine and server)
- The mobile UI for phones and tablets in the browser and in the app Chrome installs on Android (no APK of our own for
  now), no editor and no Patterns page on mobile, files shared to the app (a pattern → a new project or attach; a
  progress file → into a project). Decided 2026-12-14: React Native, an APK of our own and billing (B62) are not
  needed for it.
- **Rework the generated mobile UI** — as built it isn't usable:
  - features: barebone — hardly anything can be done in the app;
  - visuals: ugly; menus: ugly;
  - the layout is malformed.
  - Audit and plan (2026-12-15): `docs/mobile-parity-audit.md`, `docs/mobile-parity-plan.md`; Stage 0 first: `docs/archive/stage0-thin-views-plan.md` — 100 % parity with the
    web's stitching side through shared dumb views; bottom tab bar; gestures.
- The person's real-phone checks (mobile-plan 1.12, 3.8).

---

## 2. After the next release

**easier**
- **B1** Bug: Pattern Keeper doesn't read our blends — S
- **B2** Finished size for several counts in the print PDF — S
- **B30** Zooming without redrawing the whole chart each step — S–M
- **B9** More sections on the account page — S–M

**Bigger features**
- **B8** More chart checks — S–M
- **B6** Charm-shaped icons for Mill Hill Treasures — S
- **B59** **More icons**, matching Pattern Maker; `.oxs` export that keeps them so other apps show them. — M
- **B60** **Floss and bead matching rework**: use existing conversion tables between brands; for beads, draw the bead
  with its finish (matte, metallic, …) instead of a flat colour. — M–L
- **B25** More thread brands — now asked for: **all Kreinik lines and every DMC type** (details below). — L in total
- **B27** Stash: what's left from the plan (fast entry, "have equivalent", locations) — M
- **B17** Backstitch outline between colours — M
- **B18** Text / alphabet tool — M
- **B29** Each stitch kind as one "card" (code only) — M
- **B31** Opening a big pattern without a pause (code only) — M
- **B26** Specialty stitches beyond fixed blocks — L
- **B71** **Fancy fabrics**: patterned fabrics, vintage fabrics and opalescent fabrics; also
  **Thieffry** and **Permin** fabrics — L
- **B19** Read-only share links — M, but needs a privacy decision first

**Big reworks**
- **B62 Billing** (the rest of B62; built: SPEC §15.95) — payments for Pro: the provider (UAH and foreign cards,
  recurring), the FOP setup, the pages to pay and cancel; payments only set the `account_plans` row (§15.68). A short
  pricing section on the landing page once Pro can be bought. Pro's longer version history (~3 months) still to do. — L
- **B68 019** (the plan is `docs/b68-architecture-audit.md` §8) — after a release with no old clients left: drop
  `threads`, `user_specials`, `user_presets`, `reader_checks`, `user_tips` and their wrapper routes. Breaks old tabs
  only — **ask first**; a MAJOR note.
- **B66 Bird pictures.** A finished-project animation (a custom gif), a bird for empty pages, a bird for error
  pages. Needs the drawings first. — M

**Mobile, later** — mobile-plan Stage 4 (each needs a go): an APK of our own, Play Billing, `core/` outside the web
app.

---

## Details

### B2. Finished size for several counts in the print PDF (§15.21) — S
The cover shows the size on the pattern's own count only (`chartPdf.ts`, the cover block).
- A small table: 11, 14, 16, 18, 20, 22 ct, and 28 and 32 over 2 — in cm and inches.
- Optionally the fabric to buy, with a margin (the calculator's margin, §15.67).
- Both languages. The real fabric's name (§15.69) can go beside it.

### B29. Each stitch kind as one "card" — M · code only (archive/ARCHITECTURE-REVIEW, second review §2)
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

### B25. More thread brands — data (§15.8) — L in total, S–M per brand
Built in: DMC, Anchor (445), Madeira (369), Dimensions, Avrora (123, no colour names), CXC, from openly licensed data
(§15.28). Asked for by users (2026-11-16): **Palmira, Kreinik, Rainbow Gallery, Weeks Dye Works**; also Cosmo and
vintage lines on old paper charts (J&P Coats). Asked for 2026-12: **all Kreinik lines** and **every DMC type**
(not only stranded cotton).
- Per brand: codes, names, a screen colour, an equivalent table where published — **only from openly licensed
  data** (the stitchmate.app library may not be reused). Until then people add them as their own threads.
- **Built (2026-12-09, SPEC §15.102):** DMC Étoile, Light Effects, Satin as lines under DMC — colours of their
  stranded twins. **Next, in order:**
  1. **Light Effects' 7 without a twin** (E130, E135, E940, E980, E990, E1010, E1020) and **Coloris** (24, 4500–4523)
     and **Color Variations** (60 on DMC's page, 36 stated, 4000–4265): colours measured off DMC's skein photos (the
     page's product ids are there; the photos load by script — open the shade picker in a browser), as Preciosa's.
     Coloris and Color Variations are variegated: need the variegated look. — M
  2. **Pearl cotton** #3 / #5 / #8 / #12 (art. 115 / 116): the stranded numbers and colours, a line per thickness;
     ids must differ from stranded (`dmc:p5-310`?). — S
  3. **Tapestry wool** (art. 486, 7xxx) and the rest (Diamant, Retors, Floche): codes from DMC's pages, colours
     measured. — M
  4. **Kreinik** by line and thickness: codes and names from its Stash Inventory Form
     (https://kreinik.com/PDF/KREINIK_HOME_INVENTORY_2024.pdf — Blending Filament, Cord, #4 / #8 / #12 / #16 / #24 /
     #32 Braid, 1/16" and 1/8" Ribbon, Japan, Silk Mori / Bella / Serica; suffixes HL, L, V, F, C). Colours: waits
     for the reply to the email above. — M
  5. **Rainbow Gallery**: no public lists — only with their permission.
- Openly licensed data found (2026-12-09): nothing beyond DMC stranded, Anchor, Madeira (KXStitch, Embroiderly,
  Ink/Stitch, makebead's craft-color-codes — whose DMC values it says aren't its to license).
- Loading is no concern (~5–20 KB compressed per brand, loaded when first used).
- Hand-dyed lines (Rainbow Gallery, Weeks Dye Works) are variegated — one colour only approximates them; they need
  a variegated look.
- **Kreinik**: codes and names from Kreinik's inventory form
  (https://kreinik.com/PDF/KREINIK_HOME_INVENTORY_2024.pdf — a list, not a colour chart; screen colours still
  needed); DMC → Kreinik metallics: https://www.kreinik.com/PDF/DMC_FLOSS_TO_KREINIK_METALLICS.pdf. The first plan
  was Blending Filament, Very Fine #4 Braid and Fine #8 Braid only — now all lines. Metallic: a flat colour
  approximates (perhaps a sheen in the key).
- Ids `brand:code`, resolved like `dmc:`; old files unaffected; blends may mix brands. OXS: brand prefixes as §15.42.

### B17. Backstitch outline between colours — M
Draw backstitch along the borders of a colour area (or between all colours in a selection) automatically, in a
chosen thread. Idea offered 2026-11-14, not discussed further.

### B18. Text / alphabet tool — M
Type text and put it on the chart in a stitch alphabet (a few built-in sizes). Needs alphabets we may use (drawn
ourselves or openly licensed). Idea offered 2026-11-14.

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

### B19. Read-only share links — M
From §15.25 ("later"). A link that shows a pattern read-only, without an account. **Decide first**: the privacy
policy and the support page say today that the app can't publish or share patterns, and designers' copyright
matters — would need the policy rewritten, links that can be revoked, and probably only for one's own designs.

### B26. Specialty stitches beyond fixed blocks — L
**Built (2026-11-29 – 30, released in v2.5.0):** special stitches that are a fixed block of straight stitches —
Smyrna crosses, upright cross, Rhodes, Rhodes hearts, Algerian eye, and your own drawn in the app (SPEC §15.58,
§15.62, §15.65, How to stitch §15.66). **Still open:** lazy daisies (a loop) !!!
