# пташечка (xbird) — the map of the code

> Where things are and what may import what, as the code is now (checked 2026-12-23). What the app does: [`SPEC.md`](./SPEC.md).
> What isn't built: [`BACKLOG.md`](./BACKLOG.md). How to write UI: [`UI.md`](./UI.md).
> Where this file and the code disagree, the code wins — then fix this file.
>
> Paths start at `src/`, or at the repo root (`docs/`, `tests/`, `db/`…). A bare file name is in the folder named before it.
> Source comments cite sections by number (`ARCHITECTURE §7.1`): **keep the numbers when editing.** "archive/ARCHITECTURE-REVIEW"
> in a comment is another file, `docs/archive/ARCHITECTURE-REVIEW.md`; `B68 §…` is `docs/b68-architecture-audit.md`.

**Contents:** 1 At a glance · 2 Levels · 3 Folders · 4 Next.js and offline · 5 The editor · 6 Adding things · 7 The pattern ·
8 Canvas look · 9 Stitch types · 10 Calculator · 11 Languages · 12 Tests and guards · 13 Storage, account, sync ·
14 The interface · 15 One feature end to end · 16 "I want to change…" · 17 Pictures

---

## 1. At a glance

Two apps in one Next.js project, for two roles (`core/access/access.ts`): **designing** (the editor, My designs, Special stitches,
Check) and **stitching** (Projects, stats, the stash). Floss, Beads and Fabrics serve both.

1. **One direction.** `core` knows nothing of React, the DOM or storage; everything else builds on it (§2).
2. **Rules in `core`, state in `editor`, looks in `ui`.** A rule written in a component is in the wrong place.
3. **Local first.** What the person does is written on the device and shown at once; the account gets it behind (§13).
4. **Registries, not `if` chains.** Tools, commands, layers, entry kinds, item kinds, named changes, pages: each is a list, and the
   code loops over it.
5. **No sentences below `ui`.** The levels below give message keys and data; `ui` translates them (§11).
6. **Old files and old data always open.** `.xbird` files, stored records and storage keys only ever gain optional fields:
   `.claude/skills/release/RELEASING.md`.

Names: package, storage keys and debug hook are **xbird** (`window.__xbird` is the open `Editor`). The older name `stitchwork` is
still *read* where it was ever stored, only in `core/formats/brand.ts` and `core/storageKey.ts`.

---

## 2. The levels

```
 app/        routes, layouts, API handlers                        → ui, i18n, server
 ui/         React                                                → editor, render, core, platform, i18n
 editor/     stores, commands, sync, services — no React          → core, render, persistence, platform, workers
 render/     drawing on a canvas                                  → core
 persistence/ IndexedDB, the account's API                        → core
 platform/   the browser: files, pictures, PDF, device class      → core
 workers/    Web Workers and the jobs they run                    → core
 core/       rules, types, file formats, catalogues               → nothing else
 server/     database, sign-in, object storage — server only      → core
 i18n/       locales, links, router                               → nothing else
```

Every level may also import itself. `eslint.config.mjs` enforces the table (`levels`), and that `core`, `render`, `editor`,
`persistence`, `platform` and `workers` import no React, Next.js, next-intl or `zustand/react`.

**Inside `ui/`**, finer rules:

| Folder | What | May import | Checked by |
|---|---|---|---|
| `ui/kit/` | plain parts: React, their CSS, the tokens; texts come as props | only itself | lint |
| `ui/hooks/` | hooks any page uses | `core`, `editor`, `platform` | — |
| `ui/common/` | parts that know the app's words | the kit, hooks, `core`; the editor through hooks | lint, in part |
| a feature's folder | `useX.ts` · `XView.tsx` · `X.tsx` (§14) | all of the above; another feature's hooks and parts | lint, ratchets |
| `ui/mobile/` | the phone's and tablet's screens | the kit, hooks, named common parts and logic files | `ui/mobile/boundary.test.ts` |

- `ui` never imports `persistence` (lint): it asks the editor's stores.
- A `*View.tsx` takes props only; any other component takes no *value* from `editor` (types are fine). The six exceptions are
  listed with reasons in `eslint.config.mjs` (`editorImporters`).
- `ui/common/` still takes a few things from features (`ColourPickList.tsx` → `ui/threads/`, `PatternPicker.tsx` →
  `ui/stash/`, the sync status → `ui/install/`). No rule stops it; don't add more.

---

## 3. Folder structure

