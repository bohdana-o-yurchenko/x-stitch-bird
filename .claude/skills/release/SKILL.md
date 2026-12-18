---
name: release
description: Release пташечка — tests, diff + migration + client-compatibility review, version bump, What's new notes, prod migrations by the user, merge dev → main, tag, GitHub release. Use when the user says we're ready to release / "let's release" / "ready for release", or types /release.
argument-hint: "[version, e.g. 3.1.0]"
---

# Release пташечка

Follow these steps in order. `RELEASING.md` next to this file holds versions, one-offs and the compatibility
rules — read the part a step names, when it names it. Run `eval "$(fnm env)"` before any pnpm/node command. Never touch the production database
yourself (memory: feedback-no-prod-db).

## 0. Version

If `$ARGUMENTS` has no version, **ask the user for the release number first** and wait. Suggest one based on the
last tag (`git tag --sort=-v:refname | head -1`) and RELEASING.md "Versions" (fixes → PATCH, features → MINOR,
something old stops working → MAJOR). Do nothing else before you have it.

## 1. Preconditions

- On `dev`, working tree clean except the user's own files (leave those alone, never commit them).
- `git fetch origin` — `dev` is up to date with `origin/dev`, and `main` is an ancestor of `dev`
  (`git merge-base --is-ancestor origin/main dev`). If not, stop and say why.

## 2. Tests — all must pass

1. `pnpm check` (types, lint, unit tests).
2. E2E in a scratch worktree so the user's :3000 dev server isn't touched (memory: project-handoff):
   `git worktree add --detach <scratchpad>/rel HEAD`, `pnpm install --frozen-lockfile --offline`, `pnpm build`,
   `next start -p 3200` with FAKE env (NEON_AUTH_BASE_URL, NEON_AUTH_COOKIE_SECRET, NEON_STORAGE_*,
   DATABASE_URL… all pointing at 127.0.0.1:9 — no real DB). Run in the background.
3. `pnpm test:e2e` once, then the stress run once (`--repeat-each 8 --workers 12`) — only here, before a release.
   Use `--reporter=dot` and pipe through `tail -40`; read only the failures, never the whole output.
4. Stop the server **by its PID**, remove the worktree.

If anything fails: stop. Report each failure with its output. Say whether it's a known flake/pre-existing (check
memory; if unsure, rerun that spec alone, and on the last release tag). Continue only when the user says so.

## 3. What changed — from messages, not diffs

Don't read the whole diff (a release can be 100+ commits). Sources, cheapest first:

1. `docs/DONE.md` — the sections marked *(not released)*: the user-facing list, already worded.
2. `git log --format='%h %s%n%b' origin/main..dev` — commit messages (they describe what changed and why).
3. `git diff --stat origin/main..dev` — only to spot risky files for steps 4–5.

Read actual diffs **only** for the risky paths steps 4–5 name, and only those files. Write a short list of
user-facing changes (feeds step 6) and anything risky. A commit with a vague message ("sync fix") touching a risky
path: read that commit's diff (`git show <hash> -- <path>`), nothing more.

## 4. Database migrations — from the real diff, never from messages

Commit messages and DONE.md don't count here. Read the actual diff between the branches:

1. `git diff origin/main..dev -- db/` — every new, changed or deleted migration, read in full. A changed or deleted
   migration that's already on production is a red flag: say so.
2. `git diff origin/main..dev -- src/server/ src/app/api/ ':!*.test.ts'` — the code that talks to the database. Look
   for tables, columns, indexes or constraints it uses that no migration in `db/migrations/` creates (grep there to
   confirm), and for columns it stops writing that are still NOT NULL.

- **None needed** → say so in one line and go on.
- **Needed** → STOP and walk through each one with the user: what it does, then for each check
  - additive only (new table / nullable column / column with default / new index) — fine;
  - drops, renames, type changes, NOT NULL without default, data rewrites — breaking: old code still running
    (the current prod deploy, installed apps) must work against the new schema. Propose an expand → contract split
    (add now, drop in a later release, as `db/later/`);
  - safe to re-run (`if not exists`), locks on big tables, backfills needed (RELEASING.md "One-offs after a deploy");
  - confirm it was applied on the Neon **dev** branch and tested there.
  Get the user's explicit OK on every migration before going on.

