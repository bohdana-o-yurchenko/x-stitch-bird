# Mobile parity — the work plan (for an agent to follow)

> Written 2026-12-15 on `offline-first` at `98fa287`. The why and the feature inventory: `docs/mobile-parity-audit.md`
> (read it first). This file is the **how**: tasks in order, each with its files, steps and a "done when".
> It replaces `mobile-plan.md` Stage 3's UI (3.1–3.4). The shell's device classes (`useFormFactor`), offline, the
> WebAPK, Received (3.5), install (3.7) stay as they are.

---

## 0. Read before starting

1. `CLAUDE.md` (UI rules §1–§6 — they all apply), `AGENTS.md` (Next.js here differs from what you know: read
   `node_modules/next/dist/docs/` before touching routing).
2. `docs/mobile-parity-audit.md` — the inventory (§2) is the checklist for "100 % parity".
3. `docs/b64-audit.md`, `docs/b65-audit.md` — the kit and the no-shift rules.
4. Skim `src/ui/kit/index.ts`, `src/ui/projects/ProjectPage.tsx`, `src/ui/projects/useProjectPage.ts`,
   `src/ui/mobile/MobileShell.tsx`, `src/ui/app/AppRoot.tsx`.

## 1. Ground rules for the agent

- **One task = one commit**, message `mobile parity <task id>: <what>` + the attribution lines. Commit only the files
  of that task. Never push, never open a PR.
- **Never break stored data or `.xbird` files.** This plan is views and hooks only. If a task seems to need a change
  to `core/` types, `persistence/`, the sync engine or the server — **stop and report**.
- **The designer side is out of scope**: `src/ui/EditorApp.tsx`, `side/`, `stage/`, `header/` (except as named),
  `home/HomeApp.tsx` (Patterns), `stitches/`, `readerCheck/`. Don't touch them.
- **Desktop must not change** in P2/P3 (pure refactors): same DOM `testId`s, same texts, same look. The desktop e2e
  specs that cover the page must pass before and after.
- No `eslint-disable`, no new `@keyframes` outside `src/ui/kit/motion.module.css`, no hard-coded radii / heights /
  durations (tokens), every new text in `messages/en.json` **and** `messages/uk.json`.
- Kit files import only React, their own files and tokens (lint enforces it). The kit learns about touch through a
  context the app sets (task 1.1), never by importing `@/platform`.
- **Checks per task** (smallest set that covers it): `pnpm typecheck`, `pnpm lint`, `pnpm test`, plus the e2e specs
  named in the task. e2e needs a fresh build: `pnpm build && pnpm start --port 3200` in the background, then
  `pnpm exec playwright test <spec> --project=<desktop|phone|tablet>`. Stop the server **by its PID only** — never
  `pkill -f`.
- **Stop and report** (don't guess) when: a desktop spec breaks and the fix would change desktop behaviour; a feature
  in the audit's inventory has no obvious place on mobile; a task needs a decision not written here.
- After each phase (P0 … P6), append a short "Done" note under that phase in this file: commit hashes, what was left.

## 2. The architecture to build towards

Every stitching-side feature is split into three files, in the feature's existing folder (`src/ui/projects/`,
`src/ui/stash/`, `src/ui/threads/`, `src/ui/fabrics/`, `src/ui/account/`):

| File | Is | May import | Must not |
|---|---|---|---|
| `use<Feature>.ts` | **logic**: state + actions, returns a plain object | stores, `@/editor/*`, `@/core/*`, `useChange`, `showToast`, other logic hooks | JSX |
| `<Feature>View.tsx` | **dumb view**: props in, callbacks out | the kit, `common/` presentational parts (`ColourCell`, `Icon`, `EmptyState`…), `useTranslations`, `@/core/*` pure functions, `import type` from anywhere | stores, `@/editor/*` values, `useChange`, `showToast`, any `use<Logic>` hook, `useRouter` |
| `<Feature>Section.tsx` | **connected section**: `use<Feature>()` → `<FeatureView …/>`, nothing else (≈ 5–20 lines) | its hook and its view | layout CSS |