**Beside `src/`:** `messages/` (`en.json`, `uk.json`) · `public/` (fonts, icons, help pictures) · `db/migrations/` (SQL, applied by
`scripts/db/migrate.mjs`) and `db/later/` (written, not applied yet) · `scripts/` (catalogues, symbol font, help pictures) ·
`tests/` (`tests/e2e/`, `tests/perf/`, `tests/fixtures/`, `tests/support/`) · `src/proxy.ts` (§4). `index.html` is the old
single-file app: don't edit it. Unit tests sit beside the file they test.

### `core/`

| Folder | Holds |
|---|---|
| `core/pattern/` | the pattern: `types.ts`, key entries, palette, `occupancy.ts` (what may share a cell), `fragment.ts` (copied piece), `keyEntryDraft.ts` (the key form's rules), `designList.ts` (My designs' list), `header.ts` (what lists carry instead of the document) |
| `core/layers/`, `core/entryKinds/`, `core/stitches/`, `core/specials/` | what can be on a chart (§7, §9) |
| `core/transform/`, `core/geometry/`, `core/grid/` | flips and mirrors; shapes and warps; numbering |
| `core/formats/` | `json/` (`.xbird`), `oxs/`, `xsd/`, `csv/`, `pdf/` (written), `pdfChart/` (read) |
| `core/catalog/`, `core/color/`, `core/symbols/`, `core/labels/` | floss and beads; colour maths; chart symbols and line styles; labels as data |
| `core/calculator/`, `core/checks/`, `core/matching/`, `core/imageToPattern/`, `core/underlay/`, `core/snapshots/`, `core/presets/`, `core/time/` | the shopping list (§10); chart checks; Autofill; a photo into a pattern; the image behind; which versions stay; what a pattern uses; work time |
| `core/stash/`, `core/projects/`, `core/fabrics/`, `core/notes/` | the stitching side's rules: `projects/plan.ts` (who gets what from the stash) is the heart, `stash/views.ts` and `projects/materials.ts` make the tables' rows |
| `core/items/`, `core/changes/`, `core/sync/` | one's own things by kind, the named changes, merging (§13) |
| `core/access/`, `core/nav/` | roles, plans, limits; every page once (`pages.ts`) and the device class (`formFactor.ts`) |
| `core/readerCheck/`, `core/release/`, `core/tips/`, `core/usage/`, `core/inbox/`, `core/text/` | reader-app checks; What's new; tips; usage counts; files shared to the app; text limits |

`core/storageKey.ts` registers every browser-storage key with its class; nothing else touches `localStorage` (lint).

### `editor/`

| Where | Holds |
|---|---|
| `editor/createEditor.ts`, `editor/store/` | the `Editor` and its state (§5) |
| `editor/actions/`, `editor/commands/`, `editor/tools/`, `editor/shortcuts/`, `editor/history/` | how the pattern changes |
| `editor/selection/`, `editor/viewport/`, `editor/references/`, `editor/underlay/`, `editor/images/`, `editor/snapshots/`, `editor/live/`, `editor/checks/`, `editor/matching/`, `editor/threads/`, `editor/timer/` | the editor's services, one folder each |
| `editor/autosave.ts`, `editor/library.ts`, `editor/serialized.ts`, `editor/jobs.ts`, `editor/derived.ts` | saving, saved designs, work off the main thread, values once per revision |
| `editor/sync/` | the records engine and the designs' catching up (§13) |
| `editor/stash.ts`, `editor/wants.ts`, `editor/notes.ts`, `editor/projects.ts`, `editor/progress.ts`, `editor/fabrics.ts` | the stitching side's stores |
| `editor/orders.ts`, `editor/queue.ts`, `editor/projectEdits.ts`, `editor/stashFile.ts` | its actions over several stores, most giving back their Undo |
| `editor/access.ts`, `editor/room.ts`, `editor/sessionCache.ts`, `editor/seenMarks.ts` | what the account may do, its room, lists kept for the tab, what was shown once |

### The other levels

| Where | Holds |
|---|---|
| `render/` | `ChartRenderer.ts` (the screen), `chart.ts` (shared drawing), `exportChart.ts` (PNG, previews), `keyIcon.ts`, `theme.ts` (§8), `primitives/`, `share/` (pictures of a project, a month, a year) |
| `persistence/` | `ports.ts` (interfaces), `index.ts` (picks them), `local/` (IndexedDB), `cloud/` (the API) |
| `server/` | one file per subject; `gate.ts` and `itemsRoute.ts` guard routes, `sync.ts` stores records, `offlineAssets.ts` lists what the installed app saves |
| `platform/` | `files.ts`, `pictures.ts` (formats a browser can show), `pdf.ts`, `inbox.ts`, `formFactor.ts`, `themeColours.ts` |
| `workers/` | `jobs.ts` (the table of jobs) with `jobs.worker.ts`; photo → pattern, blends, straightening have their own |

