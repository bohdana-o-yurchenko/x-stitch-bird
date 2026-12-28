# пташечка — Done

> Backlog items that are built, oldest first (dates are approximate). Open work is in `BACKLOG.md`; how each
> works is in `SPEC.md`.

**2026-11-20 – 21** (v2.3.0 – v2.3.1)
- An app-specific email for the app's emails; the email replaced in all docs, my name removed.
- The picker highlights beads and other top-layer marks, not only picks them.
- The key's edit and delete buttons show only on hover; a duplicate button for key entries.
- Petite stitches: click and drag works, 1 cell = 2 petites (not for ¼ and ¾).
- "Does your app read it?" opens in the same tab.
- Beads with a floss blend between crosses: read and exported correctly (both of them, not only one).

**2026-11-23**
- Near symmetry no longer ignores backstitch.
- The eraser highlights beads correctly and no longer erases a bead together with the cross in the next cell.
- A duplicate button for own floss.
- The icons popup: its scrollbar no longer covers the right column (now very thin).
- Backstitch icons: the type alone may repeat; the type + colour may not.
- Brush size shortcuts (D + 1…5); shortcuts work on the Ukrainian keyboard layout and on Windows, with the right
  hints.
- A bead or backstitch is no longer placed on the edge when clicking outside the canvas.
- Colour picker works without hitting the mark exactly; group-level visibility (e.g. crosses only); a "super lone
  crosses" mode for lone stitches.
- A proper landing page with a central "Go to the editor" button.
- Usage statistics: who presses what and which shortcuts (our own counts, SPEC §15.54; admin Stats page §15.55).
- `.xsd` import (SPEC §15.56; export stays out of scope).
- The "New from…" dialogs behave the same way.
- "Replace in selection" uses lists that look like the key.

**2026-11-24** (v2.4.0)
- Floss and Beads show the whole catalogue; own floss marked, a quick filter "Only mine".
- Similar colours of the same brand and equivalents in other brands.
- Switching a solid colour to a blend keeps the colour selected.
- PDF export: author and design name on every page, instructions exported; a print dialog with options and a live
  preview (§15.10c).
- User guides: help pages and tips (§15.59, §15.60).
- Preview deploys on Vercel fixed; migrations roll out automatically.

**2026-11-29 – 30** (v2.5.0)
- Special stitches as their own kind, next to cross / backstitch / bead (§15.58); rotated but not resized; the same
  settings as backstitch in the key form.
- Which kinds can be swapped on the chart (cross ↔ bead, cross ↔ bead + floss…) — §15.61.
- The "New" dialog redone: "This pattern uses" (§15.63), presets — Simple, Everything, your own (§15.64), a key form
  with only the kinds the pattern uses and special stitches picked from tiles (§15.65).
- PDF "How to stitch" in steps (§15.66).
- Help texts and screenshots up to date; migrations 009 + 010 applied to production.
- Totals as a proper calculator: floss and fabric usage, the 10 % margin, metres, bead packs, plastic and wooden
  bases (§15.67) — this also closed the old **B3** (bead packs in the shopping list) and **B24** (floss usage
  rework, plastic and wooden bases).

**2026-12-01 – 03** (v2.5.1; the rest released in v3.0.0)
- Login on the preview environment fixed.
- Fabrics: each catalogue fabric has its DMC colour (§15.69) — this also closed the old **B4** (a pattern's fabric
  name and type).
- My stash and Projects: kits, what's in the stash, what to buy (§15.70–15.89) — the main part of the old **B27**.
- Focusing the search bar on Floss, Beads or Fabrics selects its text, so typing replaces it.

**2026-12-08** (released in v3.0.0)
- **B32** A cut of fabric is «відріз» in Ukrainian everywhere, not «шматок».
- **B33** Projects: «Статус», grouping «за статусом».
- **B34** Beads page: the search hint is "Code or name" (no DMC).
- **B35** The «усе є» chip on a project is green — a success.
- **B36** The "all set" banners (shopping, a kitted project) are plain notices: body font, small, compact.
- **B37** A dialog's button shows a spinner and the buttons wait while its action runs (creating a project and every
  other dialog).
