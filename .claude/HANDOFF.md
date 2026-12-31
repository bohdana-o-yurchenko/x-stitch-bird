# Session handoff — пташечка (bohdana-stitch)

Load with `@.claude/HANDOFF.md` at the start of a session. Rewritten 2026-12-23 (after v3.0.3; the refactor plan's
phases 0–9 are built on `dev`).

## What this is
A cross-stitch and bead pattern editor (tracing paper charts into e-copies: `.xbird`, `.oxs`, PDF) with a stitching
side: projects, progress, the stash and what to buy. Local-first, synced to an account, installable. Two languages:
Ukrainian (default) and English. The internal name is `xbird`. The first version is the single file `index.html` —
still used by the person: **don't edit it**.

## Read first
- `CLAUDE.md` — how to work here, the layers; `docs/UI.md` — the UI rules. `AGENTS.md` — this Next.js differs from what you know.
- `docs/ARCHITECTURE.md` — the map of the code: levels §2, folders §3, tests and guards §12, storage and sync §13, the
  interface §14, one feature end to end §15, "I want to change…" §16.
- `docs/SPEC.md` — what the app does (§15.x per feature). `docs/BACKLOG.md` — not built yet. `docs/DONE.md` — built.
- `docs/refactor-plan.md` — what was refactored, and what is still open (end of phase 9).
- `docs/mobile-parity-plan.md` — the phone and tablet screens: the next big work, with the redesign.

## Commands
Node comes from fnm: `eval "$(fnm env)"` first in a new shell.
- `pnpm check` — types, lint, unit tests: before every commit.
- e2e (a build that can't reach a real database): `source scripts/test-env.sh && pnpm exec playwright test <spec path>
  --project=desktop`. Port 3200 must be free, or an old build is tested. Give the whole spec path: a short filter can
  match the repo's own path and run everything.
- `pnpm test:e2e:mobile` — phone and tablet, its own build on port 3201. `pnpm test:perf` — speed.
- `looks.spec` compares with pictures kept on this computer only (not in git); record them before a change:
  `pnpm exec playwright test tests/e2e/looks.spec.ts --update-snapshots`.

## Rules that are easy to miss
- Never the production database; migrations there are the person's. Never read or print `.env*`.
- Ask before anything that changes `.xbird` files or stored data.
- The dev server on port 3000 is the person's: stop only what you started, by its PID.
- Work is on `dev`; `main` is what's released. A release goes by `.claude/skills/release/RELEASING.md`.
- The phone screens are off in production (`NEXT_PUBLIC_MOBILE_SCREENS`): a phone shows "mobile is coming".