### `ui/`

| Folder | Holds |
|---|---|
| `ui/app/` | `AppRoot.tsx` picks the page from the address; `AppShell.tsx` is what the server draws |
| `ui/layout/`, `ui/header/`, `ui/stage/`, `ui/side/`, `ui/status/`, `ui/references/`, `ui/dialogs/` | the editor's screen; `ui/dialogs/key-entry/`, `ui/dialogs/pdf-chart/` and `ui/dialogs/simple/` inside the last |
| `ui/home/` | My designs, and the pages' frame (`PagesShell.tsx`) and bar (`PagesBar.tsx`, drawn by `common/PageBar`) |
| `ui/threads/`, `ui/fabrics/`, `ui/stitches/` | Floss and Beads; Fabrics; Special stitches |
| `ui/stash/`, `ui/projects/`, `ui/prices/`, `ui/charts/` | the stitching side: amounts and ordering; projects and My stats; prices; graphs |
| `ui/account/`, `ui/nav/`, `ui/admin/`, `ui/stats/` | session, roles and the design / stitch mode; guards and links; the admin's access and usage pages |
| `ui/guide/`, `ui/tips/`, `ui/help/`, `ui/readerCheck/`, `ui/landing/`, `ui/privacy/`, `ui/support/` | tours, tips, help and the plain pages |
| `ui/install/`, `ui/theme/`, `ui/i18n/` | service workers and manifest; themes; labels into words |
| `ui/kit/`, `ui/common/`, `ui/hooks/`, `ui/mobile/` | §14 |
| `ui/parts/` | `/dev/parts`: the shared parts, one at a time (never all at once: it was too slow), grouped (`groups.ts`): a playground (`play/`), then every state (`examples/`); only in `next dev` and test builds (`page.dev.tsx`, `next.config.ts`) |

---

## 4. Next.js and offline

- **App Router**, one document for the whole app: `app/[locale]/(app)/[...path]/page.tsx` draws the same `AppRoot` for every app
  address, and `ui/app/AppRoot.tsx` chooses the page in the browser. Links between app pages go through `i18n/navigation.ts` and
  ask the server nothing. The landing (`app/[locale]/page.tsx`) and `app/[locale]/(pages)/` (help, support, privacy) are pages of
  their own.
- **A new page** = an entry in `core/nav/pages.ts` (path, who may open it, which menu), one in `PAGE` of `ui/app/AppRoot.tsx` and
  its title in `ui/app/titles.ts`. Menus, guards and "home" follow from the list.
- **`proxy.ts`** adds the locale and sends a signed-in visitor of the landing to `/start`.
- **Pages render in the browser only** (`XEntry.tsx` with `dynamic(…, { ssr: false })`), so what the browser remembers is read on the
  first render (`ui/hooks/useChoice.ts`). Inline scripts in `app/[locale]/layout.tsx` set theme, mode, device class and "was signed
  in" before the first paint.
- **Phones and tablets:** `core/nav/formFactor.ts` decides the class by media query. `MOBILE_SCREENS` is off until the release: a
  phone shows "mobile is coming" (`ui/mobile/MobileSoon.tsx`), a tablet is a laptop. The editor's code is loaded by a dynamic
  import, never on a phone (`ui/mobile/bundle.test.ts`).
- **Two service workers**, both written in `ui/install/serviceWorker.ts` and served by `app/sw.js/route.ts` (any visit: the help and a
  "you're offline" page) and `app/sw-app.js/route.ts` (the installed app: every page and file of the build). A new build waits until
  the page asks (`ui/install/offline.ts`).
- **API:** `app/api/`, thin handlers over `server/`. `app/api/routes.test.ts` checks that each says 401 signed out.

This Next.js differs from older ones: read `node_modules/next/dist/docs/` before using its APIs (`AGENTS.md`).

---

## 5. The editor: state and data flow

### 5.1 One editor instance
`createEditor()` (`editor/createEditor.ts`) makes one `Editor`: the store, history, viewport, tools, commands, shortcuts and a service
per feature. `ui/useEditorApp.ts` creates it; React gets it from `EditorContext` (`ui/hooks/editor.ts`: `useEditor`,
`useEditorState(selector)`, `useCommand`). The canvas, tools and shortcuts use it directly, so a stroke re-renders nothing.

### 5.2 The store
A vanilla Zustand store (`editor/store/editorStore.ts`). `doc` is the pattern itself, with typed arrays **changed in place**; nothing
copies it. What changed is said by numbers:

