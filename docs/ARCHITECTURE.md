# пташечка (xbird) — Next.js Architecture Plan

> **Partly outdated** (B72: to be rewritten as the last step of [`refactor-plan.md`](./refactor-plan.md), task 9.4).
> The layers the code is moving to, and what each may import: [`refactor-audit.md`](./refactor-audit.md) §6.
> Where this file and the code disagree, the code wins.

> Internal name: **xbird** (package, debug hook `window.__xbird`, file marker). The earlier name `stitchwork` is still
> read wherever it was ever stored — old files, browser keys, the IndexedDB database — see B68 §8.1 and RELEASING.md.

> Status: **plan**, 2026-11-14; built since (v2.0.0). Source of truth for behaviour: [`SPEC.md`](./SPEC.md); what is
> not built yet: [`BACKLOG.md`](./BACKLOG.md).
> Goal: a codebase a person can find their way around in minutes, where each kind of change
> touches a small, predictable set of files.
>
> The initial draft also covers the first backlog features from SPEC §15: #1–#7 (metadata, grid numbering, transforms
> and mirror modes, error detectors, ambiguous marks, selection, snapshots) and the two high-priority drafts
> (fractional stitches §15.13, French knots §15.14). Their groundwork (layers §7.1, transforms, structural undo,
> JSON v4) is built **from the start**. The features themselves are delivered after parity (§15 phases).

---

## 1. Guiding principles

1. **Four levels, one direction.** Code is split into levels; a level may only import from the levels below it.
   The domain (cross-stitch rules, maths, file formats) knows nothing about React, the canvas, Next.js or storage.
2. **The editor is a client app inside a Next.js shell.** Next.js provides routing, i18n, fonts, metadata, and
   later auth/API/DB. The editor itself is browser-only (canvas, pointer events, IndexedDB) and is rendered as a
   single client boundary. We don't force server rendering where it adds nothing.
3. **Registries over `if/else` chains.** Tools, shortcuts/commands, stitch types, key-entry kinds, layers, chart
   checks and shopping calculators are each a list of plain objects. Adding one means adding a file and one line
   to the registry.
4. **Every layer obeys one contract.** Stitches, beads, backstitch, fractional stitches, knots and ambiguous marks
   all implement the same `LayerHandler` (§7.1). Resize, transforms, selection, eraser, picker, counting and
   serialization loop over the layer registry instead of naming layers. A new layer can't be forgotten.
5. **Ports for anything that will change backend.** Saving/loading goes through interfaces. Today they're backed
   by localStorage/IndexedDB; tomorrow by an API + database — with no changes to the editor or UI.
6. **No user-facing strings below the UI level.** Core returns data and message keys, and the UI translates them.
7. **Pixels are configuration.** Every canvas colour, line width and ratio lives in one theme object shared by the
   screen renderer and the PNG exporter.
8. **File format compatibility is sacred.** v1–v3 JSON files load exactly as today. The new app writes JSON v4,
   which only *adds* optional fields, so the old app can still open it (golden tests). OXS round-trips as today.
9. **Everything is undoable.** Whole-chart operations (resize, transforms, key deletion) record structural patches
   instead of wiping history (SPEC §15 groundwork).
10. **Code explains itself; comments are rare.** Short comments only on core public APIs and on non-obvious rules
    (§12.1). We don't maintain a heavily commented codebase.
11. **Tests where they pay off.** Unit tests cover domain logic and regressions, not everything. Coverage minimums
    apply only where tests matter (core 85% lines / 75% branches, key editor services 60%). The UI and wiring are
    excluded from measurement (§12.2).

---

## 2. The levels

```
 ┌──────────────────────────────────────────────────────────────────────┐
 │ L4  app/            Next.js routes, layouts, metadata, i18n wiring    │  thin
 ├──────────────────────────────────────────────────────────────────────┤
 │ L3  ui/             React components, dialogs, panels, hooks          │  presentation
 ├──────────────────────────────────────────────────────────────────────┤
 │ L2  editor/         state store, commands, tools, shortcuts,          │  application
 │     render/         viewport, history · canvas drawing (no React)     │
 ├──────────────────────────────────────────────────────────────────────┤
 │ L1  core/           domain: pattern model, colours, catalog, stitch   │  pure TypeScript
 │                     types, geometry, calculator, file formats         │  (no DOM)
 └──────────────────────────────────────────────────────────────────────┘
   side: persistence/  ports (interfaces) + local adapters  — used by L2
         platform/     browser services: download, file pick, font probe, image decode
         workers/      Web Workers for heavy core functions
         server/       DB, auth, storage — server-only, used by app/api routes
```

**Import rules** (enforced by ESLint, see §12):

| Level | May import from |
|---|---|
| `core` | nothing (only other `core` modules) |
| `persistence`, `platform` | `core` |
| `render` | `core` |
| `editor` | `core`, `render`, `persistence` (ports only), `platform` |
| `ui` | `editor`, `render`, `core` (types + pure helpers), `platform` |
| `app` | `ui`, `i18n` |

So the domain is testable in plain Node, the editor works without React, and the UI can be rearranged freely.

---

## 3. Folder structure

As it is (redrawn from the code 2026-11-30; the first draft of this tree was a plan, and many of its names never
existed). Folders and their main files; tests sit next to the files they test.

```
bohdana-stitch/
├─ messages/                         en.json, uk.json — every interface text (next-intl)
├─ public/                           fonts (symbol and text fonts), help/<locale>/<id>.png (help screenshots), icons
├─ db/migrations/                    001_patterns … 010_presets.sql — Neon Postgres, applied by scripts/db
├─ scripts/                          db/ (migrate), catalog/, help-shots.mjs, symbol font and sheet tools, app icons
├─ src/
│  ├─ app/                           ── L4: routes only ─────────────────────────────
│  │  ├─ [locale]/                   landing (page.tsx), editor/, patterns/, threads/ (Floss), beads/, stitches/,
│  │  │                              help/, check/ (Does your app read it?), account/, stats/, support/, privacy/
│  │  └─ api/                        Route Handlers: account, auth, patterns, pictures, threads, specials, presets,
│  │                                 tips, checks, stats, usage — each calls src/server
│  ├─ i18n/                          next-intl: routing.ts, request.ts, navigation.ts
│  │
│  ├─ ui/                            ── L3: React ────────────────────────────────────
│  │  ├─ EditorEntry.tsx, EditorApp.tsx   the editor, client-only; creates the Editor and mounts the layout
│  │  ├─ layout/EditorLayout.tsx     header | stage | side panel | status bar
│  │  ├─ header/                     Header (Pattern ▾, ☰, 👤), ToolBar, toolbarPrefs, PagesMenu, ShortcutsInfo
│  │  ├─ stage/                      Stage, ChartCanvas, LiveBar
│  │  ├─ side/                       SidePanel (sections + rail), CurrentTool, KeyPanel, Section, panels: References,
│  │  │                              Underlay, Checks, Totals, Fabric, Materials ("This pattern uses"), PatternInfo,
│  │  │                              Versions
│  │  ├─ status/StatusBar.tsx
│  │  ├─ dialogs/                    DialogHost and every dialog: NewPattern, Print, ImageImport, PdfChart, PdfPage,
│  │  │  │                           Straighten, ReplaceKey, KeepPattern, LiveConflict, Changelog, SpecialDraw,
│  │  │  │                           simpleDialogs (resize, extend, go to cell, mirror…)
│  │  │  └─ key-entry/               KeyEntryForm (docked in the side panel), ColourPicker, BlendFinder, SymbolDrawer,
│  │  │                              SpecialPicker (tiles), SpecialEditor (draw your own)
│  │  ├─ threads/                    Floss and Beads pages (ThreadsApp, ThreadList, ColourPanel, ThreadDialog…);
│  │  │                              PatternUsesForm and Presets (New dialog and side panel)
│  │  ├─ stitches/                   the Stitches page (special stitches)
│  │  ├─ home/                       My patterns         landing/   the landing page
│  │  ├─ account/                    account page, sign-in dialog, AccountButton
│  │  ├─ help/                       help pages; content.en.ts / content.uk.ts are the texts
│  │  ├─ guide/, tips/               the quick start guide; the tip of the day
│  │  ├─ references/                 photo windows        readerCheck/   the reader check page
│  │  ├─ stats/, support/, privacy/, install/, theme/
│  │  ├─ common/                     widgets (Modal, Dropdown menus, KeyIcon, Swatch…), Icon, HelpLink, SymbolGlyph,
│  │  │                              SpecialDiagram, specialName, Tooltips, TimeSpent
│  │  ├─ i18n/                       labels.ts — label data → translated text
│  │  └─ hooks/editor.ts             useEditor, useEditorState(selector), useCommand
│  │
│  ├─ editor/                        ── L2: application, no React ─────────────────────
│  │  ├─ createEditor.ts             one Editor: store + services + registries
│  │  ├─ store/editorStore.ts        Zustand vanilla store (§5)
│  │  ├─ actions/                    every change goes through here: paint, keyEntries, pattern, transforms,
│  │  │                              ambiguous, specials, importExport, pdfChart
│  │  ├─ commands/registry.ts        every command (ids the UI, shortcuts and tips use)
│  │  ├─ tools/                      ToolManager + one file per tool: pencil, shapes, fill, eraser, picker, pan,
│  │  │                              select, partial, backstitch, knot, special, autofill
│  │  ├─ history/, selection/, shortcuts/, viewport/, snapshots/, references/, underlay/, images/, live/,
│  │  │                              matching/, checks/, threads/, timer/
│  │  ├─ autosave.ts, library.ts, keepPattern.ts, arrival.ts, serialized.ts, derived.ts, jobs.ts, heavy.ts
│  │  ├─ specialsLibrary.ts          your own special stitches (this browser + account)
│  │  ├─ presetsLibrary.ts           your presets (this browser + account), the last one used
│  │  └─ panelSections.ts, printOptions.ts, tips.ts, usage.ts, readerChecks.ts, startRequest.ts
│  │
│  ├─ render/                        ── L2: drawing, no React ──────────────────────────
│  │  ├─ ChartRenderer.ts, chart.ts, cellBitmap.ts, contentTracker.ts   the chart on screen (cached, tile redraws)
│  │  ├─ exportChart.ts              PNG charts and previews        keyIcon.ts   key-entry icons
│  │  ├─ referenceRenderer.ts, theme.ts
│  │  └─ primitives/                 cells, lineStyles, symbolArt
│  │
│  ├─ core/                          ── L1: domain, pure TS ────────────────────────────
│  │  ├─ pattern/                    types, createPattern, keyEntries, palette, resolve, brands, occupancy, swap,
│  │  │                              fragment, groups, keyView, meta, stats, demo
│  │  ├─ entryKinds/registry.ts      key-entry kinds: thread, combo, bead, back, knot, special — placement and traits
│  │  ├─ layers/                     one handler per layer (registry, dense, partials, points, ambiguous, specials)
│  │  ├─ specials/                   built-in special stitches (builtIn.ts) and their rules (specials.ts)
│  │  ├─ presets/presets.ts          what a pattern uses; built-in presets; cleaning
│  │  ├─ formats/                    json/ (.xbird), oxs/, csv/, xsd/ (Pattern Maker), pdf/ (chart to print, Pattern
│  │  │                              Keeper, How to stitch), pdfChart/ (reading other apps' PDF charts)
│  │  ├─ catalog/                    DMC, Anchor, Madeira, Dimensions, Avrora, CXC, beads; data/; colourInfo
│  │  ├─ symbols/                    symbols, shapes, shapeLibrary, line styles and inks, custom symbols
│  │  ├─ calculator/                 usage, bases and the shopping list (shopping, stitchPaths, islands)
│  │  ├─ labels/keyLabel.ts          structured label parts, not text
│  │  ├─ stitches/, transform/, geometry/, grid/, checks/, matching/, imageToPattern/, underlay/, snapshots/,
│  │  │                              readerCheck/, tips/, usage/, release/, time/, color/
│  │  └─ flag.ts
│  │
│  ├─ persistence/                   ── ports + adapters ──────────────────────────────
│  │  ├─ ports.ts, index.ts          the one place that picks implementations
│  │  ├─ local/                      IndexedDB (patterns, drafts, images), browserLibrary, localChecks
│  │  └─ cloud/                      the account through /api: patterns, pictures, threads, specials, presets, tips,
│  │                                 checks, live patterns, usage
│  ├─ server/                        server-only (API routes): db, auth, roles, limits, storage, live, and one file per
│  │                                 table — patterns, pictures, threads, specials, presets, tips, readerChecks, usage
│  ├─ platform/                      files, images, pdf, fontProbe, themeColours
│  └─ workers/                       jobs.worker (heavy core jobs), imageToPattern, findBlends, straighten
│
├─ tests/                            e2e/ (Playwright), perf/, fixtures/, support/
├─ eslint.config.mjs                 includes the level boundary rules
├─ next.config.ts, playwright.config.ts, playwright.perf.config.ts
└─ vitest.config.mts
```

