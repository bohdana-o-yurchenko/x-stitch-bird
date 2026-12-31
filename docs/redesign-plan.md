# Redesign plan — web and phone, design first

Written 2026-12-23 on `dev` at `32dcd15`. Covers the design up to its approval, and the prompt that plans the build.
It replaces phase **D** of `mobile-parity-plan.md`; that file's P0–P6 are re-planned in step 7, after the approval.

**Contents:** 1 Is the project ready · 2 Decisions · 3 The steps, with prompts · 4 Reviewing · 5 Tools · 6 Every surface

---

## 1. Is the project ready?

| Part | Ready to design | Ready to build | Why |
|---|---|---|---|
| Web | **yes** | **almost** | Logic is out of the components (`logic` 486 → 23), one shared part per kind of thing, colours / radii / heights / motion are tokens, 46 screens are photographed in light and dark |
| Phone and tablet | **yes** | **not yet** | The sections it needs exist now. The touch layer and the screens don't: P0, P1, P4, P5, P6 are not built |

`ARCHITECTURE.md` is up to date (rewritten 2026-12-23).

**Why the phone failed last time, and what changed.** The rules forbade sharing views and half the logic sat inside them,
so each screen was a smaller copy: 69 of 291 elements. Now the sections can be shared. But the old copies are still there:
of the phone's screens only two use a section at all. They get replaced, not restyled.

### Gaps
| # | Gap | When |
|---|---|---|
| G1 | **No type scale**: 27 font sizes in the CSS (9 to 32 px, with 11.5, 12.5, 13.5…). No spacing tokens either | Designed in step 3, first thing built |
| G2 | **Grey text is too pale**: `--muted` on `--bg` is 4.24 : 1 in the main theme, 4.47 in olive (4.5 is the minimum). The phone mockups quietly use a darker grey, so they don't match the app | Step 3 |
| G3 | **No page of examples** (every shared part in every state) | First build phase |
| G4 | **Pictures cover 46 scenes, all laptop.** Missing: phone, empty / loading / error, most dialogs, the landing, help | Step 1 |
| G5 | **Navigation isn't decided** (BACKLOG: "the navigation is a mess"): where one lands after a reload, after signing in | Step 1, as a map |
| G6 | 117 commits on `dev` are not released | R1 |
| G7 | **Ukrainian isn't drawn in the app's fonts.** DM Sans and Fraunces have no Cyrillic, so in the default language the texts fall back to the computer's own fonts and look different on each device | Step 2 picks fonts with Ukrainian letters |

### The phone canvas (39 artboards, December 15)
Good as a record of decisions, not as the design to build:
- **Older than the tables redesign** (SPEC §15.106–107). To redraw: Floss Stash and Shopping (now Gallery · Stash · Ordering),
  a project's Materials (readiness strip, the From chip), To buy (now a filter of Materials), Finish (now at once, the kit's
  leftovers after), the colour and fabric sheets (notes).
- **Not drawn**: the Beads list, sign-in, Received, the congratulations, start, help, support, privacy, "open on a laptop",
  dark theme, empty / loading / error states. Nothing of the web.
- **One comment still open**: the confirmation for deleting an account. (The stash amount control is decided, see R7.)

---

## 2. Decisions (answered 2026-12-23)

| Id | Question | Recommended | Answer |
|---|---|---|---|
| R1 | Release the refactor before the redesign? | **Yes.** Otherwise a bug found later could be from either. Do the open hand checks first (two devices, two windows) | **A separate branch, `redesign`.** `dev` stays as it is and can be released any time; its fixes are merged into `redesign`, never the other way before the build is done |
| R2 | Keep the look (cream, terracotta, Fraunces) or find a new one? | **See three directions, then choose** (step 2). Cream + serif + terracotta is the first item in Anthropic's own list of looks that read as AI-made. Keeping it is fine, but on purpose | **The six themes stay; single colours may shift a little. The fonts change** |
| R3 | Phone scope: stitching only? | **Yes**, as decided on 2026-12-15: the editor, My designs, Special stitches and Check stay on the laptop | yes |
| R4 | May the redesign add features? | **No.** Looks, layout and wording only; ideas go to a separate list. Invented features cost a lot of review time last round | **no new features** |
| R5 | Web and phone: together or in turn? | **Drawn together, built in turn**: shared parts → web → phone | yes |
| R6 | The editor too? | **Yes, last**: it has the most surfaces and gains the least | yes |
| R7 | The stash amount control: E, F, G or H? | Pick on the old canvas, or ask for it again in step 3 | **24 Dec: idea 5, "Press, slide, let go", for now** (elevated canvas, page "Open choices") |

---

## 3. The steps

Each step is **one new session** (`/clear` first), on branch `redesign`, and ends with your review. Don't start the next one
before that.