| Number | Goes up | Who follows it |
|---|---|---|
| `docRevision` | on every change | the canvas |
| `keyRevision` | when key entries or the size change (the palette is rebuilt) | the key, "Drawing with" |
| `settledRevision` | once editing has paused (`SETTLE_MS`) | totals, checks — anything read off the whole pattern |

Whole-pattern values go through `ed.derived.of(fn)`: worked out once per revision. Dialogs are asked for in the store
(`DialogRequest`, `ed.openDialog`) and drawn by `ui/dialogs/DialogHost.tsx`; the key form is `keyForm`, drawn in the side panel.

### 5.3 History: patches
`editor/history/history.ts`. Edits happen between `begin` and `commit` (or in `transaction`); the history compares the pattern with how
it was and keeps the difference: `cells` (a dense layer's changed cells), `items` (another layer), `keys`, or `document` when the
size changed. Nothing changed: no undo step. It loops over the layers, so a new layer is undoable without new code.

### 5.4 A pencil stroke
```
pointer down on the canvas          ui/stage/useChartCanvas.ts
 → ToolManager.down                 editor/tools/ToolManager.ts   floating piece, panning, then resolveTool()
 → pencilTool: history.begin        editor/tools/pencil.ts
 → paintCells                       editor/actions/paint.ts       mirror + occupancy rules from core
 → pointer up: history.commit       → Editor.changed(): docRevision + 1
     → ChartRenderer redraws the changed tiles                    render/contentTracker.ts
     → the panels, once settled
     → Autosave: the draft, then the saved designs                editor/autosave.ts
```

### 5.5 Speed
The stitched chart is an offscreen image, redrawn only in the 16 × 16-cell tiles that changed; overlays go on top each frame. Heavy
work is a job (`workers/jobs.ts`) run by `editor/jobs.ts`: serializing, reading a PDF chart, checks, the shopping list. Exporters and
readers come by `import()` when used. Budgets: `editor/perfBudget.test.ts` and `tests/perf/` (`pnpm test:perf`).

---

## 6. Adding things to the editor

### 6.1 A tool
`Tool` (`editor/tools/types.ts`): `down`, `move`, `up`, `cancel`, `hover`, a cursor, an icon, a `labelKey`. A new file in
`editor/tools/`, a line in `TOOLS` (`editor/tools/registry.ts`), its id in `ToolId` (`editor/store/editorStore.ts`), its texts (`tools.*`,
`toolNames.*`), its button in `ui/header/ToolBarView.tsx`, a key in `editor/shortcuts/keymap.ts`. Tools change the pattern through
`editor/actions/` only. A tool that comes from the active key entry (backstitch, knot, special stitch) is in `PLACEMENT_TOOLS` instead.

### 6.2 A command or a shortcut
Every action is a command with an id (`editor/commands/registry.ts`); buttons and menus run it with `useCommand()`, keys through `KEYMAP`
(`editor/shortcuts/keymap.ts`). Bindings are tried top to bottom; `when` names a condition (`hasSelection`, `floating`…). `mod` is ⌘ or
Ctrl. `ui/header/useShortcutsInfo.ts` reads the keys from the keymap.
- `destructive: "<reason>"` — a version is kept before it runs.
- `replacesPattern` — signed out, it first asks about work that would be lost (`editor/keepPattern.ts`).
- Changes the pattern? Add the id to `EDITS`, or it would work in a window that only follows another one (`editor/live/LiveSync.ts`).

### 6.3 The screen's layout
`ui/layout/EditorLayout.tsx` has slots: `header`, `stage`, `side`, `status`, `overlays`; `ui/EditorApp.tsx` fills them. Moving a panel
touches the layout and its CSS. A side-panel section is a line in `SECTIONS` (`ui/side/useSidePanel.ts`) and its panel in
`ui/side/SidePanel.tsx`.

---

## 7. The pattern

`Pattern` (`core/pattern/types.ts`): size, fabric, `key` (entries; **index 0 is always empty**), blends, combos, custom colours, and
`layers`. Coordinates are cells, or half-cell grid points for lines and knots.

### 7.1 Layers — one contract
`stitches`, `partials`, `beads`, `segments` (backstitch), `specials`, `knots`, `ambiguous` ("?" marks). Each is a `LayerHandler`
(`core/layers/types.ts`): resize, transform, extract / insert, erase, pick, count, serialize. Code that touches everything loops over
`LAYERS` (`core/layers/registry.ts`) and never names a layer. Some flags:
- `fileField`, `alwaysWritten` — its field in the `.xbird` file; `exported: false` — never in an export (`ambiguous`).
- `lines()` — content that is straight lines: drawn above the grid and exported as backstitch without more code (`chartLines`).
- `pickPriority` — the picker's order; `group` — what hides it on the chart.

**A new layer:** a handler + `LAYERS` + the type in `core/pattern/types.ts`; if it isn't lines, its drawing in `render/chart.ts` and a
comparison in `render/contentTracker.ts`. Drawing order: crosses → partials → beads → grid → lines → knots → "?" marks and overlays.

### 7.2 Key-entry kinds
`ENTRY_KINDS` (`core/entryKinds/registry.ts`): `thread`, `back`, `special`, `knot`, `combo` (floss + bead), `bead`. A kind says its layer,
its `placement` (`cell`, `segment`, `point`, `block` — which tool draws it), the key form's `fields`, and traits (`marks`, `leans`,
`beads`, `floss`). Ask the trait, not the kind's name. `PLACEMENT_RULES` are entries placed unlike their kind (a bead between cells);
`editor/tools/registry.ts` maps a placement to its tool.