Then the **layouts** — the desktop page (`ProjectPage.tsx`, `ThreadsApp.tsx`, …) and the mobile screen
(`src/ui/mobile/*Screen.tsx`) — only arrange **sections** (and plain kit parts like `Tabs`). A layout never calls a
store and never re-implements a control a view has.

Views are **responsive by themselves**: CSS container queries (`container-type: inline-size` on the view's root,
`@container (max-width: …)` rules) for width, and the kit's touch adaptation (P1) for pointer. A view gets a layout prop
(`compact?: boolean`) only when CSS truly can't do it — say so in a comment.

Big self-contained dialogs that are a whole feature — `NewProjectDialog`, `FinishDialog`, `ShareDialog` (`Share.tsx`),
`Celebration`, `SubDialog` — may stay "smart" for now; they are shared, never copied. They must look right as sheets
(P1 makes every `Modal` a sheet on touch).

**Row actions** are always described once, as data, by the hook: `RowAction = { id: string; label: string; onClick:
() => void; danger?: boolean; disabled?: boolean; testId?: string }` (export the type from `src/ui/kit/Menu.tsx` next
to `MenuItem`, or reuse `MenuItem` if it fits). The view shows them as a ⋯ `Menu` (desktop and touch), and on touch also
as swipe actions and long-press — the same list, so nothing exists in one place only.

## 3. Decisions already taken (don't re-open)

- 100 % parity with the web on the stitching side; no editor, no Patterns, no Special stitches, no reader checks on
  phones / tablets (the existing `OnLaptop` screen stays for those addresses).
- **Bottom tab bar**, 4 tabs: **Projects** (`/projects`, a project) · **Stash**
  (`/threads`, `/beads`, `/fabrics`) · **Stats** (`/projects/stats…`) · **Me** (`/account`, This device, sync, language,
  theme, help). The burger drawer is removed. Addresses don't change.
- Gestures everywhere they fit, **each with a visible equivalent** (a button or the ⋯ menu): swipe between tabs, swipe
  a row for its actions, long-press for its menu, pull down to sync, drag a sheet down to close, hold ± to repeat.
- **No custom edge-swipe "back"**: Android's own back gesture already goes back (we navigate with history). A custom
  one would fight it.
- Tablet = the same mobile UI, wider (projects list beside the project, as today).

---

## P0 — Guardrails first

**Stage 0 comes before everything here:** `docs/stage0-thin-views-plan.md` — the web's stitching-side components made
thin and dumb (hooks / views / sections, the view lint rule, the thinness ratchet), with no e2e test changed or
failing. P0.1, P0.2 (the view lint rule), P2 and P3 below are done there. Start this file only after Stage 0's
"Done when" holds. The parity test (`src/ui/parity.test.ts`, pairs of desktop layout ↔ mobile screen by the
`*Section.tsx` they reach, `PAIRS` starting empty) is added here as 0.2.