- **B38** Gallery cards: the chips stay on one row (what doesn't fit ends in "…"), every card alike.
- **B44** Shopping: the side bar lists only projects with something to buy or on its way.
- **B47** After saving one's own floss or bead: it's picked, its brand shown, filters that hid it cleared.
- `.xsd` / `.oxs` import: a floss whose number names its brand ("Kreinik Blending Filament 032") keeps its brand and
  name even when unknown colours go to the numbered organizer; only bare numbers are numbered there. Long codes and
  names in materials tables end in "…" (whole on hover) instead of stretching the table.
- **B49** A colour the catalogue doesn't have (a numbered organizer's, one's own — floss and beads): its "…" menu was
  empty (a broken line); now "Stitch with another…" is always there.
- **B50** "Stitch with another…" is a small Floss / Beads page: Floss | Beads, brands (and series), "In my stash", a
  search; the best matches on top, then every colour of the catalogue and one's own, nearest first — anything can be
  picked. A bead can be stitched with floss (one cross in 2 strands a bead) and floss with a bead (one bead a cross).
  Own colours are named in the "→" chip.
- **B39** Pictures that aren't square (a kit's photo, a pattern file's chart) are shown whole and centred everywhere —
  gallery and list, the cards in focus, a project's page, the new project's photo, the stash's thumbnails.
- **B40** Back from a project (the browser's Back or "← Projects"), the list is where it was scrolled
  (`ui/projects/keptScroll.ts`).
- **B41** While rows slide to their new places, the app's bar, the status bar and the footer stay on top of them
  (their own view-transition layers, `globals.css`).
- **B43** The New project dialog redone (SPEC §15.90): laid out as the project's page — picture and status on the
  left; name, manufacturer and the Fabric / Floss / Beads cards, each kit | stash, on the right; colours typed by hand
  as an editable table (amount in the row, a click swaps the colour, + Add colour… opens the Floss / Beads picker).
- A project's **diary** (SPEC §15.91): made, every status change, every day stitched; a change's date put right or
  taken out (start and finish follow). **+ Several days…**: from–to, crosses each day or in all. A **celebration**
  when a project is finished (own confetti, no library). Statuses: any for any project; kit | stash per category.
- Progress in **one card** (SPEC §15.92): bar, forecast with *what if* beside it, + today, one chart by day or by
  week with the pace under it; the diary under it with *+ Add ▾* (one day, several days).
- **B46** Materials table: who got a colour first fits one line — "є, але для «first» +N" (a long name ends in "…"),
  all of them with their places on hover; every row keeps its height.
- A project's files (SPEC §15.93): *Original file* and *My pattern* as the page's other cards — a tile, the name and
  its facts, the actions in the head; *Export ▾* is the editor's Export, item for item (every format, from the saved
  pattern).
- **B61 / B45** Buying from the stash (SPEC §15.94): *Bought* beside *Ordered* on every to-buy row; a shopping list by
  hand (any colour or fabric, needed or not); on-its-way chips that receive or cancel; a reminder for late orders; the
  Shopping tab's count; Ctrl+Z for the toast's Undo; views **Gallery · Stash · Shopping** on Floss, Beads and Fabrics
  — Stash: − / + with the amount typed into (a number, Enter, the next; Go to a number); Shopping: what to buy, on the
  list, on its way, with the same controls as the Shopping page; *+ Piece* on Fabrics.
- **B62** Plans (SPEC §15.95): free stitching can change everything; Free 150 MB / 20 patterns, Pro 2 GB / 500; one
  space bar split into references and project files; Account ▸ Plan. Payments still to come.
- The whole stash **out and in as a CSV** (SPEC §15.96): ⋯ on Floss, Beads and Fabrics — export this page's part or
  all of it; import a file (ours, or one made by hand with Ukrainian or English headers), see what it holds and what
  couldn't be read, add it to the stash or put it in place of it, with Undo.
- **B64 / B48** One part for each kind of thing (SPEC §15.97): buttons, dropdowns, pick-or-type fields (the brand
  field everywhere — B48), search boxes, checkboxes and switches, button groups and tabs, menus, dialogs, folds, cards,
  tables, the brands' column, placeholders, loaders, previews, toasts and tags come from `src/ui/kit/`; menus and
  dialogs work from the keyboard; motion tokens defined for B65. Audit: `docs/archive/b64-audit.md`.
- **B65** Never shifts, always the same (SPEC §15.98): every page keeps its shape while it loads (skeletons of what's
  coming), says when it couldn't load with Try again, and every dialog, menu, popover, toast and fold comes and goes
  with the one set of animations; layout shift measured 0 on every page (an e2e test). Audit: `docs/archive/b65-audit.md`.
- One **date field**: a calendar of the app's own on every date (Log a day, New project, Diary, Admin); My stats by
  month — a calendar with each day's pictures; the toast's Undo readable on light themes.
- New project's first step as one list of ways (kit `Choices`); a project with nothing to buy has no empty *What to buy*
  tab — the all-set line (Start stitching, Mark kitted) in its place.
- "Actually used" at finishing: already covered — the finish dialog shows what each stash colour took, changeable, and
  what's left (SPEC §15.82).
- New project: the **manufacturer** is picked or typed (one's own makers and designers, then well-known kit makers;
  *Add manufacturer «…»*); a note that the materials can be added later on the project's page; *Progress from Хрестики
  or Pattern Keeper…* a real button (it was a faint link) (SPEC §15.90).
- **B42** A project's own **base**: fabric, plastic or wood and its count, for the project alone — a kit on wood no
  longer stuck (SPEC §15.88).
- Floss, Beads, Fabrics: *Only mine* is designing's — stitching, it's gone (one's own colours are simply in the stash).
- **B51** The fabric colour shows at once in the editor: the chart's cached picture didn't know the colour, so it
  changed only at the next pan, zoom or edit (`render/ChartRenderer.ts`).
- **B53** *≈ N days of stitching* wherever a project has no forecast — at its own pace, one's usual one over all
  projects, or 400 a day as a first guess (SPEC §15.100).
- **B54** A picture **pasted** (Ctrl / ⌘ + V) where one is asked for: anywhere in the editor (as a dropped one), a
  kit's photo on its project page and in New project (SPEC §15.100).
- **B55** Projects **by readiness**: everything here, missing the fewest first, not known yet (SPEC §15.100).
- **B56** **Prices**, set once — a skein per floss brand, a pack per bead series (a gram of Preciosa), a piece per
  fabric cut; the total on Shopping, and *To buy* / *All materials* on a project's page (SPEC §15.101).
- *What should this picture be?* as three rows with what each means — four buttons didn't fit in Ukrainian.
- **B25 (first part)** **DMC's lines** built in: Étoile, Light Effects, Satin — under DMC as lines, codes from DMC's
  own product pages, colours of their stranded twins (SPEC §15.102).
- **Series of one's own**: a floss or bead of one's own goes into a series (one of the brand's, or a new one) — ＋ while
  a series is open starts in it, a copy keeps its series; a fabric of one's own picks one of the maker's fabrics and
  takes its type, count and material (SPEC §15.103).
- **Fabrics, simpler**: no material (the type says it), no article number in one's own fabrics — the catalogue keeps
  Zweigart's, for ordering; ids by maker, fabric and count (`fabric:zweigart-lugana-25/101`) (SPEC §15.69).

**2026-12-09 – 10** (released in v3.0.0; plan and decisions: `docs/b68-architecture-audit.md`)
- **B68** Local-first: every page reads and writes a database in this browser (one per owner), and a sync engine sends
  the changes behind — every action shows at once, nothing is lost offline or on a failed save. Merging: each change is
  a named one, redone on the server's copy when the item changed elsewhere (tested with a fuzz of three devices). On
  it: the stash, wants, projects and progress, prices (one record per key), one's own floss, beads and fabrics, special
  stitches, presets, reader checks and tips; patterns' bookkeeping too. One sync status in the header. Server: a
  per-user change counter, tombstones, pull / push by record, pattern headers with per-colour uses, `picture_uses`
  (migrations 015–018). Left: 019 (dropping the old tables, after a release) — BACKLOG §4.
- **B21** Works without the internet: a tiny service worker for any visit; the installed app downloads everything on
  its first open and then works offline. The app is one document — its pages are chosen in the browser, nothing asked
  of the server between them.
- **B63** Browser storage audited (audit §20): every localStorage key registered with its class
  (`core/storageKey.ts`); the person's data moved to the local database, old keys read once and removed.
- Speed (audit §19): the load numbers and their baseline (`tests/perf/load.perf.ts`); export code off every page (W5).
- Internal name `stitchwork` → **`xbird`**: package, storage keys, IndexedDB, files written as `.xbird` (old names
  still read).
- Safety before the release: stash saves retried, never dropped; record cleaners keep fields a newer app added; a
  length limit on every text field.

**2026-12-14** (released in v3.0.0; plan: `docs/archive/quick-wins-plan.md`)
- **QW1** *You're offline* said once per tab, only when going from online to offline — no longer after every
  navigation.
- **QW2** Shopping view of Floss / Beads / Fabrics: anything can be marked ordered, not only what's needed (the view
  sets the controls, the filters filter).
- **QW3** More picture formats, TIFF included (and HEIC where the browser reads it), told apart by their bytes.
- **QW4** A pattern not on this device, offline: said on the list, the editor isn't opened (no demo pattern).
- **QW5** The account's limits known and kept everywhere, offline too (SPEC §15.35).
- **QW6** Install the app from the page: **This device** at the foot of the sync panel; the sync button a round badge.
- **QW7** Progress while the app is saved for offline and while an update downloads (6 files at a time, 3 tries).
- **QW8** The installed app on Vercel works offline (it behaved as not installed).

**2026-12-14** (released in v3.0.0; plan: `docs/archive/premobile-plan.md`)
- **The fabric rework**: a project is stitched on one field — `fabric.from` says kit, stash or got for it alone; a stash
  piece *is* its fabric; another count or base redoes the floss and says so with Undo; over one / over two for linen and
  evenweave; the base's own thickness (SPEC §15.88).
- **B57, a project's checklist**: anything besides floss, beads and fabric — *to get → ordered → got it*, on the project
  and on Shopping (SPEC §15.104). Two devices' items never lose each other (named changes by item id).
- **B58**, two points: what a project is really stitched on ("14 ct plastic in the pattern, 16 ct wood used"), and a
  custom wooden base ordered for it, listed on Shopping like other orders.

**2026-12-14 – 15** (released in v3.0.0)
- **The Shopping page deleted** (mobile-plan 1.13); a project's To buy and the stash Shopping views stay.
- **Chart hints** stay inside the chart; a tap shows them (mobile 3.2).
- **The editor's fabric, either / or**: the side panel's Fabric is Generic *or* From the catalogue, never both; a real
  fabric sets base, count, colour and thickness; `xbird_fabric` in `.oxs` (SPEC §15.88, 2026-12-15).
- **B58, the last point**: every catalogue fabric has its DMC match (`scripts/catalog/fabrics/colours.csv`), so a real
  fabric in the editor shows its colour.
- **B57**: the checklist looks like the other tables on the project page; the fabric row of a custom item fixed.

**2026-12-16** (released in v3.0.0; plan: `archive/REDESIGN-TABLES-PLAN.md`, SPEC §15.106)
- **Notes** (release plan 4, its notes half): one note per floss colour, bead colour or fabric — its own record, kept
  when the stash is emptied, synced, in the stash CSV (not in `.xbird`); in the panel, above *More about*, and in the
  Stash and Ordering rows.
- **Order dates and the late-orders notice removed** (release plan 5): no "arrived?", no "since", no *Received all*.
- **The tables redesigned** (release plan 6): Gallery / Stash / Ordering for floss, beads and fabrics; a project's
  materials with a readiness strip; one finishing table; a new replace-colour dialog; no fabric leftovers.
- **Deletes**: a toast with Undo everywhere (fabrics, own colours and brands, special stitches, presets, reader checks,
  stash pieces); only projects and patterns still ask first. A project's Undo brings back its progress days, a
  pattern's its photo windows and underlay.
- **Finishing** (SPEC §15.107): Finished happens at once, with Undo; the congratulations offers *Add kit leftovers…* —
  what's left of each kit colour, added to the stash with Undo.
- A project's maker picked from the list saves at once; the fabric card has no source chip.
- Stash view: no table heads; the + amounts biggest first.
- Seen tips re-read before the daily tip: none shown again after a slow start or one seen on another device.

**2026-12-16** (v3.0.0 – v3.0.1, released)
- **B70** Vercel's functions run in the Neon database's region.
- **Offline-first tested** on two laptops and a tablet.
- **Help and guides** brought up to the final screens: stitcher mode, sync, offline, the installed app, conflicts;
  the help pages read offline.
- A project sometimes stuck on *Reading the pattern* with no materials — fixed (`useFreshNeeds`).
- **Library audit**: no Russian libraries (`docs/library-audit.md`).
- v3.0.1: on Ordering, an ordered row moves to *On its way* with a stash filter on; the rows slide to their places,
  clipped to the list (Chrome; Safari is BACKLOG §1).

**2026-12-23** (not released)
- `ARCHITECTURE.md` is a short map of the code as it is now (466 lines instead of 1,308): the levels, the folders,
  storage and sync, the guards, and one feature traced end to end (B72).
- The PDF chart's key page says how many special stitches there are ("3 stitches") instead of
  an internal name (`chartPdf.unit.special`).

**2026-12-26** (not released)
- The three browser tests failing since v3.0.0 pass again: the whole Floss catalogue, *Fabrics ▸ In my designs*, and
  *Keep theirs* on a colour to buy. Nothing changes in the app.

**2026-12-28** (not released)
- A reference window has *Redo* beside *Undo* for its marks, also after *Clear all marks* (§11). ✕ only hides the window:
  *References* in the side panel shows it again; deleting is in its ⋯ there, and *Bring back* returns it with its marks,
  place and PDF page.
- *Find a blend for a colour* («Підібрати бленд») is gone from the key form: a blend is put together from its colours by hand.