### 7.3 Files
`core/formats/json/`: `parse.ts` reads every version there has been, `serialize.ts` writes. `XBIRD_VERSION` goes up only for a change old
apps can't read; fields this version doesn't know are kept and written back. `.oxs` in both directions (`core/formats/oxs/`), Pattern
Maker `.xsd` in, CSV out. PDFs are written without a library (`core/formats/pdf/pdfWriter.ts`); another app's PDF chart is read in steps
(`core/formats/pdfChart/read.ts`).

---

## 8. The canvas's look — `render/theme.ts`

Every colour, width and ratio drawn on the chart is a value of `CanvasTheme`, used by the screen and the PNG export. The stage, the rulers
and the accent follow the interface theme (`platform/themeColours.ts`, `Editor.refreshChrome`). The interface's own look is the
tokens in `app/globals.css`.

---

## 9. Stitch types — `core/stitches/`

- **Fill a cell** — `STITCH_TYPES` (`core/stitches/registry.ts`): full, ╱, ╲, with direction and OXS value. A new one: a line there, its id in
  `StitchTypeId`, its drawing in `drawStitchCell` (`render/primitives/cells.ts`), its thread in `core/calculator/stitchPaths.ts`, texts.
- **Parts of a cell** — `core/stitches/partialKinds.ts`: quarter, three-quarter, petite; the `partials` layer.
- **Special stitches** (Smyrna, Rhodes…) — a block of straight stitches: `core/specials/builtIn.ts` for the built-in ones, one's own are
  records of the kind `special`. The PDF's How to stitch page: `core/formats/pdf/howTo.ts`.

---

## 10. The shopping calculator — `core/calculator/`

Facts, then sums. Layers report usage (`usage.ts`); `stitchPaths.ts` knows how much thread one stitch takes, `islands.ts` finds the
stretches carried without cutting, `fabric.ts` the bases and settings, `skeins.ts` the skeins; `shopping.ts` makes one `ShoppingList`.
Totals, the PDF, the CSV and a project's needs all show that list. In the editor it runs in the worker.

---

## 11. Languages

next-intl; `en` and `uk`, the locale in the address, Ukrainian by default (`i18n/routing.ts`). Texts are in `messages/en.json` and
`messages/uk.json` with the same keys (`ui/messages.test.ts`). `core` and `editor` give keys and values (`ed.toast("toasts.needKey")`);
exporters are handed a translate function. Dates and numbers: `ui/kit/format.ts`, in the app `useFormat` (`ui/common/useFormat.ts`);
lint refuses `toLocaleString` and `Intl` formats elsewhere. Release notes: `core/release/changelog.ts`; help texts:
`ui/help/content.en.ts`, `ui/help/content.uk.ts`.

---

## 12. Tests and guards

`pnpm check` = types, lint, unit tests: before every commit. In a new shell first `eval "$(fnm env)"`.