| Step | Result | Model · effort |
|---|---|---|
| 1 Inventory | A checklist of every surface and state, with pictures | Sonnet 5.6 · high |
| 2 Direction | Three looks on the same 3 screens; you pick one | Fable 5.2 · high (or Opus 5.6 · high) |
| 3 Shared parts | Type, spacing, colours, every part in every state | Opus 5.6 · high |
| 4 Screens | Batches of 4–6 surfaces, web and phone side by side | Opus 5.6 · medium |
| 5 Critique | A fresh session looks for faults | Fable 5.2 · high (or Opus 5.6 · high) |
| 6 Coverage | Proof that nothing is missing | Sonnet 5.6 · medium |
| 7 Build plan | `docs/redesign-build-plan.md` | Opus 5.6 · high |
| Build | One task = one commit | Sonnet 5.6; Opus 5.6 for the shell, gestures and sheets |

By API price Fable costs twice Opus, and Opus twice Sonnet. So Fable only where taste or judgement decides
everything after it (steps 2 and 5).

### Step 1 — Inventory
```text
Read docs/redesign-plan.md (sections 1, 2, 6) and CLAUDE.md. Do step 1, "Inventory". Change no app code.

1. Write docs/redesign-inventory.md: one row per surface, starting from section 6 and checked against the code
   (src/core/nav/pages.ts, DialogHost.tsx, every <Modal>, <Menu>, <Popover>, every *View.tsx, toasts, banners).
   Columns: id · surface · its file · on web / phone / tablet · states (loading, empty, error, read-only, signed out,
   long texts, many items) · the testIds in it · picture · web design · phone design.
2. Every id in src/ui/testIds.baseline.json belongs to a row or to a short "not visible" list with the reason.
   Write a small script, scripts/redesign-coverage.mjs, that fails when one is missing.
3. Take a picture of every surface that has none, in light, English. Use the sample account of
   tests/e2e/looks.spec.ts in a separate spec; keep the pictures out of git. List what can't be reached and why.
4. Add a navigation map: where each person lands (signed out / designer / stitcher / both) after opening the site,
   reloading, signing in and signing out — as the code does it now, with what looks wrong marked.
5. Add docs/redesign-decisions.md: every decision from the comments on
   https://claude.ai/artifact/MCAo5yDbRrXiXF8umBxG88, docs/mobile-parity-plan.md phase D and SPEC §15.105–15.107,
   one line each. Where two disagree, the newer wins; mark it.

Finish with the counts, and the questions only I can answer.
```
**You check:** use the app for ten minutes with the list open. Anything you touch that isn't there is a miss.

### Step 2 — Direction
```text
/frontend-design
Read docs/redesign-plan.md, docs/redesign-inventory.md, docs/redesign-decisions.md.
Do step 2, "Direction". Look at the pictures of today's screens first.

Make a new Design canvas, "Пташечка — redesign". On a page "Directions" draw THREE directions that really differ,
each on the same three screens, laptop 1440 and phone 412: Projects, one project (Materials), Floss ▸ Stash.
- The six themes stay (R2): same names, same character; single colours may shift a little, for contrast or harmony. So the
  directions differ in fonts, sizes, density, shapes, lines and layout, not in palette. Draw all in the main theme, and one
  screen of each in "dark".
- A: today's layout, refined. B and C: your own, taken from cross-stitch itself (fabric, floss, paper charts), not from
  typical app design.
- New fonts in all three, a different choice in each: free, on Google Fonts, with full Ukrainian (і ї є ґ and ʼ) and
  figures of equal width for amounts. Ukrainian is the app's default language: judge the fonts on it first.
- Only the interface's fonts change. The chart's symbols and the PDFs keep theirs.
- Floss colours are the content: the interface must not compete with them or tint them.
- Same real content in all three, from the sample account. Only features that exist. Ukrainian texts on two of the three
  screens.
- A sticky by each: the idea in two lines, the fonts, any colour that shifted (old → new), what it costs to build.
Don't draw anything else. Finish by telling me which you would pick and why.
```
**You check:** pick one, or "B with A's lists". Then nobody re-opens it.

### Step 3 — Shared parts

