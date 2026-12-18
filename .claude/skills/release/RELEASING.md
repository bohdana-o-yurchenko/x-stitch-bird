# Releasing пташечка

Work happens on `dev` (pushed to GitHub as `dev`: `git push origin dev`). `main` is production — Vercel deploys
every push to `main`. A release is: a version number, user-facing notes, a tag, and a push to `main`.

## Versions

`package.json` → `version`, in `MAJOR.MINOR.PATCH` form:

| Change | Bump | Example |
|---|---|---|
| Fixes only | PATCH | 1.0.0 → 1.0.1 |
| New features, everything old still works | MINOR | 1.0.1 → 1.1.0 |
| Something old stops working (see Compatibility rules — avoid!) | MAJOR | 1.1.0 → 2.0.0 |

The version is shown in **Menu ▸ What's new** and decides when that dialog opens by itself (once, after an update,
for people who used an older version; brand-new users get the quick-start guide instead).

## Steps

The release itself is the `release` skill (`SKILL.md` next to this file; `/release` in Claude Code). This file keeps
what the skill and day-to-day work both need: versions, one-offs, compatibility rules.

## One-offs after a deploy

When the release has them:
- **Patterns' headers** (B68 step A, with migration 015) — signed in as an admin,
  `fetch("/api/admin/backfill", { method: "POST" }).then((r) => r.json())` in the site's console, again until `left`
  is 0 (a batch of 50 a call; running it more changes nothing).

## Compatibility rules (.xbird files and browser storage)

People keep their work in `.xbird` files and in the browser. Old files must keep opening in every later version.

- Every `.xbird` file says its format version: `"xbird": 1`. Files without it are version 1.
  The current version is `XBIRD_VERSION` in `src/core/formats/json/serialize.ts`.
- **Allowed without a bump:** adding new optional fields that older apps can ignore (they still open the file;
  the new feature is just missing there).
- **A breaking change** is anything an older file or an older app can't handle correctly: renaming or removing a
  field, changing what a field means or its units, changing coordinates, ids or the image encoding, making a new
  field required. It needs:
  1. a deliberate decision (ask first — see below),
  2. `XBIRD_VERSION` + 1,
  3. a step in `XBIRD_MIGRATIONS` (`src/core/formats/json/parse.ts`) that upgrades version N files to N + 1,
  4. a new real fixture `tests/fixtures/xbird-vN.xbird` next to the old ones, and a test that opens it,
  5. a MAJOR version bump and a release note.
- Files from a newer app are refused with a clear message ("made by a newer version — reload the page").
- `tests/fixtures/xbird-v1.xbird` is a real version-1 file. **Never edit or regenerate it**;
  `src/core/formats/xbirdCompat.test.ts` makes sure it always opens.
- The same care applies to what the browser stores (IndexedDB `stitchwork` → `xbird-*`, `xbird.*` localStorage keys,
  and `stitchwork.*` — the old name — read once): read old shapes and upgrade them on load, as the image store already
  does for old data URLs. The old name `stitchwork` (files' `app`, `.oxs` attributes, keys) is read for good (B68 §8.1).

## Compatibility rules (apps not updated yet)

After a release an installed app opens on its old build and **sends its waiting changes with the old code first**; a
reloaded tab sends them with the new code. Both must work.

- **`SCHEMA`** (`src/core/sync/schema.ts`): raise it only when old apps would read the data wrongly. An app that pulls
  a newer number stops all sync until it's updated. An optional field never raises it (cleaners keep unknown fields).
- **`XBIRD_VERSION`**: raise it only when old apps would draw the pattern wrong (they then refuse the file). An optional
  field never raises it: pattern files keep unknown fields, at the top and in key entries.
- **Named changes** (`src/core/changes/`): never rename or remove one — a new app redoes an old app's waiting entries by
  name. `registry.test.ts` fails if a name goes.
- **Sync routes**: their requests and answers keep their shape (`src/app/api/syncRoutes.contract.sql.test.ts`).
- **Vercel Skew Protection** is off (checked 2026-12-10: not on the Hobby plan). Until it can be on, a tab left open
  across a deploy may fail to load a page's script it hasn't loaded yet; a reload fixes it.

**For the assistant:** before making a change that breaks these rules, stop and tell the user what would break and
what the migration would be — don't make it silently.