| Kind | Where | Run |
|---|---|---|
| Unit | beside the code; helpers in `tests/support/` (`editorHarness.ts` is an editor on in-memory storage) | `pnpm test` |
| Contracts | `core/layers/layerContract.test.ts` (every layer), `render/entryKindContract.test.ts` (every kind of entry), `app/api/syncRoutes.contract.sql.test.ts` | with the unit tests |
| Server SQL | `server/*.sql.test.ts`, on an in-process Postgres (`tests/support/pgliteDb.ts`) | with the unit tests |
| Sync | `editor/sync/sync.fuzz.test.ts`: devices, lost answers, offline, at random | with the unit tests |
| End to end | `tests/e2e/`; the account is played by `tests/support/syncServer.ts` | `source scripts/test-env.sh && pnpm test:e2e` |
| Phone, tablet | `tests/e2e/mobile.spec.ts`, `tests/e2e/layout.spec.ts` in a build with the screens on | `pnpm test:e2e:mobile` |
| Pictures | `tests/e2e/looks.spec.ts` (screens), `tests/e2e/parts.spec.ts` (parts), recorded on this computer, not in git | `pnpm exec playwright test looks` |

`scripts/test-env.sh` points every address at nothing: a build or test run can't reach the real database.

### 12.1 Comments
One or two lines on what is exported and on rules the code can't say itself, with the SPEC section. None that repeat the code.

### 12.2 Coverage
Minimums per area in `vitest.config.mts` (`pnpm test:coverage`), for `core`, `editor`, `persistence` and `render`. `ui`, `app`,
`server`, `platform` and `workers` aren't measured. A bug fix comes with the test that failed.

### 12.3 Guards — what fails when a rule is broken
**Ratchets** hold a count per file that may only go down. Never raise one; if code got better, lower it.

| Guard | Keeps |
|---|---|
| `ui/layers.test.ts` + `ui/layers.baseline.json` | per file: `logic` (editor, store, toast, fetch in a `.tsx`), `viewLeaks`, `storeWrites`, `foreignCss`, `rawButtons` (a `<button>` by hand), `disables`, `long` (over 250 lines). Lower: `UPDATE_LAYERS=1 pnpm exec vitest run src/ui/layers.test.ts` |
| `ui/thin.test.ts` | logic markers in components of every folder but the kit, help and landing; the files in `FAT` may not grow, all others have none |
| `ui/testIds.test.ts` + `ui/testIds.baseline.json` | no `testId` disappears |
| `ui/motion.test.ts` | no `@keyframes`, `animation`, hand-timed `transition` or `.animate()` outside the kit; the kit's set keeps to its tokens |
| `ui/parts.test.ts` + `ui/parts.json` | each of the canvas's 102 parts is built, a lane's or not yet; a built one is on `/dev/parts`; a released build has none of that page |
| `ui/textLimits.test.ts` | every text field has a limit |
| `ui/mobile/boundary.test.ts`, `ui/mobile/bundle.test.ts` | phone screens import no laptop page; the editor stays out of their bundle |
| `core/catalog/shippedIds.test.ts` | no colour id that was ever shipped goes away |
| `core/formats/frozenFixtures.test.ts`, `core/formats/xbirdCompat.test.ts` | files of released versions still open |
| `tests/e2e/layout.spec.ts` | nothing moves while a page loads |

**Lint blocks** (`eslint.config.mjs`), in order: levels · browser storage and storage keys only through `core/storageKey.ts`, date formats
only in the kit, the old name only where it's read · no framework in the lower levels · no `persistence` in `ui` · the kit imports
nothing of the app · no raw `<select>`, `<table>`, `role="menu"`… outside the kit · a component that isn't a view takes no value from
`editor` · a view takes neither that nor the platform, a `use*` hook (bar the kit's and `useFormat`), the mode, or a connected part
(`*Section`, `*App`, `RoomDialog`).

---

## 13. Storage, the account and sync

**Where things are kept.** One IndexedDB database per person, `xbird-u-<id>`, or `xbird-guest` signed out
(`persistence/local/ownerDb.ts`); two people's data never mix. It holds two kinds of things, which sync differently:

| | Records (stash, projects, own colours, presets, notes…) | Designs (patterns) |
|---|---|---|
| One is | a small document of a kind in `ITEM_KINDS` (`core/items/items.ts`) | a whole `.xbird` document, with pictures and versions |
| Reached by | `recordStore(kind)` (`editor/sync/recordStore.ts`) | the ports in `persistence/ports.ts`, chosen in `persistence/index.ts` |
| Changed as | **named changes** (`core/changes/registry.ts`): "one skein more", not "4 skeins" | saved whole over a revision |
| Two devices | the waiting changes are redone on the newer copy (`core/sync/rebase.ts`) | the person chooses (`ui/dialogs/LiveConflictDialog.tsx`) |
| Server | `/api/items/[kind]/[id]`, `/api/sync/pull` → table `user_items` | `/api/patterns/[id]` and the routes under it |

**The records engine** (`editor/sync/engine.ts`): a change is written with its outbox entry in one transaction, shown, then sent. A cycle
is pull → merge → push; one tab runs it (a browser lock), the others listen. Every answer is sorted by `core/sync/classify.ts`: done, try
later, conflict, refused (put in Problems, with a way out), or stop. `editor/sync/account.ts` opens and closes the engine as people sign in
and out; `editor/sync/adopt.ts` takes the guest's things into the account.

**Designs** go up after an edit and after every finished cycle (`editor/sync/patternCatchUp.ts`); the pull says which changed elsewhere
(`editor/sync/patternRows.ts`). Two windows on one design: `editor/live/LiveSync.ts`. The installed app downloads everything for offline
use: `editor/sync/backfill.ts`.

**The server runs no rules of merging.** It checks who asks (`server/gate.ts`), cleans the item with its kind's `clean`, and stores it only
over the revision it was made on (`server/sync.ts`), else 409 with its own copy. Tables: `db/migrations/`. Pictures are in object storage
(`server/storage.ts`).

**Compatibility.** `SCHEMA` (`core/sync/schema.ts`) goes up only when old apps would misread the records: they then stop syncing until
updated. An optional field never raises it. A named change can't be renamed or removed: outboxes in the wild hold its name (see
`stash.note`, kept to do nothing). The routes `/api/threads`, `/api/specials`, `/api/presets`, `/api/checks` and `/api/tips` answer apps from
before the records; this app no longer calls them.