## 5. Clients won't break

Check against RELEASING.md "Compatibility rules" — both sections. Diff only these paths
(`git diff origin/main..dev -- <paths>`; `src/app/api/` is already read in step 4): `src/core/sync/schema.ts`,
`src/core/changes/`,
`src/core/formats/json/`, `src/core/storageKey.ts`, `src/app/sw.js`, `src/app/sw-app.js`. Skip any with no changes.
In particular:

- `.xbird` files and browser storage (`XBIRD_VERSION`, `XBIRD_MIGRATIONS`, IndexedDB `xbird-*`, `xbird.*` /
  `stitchwork.*` keys): old data still reads; any break needs the full recipe + MAJOR bump (memory:
  feedback-breaking-changes).
- Old installed apps / open tabs on the previous build: `SCHEMA` in `src/core/sync/schema.ts` raised only if
  needed; no named change in `src/core/changes/` renamed or removed; sync routes keep request/answer shapes;
  API routes old clients call still exist and answer the same way; service worker / offline caching changes.
- Mobile screens (`src/ui/mobile/`) and the phone/tablet e2e projects.

Report: "no client-breaking changes" or each risk with what would break. Anything breaking → stop and discuss.

## 6. Version + What's new (in-app notes)

- `package.json` `version` → the new number.
- New entry at the **top** of `src/core/release/changelog.ts`: version, today's date (YYYY-MM-DD), `uk` and `en`
  lines — same count, short, for stitchers (what they can do now, not how it's built), Ukrainian wording first.
- `docs/DONE.md`: each *(not released)* heading → *(vX.Y.Z)*.
- If screens the help pictures show changed, ask the user to retake them (dev server on :3000):
  `HELP_BASE=http://localhost:3000 node scripts/help-shots.mjs [ids]`.
- Show the user the uk + en lines and wait for their OK or edits.
- `pnpm test src/core/release` (the changelog test), then commit only the release files:
  `git commit -m "Release vX.Y.Z"` (with the Co-Authored-By line).

## 7. Production migrations — the user runs them

Only if step 4 found any. **Before** the push, STOP and give the user the exact commands (they run them, not you):

```sh
eval "$(fnm env)"
export DATABASE_URL_UNPOOLED=$(neon connection-string br-soft-king-bauhhfe8 --project-id still-rain-82314870 --database-name neondb)
node scripts/db/migrate.mjs            # names the host — must be ep-falling-mountain-…
node scripts/db/migrate.mjs --target <that host>
unset DATABASE_URL_UNPOOLED
```

Wait until the user confirms they ran and what the output said. Ignore the script's "(branch: …)" label.

## 8. Publish

Ask once before pushing: "Push dev, fast-forward main to it, tag vX.Y.Z and push?" Then:

```sh
git push origin dev
git fetch . dev:main                      # fast-forward only, no branch switch
git tag -a vX.Y.Z main -m "vX.Y.Z"
git push origin main --follow-tags
```

## 9. GitHub release

Body = the changelog entry, exactly this shape (memory: feedback-release-notes), no footer:

```
UK
- …uk lines…

EN
- …en lines…
```

`gh release create vX.Y.Z --title "vX.Y.Z" --notes-file <scratchpad>/notes.md`

## 10. After

- Vercel: check the **production** deployment of `main` succeeded (the dev preview failing is expected); open
  https://www.x-stitch-bird.app — Menu ▸ What's new shows the version.
- RELEASING.md "One-offs after a deploy", if the release has them — give the user the steps.
- Update memory (project-handoff): released vX.Y.Z, migrations applied, anything left.
- Report in a few lines: version, tag, release URL, migrations, anything left.