```text
Read docs/redesign-plan.md, docs/redesign-decisions.md, CLAUDE.md §1–5, src/app/globals.css, src/ui/kit/index.ts.
https://claude.ai/artifact/XhzwGFQi8cVNEXc7E2Wo7y#page-04978a846752 
Do step 3, "Shared parts", in the direction I picked: A · Today's layout, refined 

On the same canvas:
1. Page "Foundations": a type scale of at most 8 sizes, a spacing scale, radii, shadows, icon sizes, and the colours for
   all six themes (only small shifts from today's, each shown old → new). Text at least 4.5:1 in every theme; show the numbers.
2. Page "Parts": every export of src/ui/kit and every shared part of src/ui/common that a person sees. Each one: laptop
   and touch size; normal, hover, focus, pressed, disabled, busy, error; light and dark. A sticky by each: its file,
   what changed, why. Say which parts could be merged into one.
3. Page "Patterns": page frame, list head, list row, card, side panel ↔ phone sheet, table ↔ phone rows, dialog ↔ sheet,
   menu ↔ action sheet, toast, loading / empty / error, the navigation on laptop, phone and tablet.
4. The stash amount control (R7): 3 variants on a real floss row, laptop and phone, starting from E–H on the old canvas. Each
   must do: − / + one skein in the list, half a metre and one metre, typing an amount. Make them work in Play, so I can try
   them on my phone. Say which you recommend and why.
Screens may later use only what is here. Reuse one file per part, so a change shows everywhere.
```
**You check:** slowly. This is the step that decides whether everything after it is consistent.

### Step 4 — Screens (repeat for each batch)
Batches: **1** Projects, New project · **2** a project and its dialogs · **3** Floss, Beads, Fabrics and their panels ·
**4** stats, sharing, congratulations · **5** account, sync, sign-in, conflicts, Received · **6** My designs, Special
stitches, Check · **7** landing, start, help, support, privacy, admin · **8–9** the editor.
```text
Read docs/redesign-plan.md, docs/redesign-decisions.md and the rows of batch <N> in docs/redesign-inventory.md.
Do step 4 for batch <N>: <name>.

Before drawing, read each surface's *View.tsx and its texts in messages/en.json and uk.json, and look at its picture.
List what is on it, and where each thing goes in the new design. Show me that list, then draw.

On a canvas page "<N> <name>": the laptop artboard and the phone one side by side, named "<inventory id> · web · <surface>"
and "<inventory id> · phone · <surface>". Tablet only where the layout differs.
- Only the parts of the "Parts" page. If one is missing, stop and propose it there first.
- Every state in the inventory row. One screen of the batch in dark, one with the longest Ukrainian texts, at 360 px.
- A sticky by each: what changed from today and why, what opens from where, open questions.
- Nothing invented: a control that isn't in the web app doesn't go on the canvas.
Fill in the design columns of the inventory. Finish with what you left out or are unsure of.
```
After your comments:
```text
Read docs/redesign-style.md and the open comments on <canvas link>. Do each one. If one touches a shared part, change the part, not the screen, and
name the screens it changed. Add every decision to docs/redesign-decisions.md. Reply under each comment; leave resolving to me.
```

### Step 5 — Critique (after batch 3, and at the end)
```text
You haven't seen this design before. Read docs/redesign-decisions.md and look at every page of https://claude.ai/artifact/SnQaf8Ku5vDJ8y572ebYPm#page-34bd8a3ef288.
Don't change anything. Give me the 15 worst problems, most serious first: things a stitcher can't find or would tap by
mistake, the same thing drawn two ways, too much on one screen, weak hierarchy, unreadable text, a phone screen that is
only a squeezed laptop one. For each: where, why it matters, the fix. Then three things to remove.
```

### Step 6 — Coverage
```text
Run scripts/redesign-coverage.mjs and compare docs/redesign-inventory.md with the artboards on <canvas link>.
List: rows with no web or phone design, states not drawn, testIds with no place in the new design, artboards that match
no row, controls on the canvas that the app doesn't have. Change nothing.
```
**Approved** = the list is empty or you accepted what's left. **2026-12-26**, everything, as drawn; the canvas is the source of truth.

### Step 7 — The build plan
```text
The design at <canvas link> is approved. Read docs/redesign-*.md, docs/ARCHITECTURE.md, CLAUDE.md,
docs/mobile-parity-plan.md (P0–P6) and docs/refactor-plan.md sections 2–4 (its rules and task format).
Write docs/redesign-build-plan.md. Change no code.

Order: a page of examples and new tokens → kit → common parts → web pages by batch → touch layer (P1) → phone shell (P4)
→ phone screens (P5) → gestures and speed (P6) → the editor. Each phase can be released on its own.
Each task: its artboards, files, steps, "done when" with a command, the pictures to compare, model and effort. One task =
one commit. Phone screens are made of the web's sections; the old src/ui/mobile screens are deleted, not restyled.
Say what replaces the pixel-for-pixel pictures while the look is changing on purpose.
List the questions and anything that would touch stored data. A /goal block at the end of each phase.
```

---

## 4. Reviewing