**A new kind of one's own things:** a `clean` in `core`, a line in `ITEM_KINDS`, its id in `ENGINE_KINDS` (`editor/sync/account.ts`), a store made
with `recordStore`. No table, no route.

---

## 14. The interface

### 14.1 Hook → view
| File | Does | Never |
|---|---|---|
| `useX.ts` | reads stores, runs commands, returns what the view shows (`XVM`) | JSX; a rule (→ `core`) |
| `XView.tsx` | draws its props; keeps only looks-state (a menu open) | the editor, the platform, a hook that reads a store, a connected part — it gets those as slots |
| `X.tsx`, `XSection.tsx` | joins the two: calls the hook, hands it to the view | anything else |

A page (`XApp.tsx`) calls its hooks once and lays out its sections: `ui/threads/ThreadsApp.tsx` is the pattern. The phone's screens take the
same hooks and lay them out for a thumb.

### 14.2 Shared parts
`ui/kit/` — plain parts, all exported from `ui/kit/index.ts`. `ui/common/` — parts that know the app: lists (`ListHead`, `ListRow`, `Tiles`),
materials (`MaterialPanel`, `UsesList`, `useMaterialList`), pickers (`FabricPicker`, `ColourPickList`, `PatternPicker`), buying (`BuyButtons`,
`useBuyStepper`), the key (`KeyRow`), the sync status. Which to use for what: `UI.md` §1.

A look used by several folders is a file in `ui/common/` that hands out the classes: `pageFrame.ts`, `materialsStyles.ts`, `sideStyles.ts`.
Another feature's `.module.css` is never imported.

### 14.3 Changes and toasts
On the pages: `useChange` (`ui/projects/changes.ts`) shows the change at once, says what it did with Undo, and "Not saved" if it failed. In
the editor: commands and `ed.toast`. Everything that loads goes through `Async` (`ui/common/Async.tsx`).

---

## 15. One feature, end to end: "+ one skein"

Floss ▸ Stash, a press on the amount of DMC 310 — through every level, down and back:

| # | Where | What |
|---|---|---|
| 1 | `ui/threads/InventoryListView.tsx` | the list draws a `ColourStockRow` beside each colour |
| 2 | `ui/stash/StockRows.tsx` | joins the hook and the view |
| 3 | `ui/stash/StockRow.tsx`, `AmountKnob.tsx` | the amount: a button that calls `onStep` from its props (slid: `useAmountColumns` on the laptop, `useAmountLanes` on touch; where to: `slideAim.ts`) |
| 4 | `ui/stash/useStockRows.ts` | `useColourStockRow`: the row's amounts and options; which steps there are is `stepsFor` in `core/stash/stash.ts`, the slide's columns `core/stash/amountSteps.ts` |
| 5 | `ui/stash/useShopActions.ts` | `useStashStep`, `useStashMove` (several at once): words the toast, takes a `snapshot` for Undo, runs it through `useChange` |
| 6 | `editor/stash.ts` | `stashStore.apply("stash.step", id, …)` |
| 7 | `core/changes/stash.ts` | `stashStep`: the rule, pure — one more; never below 0; an empty entry goes |
| 8 | `editor/sync/engine.ts` | runs the change, writes item + outbox entry (`persistence/local/ownerDb.ts`), tells the stores — **the row shows it now** |
| 9 | `persistence/cloud/syncApi.ts` | moments later: PUT with the revision it was made over |
| 10 | `app/api/items/[kind]/[id]/route.ts` | gate, size, `clean` (`server/items.ts`) |
| 11 | `server/sync.ts` | `pushItem`: stored if the revision still holds, else 409 with the server's copy |
| 12 | `core/sync/rebase.ts` | after a 409: "+ 1" is redone on their copy, so two devices adding one each make two |