Unit tests sit next to their files (`specials.test.ts`).

---

## 4. Next.js usage

| Concern | Decision | Why |
|---|---|---|
| Router | App Router: `/[locale]` the landing page, `/[locale]/editor`, and the pages `patterns`, `threads` (Floss), `beads`, `stitches`, `help`, `check`, `account`, `stats`, `support`, `privacy`; `app/api/**` for the account | The locale prefix carries i18n; the editor is one screen, the rest are plain pages (planned as one route at first) |
| Rendering | `layout.tsx` + `page.tsx` are **Server Components**; editor loaded through `EditorEntry` with `dynamic(..., { ssr: false })` | Canvas, pointer, IndexedDB and font probing are browser-only; avoids hydration mismatches; the shell, metadata and messages still come from the server |
| Fonts | `next/font/google` for Fraunces and DM Sans | Self-hosted and no layout shift. The canvas waits for `document.fonts.ready` before probing symbols |
| i18n | `next-intl` (App Router integration, middleware locale detection) | Standard for App Router; messages loaded on the server, client gets only what it needs |
| Styling | CSS Modules per component + CSS variables in `globals.css` | Theme changes in one file; no global class collisions; no utility-class soup in a dialog-heavy UI |
| Metadata | `generateMetadata` in `[locale]/layout.tsx` | Localised title/description |
| Heavy work | Web Workers (`new Worker(new URL('…', import.meta.url))`) for image → pattern and blend finder | `findBlends` is ~120k pair evaluations; image quantisation can freeze the UI |
| Data files | DMC / bead JSON imported statically by `core/catalog` | ~60 KB, needed instantly, cacheable |
| Future server | Route Handlers in `app/api/**`, DB and auth code in `src/server/**` marked `import 'server-only'` | Keeps secrets and DB clients out of client bundles |
| Deployment | Default Node/Vercel output (not `output: 'export'`) | We'll need server routes for login/DB soon. Today it works statically anyway |

What we deliberately **don't** use: Server Actions for editing (the document lives in the browser), React state for
grid cells (too slow), or a component library (the UI is small and custom).

---

## 5. Editor state & data flow

### 5.1 One editor instance
`createEditor()` builds a plain object holding the store, history, viewport, tool manager, shortcut manager,
command registry and persistence services. React receives it through a context. Non-React code (canvas renderer,
shortcuts, tools) uses it directly. This keeps the hot paths free of React re-renders.

### 5.2 Store shape (Zustand vanilla store)
```ts
interface EditorState {
  doc: Pattern;              // the document (layers are typed arrays, mutated in place by actions)
  docRevision: number;       // ++ on every change → renderer & panels subscribe to this
  keyRevision: number;       // ++ when key entries change (key list, palette cache)
  ui: {
    tool: ToolId; momentaryTool: ToolId | null;
    activeEntry: number;     // key index, 0 = none
    partialKind: 'quarter' | 'threeQuarter' | 'petite';   // current kind for the Partial tool (§14.8)
    view: 'color' | 'both' | 'symbols';
    brush: 1|2|3|4|5; override: boolean;
    mirror: 'off' | 'vertical' | 'horizontal' | 'quad';    // cycles (§14.3)
    panelCollapsed: boolean;
  };
  selection: { mask: Uint8Array | null; bounds: Rect | null; floating: Fragment | null };   // §14.6
  checks: { findings: Finding[]; ignored: string[]; current: number; revision: number } | null;  // §14.4, session only
  match: { phase: 'pick'; hover: Rect | null } | { phase: 'review'; block; proposals; unsure; ghosts } | null; // §14.4b
  flash: { cell: number; until: number } | null;                                             // Go to cell, findings
  status: { hoverCell: Cell | null; saveState: SaveState };
}
```
The clipboard lives in the editor instance, **outside** the store, so it survives project switches (§14.6).
Typed arrays are **not** copied into React state. Actions mutate the document and bump a revision number.
React components subscribe with selectors, for example `useEditor(s => s.keyRevision)`. Derived data such as
usage counts and the shopping list is memoised per revision and computed off the pointer path (debounced like today).

### 5.3 History: patches, not snapshots
Today each undo step copies all layers. For a 500×500 pattern that's ~1 MB × 60 steps. The new history stores **patches**:
```ts
type Patch =
  | { kind: 'cells';    layer: LayerId; indices: Uint32Array; before: Uint16Array; after: Uint16Array }
  | { kind: 'items';    layer: LayerId; added: unknown[]; removed: unknown[] }   // segments, knots, partials, ambiguous
  | { kind: 'keys';     before: KeyEntryChange[]; after: KeyEntryChange[] }      // added / edited / deleted entries
  | { kind: 'document'; before: DocumentState; after: DocumentState };           // w, h + all layers (structural)
history.transaction(label, () => { /* actions record patches */ });
```
- A stroke is one transaction. Empty transactions are dropped, which matches "a stroke that changed nothing is not
  an undo step".
- Small edits use `cells` / `items` patches. **Whole-chart operations** (resize, flip, rotate, mirror from centre,
  crop, extend, delete key entry, replace key) use one `document` patch. It holds `w`, `h` and every layer,
  including ambiguous marks, as SPEC §15 groundwork requires. These operations are rare, so a full copy is fine.
- So, unlike the single-file app, **resize and deleting a key entry no longer clear the history**.
  Loading another pattern still starts a fresh history.
- The patch kinds don't name specific layers. `items` patches are applied through the layer's handler (§7.1), so
  knots and partials need no new history code.

### 5.4 Flow of a pencil stroke
```
pointerdown on <ChartCanvas>
  → ToolManager.pointerDown(gridPoint, modifiers)          editor/tools
     → resolves tool (momentary Alt → picker; backstitch entry → backstitch tool)
     → pencil.onPointerDown(ctx)
         → history.transaction → actions.paintCells(cells)  editor/actions
              → core/geometry (brush, mirror) + core/pattern (occupancy rules)
              → store.docRevision++
  → ChartRenderer (subscribed) schedules one rAF redraw     render/
  → KeyPanel / TotalsPanel recompute after 300 ms           ui/ (selectors)
  → autosave debounced 600 ms → persistence DraftStore      editor/autosave
```

---

## 6. Extension points (what you asked to stay easy)

### 6.1 Adding a tool
```ts
// editor/tools/types.ts
export interface Tool {
  id: ToolId;
  icon: IconName;
  labelKey: MessageKey;            // translated in UI
  cursor(ctx: ToolContext): Cursor;
  usesBrush?: boolean;             // shows the brush-size hover square
  appliesTo?(entry: KeyEntry | null): boolean;
  onPointerDown(ctx: ToolContext, p: GridPointer): void;
  onPointerMove?(ctx: ToolContext, p: GridPointer): void;
  onPointerUp?(ctx: ToolContext, p: GridPointer): void;
  onCancel?(ctx: ToolContext): void;                // Esc / tool switch
  drawOverlay?(g: CanvasRenderingContext2D, ctx: OverlayContext): void;  // previews, rubber bands
}
```
**Recipe:** create `editor/tools/myTool.ts` → add it to `tools/registry.ts` (order = toolbar order) → add
`tools.myTool` to `messages/*.json` → optionally bind a key in `keymap.ts`. Toolbar, shortcut help, tooltips and
the help list are generated from the registry.

### 6.2 Adding a shortcut
All actions are **commands**. Buttons, menus and keys call the same command ids.
```ts
// editor/shortcuts/keymap.ts
export const keymap: Binding[] = [
  { keys: 'mod+z',       command: 'history.undo' },
  { keys: 'mod+shift+z', command: 'history.redo' },
  { keys: 'mod+y',       command: 'history.redo' },
  { keys: 'mod+s',       command: 'file.save' },
  { keys: 'p',           command: 'tool.select', args: 'pencil' },
  { keys: 'shift+r',     command: 'tool.select', args: 'filledRect' },
  { keys: '1..9',        command: 'key.selectNth' },
  { hold: 'Space',       command: 'tool.momentary', args: 'pan' },
  { hold: 'Alt',         command: 'tool.momentary', args: 'picker' },
  { keys: 'mod+g',       command: 'view.goToCell' },                         // §14.2
  { keys: 'a',           command: 'ambiguous.toggleAtHover' },               // §14.5
  { keys: 'shift+a',     command: 'ambiguous.next' },
  { keys: 's',           command: 'tool.select', args: 'select' },           // §14.6
  { keys: 'w',           command: 'tool.select', args: 'magicWand' },
  { keys: 'mod+a',       command: 'selection.all' },
  { keys: 'mod+c',       command: 'clipboard.copy',   when: 'hasSelection' },
  { keys: 'mod+x',       command: 'clipboard.cut',    when: 'hasSelection' },
  { keys: 'mod+v',       command: 'clipboard.paste' },
  { keys: 'delete|backspace', command: 'selection.clear', when: 'hasSelection' },
  { keys: 'arrows',      command: 'selection.nudge',  when: 'hasSelection' },    // shift = 10 cells
  { keys: 'enter',       command: 'floating.commit',  when: 'floating' },
  // Esc: first matching binding wins → cancel paste, then deselect, then end backstitch chain
  { keys: 'escape',      command: 'floating.cancel',  when: 'floating' },
  { keys: 'escape',      command: 'selection.none',   when: 'hasSelection' },
  { keys: 'mod+d',       command: 'selection.none',   when: 'hasSelection' },
  { keys: 'escape',      command: 'tool.cancel' },
  // …
];
```
`mod` = ⌘ on macOS, Ctrl elsewhere. `when` names a context flag computed from the store (`hasSelection`,
`floating`, `checksOpen`, …), like VS Code's keybinding contexts. Bindings are tried top to bottom and the first
match wins. That's how one key can do different things in different situations without `if` chains in handlers.

Still open: the key that cycles the partial kind (§14.8). `Q` is free. `ShortcutManager` handles the rules from the spec: ignore keys while typing
in inputs or while a modal is open, release hold-keys on window blur, and ignore auto-repeat for hold bindings.
Commands can be flagged `destructive: '<reason>'`. The command registry then asks the snapshot service for a
snapshot **before** running them (§14.7). A new destructive command gets this protection by adding one field.