- **Comment on the element, not in the chat**: the comment keeps its place. One comment = one thing.
- **Say the problem, not the fix**: "I can't tell how to add one metre" leaves room for a better answer than "move the button".
- **Unsure? Ask for variants**: "3 variants of this control only, side by side". Never of a whole screen.
- **Review the phone on your phone**, in the hand, in bed, in a shop. Press Play and do a real task: "I bought 2 skeins of 310".
- **Ask of every screen**: what is the one thing I came here for, and is it the most visible?
- **At most 3 rounds per batch.** Still wrong after 3? The direction or a shared part is wrong; fix it there.
- **Approve a batch in writing** in `redesign-decisions.md`. After that, a change needs a reason.

Habits that save money and nerves:
- A new session for each batch. The files carry the memory, not the chat.
- Paste your own picture of a screen you like (any app) and say *what* you like in it. Better than adjectives.
- "Before drawing, list what's on it" catches missing controls while they are cheap.
- Batch comments, then one "do all the open comments". Not one message each.
- If Claude argues for something you decided, point at the line in `redesign-decisions.md`.

---

## 5. Tools (all free)

| Tool | Use it for | Install |
|---|---|---|
| **Design canvas** (built in) | Steps 2–4: artboards, pages, notes, comments, Play | nothing; `/design` if your Claude Code lists it, else ask in words |
| **frontend-design** (Anthropic) | Step 2: a look of its own | `/plugin install frontend-design@claude-plugins-official` |
| **Impeccable** (Apache-2.0) | During the build: `critique`, `audit`, `polish` on built pages | `npx impeccable install` in the project |
| **web-design-guidelines** (Vercel) | End of each build phase: accessibility and touch rules | `npx skills add vercel-labs/agent-skills --skill web-design-guidelines` |
| **Playwright** (already here) | Pictures before and after, phone sizes | — |

- **Don't stack design skills.** They pull in different directions: one in step 2, one while building.
- Skip UI UX Pro Max: ready-made palettes and styles, and you will have your own. Emil Kowalski's animation skills are good,
  but this project's motion rules (`CLAUDE.md` §5) already decide that.
- **`/design-sync`** uploads the app's own components for Claude to design with. **Not now**: it would bring the old look
  into the new design. After the build it keeps the two the same (the first run can take hours).
- Impeccable and `npx skills` run other people's code and add files to the project: install on a branch, look at the diff.

---

## 6. Every surface (the start of the inventory)

20 pages, 26 editor dialogs, and what opens from them. **Bold** = has a picture today. ☎ = also on the phone.

**Pages** (`core/nav/pages.ts`)
- ☎ **projects** · ☎ **project** · ☎ **my stats** (year; month has none) · ☎ **floss** (gallery, stash, ordering) · ☎ **beads** · ☎ **fabrics** · ☎ **account**
- ☎ landing · start · received files · help · a help page · support · privacy
- Laptop only: **editor** · **my designs** (tiles, list) · **special stitches** · **check** · usage · access

**Projects** ☎ — focus card · groups by status / readiness / maker · row, card, chips · needs dot · nudge · queue card · ⋯ menu ·
**New project: how, pick, details** · congratulations · kit leftovers

**A project** ☎ — head · status · **progress** · quick log · log a day · several days · days left · plan · diary · materials
(readiness strip, tables, From menu) · fabric card and base dialog · **replace a colour** · change the colours · to get · files · info ·
prices · **share** (project; month and year have none)

**Floss, Beads, Fabrics** ☎ — brands tree · filters · presets · **colour panel** · **fabric panel** · stash amounts · ordering · pick a fabric ·
own colour, bead, fabric · rename / delete a brand · stash file in and out

**Account and app** ☎ — **sync panel** · sync status and its states · **sign-in** · session expired · delete account · room and
plan · storage meters · install · this device · What's new · tip of the day · guide · theme · language · design / stitch switch · toasts ·
page guard · not found · "open on a laptop" · "mobile is coming"

**My designs** — design card · its ⋯ · New menu · rename · delete · photos

**Editor** — header, **Pattern, Transform, More, shortcuts and pages menus** · tool bar · status bar · stage controls · live bar · reference
windows · side panel: key, current tool, **references, checks, totals, fabric, grid, materials, info, versions**, underlay
- Key form: **add, edit, bead, special** · colour picker · blend finder · symbol picker · symbol drawer · stitch editor
- Dialogs (`DialogHost`): **new pattern, print, resize, replace, go to cell** · delete entry · What's new · straighten · picture
  import · mirror from centre · extend canvas · special stitches · what to do with a dropped file · Pattern Keeper notice · text fallback · no room · large
  photo · PDF page · PDF chart (grids, faded, key steps) · PDF intro · PDF unreadable · file choice · same pattern · unmatched colours ·
  live conflict · keep pattern

**States for each**: loading · empty · error with *Try again* · read-only role · signed out · offline · one item / hundreds · long
Ukrainian texts · dark theme