### 0.3 e2e helpers that work on every form factor
- `tests/e2e/helpers.ts`: add `openRowMenu(row: Locator)` (clicks the row's ⋯ — the ⋯ exists on all form factors),
  `chooseMenuItem(page, testIdOrName)` (works whether the menu renders as a popover or as an action sheet — find by
  role `menuitem` in both), `closeSheetOrDialog(page)`. Use them in the specs as P5 moves them.
- `playwright.config.ts`: replace the `EVERY_SCREEN` regex with a list `MOBILE_READY = ["layout", "mobile"]` turned into
  the regex; each P5 page task appends its spec name(s) (`projects`, `stash`, `prices`, `flows`) when that page is done.
- **Done when** `layout.spec` and `mobile.spec` still pass on all three projects.

**P0 Done:** _(append)_

---

## P1 — The kit adapts to touch (once, for every page)

Each task: the part + its CSS module + a unit test where logic is testable (pure functions: thresholds, velocity,
repeat timing — put them in `src/ui/kit/gesture.ts` and test that file; vitest runs in `node`, so test the maths, not
the DOM). Motion only via `composes:` from `motion.module.css`; drag-following uses inline `transform` while the finger
is down and a token transition when released.

### 1.1 Touch context
- `src/ui/kit/touch.tsx`: `type Pointer = "fine" | "coarse"`, `TouchProvider({ value, children })`, `useTouch():
  Pointer` (default `"fine"`). Export from `kit/index.ts`.
- `MobileShell` wraps its content in `<TouchProvider value="coarse">`; `PagesShell` / editor need nothing (default).
- Also set `data-touch="coarse"` on the mobile shell root for CSS that needs it.

### 1.2 Gesture primitives — `src/ui/kit/gesture.ts` (+ `gesture.test.ts`)
- `useLongPress(onLongPress, { ms = 450, moveTolerance = 8 })` → pointer handlers; cancels on move / scroll; calls
  `navigator.vibrate?.(10)` when fired; suppresses the click that follows.
- `useHoldRepeat(onStep)` → handlers for a button: first step at once, repeat after 400 ms, every 120 ms, speeding to
  40 ms after 1.5 s; stops on up / leave / cancel.
- `useHorizontalDrag({ onMove, onEnd })`: decides the axis after 10 px (horizontal only if |dx| > |dy| × 1.5), so
  vertical scrolling is never blocked; sets `touch-action: pan-y` on the element; reports dx and velocity.
- Pure helpers tested: `axisOf(dx, dy)`, `shouldCommit(distance, size, velocity)` (commit at > 40 % or velocity > 0.5
  px/ms), `repeatDelay(elapsedMs)`.

### 1.3 `Menu` → action sheet on touch, + long-press
- When `useTouch() === "coarse"`: the trigger opens a bottom **action sheet** (reuse `Modal sheet` internals: a
  list of 48 px rows, the menu's title on top, a Cancel row), same item `testId`s, items with `role="menuitem"`.
- Add controlled props `open?: boolean; onOpenChange?: (open: boolean) => void` so a row can open its menu by
  long-press (1.2). Keep the uncontrolled behaviour as it is.
- The old `size="lg"` prop becomes redundant on touch; keep it working, stop passing it in new code.

### 1.4 `Modal` → sheet on touch, drag down to close
- `Modal`: `sheet` defaults to `useTouch() === "coarse"` (explicit `sheet={false}` keeps a centred dialog — for the
  celebration only, if it looks wrong as a sheet).
- A grab handle on top of a sheet; dragging it (or the title bar) down follows the finger; released past
  `shouldCommit` → closes with the exit motion; otherwise springs back. Not when `locked`. Scrolling the sheet's body
  is never turned into a drag (only the handle / head drag).
- Keep Android back closing it (`useBackClose`, already there).
- `Sheet` stays as an alias.

### 1.5 `Table` → stacked rows on narrow / touch
- `Table` sets on its root `style={{ "--l1": '"Colour"', "--l2": '"Needs"', … }}` from `columns[].label` (strings;
  quote and escape), up to 8 columns.
- CSS: the table's wrapper is a container; `@container (max-width: 560px)` → `tr` becomes a card (grid), `td` a row
  with `td:nth-child(n)::before { content: var(--ln) }` as its label; the first column is the card's title (no label);
  an empty `{}` column (actions) goes to the card's top-right corner.
- Column options: `stack?: "title" | "hide" | "action"` to override the default.
- Desktop at 1600 px must render exactly as before (check `layout.spec` desktop + a project page by eye with
  `run` / screenshots).

### 1.6 Swipeable tabs — `SwipePanes`
- New kit part `SwipePanes<T>({ value, onChange, panes: { value: T; label: string; content: ReactNode; testId? }[] })`:
  a `Tabs` header + a horizontal **scroll-snap** strip (`scroll-snap-type: x mandatory`, each pane `100%` wide,
  `scroll-snap-stop: always`). Native scrolling gives the swipe and its momentum.
- Tab click → `scrollTo({ left, behavior: "smooth" })`; scroll settles (`scrollend`, fallback debounce 120 ms) →
  `onChange`. The tab underline follows the scroll position (transform only).
- Panes mount lazily (first visit) and stay mounted; each pane scrolls vertically on its own **or** the page scrolls —
  pick the page scroll (one scroller, `data-page-scroller`), panes are `height: auto` and the strip takes the active
  pane's height (measure with `useLayoutEffect`, no shift).
- On a laptop (`fine`) it renders `Tabs` + the active pane only (no strip).

### 1.7 `SwipeRow`
- `SwipeRow({ children, start?: RowAction, end?: RowAction[], onLongPress?, disabled? })`.
- `fine` → renders `children` only.
- `coarse` → drag right reveals `start` (full swipe past `shouldCommit` runs it); drag left reveals the `end` buttons
  (72 px each; full swipe runs the first unless it's `danger`). One open row at a time (a module-level "open row"
  store inside the kit); tap elsewhere / scroll closes it. Long-press → `onLongPress` (the row's menu).
- Actions are real buttons with `aria-label`s (screen readers use the ⋯ menu instead; the strip is `aria-hidden`).

### 1.8 `PullToRefresh`
- `PullToRefresh({ onRefresh: () => Promise<unknown>, label, children })`: at scroll top, dragging down shows a
  spinner in an **absolutely positioned** slot above the content (no layout shift), past 64 px and released →
  `onRefresh`, spinner until it settles. `fine` → children only.

### 1.9 Bigger, repeating steppers
- `Stepper` / `NumberField`: `size?: "sm" | "md" | "lg"`; on `coarse` default `lg` (48 px buttons); ± use
  `useHoldRepeat`.

### 1.10 `BottomBar` and the top bar
- New kit part `BottomBar({ items: { key, label, icon: ReactNode, href?: never; current: boolean; onSelect() ;
  badge?: ReactNode; testId }[], hidden: boolean, label })`: 56 px + `env(safe-area-inset-bottom)`, icon over label,
  `aria-current="page"`; `hidden` slides it out with `transform` (token duration). The app passes `onSelect`
  (router push) — the kit has no `Link`.
- `useScrollDirection(el)` (kit): `"up" | "down"` with an 8 px dead zone; the shell hides the bar on `"down"`.
- `TopBar`: replace `menuLabel / onMenu` with `leading?: ReactNode` (the shell passes a back button on pushed
  screens); keep `title`, `action`, `trailing`.

### 1.11 `Tree` as a drill-down on touch
- `Tree` on `coarse`: shows one level at a time (brands → a brand's series) with a back row on top; same
  `onSelect`, same `testId`s.

**Done when (P1)**: `pnpm test`, `pnpm lint`, `pnpm typecheck` green; `layout.spec` + `mobile.spec` green on all three
projects; desktop looks unchanged (the existing desktop specs pass: `projects`, `stash`, `prices`, `flows`).

**P1 Done:** _(append)_

---

## P2, P3 — done in Stage 0

See `docs/stage0-thin-views-plan.md` (groups A–F). The names of the hooks, views and sections used by P5 are the
ones made there.

---

## P4 — The mobile shell

### 4.1 Shell
- Rewrite `src/ui/mobile/MobileShell.tsx`:
  - `TouchProvider value="coarse"`;
  - `TopBar`: `leading` = a back button on pushed screens (a project on a phone, a colour's panel screen), going
    `history.back()` when the previous entry is ours, else to the tab's root; `title`; `action` (the existing
    `BarSlot`); `trailing` = `SyncStatus compact`;
  - the scroller (`data-page-scroller`) wrapped in `PullToRefresh` whose `onRefresh` = `projectsStore.reload()` (wakes
    the sync engine — `recordStore.reload()` → `engine.wake()`); resolve after the next sync status settles or 1.5 s;
  - `BottomBar` (1.10) with the 4 tabs (§3); hidden on scroll down via `useScrollDirection`; not shown on `OnLaptop`
    and Received;
  - keep `PageGuard`, `SignInDialog`, `PageToast` (toasts sit **above** the bottom bar — offset by its height),
    `RoomDialogHost`, `SessionExpiredHost`, `useWarmAccount`, stitch mode.
- The Stash tab goes to the last stash page visited (`useChoice("mobileStash", ["threads","beads","fabrics"])`).
- Icons for the tabs: add to `common/Icon.tsx` if missing (projects, stash, stats, me) — simple 24 px strokes.

### 4.2 Remove the drawer
- Delete `MobileNav.tsx` and its CSS; move sign-in, language, theme, This device, help into the Me screen (P5).
- Remove `Drawer` from the kit if nothing else uses it (grep first).

### 4.3 Layout entries
- `tests/e2e/layout.spec.ts`: the shell (bottom bar present from the first paint, no shift when the sync badge
  changes) on phone + tablet.

**Done when**: `mobile.spec` updated for the bottom bar (navigation by tabs instead of the drawer) and green on phone
+ tablet; `layout.spec` green on all three.

**P4 Done:** _(append)_

---

## P5 — Mobile screens = the same sections, laid out for a thumb

For every screen: compose **sections only**; add its pair to `PAIRS` in `parity.test.ts`; add its spec(s) to
`MOBILE_READY` in `playwright.config.ts` and make them pass on phone + tablet **without** changing what they check (if
a step can't work on touch, use the 0.3 helpers; if it still can't, stop and report). Delete the old screen file.

### 5.1 A project — `src/ui/mobile/ProjectScreen.tsx` (replaces `ProjectView.tsx`)
- Top: `ProjectHeadSection` (picture collapses to a 56 px strip on scroll — transform / opacity only).
- Then `SwipePanes`:
  - started (`isStarted`): **Progress** (`ProgressSection`) · **Materials** (`MaterialsSection`) · **To buy**
    (`BuyListSection` + `ExtrasSection`) · **Diary** (`DiarySection`) · **About** (`ProjectInfoSection` +
    `ProjectFilesSection`);
  - not started: **Materials** · **To buy** · **Diary** · **About**.
  - The chosen pane is kept per project for the visit (`useChoice` / the store), first visit = Progress or Materials.
- `FinishDialog`, `Celebration`, `ShareDialog` as on desktop.
- Tablet: list beside the project (as today) — the right pane is the same `ProjectScreen` with `embedded`.
- Pair: `projects/ProjectPage.tsx` ↔ `mobile/ProjectScreen.tsx`. Specs: `projects`, `prices`.

### 5.2 Projects — `ProjectsScreen.tsx`
- `FocusSection` on top, `ProjectsListSection` (rows are `SwipeRow`s; group by / view switch in a filter sheet;
  search in the top area). New project = the bar's action → `NewProjectDialog` (a full sheet).
- Pair `ProjectsApp.tsx` ↔ `ProjectsScreen.tsx`.

### 5.3 Stash — `StashScreen.tsx` (Floss · Beads · Fabrics)
- `SwipePanes` with the three pages (each pane = that page's sections: filters button → `FiltersView` in a sheet,
  Stash / Shopping switch, the list). The address follows the pane (`router.replace` to `/threads` | `/beads` |
  `/fabrics`).
- A colour / fabric tapped → its panel (`ColourPanelSection` + `StashSectionSection` / shop) in a full sheet (drag down
  to close), the same content as the desktop side panel.
- Windowed lists: verify `useWindowed` measures against the page scroller inside a pane; if not, give the active pane
  its own scroller and pass it in — report which.
- Pairs `threads/ThreadsApp.tsx` ↔ `mobile/StashScreen.tsx`, `fabrics/FabricsApp.tsx` ↔ `mobile/StashScreen.tsx`.
  Specs: `stash`. Delete `FabricsScreen.tsx`.

### 5.4 Stats — `StatsScreen.tsx`
- `StatsSection`; year / month switch; month ↔ month by horizontal swipe (`useHorizontalDrag` on the calendar, with
  the existing prev / next buttons). Pair `projects/StatsPage.tsx` ↔ `mobile/StatsScreen.tsx`.

### 5.5 Me — `MeScreen.tsx` (replaces `AccountScreen.tsx`)
- Sign in (signed out) / account (`AccountView`), `SyncPanelView` (full, not only the badge), This device, language,
  theme, help link. Pair `account/AccountApp.tsx` ↔ `mobile/MeScreen.tsx`.

### 5.6 Clean up
- Delete `src/ui/mobile/boundary.test.ts` (the parity test and the view lint replace it), `BarAction.tsx` if unused,
  unused rules in `mobile.module.css`.
- `AppRoot.tsx` `MOBILE` registry points at the new screens.
- `git grep` that no `src/ui/mobile/*` file imports a store or `@/editor/*` value (only sections, kit, and
  navigation).

**Done when (P5)**: `parity.test.ts` has all 6 pairs with `EXCEPTIONS` empty (or each with a reason the person
approved); `projects`, `stash`, `prices`, `flows`, `layout`, `mobile` specs green on desktop, phone and tablet; every
row of the audit's §2 inventory is ✅ — tick them in `mobile-parity-audit.md`.

**P5 Done:** _(append)_

---

## P6 — Gestures wired, measured, handed over

### 6.1 Gesture map (check each is wired; add the missing)

| Gesture | Where | Does | Visible equivalent |
|---|---|---|---|
| Swipe left / right | a project's panes; Stash's Floss / Beads / Fabrics | next / previous pane | the tabs |
| Swipe left / right | Stats month calendar | next / previous month | ‹ › buttons |
| Swipe a row right | stash row (Stash view) | +1 skein / pack, toast + Undo | the stepper |
| Swipe a row right | shopping row (ordered) | received, toast + Undo | Received button |
| Swipe a row right | extra (to get) | got | the checkbox |
| Swipe a row right | project row | ★ | ★ in its menu |
| Swipe a row left | every row with actions | reveals its actions | ⋯ |
| Long-press | every row with actions | its ⋯ menu as an action sheet | ⋯ |
| Pull down | every list screen | sync now | Sync now in Me |
| Drag down | every sheet | close | ✕ / Cancel |
| Drag the handle | queue | reorder | ↑ ↓ |
| Hold − / + | quick log, steppers | repeat, faster | tap |
| Scroll down / up | every screen | hide / show the bottom bar | — |

### 6.2 e2e for gestures (`mobile.spec`, phone + tablet)
- Playwright: `page.touchscreen` / `locator.dispatchEvent("pointerdown" …)` sequences in a helper
  `swipe(locator, "left" | "right", px)`, `longPress(locator)`. One test per row of 6.1 (assert the effect + the
  toast, then Undo).

### 6.3 Layout and speed
- `layout.spec`: every mobile screen and every pane of `SwipePanes` (CLS 0, the bottom bar never moves).
- A long stash list (1 000+ colours) scrolls at 60 fps on a mid phone profile: Playwright CPU throttling ×4, measure
  long tasks during a fling; report numbers.

### 6.4 Hand-over
- Update `docs/SPEC.md` (a new § for the mobile parity UI: shell, gestures, panes), `docs/mobile-plan.md` (Stage 3 UI
  superseded → link here), the BACKLOG B69 entry ("Rework the generated mobile UI" → done, with the commit range).
- Final report to the person: what's done, every `EXCEPTIONS` entry, measured numbers, and the **real-phone checklist**
  (only they can do it): install from Chrome, each gesture with a thumb, Android back gesture vs the sheets and
  panes, a 2–4 GB RAM phone with a big stash, dark theme, uk texts that are longer than en, split screen, rotation.

**P6 Done:** _(append)_