**Recipe:** add one line (and a command if it's a new action). The status-bar hint and a future "Keyboard
shortcuts" dialog are generated from the keymap, and later user-customisable keymaps only need to merge a user
override over this list.

### 6.3 Changing the UI layout
`EditorLayout` has named slots (`header`, `stage`, `side`, `status`, `overlays`). Panels are self-contained:
each reads the editor through hooks and takes no props from parents. Moving the key list into a left sidebar,
making panels collapsible/tabbed, or building a mobile layout means editing `EditorLayout` and its CSS only.

### 6.4 Changing the look of the canvas
See §8: one `CanvasTheme` object. The UI chrome uses CSS variables in `globals.css`.

### 6.5 Adding new kinds of stitches ("added crosses")
See §9 for the stitch-type registry, §7.2 for key-entry kinds, and §14.8–14.9 for fractional stitches and knots.
Special stitches (SPEC §15.58) are the worked example of a whole new kind: one entry kind (`special`, placement
`block`), one layer (`core/layers/specials.ts`), one tool (`editor/tools/special.ts`), the key form's picker — and
the "Speed and extension points" notes at the end list what still names kinds. Whether a pattern offers a kind at
all is `core/presets` + `PatternUsesForm` (SPEC §15.63).

### 6.6 Changing how the shopping list is calculated
See §10: usage facts are separate from calculator strategies.

### 6.7 Localization
See §11.

### 6.8 Login and database
See §13.

---

## 7. Core domain notes

- **Types mirror the spec** (SPEC §3), extended with the v4 fields:
  ```ts
  interface Pattern {
    id; name; w; h; count; strands; fabric;
    meta: PatternMeta;                         // §14.1, all fields optional
    grid: GridNumbering;                       // §14.2, default { x0: 1, y0: 1, label: 10, fromCentre: false }
    key: (KeyEntry | null)[];                  // index 0 always null
    blends; combos; customs;
    layers: {
      stitches: Uint16Array;                   // dense, one key index per cell
      beads: Uint16Array;                      // dense
      partials: Map<number, PartialStitch[]>;  // sparse, ≤ 4 per cell (§14.8)
      segments: Segment[];                     // backstitch, half-grid points
      knots: Knot[];                           // French knots, half-grid points (§14.9)
      ambiguous: Set<number>;                  // cell indices (§14.5)
    };
  }
  ```

### 7.1 Layers — one contract for all of them

Every layer has a handler in `core/layers/`. Code that must touch "everything on the chart" loops over
`layerRegistry` and never names a layer:

(The plan's interface below; as built, `core/layers/types.ts` also has `fileField`, `group` and `lines()` — §17 and
"Speed and extension points" at the end.)
```ts
export interface LayerHandler<T = unknown> {
  id: LayerId;                               // 'stitches' | 'beads' | 'partials' | 'segments' | 'knots' | 'ambiguous' | 'specials'
  geometry: 'cell' | 'point';                // cells (by index) or half-grid points (x, y)
  exported: boolean;                         // false for 'ambiguous' — never in PNG/PDF/OXS/CSV
  countsUsage: boolean;                      // false for 'ambiguous'
  // structure
  clone(layer: T): T;
  resize(layer: T, from: Size, to: Size, offset: Point): T;
  transform(layer: T, t: CellTransform, ctx: TransformContext): T;   // flips/rotations; ctx re-points ╱↔╲ entries
  // selection & clipboard
  extract(layer: T, mask: Uint8Array, size: Size): T;
  insert(layer: T, piece: T, at: Point, opts: { override: boolean; keyMap: KeyIndexMap }): T;
  // editing helpers
  eraseAt(layer: T, at: GridPoint, radius: number): Patch | null;
  pickAt(layer: T, at: GridPoint): number;    // key index or 0
  remapKeys(layer: T, map: KeyIndexMap): T;   // delete / replace key entry
  // facts
  usage(layer: T, add: (keyIndex: number, unit: UsageUnit, amount: number) => void): void;
  // persistence (JSON v4 field)
  serialize(layer: T, keyMap: KeyIndexMap): unknown;
  parse(raw: unknown, size: Size): T;
}
```
Benefits:
- **Resize, transforms (§14.3), selection (§14.6), the eraser, the picker, delete key, counting and JSON** each
  become one loop over the registry. Adding knots or partials automatically gets them resize, flips, copy/paste,
  undo and saving.
- **Picker priority** (SPEC §6.2 plus §15.14: knots and backstitch first, then beads, then partials, then stitches)
  is simply the registry order used by `pickAt`.
- The renderer has a matching painter per layer id (`render/primitives`), drawn in a fixed z-order:
  stitches → partials → beads → grid → segments → knots → ambiguous → tool overlays.

### 7.2 Key-entry kinds — `core/entryKinds`

The kinds (`thread`, `combo`, `bead`, `back`, `knot`, `special`) are registry entries — as built
(`core/entryKinds/registry.ts`; the plan had labels and OXS hooks here too, which live in `core/labels` and
`core/formats/oxs` instead):
```ts
export interface EntryKind {
  id: EntryKindId;
  layer: LayerId;                  // where its stitches go
  placement: 'cell' | 'segment' | 'point' | 'block';   // the tool behaviour: brush, backstitch, knot, special
  fields: readonly EntryField[];   // the key form's sections ('colour', 'blend', 'stitchType', 'strands', 'wraps', 'special')
  defaultStrands: number | null;
  group: LayerId;                  // kinds in one group swap on the chart (SPEC §15.61, core/pattern/swap.ts)
  marks: 'symbol' | 'lineStyle';   // a chart symbol, or a line style in a line colour
  leans: boolean;                  // half crosses: a mirrored copy uses a twin entry
  beads: 'none' | 'only' | 'withFloss';
  floss: 'cells' | 'lines' | 'points' | 'none';   // how its floss is counted: labels and the shopping list ask this
}
```
The key form builds its sections from `fields`, and offers only the kinds the pattern uses (SPEC §15.65). The
ToolManager uses `placement` to pick the tool behaviour. So knots — and special stitches — are "one kind + one layer
+ one painter + one tool behaviour".

### 7.3 Other domain notes
- **Key labels are data**:
  `keyLabel(entry) → { kind:'thread', brand:'DMC', code:'310', name:'Black', strands:2, stitchType:'full' }`.
  The UI turns it into "DMC 310 — Black · 2 strands · full cross" in the current language.
- **Catalog**: `catalog.search(kind, query, { series, sort })` holds the matching rules from SPEC §8.1.
  Custom colours come from the pattern, so search takes them as an argument.
- **Formats** are pure `(Pattern) → string` and `(string) → { pattern, report }`. `report` lists simplified items
  as data (`{ code:'oxs.simplified', count: 3 }`) for the UI to translate.
- **Image → pattern** takes `ImageData`-like `{ width, height, data }`, so it runs in a worker or in Node tests.

---

## 8. Canvas appearance — `render/theme.ts`

Everything visual on the canvas becomes a named value. It's used by both the on-screen renderer and the PNG exporter.

```ts
export const defaultCanvasTheme = {
  stageBackground: '#E9E2D5',
  accent: '#B5452F',
  grid: { minor: 'rgba(60,45,30,.22)', minorSymbols: 'rgba(0,0,0,.28)', major: 'rgba(30,20,10,.65)',
          majorEvery: 10, minMinorZoom: 5 },
  symbols: { font: '600 {px}px "DM Sans", system-ui, sans-serif', minZoom: 9,
             scale: { full: .68, half: .56, bead: .5, combo: .5 }, darkInk: '#1d1a16' },
  halfStitch: { colorWidth: .34, symbolWidth: .07, symbolColor: 'rgba(0,0,0,.38)' },
  bead: { outline: 'rgba(0,0,0,.55)', highlight: 'rgba(255,255,255,.85)', shade: -.35, comboScale: .8 },
  backstitch: { baseWidth: .07, perStrand: .035, maxStrands: 4, lightThreshold: 215, darken: -.45 },
  rulers: { size: 26, background: '#F4EFE6', text: '#7A7064' },
  preview: { alpha: .55 },
  partials: { symbolScale: .45, splitLine: 'rgba(0,0,0,.45)' },                   // §14.8
  knots: { radius: .2, outline: 'rgba(0,0,0,.6)', symbolsViewDot: '#1d1a16' },    // §14.9
  ambiguous: { corner: .28, minZoom: 6 },                                         // accent-coloured corner triangle
  selection: { ants: ['#000', '#fff'], dash: [4, 4], floatingAlpha: .8 },
  findings: { ring: 3, ringPadding: .3 },
  flash: { durationMs: 900 },
  export: { chartCell: [16, 24], previewCell: [4, 12], margin: { chart: 40, preview: 16 }, keyColumnWidth: 420 },
} satisfies CanvasTheme;
```
Small appearance changes are a one-line edit. A themes switcher (high contrast, dark stage, print-optimised
export) becomes "pass a different theme object".

---

## 9. Stitch types — `core/stitches` + `render/primitives/stitches.ts`

```ts
// core/stitches/types.ts  (pure: rules + numbers)
export interface StitchType {
  id: StitchTypeId;                // 'full' | 'half' | 'halfb' | …
  labelKey: MessageKey;            // "full cross", "half cross ╱"
  glyph: string;                   // shown on the type picker button: ✕ ╱ ╲
  countsAs: 'full' | 'partial';    // totals row
  oxs: { export: OxsStitchExport; importMatch?: OxsImportMatcher };
}
// render/primitives/stitches.ts  (drawing, keyed by the same id)
export const stitchPainters: Record<StitchTypeId, StitchPainter> = { full, half, halfb };
```
**Recipe for a new cell-sized stitch** (e.g. a petite cross or a "cross + border" variant): add an entry to
`core/stitches/registry.ts`, add a painter, add translations, and add OXS mapping if one exists. The key-entry
dialog, totals, calculator, PNG export and OXS export pick it up automatically.

**Sub-cell stitches** (quarter, three-quarter, petite) and **French knots** don't fit "one stitch type per cell".
They get their own layers (`partials`, `knots`) through the layer contract (§7.1). Details are in §14.8–14.9.

---

## 10. Shopping calculator — `core/calculator`

Facts and sums are separate; the module has no UI and no editor in it (SPEC §15.67).

```ts
// 1. Facts — what the layers report (§7.1): per key entry, units — 'cell', 'quarter' | 'threeQuarter' | 'petite',
//    'segment', 'segmentLength', 'knot', 'special' — and, for stitches on or in cells, the cell (`at`).
export function computeUsage(p: Pattern): UsageReport;          // usage.ts — counts, totals, the key
// 2. What to buy
export function shoppingList(p: Pattern): ShoppingList;          // shopping.ts
//    { threads: { item, stitches, metres, skeins }[]; beads: { item, beads, packs? }[]; settings }
```
- `fabric.ts` — the bases (thickness, their counts, cut or used as it is), the settings with their defaults and
  ranges (`calcSettings`, `cleanSetting`, `SETTING_IDS`), the design / cut / blank sizes.
- `stitchPaths.ts` — one strand through one stitch: front + back in cells, holes, extra mm. The one place the
  geometry lives (the stitch registries have no thread factors any more).
- `islands.ts` — confetti: a union–find sweep over one entry's cells, carry distance 2; typed arrays, one scratch
  array per chart.
- `skeins.ts` — skein length per brand, six strands, whole skeins, metres as shown.
- Runs off the main thread in the editor: the `shopping` job (`workers/jobs.ts`), asked for by `useShopping` only
  while Totals is shown and on the settled revision. Exports (PDF Materials, CSV) call it once each.
- Panel, PDF and CSV all render a `ShoppingList`. A new rule (stitching in rows, a stash) changes `shopping.ts` or
  adds a step; the layers and UI stay.

---

## 11. Localization

- **Library:** `next-intl`. Locale in the URL (`/en`, `/uk`), default `uk` (`localeDetection: false`, so the
  browser language is ignored; `src/i18n/routing.ts`).
- **Messages:** `messages/<locale>.json`, namespaced by area: `header.*`, `tools.*`, `keyDialog.*`, `toasts.*`,
  `export.*`, `stitches.*`, `calculator.*`. All strings from SPEC §13 move here verbatim as `en`.
- **Rule:** `core`, `editor` and `render` never build user-visible sentences. They emit message keys + params
  (`toast({ key: 'toasts.entryDeleted' })`). The UI translates them.
- **Exports with text** (CSV headers, PNG key heading, OXS `name` suffixes) receive a `translate` function as a
  parameter, so files come out in the user's language. OXS technical attributes stay English.
- **Numbers/dates:** `useFormatter()` (Intl) for counts, dates in the Open dialog, inches/cm.
- **Thread names** (e.g. "Black") stay English initially, since that's how the manufacturer publishes them.
  The catalog can add optional `names: { uk: … }` later without code changes elsewhere.
- **Layout:** CSS uses logical properties (`margin-inline-start`), which keeps RTL possible.

---

## 12. Quality: tests and guardrails

| What | Tool | Notes |
|---|---|---|
| Domain logic | Vitest | Geometry, colour maths, occupancy rules, calculator, formats |
| **Golden files** | Vitest | `tests/fixtures/1.json` and `1.oxs`: v3 parse → v4 serialize → parse gives the same pattern; v4 adds only defaulted fields. OXS export snapshot. Shopping list snapshot |
| Layer contract | Vitest | One shared test suite run against **every** registered layer: resize, flip twice = identity, rotate ×4 = identity, extract + insert = identity, serialize + parse = identity. A new layer must pass it |
| Transforms & checks | Vitest | ╱↔╲ re-pointing, corner remapping, near-symmetry on fixtures with planted errors |
| Parity with old app | Vitest | Run the same fixtures through the old `index.html` functions (extracted) and compare outputs during migration |
| Editor flows | Vitest + jsdom | Tool manager, history transactions, shortcut manager |
| UI end-to-end | Playwright | Draw, undo, key dialog, save/open, import/export download, Alt-pick, reference persistence across reload |
| Level boundaries | `eslint-plugin-boundaries` | Fails the build if e.g. `core` imports `react` or `ui` imports `persistence/local/*` |
| Types | TypeScript `strict`, `noUncheckedIndexedAccess` | Typed arrays and key indices are where bugs hide |

All rows above follow the scope limits in §12.2: each row names *what* is worth testing, not a promise to test
everything in that area.

### 12.1 Comments — minimal

- **Where comments go:** a one- or two-line comment on the **public API of core modules and services**: exported
  functions, interfaces and registries in `core/`, `persistence/ports.ts`, and editor services (`history`,
  `ToolManager`, `ShortcutManager`, `SnapshotService`). Say what it does and anything surprising, such as units,
  coordinate systems (cells vs half-grid points) or invariants (key index 0 is always empty).
- **Also allowed:** a short *why* comment where the code can't speak for itself. For example, a domain rule
  ("a bead may sit on a plain stitch, floss + bead needs an empty cell"), a compatibility hack (`14.01` = "28 ct
  over 2"), or a link to the SPEC section (`// SPEC §15.3 direction rule`).
- **Not wanted:**
  - comments that repeat the code (`// increment i`, `// set the name`)
  - JSDoc on every function, parameter and React component
  - comments on UI components, hooks, CSS, or private helpers
  - commented-out code
  - change logs in comments (git has the history)
- **Prefer instead:** clear names, small functions and precise types (`HalfGridPoint`, `KeyIndex`). A type often
  replaces a comment.
- Rough guide: comments well under 10% of lines. If a file needs many comments to be understood, simplify the
  code instead.
- Folder `README.md` files stay limited to the few folders named in §3, a few lines each.

### 12.2 Unit tests — minimal and useful

**Guardrail: coverage minimums per area, measured only where unit tests make sense.** One global number would mix
domain logic with UI code nobody should unit-test, so it's not used as a rule.

| Area | Measured | Enforced minimum (CI fails below) |
|---|---|---|
| `core/**` (formats, geometry, transforms, layers, calculator, checks, retention) | yes | **85% lines, 75% branches** |
| Editor services: `editor/history`, `editor/tools/ToolManager.ts`, `editor/shortcuts/ShortcutManager.ts`, `editor/selection`, `editor/snapshots` | yes | **60% lines** |
| After release 1 (2026-11-15): `editor/tools/**`, `editor/references/**` (**75%**), `editor/viewport/**`, `editor/actions/transforms.ts` (**90%**), `editor/actions/paint.ts` (**80%**) | yes | as listed, lines |
| `render/primitives/**` (stitches, symbols, line styles — against a recording fake canvas) | yes | **60% lines** |
| Rest of `render/**`, `persistence/local/**` | yes | none (canvas/browser adapters, covered by e2e) |
| `ui/`, `app/`, `i18n/`, `platform/`, `workers/`, data JSON, messages | **excluded** | — |

Test helpers live in `tests/support/`: `editorHarness.ts` (`testEditor()` — an editor on in-memory storage with a
one-entry pattern, plus `at`/`point` pointer events and `drag`), `fakeCanvas.ts` (a context that records calls
instead of drawing), `memoryPersistence.ts`, `fixtures.ts`.

- **Minimums, not targets.** Nobody chases 100%. The last 10–15% of a module is usually trivial branches, and
  testing those is exactly the kind of test we don't want. Raise a minimum only when the team decides to, never
  automatically.
- **Excluded code isn't measured**, so there's no reason to write tests for panels, translations or the theme just
  to move a number. Rendering is checked by the e2e screenshot comparison (§15 phase 2), not by unit tests.
- **Whole-project coverage is reported, not enforced.** With this split it should land around 40–50%. That's a
  result, not a rule.
- **Branch coverage in `core`** matters most: occupancy/override, ╱↔╲ direction, OXS mapping and migrations are
  full of cases.
- A new module in `core/` is covered by the rule automatically. A new editor service is added to the list only if
  it holds real logic.
- Phases 0–3 (§15): the `core` minimum applies as soon as a module lands. Editor minimums apply from phase 3.

Vitest config (sketch):
```ts
coverage: {
  provider: 'v8',
  include: ['src/core/**', 'src/editor/**', 'src/persistence/**'],
  exclude: ['**/*.test.ts', 'src/core/catalog/data/**', 'src/editor/store/**', 'src/editor/createEditor.ts'],
  thresholds: {
    'src/core/**': { lines: 85, branches: 75 },
    'src/editor/history/**': { lines: 60 },
    'src/editor/tools/ToolManager.ts': { lines: 60 },
    'src/editor/shortcuts/ShortcutManager.ts': { lines: 60 },
    'src/editor/selection/**': { lines: 60 },
    'src/editor/snapshots/**': { lines: 60 },
  },
},
```

**Test these** (high value: logic that's easy to break and hard to see broken):
- file formats and compatibility: JSON v1–v4, OXS import/export, CSV (golden files)
- geometry and rules: flood fill, Bresenham, occupancy/override, mirror points, ╱↔╲ re-pointing, corner remap
- the layer contract suite (one parameterised suite for all layers, not one file per layer)
- calculator results on fixtures (one snapshot per calculator, not per formula)
- chart checks, using fixtures with planted errors
- history: transactions, empty-transaction drop, structural patches
- snapshot retention (pure function with fake clocks)
- every bug fix gets one regression test

**Don't test these:**
- translations / message files, labels and texts
- React components that only display data, layout, CSS, icons
- the theme object, registries that are plain lists, constants, the DMC/bead data tables
- type definitions, simple getters/setters, thin wrappers around browser or library APIs
  (`downloadFile`, the Zustand store setup, next-intl config)
- framework behaviour (Next.js routing, React rendering)
- the same behaviour at several levels: if core tests cover a rule, editor tests don't repeat it

**Keep tests small:**
- one behaviour per test, named after it (`flips a ╱ half cross into a ╲ entry`)
- use real fixtures instead of large hand-built mocks
- prefer a table of cases (`it.each`) over many near-identical tests
- no tests written only to raise coverage

**End-to-end (Playwright)** stays a short list of critical user journeys (§12 table, about 10–15 specs). It isn't
counted toward the unit-test target.

---

## 13. Ready for login and a database (the plan; built 2026-11-16 — see "Server level" at the end)

**Today** — ports in `persistence/ports.ts`:
```ts
export interface PatternRepository {
  list(): Promise<PatternSummary[]>;             // id, name, w, h, updatedAt, designer (§14.1, shown in Open)
  load(id: string): Promise<PatternFile>;        // JSON v4 document (v1–v3 accepted)
  save(doc: PatternFile): Promise<SaveResult>;
  remove(id: string): Promise<void>;
}
export interface ReferenceRepository { load(patternId: string): Promise<RefWindowData[]>; save(patternId: string, refs: RefWindowData[]): Promise<void> }
export interface DraftStore { load(): PatternFile | null; save(doc: PatternFile): void }
export interface SnapshotRepository {                           // §14.7
  add(s: Snapshot): Promise<void>;                              // { projectId, time, reason, w, h, data, thumb }
  list(projectId: string): Promise<SnapshotSummary[]>;          // without `data`, for the History list
  get(projectId: string, time: number): Promise<Snapshot>;
  removeMany(keys: Array<[projectId: string, time: number]>): Promise<void>;
}
```
Local adapters keep **today's storage keys** (`stitchwork.library`, `stitchwork.current`, IndexedDB `stitchwork/refs`),
so users moving from the single-file app keep their work. Snapshots add the `snaps` store (IndexedDB version 2).

**Later**, without touching `editor/` or `ui/` panels:
1. `src/server/db/` — Postgres via Drizzle. Table `patterns(id, user_id, name, w, h, data jsonb, updated_at)`.
   `data` is the same JSON v4 document. Snapshots can later move to a `pattern_snapshots` table behind the same port.
2. `src/server/auth/` — Auth.js or Better Auth. Session read in `[locale]/layout.tsx` (server) and passed down.
3. `app/api/patterns/route.ts` and `[id]/route.ts` — Route Handlers implementing list/load/save/remove.
4. `persistence/api/` — `ApiPatternRepository` calling those routes; reference photos uploaded to object storage
   (S3/R2), with only their URLs stored in the DB.
5. `persistence/index.ts` — returns API repos when signed in, local ones otherwise. Add a one-time "import your
   browser patterns into your account" flow.

Choices made now so that later step is easy:
- Pattern ids are opaque strings, and new ones use `crypto.randomUUID()`. Old `p…` ids stay valid.
- The JSON document has a `v` field and one reader (`formats/json/parse.ts`), so server and client share one upgrade path.
- `SaveResult` already has room for `conflict` (a newer version on the server).
- The Claude-runtime `window.claude` cloud/downloads hooks are **not** carried over.

---

## 14. Features beyond the original app (SPEC §15) — where each one lives

Each feature below lists its stored data, its modules by level, and its commands/shortcuts. These are the first
ones (§14.1–14.9); later features — the underlay, accounts, PDFs, special stitches, what a pattern uses and its
presets — have their notes in §17, "Server level" and "Speed and extension points" at the end, and §16's map. Shared
groundwork used by several of them:

| Groundwork | Module | Used by |
|---|---|---|
| Layer contract | `core/layers` (§7.1) | 14.3, 14.5, 14.6, 14.8, 14.9, resize, eraser, picker, JSON |
| Transform helpers | `core/transform` | 14.3 transforms + mirror modes, 14.4 near symmetry, 14.6 flip/rotate selection |
| Structural undo | `editor/history` `document` patch (§5.3) | 14.3, 14.6 crop, resize, delete key |
| JSON v4 | `core/formats/json` | 14.1 `meta`, 14.2 `grid`, 14.5 `amb`, 14.8 `part`, 14.9 `knots` |
| Context-aware shortcuts | `editor/shortcuts` `when` (§6.2) | 14.6 Esc/Enter/arrows, 14.5 `A` |
| Destructive-command hook | `editor/commands` `destructive` flag | 14.7 snapshots before risky operations |

**JSON v4** (`formats/json`): `serialize` always writes `v: 4`. `parse.ts` accepts v1–v4 and upgrades older
documents as it reads them (missing fields get defaults; development files with special stitches as `stamp` too). New fields:
`meta`, `grid`, `amb` (sorted cell indices), `part` (`[[i, kind, c, k], …]`), `knots` (`[[x, y, k], …]`). The
single-file app ignores unknown fields when opening v4. But if you re-save from the old app, those fields are lost.
The Save to file dialog should mention this during the transition.

### 14.1 Pattern metadata — priority one (SPEC §15.1)
- **Data:** `pattern.meta: PatternMeta` (`core/pattern/meta.ts`). All optional strings: designer, publisher, source,
  sourceYear, sourceRef, copyright, notes, instructions, mappedBy, mappedDate. JSON v4 `meta`.
- **UI:** the side panel's Pattern info section (`ui/side/PatternInfoPanel.tsx`; first planned as a dialog by the name). Labels for every field come from messages.
- **Exports:** `formats/oxs` writes and reads `author`/`copyright`/`instructions`. `formats/csv` appends a "Pattern
  info" block at the end. `render/exportChart` adds the `Designer · ©` line under the key heading. The PDF cover
  (SPEC #10) will read the same object.
- **Persistence:** `PatternSummary.designer`, so the Open list can show it without loading the whole document.
- **Command:** `pattern.editInfo`.

### 14.2 Grid numbering + Go to cell (SPEC §15.2)
- **Data:** `pattern.grid = { x0, y0, label: 10 | 5, fromCentre }`, JSON v4 `grid`.
- **Core:** `core/grid/numbering.ts` is the **only** place that turns indices into paper numbers and back:
  `columnLabel(i)`, `rowLabel(i)`, `majorLineOffset()` (so major lines align with the numbering) and
  `parseCellRef("12, 40") → cell | error`.
- **Users:** `render/primitives/rulers.ts`, `ui/status/StatusBar`, `render/exportChart`, `render/referenceRenderer`
  (grid read-out), `GoToCellDialog`. Nobody else does `x + 1`.
- **UI:** numbering controls in `FabricPanel`. **Command** `view.goToCell` (mod+G) opens `GoToCellDialog`, then
  `viewport.centreOn(cell)` and `store.flash` (painted by `overlays.ts`).

### 14.3 Whole-chart transforms & mirror modes (SPEC §15.3)
- **Core:** `core/transform/cellTransform.ts` defines `CellTransform` (flipH, flipV, rot90cw, rot90ccw, rot180,
  translate). It maps cell indices and half-grid points and gives the new size. `direction.ts` holds the rules:
  ╱↔╲ for flips and 90° turns (none for 180°), and corner remapping for partials (TL↔TR on flipH, …).
- **Half-cross re-pointing:** `TransformContext.repoint(keyIndex)` uses `keyEntries.findOrCreateTwin()` to find an
  entry with the same colour and strands and the opposite direction, or creates one with the next free symbol.
  It collects a report (`{ code: 'transform.newTwins', count }`) for the toast.
- **Editor:** `actions/transforms.ts`. Each operation is **one `document` patch** and a destructive command
  (snapshot first). It applies `layerHandler.transform` to every layer, so beads, backstitch, knots, partials and
  ambiguous marks all move.
- **Mirror from centre / Crop to content / Extend canvas:** also in `actions/transforms.ts`. Mirror from centre
  = extract the source half (`fragment.ts`) + transform + insert. Crop and extend = `layerHandler.resize` with an offset.
- **Mirror drawing modes:** `ui.mirror` cycles off → vertical → horizontal → quad (command `draw.cycleMirror`).
  `core/geometry/mirrorPoints(cell | point, mode, size)` returns the mirrored copies. Painting actions apply the
  same entry to them (half crosses keep their direction, SPEC §15.3 as revised 2026-11-14). Guides: `overlays.ts`.
- **UI:** `header/TransformMenu`, `MirrorFromCentreDialog` (with confirm when the target isn't empty), `ExtendCanvasDialog`.

### 14.4 Chart checks (SPEC §15.4, implemented 2026-11-16)
- **Core:** `core/checks/checks.ts` — `findHoles`, `findLoneStitches`, `findNearSymmetry`, `runChecks(pattern,
  options)` → `Finding { id, check, cells, axis? }`. Pure, linear in cells (symmetry × 21 candidate axes).
- **Editor:** `editor/checks/checks.ts` keeps `state.checks` (findings, ignored ids, current index, the
  `docRevision` of the run — a different revision means "the chart changed"). Commands `checks.run / go / next /
  prev / ignore / close`; going to a finding uses `viewport.centreOn` (centre + flash).
- **Render:** `ChartScene.checks` — thin accent boxes on every finding's cells, a ring around the current one.
- **UI:** `ui/side/ChecksPanel.tsx`, a remembered `Section`; options in `localStorage` `stitchwork.checks`.
- **Adding a check** = a function in `core/checks/checks.ts`, an option, a group name in `checks.group.*`.

### 14.4b Symbol matching in a block (SPEC §15.11, implemented 2026-11-16)
- **Stored:** `Pattern.samples` — learned examples per entry identity (`sampleKey` = `t|src|st`), base64 20 × 20
  grey patches, the newest 8 each. Optional in .xbird (no version bump), checked by `cleanSamples`; not in undo.
- **Core:** `core/matching/match.ts` — `blockAt` (block between heavy lines, follows the numbering),
  `blockImageRect` + `cellPatches` (cut cells out of the photo through `gridToImage`), `matchBlock` (normalised
  cross-correlation, ±2 px shifts, sure/unsure/blank), `learn` / `libraryExamples`, `encodePatch` / `decodePatch`.
- **Platform:** `greyRegion(img, rect)` in `platform/images.ts` — the only canvas read.
- **Editor:** `editor/matching/matching.ts` keeps `state.match`. `ToolManager` routes clicks to `pickBlock` and
  hover to `hoverMatching` while it is on (panning still works). `reviewBlock(ed, block, patches)` is the testable
  part (learns, matches, builds the ghost pattern). Commands `match.toggle` (Shift+F) / `match.accept` (Enter) /
  `match.decline` (Esc). Edit mode of the image, removing it, or loading a pattern ends the mode.
- **Render:** `ChartScene.match` — the block outline (dashed while picking) and the ghosts drawn like floating
  content at half alpha. **UI:** `MatchBar` in `ui/stage/Stage.tsx`, positioned with `viewport.toScreen`.

### 14.5 Mark cell as ambiguous (SPEC §15.5)
- **Data:** layer `ambiguous` (a `Set<number>`; JSON v4 `amb` as a sorted array). Its handler has `exported: false`
  and `countsUsage: false`, and `pickAt` always returns 0. Occupancy ignores it. So it **can't** leak into
  exports, totals, the picker or painting. That's enforced by the layer flags, not by remembering.
- Resize, transforms, selection moves and undo work for free through the layer contract.
- **No footprint:** no toolbar/tool registry entry. Only keymap lines (`A` → `ambiguous.toggleAtHover`,
  `Shift+A` → `ambiguous.next`), the overlay painter (corner triangle at `z ≥ 6`, theme `ambiguous`), the hover
  label in the status bar, and `status/AmbiguousStatus`, which renders **only when N > 0** (with a "Clear all"
  popover → `ambiguous.clearAll`).

### 14.6 Selection, copy/paste, move, flip/rotate (SPEC §15.6)
- **Core:** `core/pattern/fragment.ts`
  ```ts
  interface Fragment {
    size: Size; mask: Uint8Array;                 // cells covered
    layers: Partial<Record<LayerId, unknown>>;    // produced by each handler's extract()
    keys: KeyEntry[]; blends; combos; customs;    // only what the fragment uses, so it can travel between projects
  }
  extractFragment(p, mask) / insertFragment(p, f, at, { override }) → patch
  ```
  Backstitch extract keeps segments whose **both** endpoints are inside the selection outline (segments handler).
  Pasting into another project builds a `KeyIndexMap` with `sameKey`, appending missing entries with their
  blends, combos and customs.
- **Editor:** `selection/selection.ts` (mask + bounds; marquee, add with Shift, magic wand contiguous / all-of-key),
  `selection/floating.ts` (follows pointer/arrows, flip/rotate via `core/transform`, commit = one undo step,
  respects Override, ignores mirror mode), and `selection/clipboard.ts` (in-memory and kept across project switches;
  optional JSON copy to the system clipboard through `platform/clipboard`).
- **ToolManager rule:** while a fragment is floating, pointer events go to the floating controller first, then to
  the active tool.
- **Tools:** `select.ts` (`S`) and `magicWand.ts` (`W`). **Commands:** `selection.all/none/clear/nudge/flipH/flipV/
  rotate/replaceKey/cropToSelection`, `clipboard.copy/cut/paste`, `floating.commit/cancel` (keymap in §6.2).
- **UI:** `stage/SelectionActions` (small floating bar with flip/rotate/delete/replace), `ReplaceKeyDialog`;
  marching ants in `overlays.ts`.

### 14.7 Automatic snapshots — minimal versioning (SPEC §15.7)
- **Persistence:** `SnapshotRepository` port (§13) + `indexedDbSnapshotRepository.ts`. `local/indexedDb.ts` upgrades
  the `stitchwork` database to version 2 and adds the `snaps` store, key `[projectId, time]`, value
  `{ time, reason, w, h, data, thumb }`.
- **Core:** `core/snapshots/retention.ts`, a pure function `pick(snapshots, now) → toDelete` (last 10, hourly for
  24 h, daily for 14 days, cap ~50). Fully unit-tested with fake clocks.
- **Editor:** `snapshots/SnapshotService.ts`
  - Timer: every 5 minutes, only if `docRevision` changed since the last snapshot.
  - **Before destructive commands**: the command registry calls `snapshotService.before(reason)` for every command
    with `destructive` set (delete key, resize, transforms, mirror from centre, Open, New, file/OXS import,
    image → pattern, later brand conversion). New destructive commands are covered by setting that one field.
  - Thumbnail: `render/exportChart` in preview mode at a small cell size.
  - Quota errors: drop the oldest and retry once.
- **UI:** the side panel's **Versions** section (`ui/side/VersionsPanel.tsx`; first planned in an Open dialog) (`time · reason · W×H` + thumbnail). **Restore** snapshots
  the current state first, then loads the chosen one with the same project id. Reasons are message keys, so the
  list is translated.

### 14.8 Fractional stitches — quarter, three-quarter, petite (SPEC §15.13)
SPEC §15.13 still has open questions. The architecture keeps the stored data independent of most answers:
- **Data:** layer `partials`, sparse `Map<cellIndex, PartialStitch[]>` with `{ kind: 'quarter' | 'threeQuarter' |
  'petite', corner: 0..3 (TL, TR, BR, BL), key: number }`. JSON v4 `part: [[i, kind, c, k], …]`. This is the SPEC's
  recommended model: stitches, not areas, and 1:1 with OXS `<partstitch>`.
- **Kinds:** `core/stitches/partialKinds.ts` registry. Each kind has its corner geometry (for drawing and
  hit-testing), allowed combinations within one cell, and an optional OXS
  mapping (petite may have none, so export skips it and reports it).
- **How the open questions map to code:**

  | SPEC question | Where the decision lands | Cost of either answer |
  |---|---|---|
  | Q1 kind on the cell vs on the key entry | `PartialStitch.key` points at the colour's cross entry (cell-level kind). If you decide "on the entry", add an `EntryKind` `partial` instead. The layer data stays the same | small |
  | Q2 which kinds in v1 | entries in `partialKinds.ts` | one registry line each |
  | Q3 placement feel | `tools/partial.ts` (nearest corner via `core/geometry/nearestCorner`, kind from `ui.partialKind`, cycle key TBD) | local to the tool |
  | Q4 coexistence with full/half | `core/pattern/occupancy.ts`, the only place with "what may share a cell" rules | local |
  | Q5 erase / pick / fill | `layers/partials.ts` `eraseAt` (corner under pointer; brush > 1 clears cells) and `pickAt`; fill only targets its own layer | local |
  | Q6 rendering | `render/primitives/partials.ts` + theme `partials` | local |
  | Q7 counting | `usage()` reports `quarter` / `threeQuarter` / `petite` units; totals panel formatting | local |
  | Q8 transforms | `core/transform/direction.ts` corner remap | already designed |
  | Q9 OXS | `formats/oxs`: `<partstitch>` with directions and `palindex1/2`. Replaces today's "simplified" path in import | local |

### 14.9 French knots (SPEC §15.14)
- **Data:** layer `knots`, `Knot = { x, y, key }` with half-grid coordinates (JSON v4 `knots: [[x, y, k], …]`).
  New `EntryKind` `knot` with fields `colour | blend`, `strands`, `wraps` (1–3) and an optional `symbol`.
- **Placement:** `placement: 'point'` → `tools/knot.ts` is used whenever the active entry is a knot (pencil places
  one; dragging places one per half-unit passed; never two on the same point; override off = no second knot on an
  occupied point). Snapping is a function on the entry kind (`snap: 'halfGrid'`), so the SPEC Q2 answer "free
  placement" is a one-line change.
- **Layer handler:** `eraseAt` uses the eraser radius. `pickAt` runs before beads and stitches (registry order,
  §7.1). Transforms and mirror move knots like backstitch points.
- **Rendering:** `render/primitives/knots.ts`, drawn above backstitch. In symbol view it draws a black dot, or the
  symbol if the entry has one (SPEC Q1 is just whether the dialog shows the `symbol` field).
- **Totals / calculator:** `knot` usage unit; floss per knot from its wraps (`stitchPaths.knotPath`).
- **OXS:** `<object objecttype="knot">` export and import, replacing today's "simplified" path.
- **Open questions** Q3 (point-placed beads) and Q4 (long stitches, lazy daisies) fit the same model. Point beads
  = a `point` placement option for the bead kind plus a points layer. Long stitches / lazy daisies = new entry kinds
  with `placement: 'segment'` and their own painter. Neither needs structural changes.

---

## 15. Migration plan

The groundwork for §14 is built **in the first phases**, even though the features come later. Retrofitting the
layer contract or structural undo after parity would mean rewriting half of `core` and `editor`.

| Phase | Deliverable | Done when |
|---|---|---|
| 0 | Repo setup: Next.js + TS strict, ESLint boundaries, Vitest, Playwright, next-intl with `en` | CI green on an empty app |
| 1 | `core/`: catalog JSON extracted, colour maths, pattern model, **layer contract**, **transform helpers**, geometry, formats (**JSON v4**), calculator | Golden tests pass on `1.json` / `1.oxs`; outputs match the old app; layer contract suite green |
| 2 | `render/` + theme: screen renderer and PNG export | Screenshot comparison of the chart matches the old app at several zooms |
| 3 | `editor/`: store, history (**with `document` patches**), viewport, tools, commands (**with `when` + `destructive`**), shortcuts, autosave, local persistence | Editor drivable from tests without React |
| 4 | `ui/`: layout, panels, dialogs, reference windows, drop zone, toasts | Full SPEC parity checklist ticked (one checkbox per SPEC section) |
| 5 | Polish: workers for heavy jobs, `uk` translation, accessibility pass (focus, labels) | Lighthouse a11y ≥ 90; no UI freeze on 400-wide image import |
| 6 | §14.1 metadata + §14.2 grid numbering / Go to cell | Fields round-trip through JSON v4 and OXS; numbering used everywhere |
| 7 | §14.3 transforms & mirror modes | Flip/rotate identity tests; twins toast; one undo step each |
| 8 | §14.5 ambiguous marks + §14.4 error detectors | Marks never appear in exports (test); planted-error fixtures found |
| 9 | §14.6 selection, clipboard, floating paste | Cross-project paste maps keys; Esc/Enter priority tests |
| 10 | §14.7 snapshots | Retention tests; restore after resize / New works |
| 11 | §14.8 fractional stitches, §14.9 French knots — **after SPEC §15.13/§15.14 questions are answered** | OXS partstitch/knot round-trip; layer contract suite green for both layers |
| 12 (later) | Login + DB per §13 | — |

Until phase 4 is finished, `index.html` stays the working product.

---

## 16. Quick map: "I want to change…"

| Change | Where |
|---|---|
| A tool's behaviour | `editor/tools/<tool>.ts` |
| Add a tool | new file in `editor/tools/` + `tools/registry.ts` + messages |
| A keyboard shortcut | `editor/shortcuts/keymap.ts` |
| Grid/symbol/bead look on canvas | `render/theme.ts` |
| Buttons, panels, colours of the UI | `ui/**` component + its `.module.css`, tokens in `app/globals.css` |
| Panel placement | `ui/layout/EditorLayout.tsx` |
| A new stitch type (full, half…) | `core/stitches/registry.ts` + `render/primitives/cells.ts` + messages |
| Shopping list rules | `core/calculator/` (`shopping.ts`, `stitchPaths.ts`, `fabric.ts`) |
| A text / translation | `messages/<locale>.json` |
| OXS import/export | `core/formats/oxs/` |
| Where patterns are saved | `persistence/index.ts` (+ a new adapter) |
| DMC / bead data | `core/catalog/data/*.json` |
| A new layer (something new on the chart) | `core/layers/<layer>.ts` + `layers/registry.ts` + painter in `render/primitives` |
| A new key-entry kind | `core/entryKinds/registry.ts` (+ layer and tool behaviour if it places differently) |
| A chart check | `core/checks/checks.ts` (+ `editor/checks/checks.ts` to run it) + `ui/side/ChecksPanel.tsx` + messages |
| Pattern info fields | `core/pattern/meta.ts` + `ui/side/PatternInfoPanel.tsx` + messages |
| Column/row numbering | `core/grid/numbering.ts` |
| Flip / rotate / mirror rules | `core/transform/` |
| Which operations create a snapshot | `destructive` flag on the command in `editor/commands/registry.ts` |
| Snapshot retention | `core/snapshots/retention.ts` |
| Fractional stitch kinds | `core/stitches/partialKinds.ts` + `render/primitives/cells.ts` |
| What may share a cell | `core/pattern/occupancy.ts` |
| What kinds may swap on the chart | `core/pattern/swap.ts` (groups in `core/entryKinds/registry.ts`) |
| A built-in special stitch | `core/specials/builtIn.ts` (+ its names in messages `specials.<id>`) |
| What a pattern uses; the New dialog's presets | `core/presets/presets.ts`, `ui/threads/PatternUsesForm.tsx`, `ui/threads/Presets.tsx` |
| Which kinds the key form offers | `ui/dialogs/key-entry/KeyEntryForm.tsx` (from the pattern's `no…` flags) |
| The PDF's How to stitch page | `core/formats/pdf/howTo.ts` |
| Something kept in the account | migration in `db/migrations/` + `server/<thing>.ts` + `app/api/<thing>/` + `persistence/cloud/account<Thing>.ts` + a library in `editor/` (see `specialsLibrary.ts`, `presetsLibrary.ts`) |
| A help answer or its picture | `ui/help/content.{en,uk}.ts`; pictures `scripts/help-shots.mjs` |

---

## 17. Implementation notes (first build, 2026-11-14)

Decisions taken while implementing this plan. Each one lives in the single place named here.

**Draft features (SPEC §15.13–15.14) follow the spec's proposals; revisit when the open questions are answered**
- Fractional stitches: kind stored per cell, pointing at the colour's cross-stitch entry (Q1). Kinds: quarter,
  three-quarter, petite (Q2). Placement: Partial tool, nearest corner, `Q` cycles the kind (Q3). Sharing rules
  (Q4) use an 8-slot cell model — `core/stitches/partialKinds.ts`, `core/pattern/occupancy.ts`.
- OXS: three-quarters ↔ `<partstitch>` (direction 2 = split along ╱, 1 = along ╲); quarters, petites and knots are
  `<object>`s with Stitchwork-specific types. **Unverified against real files** — `core/formats/oxs/`.
- Knots: half-grid points, optional symbol, wraps 1–3; thread = a knot's path × strands —
  `core/calculator/stitchPaths.ts` (SPEC §15.67).

**Small departures from the single-file app**
- Key-entry edits and deletions, resize and transforms are undoable.
- No 240 000-character limit on library saves; a full browser storage shows a toast instead.
- New shortcuts: `M` cycles mirror drawing, `Q` cycles the partial-stitch kind.
- File names keep non-Latin letters (e.g. Ukrainian pattern names).
- The header's file actions live in one **Menu ▾** (formerly File ▾).

**Code-level notes**
- v1 → v4 migration lives in `core/formats/json/parse.ts` (only v1 needs real migration) instead of a separate
  `migrations.ts`.
- Mirror drawing and Mirror from centre reuse the same key entry (half crosses keep their direction, no new
  entries); only Flip and Rotate re-point half crosses to opposite-direction entries.
- Backstitch symbols are line styles (SPEC §2.5): the ids live in `core/symbols/lineStyles.ts` and are stored in
  `KeyEntry.sym` as `line:<name>`; `nextSymbol`/`symbolsFor` pick by entry kind and `fixEntrySymbols` repairs
  older files. Drawing is `render/primitives/lineStyles.ts`; strand thickness is `strandFactor` with
  `theme.backstitch.strandFirst`/`strandStep`. Adding a style = one id in core + one drawing entry in render.
- Hand-drawn symbols: `core/symbols/customSymbol.ts` (encode / decode / `customShape`; a cut-out becomes `holes` on
  the parts drawn before it — the canvas clips them out, `SymbolGlyph` uses nested SVG clip paths); `shapeSymbol()` returns
  them like built-in shapes, so the canvas, `SymbolGlyph` and exports need no special case; `fixEntrySymbols`
  accepts the ones that parse. UI: `ui/dialogs/key-entry/SymbolDrawer.tsx`. Key list view: `core/pattern/keyView.ts`
  (search, sort, group — pure) used by `ui/side/KeyPanel.tsx`.
- Chart symbols (SPEC §2.5, 2026-11-15): shapes are `sym:<name>` in `KeyEntry.sym`, defined once as 24×24 SVG path
  data in `core/symbols/shapes.ts` (`fill`/`stroke` parts, optional half clip, a Unicode `text` for CSV). The canvas
  draws them with `render/primitives/symbolArt.ts` (`Path2D`, cached, white halo like text symbols), the interface
  with `ui/common/SymbolGlyph.tsx`. Adding a shape = one entry in `shapes.ts`, or an `<svg>` in
  `scripts/symbol-sheet.txt` and re-running `scripts/symbols-from-svg.py` (it bakes transforms, turns masks into
  even-odd outlines with shapely, and holds the skip list, groups and text stand-ins). Parts may carry their own
  box size, stroke width, cap, join and fill rule; each shape is `basic` or `decorative` (picker groups). Old characters are mapped by
  `upgradeSymbol` on parse; `fixEntrySymbols` gives unknown or duplicate ones the next free symbol.
- Chart checks (SPEC §15.4) were removed on 2026-11-14 for a redesign: no `core/checks`, `editor/checks` or panel.
  Nothing is left in the UI. A new design should come back as a
  core module (pure functions over a `Pattern`) + an editor session + a side-panel section, like before.
- The main toolbar is `ui/header/ToolBar.tsx`; the header measures whether everything fits on one row and otherwise
  gives the toolbar its own row (`useStacked`). `ui/side/CurrentTool.tsx` is the "Drawing with" card; it and the
  canvas share `resolveTool` (`editor/tools/registry.ts`), and shortcut labels come from `shortcutLabel` (keymap).
- App name and icon: `app.brand` / `app.title` messages and `src/app/icon.svg` (Next's icon file convention; the header shows it from `/icon.svg`).
- Saving: `editor/autosave.ts` writes the draft after each change and the library once a minute when changed
  (`markSaved` after opening from the library or a manual save).
- Stitch highlighting: `highlight` in the store, `ChartScene.highlight`; `ChartRenderer.draw` paints the other
  entries at `theme.highlight.dimAlpha`, then the highlighted one.
- Pattern file extension: `PATTERN_EXT` (`xbird`) in `editor/actions/importExport.ts`; export format id `"pattern"`.
  Reading tells OXS from our format by content, so `.json` files from earlier versions still open.
- Quick-start guide (SPEC §9.8): `ui/guide/Guide.tsx` — steps list (ids, `data-guide` targets, menu paths as message
  keys), texts in the `guide` namespace; `guideOpen` in the store, command `help.guide`.
- Tours & tips: `TOURS` in `ui/guide/Guide.tsx` (intro + feature tips); store `guide` (tour on screen) and
  `pendingTip` (set by `UnderlayService.addFromFile` / `ReferenceService.add`, shown once when unblocked).
- Releases: `src/core/release/changelog.ts` (notes + `compareVersions`), `ui/dialogs/ChangelogDialog.tsx`
  (`WhatsNewOnUpdate`), version via `NEXT_PUBLIC_APP_VERSION` from package.json (`next.config.ts`).
  .xbird format: `XBIRD_VERSION` (serialize.ts), `upgradeFile` + `XBIRD_MIGRATIONS` (parse.ts), fixture guard
  `tests/fixtures/xbird-v1.xbird`. Procedure and compatibility rules: `.claude/skills/release/RELEASING.md`.
- Side panel width: `ui/layout/EditorLayout.tsx` (`--side-w`, drag handle, `localStorage`).
- Shortcut help: `ui/header/ShortcutsInfo.tsx` builds its list from `KEYMAP` via `shortcutLabels`/`formatKeys`, so
  a new binding only needs a row there.
- Tooltips: elements keep plain `title` attributes; `ui/common/Tooltips.tsx` (mounted once) shows them after
  600 ms instead of the browser's own delay.
- Menus: `Dropdown` in `ui/common/widgets.tsx` takes `MenuItem[]` (actions, `"-"` separators, nested `items` for
  submenus, optional `hint` line). The File menu is defined in `ui/header/Header.tsx`.
- Underlay zoomed-in edit frame (SPEC §15.15): `frameNeeded`, `frameHandleAt`, `resizeRect`, `scaleAround` in
  `core/underlay/`; `UnderlayService.frame()` (screen px; `underlayFrame` in the store once resized, reset when edit
  mode turns on), pin-and-stretch in `pointerMove`, own undo stack (`underlay.undo`, bound to mod+z in
  `underlayEditing`); `ViewportService.visibleGrid()` / `centreOnScreen()`; drawn by `ChartRenderer.drawEditFrame`.
  The old floating pad and `FloatingPanel` were removed.
- Underlay rotation: `rotation` on `UnderlayData`; core `imageToGrid` / `gridToImage` / `toLocal` / `pinImagePoint` /
  `rotateUnderlay` / `turnedBounds` (every geometric change ends by pinning the image pixel that must stay put);
  `UnderlayService.rotateButtons()` / `rotate()` / `setRotation()`; drawing via `turnAround` in `render/chart.ts`.
- Small dialogs share `ui/dialogs/simpleDialogs.tsx`; the key-entry form has its own folder.
- Key-entry form (2026-11-15): not a modal — `keyForm` in the store (`Editor.openKeyForm`/`closeKeyForm`, commands
  `key.add`/`key.edit`), rendered by `ui/side/SidePanel.tsx` in place of the panel's sections, so the chart and
  reference windows stay usable. `ui/dialogs/key-entry/KeyEntryForm.tsx`: every colour (single floss, each floss of
  a blend, a combo's floss and bead) is one "colour line" with its own strands; the one `ColourPicker` below fills
  the highlighted line (Enter in its search picks the exact code or top match, then moves to the next line).
  `BlendFinder.tsx` is the folded blend suggester. `data-no-shortcuts` on the form keeps app shortcuts off while
  focus is inside it (`inField` in `ui/EditorApp.tsx`).
- Deleting (2026-11-15): one look everywhere — `DeleteButton` (red bin icon, `label` names what it deletes) and
  `ConfirmDelete` (red confirming button) in `ui/common/widgets.tsx`. Every delete asks first and names what goes:
  key entries (used or not, `key.requestDelete` → `DeleteEntryDialog`), saved patterns (inline confirm), reference
  windows (closing deletes the picture) and their marks, the underlay, all "?" marks. Erasing and deleting a
  selection stay unconfirmed: they are drawing edits and undo with Ctrl/⌘+Z.
- Tooltips: the element with the closest `title` wins, so buttons inside a titled row show their own names.
- Work time (SPEC §15.17): `core/time/workTime.ts` (`workGap`, `splitDuration`), `editor/timer/WorkTimer.ts`
  (fed by capture-phase pointer/key/wheel listeners in `ui/EditorApp.tsx`), `Pattern.spent`, shown by
  `ui/common/TimeSpent.tsx`.
- Versions in .xbird (SPEC §15.7): `patternFile()` in `editor/actions/importExport.ts` builds the whole file;
  `SnapshotService.exportFile`/`importFile`; `cleanVersions` in `core/formats/json/parse.ts`. Version times are
  kept unique per session (they are the storage key).
- `window.__xbird` is the editor instance — a deliberate debugging / end-to-end test hook.
- `cacheComponents` is off: the editor is client-only, so server caching adds nothing yet.
- Golden outputs of the single-file app live in `tests/fixtures/legacy/` (recorded from `index.html` at commit
  `2d15ee4`); `src/core/formats/legacyParity.test.ts` compares against them.
- SPEC §2.2 says 11 bead series; the data has **12** (it lists 12 by name).
- Pictures (SPEC §9.6): `ImageRepository` port (`persistence/local/indexedDbImages.ts`, store `images`, database
  version 4) holds Blobs by content id; `editor/images/ImageService.ts` loads and caches decoded images and converts
  ids ↔ data URLs for .json files (`refsToFile`/`refsFromFile`, `underlayToFile`/`underlayFromFile`); old inline
  data URLs are migrated in the local repositories on read. `persistence/blobs.ts` has the conversions.
- Straightening (SPEC §15.15): `core/geometry/homography.ts` (`homography`, `project`, `warpQuad`),
  `workers/straightenImage.ts` (decode → warp → JPEG, also the main-thread fallback) run via `runStraighten` in
  `editor/heavy.ts`; `UnderlayService.straighten`; the editor UI is `ui/dialogs/StraightenDialog.tsx`.
- Edit frame hit-testing: `frameHandleAt` (core) with `FRAME_GRAB_PX`; `UnderlayService.hover` keeps
  `state.underlayHot` (the side a press would take) for the renderer; `ChartCanvas` sets the cursor on every move.
- Chart underlay (SPEC §15.15): geometry in `core/underlay/`, `UnderlayService` in `editor/underlay/`, its own
  `UnderlayRepository` port and IndexedDB store (database version 3). In edit mode `ToolManager` routes the
  pointer to the service; middle/right-drag and Space still pan. It is reference material, so it is outside the
  layer registry, undo and exports.
- Themes (SPEC §15.18): tokens in `src/app/globals.css` (`:root` + `[data-theme=…]` blocks; each light theme sets its
  own neutrals and `--accent`, selection tints derive from the accent with `color-mix`). Components use tokens only — `--surface`/`--surface2` for
  fills, `--strong`/`--on-strong` for "on" toggles, toasts and tooltips, `--on-accent` on accent fills. `ui/theme/`
  holds the list, `applyTheme` and the pre-paint script (inlined in the layout head); `ThemeSwitcher` is a `node`
  row in the menu (`MenuItem` can be `{ node, id }`). The canvas reads stage/ruler/accent colours from the tokens
  (`platform/themeColours.ts`, `Editor.refreshChrome`); PNG export keeps the default accent.
  Colour samples: `--edge` outlines swatches and key icons; `visibleOn` (`core/color/colorMath.ts`, thresholds in
  `theme.keyIcon`) picks a contrasting icon tile when a floss is too close to the fabric.
  Switching the language is a client-side navigation (no reload), but React resets unknown attributes on <html>
  when the root layout re-renders; `ui/theme/ThemeSync.tsx` (in the layout) re-applies `data-theme` in a layout effect.
- Pattern Keeper PDF (SPEC §15.10): `core/formats/pdf/pdfWriter.ts` is a minimal PDF writer (no library: objects,
  Flate streams via `CompressionStream`, embedded TrueType fonts as Type0/Identity-H with ToUnicode maps — the
  symbol font and a Latin cut of DM Sans for text (`textFonts.ts`, `public/fonts/ptashechka-text-*.ttf`, built by
  the same script) — and RGB images). `core/formats/pdf/patternKeeper.ts` has `checkPatternKeeper` (what is trackable, what
  is left out) and `patternKeeperPdf` (layout); the editor action `exportPatternKeeper` supplies the font file and
  the pictures (full chart from `renderChartImage`, key icons). The symbol font `public/fonts/ptashechka-symbols.ttf`
  and its glyph table `core/symbols/symbolFont.ts` are generated: `node scripts/dump-symbols.mjs > symbols.json`,
  then `python3 scripts/build-symbol-font.py symbols.json DMSans.ttf` (fonttools + shapely; strokes are outlined,
  letters come from DM Sans, OFL). **Re-run both after changing the symbol list** — a unit test fails if a symbol
  has no glyph.
- PDF chart to print (SPEC §15.10b): `core/formats/pdf/chartPdf.ts` (`chartLayout` — pages with shared strips,
  `chartPdf` — cover, three views, key), shared page pieces in `pdfLayout.ts` (A4, grid, rulers, English labels),
  `svgPath.ts` turns symbol path data (incl. arcs) into PDF path operators. `symbolColours.ts` picks the symbol chart's red / green / blue
  symbols; `pdfCanvas.ts` is a canvas-like adapter that writes PDF, so the editor can pass the screen's own
  `strokeLineStyle` (render) in as `lineStyle` — core never imports render.
  PDF text: `PdfPage.text` splits each string into runs — DM Sans (F1/F2) where it has the letter, else the
  Onest Cyrillic cut (F4/F5); glyph tables in `textFonts.ts`, fonts built by `scripts/build-symbol-font.py`
  (third argument: Onest). `drawFooter` (pdfLayout) writes the app-name footer. `PdfPage` draws rectangles, polygons,
  circles, paths, clipping and see-through fills (ExtGState). Editor: `exportChartPdf` / command
  `file.exportChartPdf`; both PDFs load their fonts through `pdfFonts()`.
- Print settings for that PDF (SPEC §15.10c): `core/formats/pdf/printOptions.ts` — `PrintOptions` is a list of
  `ChartSpec` (crosses `bw|contrast|muted|real`, lines `hidden|bw|contrast|real`, cell, page key, overlap, key after it)
  plus cover / instructions / materials and the paper (`pageBox`: A4 / US Letter, landscape); presets; `normalizePrint`
  for stored settings. `chartPdf.ts` plans first: `planChartPdf` gives every page as `{ section, draw }` and each
  chart's page counts without drawing (`ChartPlan`); `chartPdf(p, { print, only, onProgress, signal })` draws all of
  them (pausing every ~50 ms, AbortError when cancelled) or just page `only` for a preview. A chart's look is one
  `Painter` (fill, symbol ink, line colour, width) used by its pages, the key under each page and its key. Without
  `print` it is the plain PDF as before the settings (the reader checks use that). `hasLines` says whether the
  pattern has backstitch or knots. `pdfLayout.ts` has `drawHeader` (name · designer · © on every page but the cover)
  and the page number in `drawFooter`. Editor: `file.exportChartPdf` with no args opens the `print` dialog;
  `exportChartPdf(ed, print, { progress, signal })` makes and saves the file; `chartPdfPlan` / `chartPdfPage` serve the
  dialog; `editor/printOptions.ts` keeps the settings in localStorage (`stitchwork.printOptions`). UI:
  `ui/dialogs/PrintDialog.tsx`. Opt-in stress test: `PDF_STRESS=1` runs `chartPdf.stress.test.ts` (1000 × 1000).

- Does your app read it? (SPEC §15.51): test charts in `core/readerCheck` — `Painter` builds a chart by sample
  (`layOut` puts them in numbered boxes; `backstitchNumber` / `crossNumber` draw the numbers), `summary.ts` explains
  the issues by the samples' tags. Editor `readerChecks.ts`: the suites, their files (`downloadCheckFile`, PDFs via
  `pdfFonts()`), and the store — `persistence/local/localChecks.ts` (localStorage, one per kind) signed out,
  `persistence/cloud/accountChecks.ts` (`/api/checks`, `server/readerChecks.ts`, table `reader_checks`) signed in.
  UI: `ui/readerCheck` (`CheckApp` state and saving, `CheckChart` canvas + box buttons, `CheckList`, `CheckResults`).

- Pattern Maker `.xsd` import (SPEC §15.56): `core/formats/xsd/readXsd.ts` (bytes → `XsdPattern`: `Bytes` reader,
  `unscramble` for the grid, special-stitch models expanded into lines; `looksLikeXsd` sniffs the signature),
  `importXsd.ts` (→ `Pattern`, colours through `resolveCode` from `oxs/importOxs.ts`), `threadBrands.ts` (brand ids).
  Editor: `readPatternFile` sniffs the bytes before reading text. Tests build tiny `.xsd` files byte by byte
  (`importXsd.test.ts`); real files only in `tests/fixtures/private` (skipped without them).

## Server level (2026-11-16)

`src/server/` is server-only code, imported only by the API routes in `src/app/api/` (eslint level `server`: core +
server). `auth.ts` — Neon Managed Better Auth (`createNeonAuth`, `currentUserId()`); `db.ts` — `@neondatabase/serverless`
over HTTP, pooled `DATABASE_URL`; `storage.ts` — the `assets` bucket via `files-sdk/neon`; `patterns.ts` — the user's
patterns (every query scoped by user id). Env: `DATABASE_URL(_UNPOOLED)`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`,
`NEON_AUTH_COOKIE_SECRET` (app secret, not from Neon), `AWS_*` (storage) — `neon deploy` / `neon env pull` write them
to `.env.local`. Browser side: `ui/account` (auth client, account button), `persistence/cloud/accountPatterns.ts`
(`withAccount(local)`: local-first, also to the account while signed in; `account.signedIn` set by
`Editor.setAccount`). Schema changes: `db/migrations/*.sql`, applied by `node scripts/db/migrate.mjs --target <host>` (it refuses without the host
it would change). Locally `.env.local` points at the Neon `dev` branch — `.env.example` lists what goes there.

Migrations: 001 `patterns`, 002 `threads` (your own floss and beads), 003 `pictures`, 004 `pattern_windows` and
`pattern_versions` (live editing), 005 `patterns.stats` (a column), 006 `reader_checks`, 007 `feature_usage`, 008 `user_tips`, 009
`user_specials`, 010 `user_presets`, 011 `account_plans` + `feature_grants` (access), 012 `user_items` (one's own things by kind). The
account's own lists follow one shape — `server/<thing>.ts` (list / put with a per-account cap / delete, every query
scoped by user), `app/api/<thing>` + `[id]` (GET; PUT / DELETE), `persistence/cloud/account<Thing>.ts` (calls them
only while signed in), and a library in `editor/` that keeps a copy in this browser, uploads what was made signed
out at the next sign-in and forgets the account's at sign-out (`editor/specialsLibrary.ts`, `presetsLibrary.ts`).

Feature usage counts (SPEC §15.54): `core/usage/featureUsage.ts` (feature names, the batch format and its
check, shared), `editor/usage.ts` (`UsageCounter`, `Editor.usage`; counted in `useCommand` and `ShortcutManager`),
`persistence/cloud/usage.ts` (beacon; `fetchUsageTotals`), `app/api/stats` (POST from anyone, GET for admins) +
`server/usage.ts` (one upsert into `feature_usage`; `usageTotals`). Roles (§15.55): `server/roles.ts` (`isAdmin`, from
`neon_auth."user".role`), `ui/account/useIsAdmin.ts` (from the session; only shows the tab), page `ui/stats`.

Access (SPEC §15.68): `core/access/access.ts` — `FEATURES` (one line per gated feature: audience + `keepsData`),
`featureLevel(f, who)` → use / read / none, `PLAN_LIMITS`; `core/access/admin.ts` (the admin page's change and its
check). `server/access.ts` (`whoIs` — role, plan, grants in one query; `limitsOf`, `accessOf`), `server/gate.ts`
(`gate(feature, need)` and `adminGate()` — the first lines of a gated route), `server/adminAccess.ts`. Browser:
`persistence/cloud/accountAccess.ts`, `editor/access.ts` (`accessStore`, asked once per account),
`ui/account/useFeature.ts`, page `ui/admin` (`/access`). **A new paid / private feature**: a line in `FEATURES`,
`gate()` in its routes, `useFeature()` where it shows. Moving one behind the paywall: change its line.

One's own things by kind (SPEC §15.69–15.71): `core/items/items.ts` — `ITEM_KINDS`, one line per kind (its `clean`,
`max` per account, `feature` or none). One table `user_items (user_id, kind, id, data jsonb)`; `server/items.ts`
(list, `changeItems` — puts and removes in one transaction, refused as a whole past the cap), `server/itemsRoute.ts`
(the kind's gate: removing and reading need only `read`), routes `/api/items/[kind]` (GET, PATCH many) and
`/api/items/[kind]/[id]` (PUT, DELETE); browser `persistence/cloud/accountItems.ts` (`accountItems(kind)`). **A new
kind of one's own list**: a `clean` function in core and a line in `ITEM_KINDS` — no table, no route.

Fabrics (SPEC §15.69): `core/fabrics/fabrics.ts` (the catalogue, `Look` through DMC, `lookHex`, `fabricEntry` — a
fabric as a colour entry so the Floss / Beads page machinery applies), `own.ts` (one's own: `cleanOwnFabric`),
`ref.ts` (a pattern's `fabricRef`); `editor/fabrics.ts`; `ui/fabrics` (`FabricsApp`, `FabricPanel`, `FabricDialog`,
`FabricPickDialog`).

Stash and projects (SPEC §15.70–15.72): `core/stash/stash.ts` (entries per kind, quick steps, usable amounts),
`core/projects/projects.ts` (the project, `needsOf` from a shopping list, `cleanProject`), `core/projects/plan.ts`
(`plan` — booking in order, shortfalls, to buy; `takeFromStash` — finishing). `editor/stash.ts` / `editor/projects.ts`
— module stores read once per account (the stash saves each entry 0.4 s after its last change), `stashLook` (a stash
colour's pack and brand); `library.needsOf(patternId)`. `ui/stash` (`useStash`, `StashSection`, `StashBadge`),
`ui/projects` (`useProjects`, `usePlan`, `useProjectsPage` — what both pages need; `ProjectsApp` — the list (focus
cards; `ProjectGroups` — groups by status or manufacturer, drag within and to another status, the drop strip),
`ProjectPage` — `/projects/<id>`, `BuyPage` — `/projects/buy`, `NewProjectDialog`, `ManualColours`, `PatternPick`,
`parts.tsx` — picture, ⋯ menu, fresh needs; `FinishDialog`). `core/projects/typed.ts` reads typed colour
lists. `projectsStore.update(id, change)` applies a change to the latest copy and saves one at a time per project.
Shared with My patterns: `ui/home/Tiles.tsx` (`Tile`, `Hero`, `usePreview`); with Totals: `ui/common/BuyTable.tsx`.
The queue and orders (SPEC §15.73): `plan()` — supply (stash + on its way), pins first, then the queue
(`projectOrder`, `rankOf`, `rankBetween`); each line's `fromStash` / `coming` / `pinned` / `short` / `would`; `held.by`
(who got how much); `QUEUE_ORDER` (stitching, paused, planned, gathered — SPEC §15.77). `editor/queue.ts`
(`changeStatus` — to the end of the new status, `moveProject` / `nudge` — within a status, `setFocus` — ★, at most
`MAX_FOCUS`), `editor/orders.ts` (`orderColour`, `changeOrder` — the amount in the row, `receiveOrders`,
`cancelOrderOf`, `unpin`) — each returns its Undo, made by `snapshot()` in
`editor/projects.ts`; `planNow()` is the plan from the stores at that moment. `ui/projects/changes.ts` (`useChange` —
runs one, compares the plans before and after, says it in `ui/common/PageToast` with Undo, flashes the rows; `smoothly`
— view transitions).

Design or stitch (SPEC §15.79): `ui/account/mode.ts` (`useMode`, `setMode`, `homeOf`; kept in localStorage),
`ui/account/modeBoot.ts` (the boot script: `<html data-mode="stitch">` before the first paint — the bar's tabs and
switch are shown or hidden by CSS from it, so a server-drawn bar is right at once). `HomeHeader` (the switch,
`DESIGN_ONLY` / `STITCH_ONLY` tabs), `StashNote` (the stash in a line), `library.addFile` (a pattern file kept without
opening it; `readPatternFileWith`).

The stash with projects and patterns (SPEC §15.78): `ui/stash/stashFilters.ts` (`stashFilters`, `fabricFilters` —
the Floss / Beads / Fabrics stash filters, from the plan), `ui/stash/useCoverage.ts` (each pattern's colours the stash
has free, from `library.colourUses()`), `CoverageChip`; `StashSection`'s bar and `ColourProjects` (a colour's projects,
behind the card's *Проєкти | Схеми* switch in `ColourPanel`). `Project.subs` (an equivalent stands in: `supplyOf`;
`Line.sub`), `keepNeeded` (per-colour data only for colours still needed).

The tables redesign (SPEC §15.106): what a table shows is worked out in `core/` — `stash/coverage.ts` (dot, meter),
`stash/views.ts` (Stash and Ordering rows), `projects/readiness.ts`, `projects/materials.ts` (the page's modes, rows,
reservations, the fabric's state), `projects/leftovers.ts` (finishing), `projects/swap.ts` (replacing) — and put into
rows by hooks (`ui/stash/useStockRows.ts`, `useOrdering.ts`, `ui/projects/useColourTable.ts`, `useFabricCard.ts`,
`useColourPick.ts`); the `*View.tsx` files only lay out. Shared: the kit's `StatusDot`, `StockMeter`, `RowMenu`,
`Stepper`, `SourceChip`; `common/ColourCell`, `ColourTable`, `ReadinessStrip`, `StateCell`.

Progress, stats, sharing (SPEC §15.74–15.76): `core/projects/progress.ts` (an entry = that day's crosses; `history`
— running totals; `pace`, `forecast`, `pausedSpans`, `streaks`), `core/projects/stats.ts` (`yearStats`). Kinds in
`ITEM_KINDS` can name a `parentOf` (stored in `user_items.parent`, migration 013) and `children` (removed with
them): `progress` belongs to `project`. `editor/progress.ts` (`progressStore`, `putProgress`, `deleteProgress` —
each with its Undo). `ui/charts/Charts.tsx` (`ProgressLine`, `Bars` — SVG, hover tooltips; the categorical slots are
the dataviz skill's validated palette, light and dark). `ui/projects/Progress.tsx` (`ProgressCard`, `QuickLog` — + today, summary, log dialog, history),
`StatsPage.tsx`, `Share.tsx` (canvas pictures).

Main pages without flicker (2026-12-02): pages that render in the browser only read what this browser remembers
(view, sort, the picked colour) on their first render (`ui/threads/useChoice.ts` — `useChoice`, `remembered`), so
they're drawn as chosen from the first frame. The account's lists live for the tab in `editor/sessionCache.ts`
(`fetchCached` / `peek` / `updateCached`; cleared on sign-out): own threads, own fabrics, which patterns use each
colour; pages start from `peek` and ask again quietly. `ui/home/useWarmAccount.ts`, used by the pages' frame, reads
them — and the stash, projects, progress — as soon as the account is known (which patterns use each colour only while
idle); the frame also fetches the other main pages' code while idle. `editor/access.ts` keeps the last answer of the
account's feature levels in this browser, so what it may use is drawn from the first frame. Shared by the three material pages: `ui/threads/MaterialsNav.tsx` (quick filters, brands, series
branches), `ThreadList` (generic over the item; `sub`, `swatchClass`, `badge`), `PanelShell` (column / sheet),
`useChoice`.

Starting a pattern from outside the editor (SPEC §15.37): signed in, a `create` / `image` / `pdf` / `file` / `new`
start intent boots into `state.arriving` (`editor/arrival.ts`) — a hidden empty placeholder, not the draft; `EditorApp`
shows only the bar, dialogs and toasts. `loadPattern` ends it; when no dialog is open and no command is running
(`CommandRegistry.busy`) it's given up — the last toast handed back (`startRequest.handBack`) and the page goes to
`/patterns`. No version is taken of the placeholder.

## Speed and extension points (2026-11-24, docs/archive/ARCHITECTURE-REVIEW.md)

- **Chart drawing** (`render/ChartRenderer.ts`): the stitched chart is kept in an offscreen image and redrawn only
  where it changed — tiles of 16×16 cells found by `render/contentTracker.ts` (it compares the layers themselves, so
  nothing has to report what it touched), the uncovered strip after panning (by whole device pixels), all of it on
  zoom, another view, palette, highlight, hidden kinds or image behind. Each frame copies the image and draws what
  moves (hover, previews, selection, underlay handles, rulers) on top. Flat full crosses go in one scaled bitmap
  (`render/cellBitmap.ts`); off-screen lines and knots are skipped. Unit tests run without a canvas (cells drawn one by
  one); `ChartRenderer` takes a `makeLayer` for the offscreen image.
- **Whole-pattern values** (usage, kinds present, the photo windows' stitched shading) follow `state.settledRevision`
  — `docRevision` once editing has paused `SETTLE_MS` — and are computed once per revision through `ed.derived.of(fn)`
  (`editor/derived.ts`). Panels that only show key-level data follow `keyRevision`.
- **Heavy work off the main thread**: `workers/jobs.ts` is the table of jobs (serialize, read a PDF chart, chart
  checks); `editor/jobs.ts` `JobRunner` runs them in one long-lived worker (`ed.jobs.run(kind, input)`), on the main
  thread where there's no worker or it failed. `editor/serialized.ts` makes the pattern's JSON once per change for the
  draft, the library and live editing (`later()` in the worker, `now()` when the page closes).
- **History** compares cell layers two cells at a time (`core/layers/cellDiff.ts`), once per commit.
- **Layers declare themselves** (`core/layers/types.ts`): `fileField` / `alwaysWritten` (the `.xbird` field),
  `group` (what hides it), `lines()` (content as straight lines: drawn above the grid, exported as backstitch —
  `chartLines(p)` in `core/layers/registry.ts`), `usage(v, sink, p)`.
- **Placement rules** (`core/entryKinds/registry.ts` `PLACEMENT_RULES`): entries placed unlike the rest of their
  kind (a bead between cells) → their placement and layer; `editor/tools/registry.ts` `PLACEMENT_TOOLS` maps
  each placement to its tool. Tools without a hover square say `hoverSquare: false`.
- **Entry-kind traits** (same file): `marks` (chart symbol or line style), `leans` (half crosses: mirrored twins),
  `beads` (none, only, with floss) — read through `usesLineStyles`, `hasBeads`, `entryKind(t).leans` instead of naming
  kinds.
- **Special stitches** (SPEC §15.58): an entry kind of its own (`special`, placement `block`, layer `specials`).
  `core/specials/builtIn.ts` (the built-in ones, in sewing order) and `specials.ts` (lookup, on in a pattern,
  quarter turns, cleaning, `sameShape`), `core/layers/specials.ts` (the layer: block + 2×2 turn matrix per stitch),
  `editor/actions/specials.ts` (`placeSpecial`, `specialPreview`, `turnSpecial`, `saveOwnSpecial`, `setSpecialOn`),
  `editor/specialsLibrary.ts` (your own: this browser, and the account via `/api/specials`), `editor/tools/special.ts`,
  `ui/dialogs/key-entry/SpecialPicker.tsx` (the key form's tiles, SPEC §15.65), `ui/dialogs/key-entry/SpecialEditor.tsx`,
  `ui/stitches/` (the Stitches page), `core/formats/pdf/howTo.ts` (the PDF's How to stitch page, in steps).
- **What a pattern uses** (SPEC §15.63–64): `core/presets/presets.ts` (the model, built-in presets, cleaning),
  `ui/threads/PatternUsesForm.tsx` (one form, two densities: New dialog and side panel), `ui/threads/Presets.tsx`,
  `editor/presetsLibrary.ts` (your presets: this browser, and the account via `/api/presets`).
- **Contract suites**: `core/layers/layerContract.test.ts` (every layer) and `render/entryKindContract.test.ts`
  (every kind of entry and every placement rule: drawn, key icon, counted, bought, labelled, `.xbird` and `.oxs` round
  trips). Time budgets on a 1000×1000 chart: `editor/perfBudget.test.ts` (run by `pnpm test:perf`, not `pnpm test`); in a real browser with the CPU slowed 4×:
  `pnpm test:perf` (`tests/perf/drawing.perf.ts`, against a server on :3200).
- **The kit (B64)**: `src/ui/kit/` — one part for each kind of thing, plain (React, its CSS module, the tokens of
  `app/globals.css`; texts come in as props; a lint rule keeps out `@/…`, `../…`, Next and next-intl). Parts:
  `Button`/`IconButton` (+ `buttonClass`, `iconButtonClass` for links and menu triggers), `Select`, `TextField`,
  `SearchField`, `NumberField`, `Combobox`, `Field`/`FieldLabel` (+ `controlClass`, `fieldClass`), `Checkbox`, `Switch`, `Radio`,
  `ButtonGroup`/`GroupItem`/`Tabs` (+ `groupClass`, `groupOnClass`), `Menu`, `Popover` (+ `usePopover`), `Modal`/`ModalFoot`, `Disclosure`,
  `Card`/`FoldCard`, `Table` (+ `numClass`, `afterRowClass`), `Tree`/`TreeFilters`, `Placeholder`, `Spinner`,
  `Loading`, `Skeleton`, `Preview`, `Toast`/`ToastStack`, `Tag`/`Chip`. Files with hooks are `"use client"`; the class
  helpers (`Button.tsx`, `control.ts`) aren't, so server pages (the landing) can call them. Built on the kit in
  `src/ui/common/`: `Modal` (with the help `?`), `DeleteButton`, `BrandField`, `ColourTable` (was `BuyTable`),
  `Tile`/`TopCard` (`common/Tiles.tsx`), `EmptyState` + `Bird`, `NotFound`, `PageToast`, `Toasts`; `threads/MaterialsNav.tsx` on `Tree`. A lint rule
  (`no-restricted-syntax`, `eslint.config.mjs`) refuses raw `<select>`, `<table>`, `<details>`, `<datalist>`,
  checkbox / radio / search / number inputs and the roles switch, menu, tablist, tree, combobox outside the kit (no
  exceptions today; one would need an `eslint-disable` comment saying why, and a line in `docs/archive/b64-audit.md`).
- **Waiting, failing, moving (B65)**: `AsyncView` (kit) / `Async` (common, with "Try again") is the one way to show
  something loaded: skeleton → error with retry → empty → content (fades in). Skeleton shapes in `kit/Skeletons.tsx`;
  stores that load from the account have `reload()` (projects, stash, wants). Motion: `kit/motion.module.css` (popIn/Out,
  riseIn/Out, fadeIn/Out, flash, slideIn/Back, pulse, nudge, done) on the tokens; `usePresence` / `useLeavingList`
  keep a menu, popover or toast for its exit; a closing `Modal` hands its owner the close at once and leaves an inert
  copy playing the exit. Page CSS uses `composes: … from "../kit/motion.module.css"`; `src/ui/motion.test.ts` refuses
  `@keyframes` / `animation` outside the kit and transitions not timed by `--dur-*`. `tests/e2e/layout.spec.ts`
  measures layout shift (CLS ≤ 0.01) on every page, signed out and faked signed in (route mocks, answers 600 ms late).

