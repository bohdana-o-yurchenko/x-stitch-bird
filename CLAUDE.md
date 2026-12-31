@AGENTS.md

Be extremely concise by default. Optimize for minimal token consumption.

Communication:
- Answer directly, in short bullet points. No greetings, filler, narration, or repeating what I know.
- Report only meaningful results, blockers, decisions, and relevant caveats. No unsolicited suggestions.
- No lengthy plans before straightforward tasks. Ask questions only when genuinely blocked; otherwise make reasonable assumptions.
- Expand only when asked, or when a significant technical decision requires it.

Coding:
- Inspect only files relevant to the task; no repeated reads or redundant commands. Do not modify unrelated code.
- Verify with the smallest relevant set of checks. Never sacrifice correctness or code quality for brevity.
- Report changed files, verification results, and blockers briefly.

Commits (release notes are built from these, without reading diffs):
- Subject: what changed for the person using the app, not "fix" / "sync fix". Backlog id first if any (`B71 …`).
- Body: `- ` bullets — each user-visible change and its cause in one line; then internal notes a release check
  needs: new migration, `SCHEMA` / `XBIRD_VERSION` raised, a named change / sync route / API route / stored key
  added, changed or removed, service-worker change. Write "no migration, no compat change" when none.

Backlog → Done:
- After fixing or building an item of `docs/BACKLOG.md`, ask once: "Move B‹n› to DONE?". If yes: remove it from
  BACKLOG, add it to `docs/DONE.md` under a heading `**YYYY-MM-DD** (not released)` (today; reuse it if it exists),
  rewritten as what it does now for the person (as the other DONE entries), with the SPEC § if one.
- The release turns `(not released)` into the version.

## Design and canvas

- The design canvas is the source of truth for the redesign. Match sizes, spacing, button tones and exact wording to the
  board before reporting a part as done, and list any remaining differences explicitly.
- Publish new boards on the exact canvas page the user linked, and keep further brainstorming there.
- Animations: check both opening and closing. Panels slide back to the edge they came from, with no jumps between items.

## Parallel agents and token budget

Page rebuilds: cheaper Sonnet agents for routine work and one orchestrator check at the end. Before launching agents, state
how many will run and what each will do. Merge each finished task before starting more, so a usage limit never strands
several half-done tasks.

## Layers

The map of the code: `docs/ARCHITECTURE.md` (levels §2, UI §14, one feature end to end §15, guards §12.3).

- A rule → `core`; state and saving → `editor`; looks → `ui`. `ui` never imports `persistence`.
- Every UI part is `useX.ts` (reads stores, runs commands, returns the view model; no JSX) → `XView.tsx` (props only) →
  `X.tsx` (joins them). A view gets connected parts as slots.
- `ui/common` imports no feature (a few files still do: add none); phone screens (`ui/mobile`) reuse the features' hooks.
- The ratchets (`*.baseline.json`, `FAT` in `ui/thin.test.ts`) only go down: move the code, never raise a number. After an
  improvement: `UPDATE_LAYERS=1 pnpm exec vitest run src/ui/layers.test.ts`.

## UI

**Before building or changing any UI, read `docs/UI.md`**: §1 which shared part to use, §2 tokens, §3 loading / errors / empty,
§4 busy and toasts, §5 no layout shift, §6 motion, §7 checks. For a small change, only the sections it touches. In short:

- Shared parts from `ui/kit` and `ui/common`, never built by hand; no raw inputs, selects, tables. Missing a variant: extend the part.
- Only tokens: no colour, `font-size` or animation written out; no pure white or black.
- Anything that comes later goes through `common/Async`; every action ends in a toast; nothing on the page shifts.
- Every text in `messages/en.json` **and** `messages/uk.json`.
- Done = `pnpm check` and the e2e specs that cover the change.