The tests follow the same steps: the rule in `core/changes/stash.test.ts`, the engine in `editor/sync/engine.test.ts`, the route in
`app/api/syncRoutes.test.ts`, the page in `tests/e2e/stash.spec.ts`. **So a new action on the stash** is a named change (7), a line in a hook (4–5)
and a button in a view (3); nothing between or below changes. The phone's row (`ui/mobile/StashScreen.tsx`) calls the same `useStashStep`.

---

## 16. "I want to change…"

| What | Where |
|---|---|
| A tool, a shortcut, a command | §6 |
| How something is drawn on the chart | `render/theme.ts`, `render/primitives/` |
| What may share a cell | `core/pattern/occupancy.ts` |
| Flips, rotation, mirrors | `core/transform/` |
| The key form | rules `core/pattern/keyEntryDraft.ts`; `ui/dialogs/key-entry/useKeyEntryForm.ts`, `ui/dialogs/key-entry/KeyEntryView.tsx` |
| Row and column numbers | `core/grid/numbering.ts` |
| A chart check | `core/checks/checks.ts`, `ui/side/ChecksPanelView.tsx` |
| Autofill (symbols read off a photo) | `core/matching/match.ts`, `editor/matching/matching.ts` |
| How long versions are kept | `core/snapshots/retention.ts` |
| The PDFs | `core/formats/pdf/chartPdf.ts` (print), `core/formats/pdf/patternKeeper.ts`; settings `core/formats/pdf/printOptions.ts` |
| A thread, bead or fabric catalogue | `core/catalog/data/`, `core/fabrics/data/`; importers in `scripts/catalog/` |
| A chart symbol | `core/symbols/shapes.ts`, then rebuild the font (`scripts/dump-symbols.mjs`, `scripts/build-symbol-font.py`) |
| Who gets what from the stash; what to buy | `core/projects/plan.ts`, `core/stash/shop.ts` |
| A project's materials table | `core/projects/materials.ts` → `ui/projects/useColourTable.ts` → `ui/projects/ColourTableView.tsx` |
| Orders, the queue | `editor/orders.ts`, `editor/queue.ts` |
| My stats, shared pictures | `core/projects/stats.ts`; `render/share/drawShare.ts` |
| Filters and sorting of Floss, Beads, Fabrics | `core/catalog/inventoryView.ts`, `ui/common/useMaterialList.ts` |
| Who may open a page; what a plan allows | `core/nav/pages.ts`; `core/access/access.ts` |
| What the sync status says | `ui/common/useSync.ts`, `ui/common/SyncStatusView.tsx` |
| Signing in and out | `ui/account/useSession.ts`, `ui/account/useSignOut.ts` |
| A colour, radius or duration of the interface | `app/globals.css`; the ten looks `core/looks.ts`, `ui/theme/appTheme.ts` |
| A help answer, a tip | `ui/help/content.en.ts` and its `uk` twin; `core/tips/tips.ts` |

---

## 17. Pictures

A picture is stored **once, by its content**: `ImageRepository` (`persistence/ports.ts`) keeps the file under `img:<hash>`, and records hold
only the id — moving a window never rewrites a photo.

- `editor/images/ImageService.ts` hands out decoded pictures (a small cache) and turns ids into data URLs and back for `.xbird` files.
- Users of it: photo windows (`editor/references/references.ts`), the image behind the chart (`editor/underlay/UnderlayService.ts`, geometry in
  `core/underlay/underlay.ts`), projects' photos (`editor/projects.ts`).
- A picture comes in through `platform/pictures.ts` (TIFF becomes a PNG; HEIC too, where the browser can read it), is never scaled down, and a very large one is asked about
  first (`editor/images/largePhoto.ts`). A PDF's page: `editor/images/pdfPages.ts`.
- Signed in, pictures go up before the records that name them (`persistence/cloud/accountPictures.ts`), within the account's room
  (`editor/room.ts`). What nothing names is removed: on the device after start-up, on the server after a day.
- Previews and shared pictures are drawn, not stored photos: `render/exportChart.ts`, `render/share/`.
