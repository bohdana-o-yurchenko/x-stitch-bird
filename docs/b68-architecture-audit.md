# B68 — audit: data, storage and sync, before local-first

Written 2026-12-09 on `dev` after `5b55ced`. Covers B63 (browser storage) and plans B68 (local-first) with B69 (mobile)
in view. What is audited: the DB schema, the persistence layer, what the browser keeps, "edit in the browser" against
"edit on the server", and how data goes from the browser to the server. Sections 1–5 describe things as they are; 6–9
are the plan; 10 lists the decisions that are yours to make.

**In short:** there are **four different storage models** for the user's own data. Which one a thing uses depends on
when it was built, not on what it is. Patterns are local-first with revisions. Specials and presets are local-first
in localStorage, with a "synced ids" list. Own floss, beads and fabrics are server-only, with copies in a tab cache.
The stash, projects, progress, wants and prices are server-only, held in memory and saved optimistically, with no
revisions. The one-table idea (`user_items`) is sound, but only half the data uses it. On the way to local-first it
should become the **one table for every small thing a user owns**, with revisions and tombstones. Merging is handled by
replaying **named changes** (the same pure functions in `core/`) instead of merging whole documents.

**Reading order for implementation:** §6–§7 the model (§7.7–§7.10 the sync cycle, the change token, the local copies,
the cursor), §8 the steps, §16 the guardrails and tests of each step, §17 the UI rules every step follows. §18 lists
what was fixed in this plan after the first review. §19 is speed: the load numbers and the cheap wins. §20 is
what localStorage, sessionStorage and the other browser storage are for.

---

## 1. Where everything is today

### 1.1 Server (Postgres on Neon, `db/migrations/001–014`)

| Table | What | Shape | Sync guard |
|---|---|---|---|
| `patterns` | saved patterns | typed columns (name, w, h, designer, stats) + the whole `.xbird` in `doc jsonb`; `refs`, `underlay` jsonb; live-editing columns (`editor`, `editor_at`, `handoff_from`) | `rev` (doc), `pictures_rev` (refs/underlay) |
| `pattern_versions` | automatic snapshots from every device | gzip `bytea` | key `(pattern, time)` — union |
| `pattern_windows` | windows that have a pattern open | heartbeat rows | — |
| `pictures` | index of pictures in the `assets` bucket | `img:<hash>`, size, type | content hash (immutable) |
| `threads` | **own floss and own beads** (`kind in ('thread','bead')`) | typed columns + `series` (014) | none — last write wins |
| `user_specials` | own special stitches | typed + `lines jsonb` | none |
| `user_presets` | own new-pattern presets | typed + `uses jsonb` | none |
| `reader_checks` | "does my app read it?" checks | typed + `marks jsonb` | none |
| `user_tips` | tip-of-the-day state, one row per user | `state jsonb` | merged on the server (`mergeTipState`) ✓ |
| `user_items` | **own fabrics, stash, wants, prices, projects, progress** | `(user_id, kind, id) → data jsonb`, `parent` (013) | none — last write wins |
| `account_plans`, `feature_grants` | plan and grants (server owns them) | typed | — |
| `feature_usage` | anonymous counts per day | typed | upsert sums |

**Your question — where do beads and fabrics live?**
- **Own beads** are in `threads`, as `kind = 'bead'`. The table name says "threads", but it holds both.
- **Own fabrics** are in `user_items`, as `kind = 'fabric'`.
- **Catalogue** floss, beads and fabrics (DMC, Mill Hill, Zweigart…) are not in the DB at all. They are JSON shipped
  with the app (`src/core/catalog/data`, `src/core/fabrics/data`). That is right: the same for everyone, versioned
  with the code, and available offline.

So "one's own colour or fabric" is stored in **two tables with two different shapes**, and it is reached through two
APIs (`/api/threads` and `/api/items/fabric`) and two browser modules (`accountThreadApi`, `accountItems("fabric")`).

### 1.2 Browser

**IndexedDB `stitchwork` v5:** `patterns`, `patternMeta`, `drafts`, `refs`, `underlays`, `snaps`, `images`. These are
only for patterns and their pictures.

**localStorage: ~50 `stitchwork.*` keys of four sorts, mixed together.**

| Sort | Keys | Belongs in |
|---|---|---|
| Device preferences | `theme`, `mode`, `toolbar`, `sideWidth`, `panelSections`, `*View`, `*Sort`, `*Picked`, `fold.*`, `guideSeen`, `seenVersion`, `printOptions`, `logTime`, `progressMode`, … | localStorage — fine as is |
| **User data** | `current` (the draft, a copy of the IDB one), `mySpecials`, `myPresets`, `lastPreset`, `readerChecks`, `tips`, `refs.*` (legacy) | the local database |
| **Sync bookkeeping** | `accountRevs`, `pictureSync`, `mySpecialsSynced`, `myPresetsSynced`, `editedPattern` | the local database (with the data it describes) |
| Account cache | `access`, `signedIn` | localStorage — fine |

**In memory only (lost on reload):** the stash, wants, prices, projects and progress (module stores in `editor/`).
Also own floss/beads and own fabrics (`editor/sessionCache.ts`, for one tab).

### 1.3 The four models side by side

| Data | Signed out | Browser copy | When it's written | Two devices / tabs |
|---|---|---|---|---|
| Patterns (+ draft) | ✓ IndexedDB | IndexedDB, permanent | local at once, then `PUT` with `x-base-rev` | refused on a stale rev → conflict dialog; one editing window (live) ✓ |
| Pattern pictures | ✓ | IndexedDB blobs | 2 s after the change, pictures first, then records | `pictures_rev`, windows merged ✓ |
| Specials, presets | ✓ localStorage | localStorage | local at once, upload behind; a "synced ids" list tells "deleted elsewhere" from "made offline" | last write wins |
| Tips | ✓ localStorage | localStorage | merged on the server | merged ✓ |
| Reader checks | ✓ localStorage | localStorage (signed out only) | server when signed in | last write wins |
| Own floss & beads | ✗ (only as copies inside patterns) | tab cache | **waits for the server** | last write wins |
| Own fabrics | ✗ | tab cache | waits for the server | last write wins |
| Stash | ✗ | memory | optimistic; sent 0.4 s after the last tap | last write wins |
| Wants, prices | ✗ | memory | optimistic, all or none, rolled back on failure | last write wins |
| Projects | ✗ | memory | optimistic, one save at a time per project; **remove waits for the server** | last write wins on the **whole project** |
| Progress | ✗ | memory | waits for the server; returns an Undo | last write wins per day |

---

## 2. Is "one table fits all" consistent? — no, half of it is

The idea in `012_user_items.sql` is good: one kind is one line in `core/items/items.ts` (`clean`, `max`, `role`,
`parentOf`, `children`), with no new table or route. It is the right shape for local-first, because a sync engine
syncs rows, and one table means one engine. But:

1. **Five kinds of small user documents predate it and keep their own tables:** `threads`, `user_specials`,
   `user_presets`, `reader_checks`, `user_tips`. Each has its own `server/*.ts`, routes, `persistence/cloud/account*.ts`
   and (for two of them) its own browser sync scheme. That is ~5 copies of list / put / delete, with caps counted
   differently (`putPreset` counts in its own query, `changeItems` in another).
2. **Own colours are split:** floss and beads in a typed table, fabrics in items. A colour of one's own and a fabric of
   one's own are the same idea ("my catalogue entry") and should be the same kind of record.
3. **No revision, no client time, no tombstone** on `user_items`. A device can't ask "what changed since I last
   looked?". It re-reads whole lists, and a delete made elsewhere is only seen by comparing full lists.
4. **The server reads inside the documents with SQL.** Picture accounting matches `u.data ->> 'image'` and
   `u.data -> 'file' ->> 'id'` (`server/pictures.ts`), and pattern pictures are matched with
   `refs::text like '%' || id || '%'`. The project's shape leaks into SQL, and the `LIKE` scan costs
   pictures × patterns on every upload and every listing.

## 3. The stash in `user_items` — what is actually wrong with it

Keeping the stash in a generic table is **not** the problem in itself. Each stash row is a small document with a good
id: `stash:dmc:310` is the same on every device, so two devices that add the same colour land on the same row. That
is a gift for merging. What is weak:

| Problem | Where | Effect |
|---|---|---|
| Amounts are saved as **absolute values** | `stashStore.put` sends the whole entry | Two devices each take −1 skein while offline → one take is lost. The stash is the data most likely to be changed on a phone *and* a laptop |
| A failed save **isn't retried**, and isn't kept anywhere | `flush()` → `failed: true` only | The screen shows the change; the server doesn't have it; the next reload quietly undoes it. A closed tab in the 0.4 s window loses it too |
| `ref` is hidden in JSON | `data->>'ref'` | No SQL way to find "everything that uses fabric X", which you need for id renames (§4.1) |
| "Have" and "on its way" in one record | `ordered`, `orderedAt` inside the entry | Fine as a domain model, but an order and a count change on two devices collide on the same row |
| `clean*` keeps only fields it knows | `cleanStashItem`, `cleanProject`, … | **An older app re-saving a record drops fields a newer app added.** With a phone app and installed PWAs, old versions will be around for months |

A dedicated typed `stash` table (columns `skeins`, `metres`, `packs`…) would fix only the third row. It would also
cost a migration, a route and sync code for every shape change, and a second table to mirror in mobile SQLite. The
recommendation is to **keep the stash as records**, but fix the five rows above (§6–§7). Add a generated `ref` column
and a read-only SQL view per kind, for querying and debugging (§8, migration 015).

## 4. Bugs and risks found on the way

### 4.1 Catalogue fabric ids are made from names — and just changed
`fabrics.ts` builds `fabric:<slug(maker)>-<slug(line)>-<count>/<code>`. `5b55ced` changed the scheme from the
article (`fabric:zweigart-3835/101`) to the name (`fabric:zweigart-lugana-25/101`). These ids are stored in stash
entries, wants, `project.fabric.ref`, `FabricNeed.ref` and patterns' `fabricRef`. **Anything saved with the old ids
now points at nothing.** No migration was made. This is unreleased, so it only matters for dev data and your own
account. But any later rename of a line (a typo fix) breaks ids again.
→ Ids must be stable and never derived from display text. Add an explicit `id` column in the CSVs and freeze it. Keep
an **alias map** (old id → new id) applied when records are read. Before release, check the dev branch:
`select kind, id, data->>'ref' from user_items where data->>'ref' like 'fabric:%'` and patterns' `doc->'fabricRef'`.

**Fixed 2026-12-09.** `lines.csv` has a frozen `key` column, so ids are `fabric:<key>/<colour>`, and the key is the
maker's article (`zweigart-3835`) or a key of its own (`dmc-aida-14`). These are the same ids as before `5b55ced`, so
data from Dec 1–8 is right again. `import-fabrics.py` refuses a missing or duplicate key. The name-based ids of Dec 9
are aliases (`src/core/fabrics/data/aliases.json`), read through `canonicalFabricId` in every cleaner of a stored ref.
Guard: `src/core/catalog/shippedIds.test.ts` against `src/core/catalog/shipped/{floss,beads,fabrics}.txt`. The test
fails when a shipped id stops resolving, and when a new id isn't listed yet (`pnpm catalog:ids`). For floss and beads
see §11.5.

### 4.2 Whole-project last-write-wins
A project document holds status, rank, ★, pins, overrides, extra, subs, events, note, needs… Two tabs: one moves the
project in the queue, the other pins an order. Whichever saves last wins, and the other change is gone silently.
Within one tab `projectsStore.update(id, fn)` is safe, but across tabs and devices it isn't.

### 4.3 Prices are one document
`price` has `max: 1`: every price in one record. Any two price edits on two devices collide.

### 4.4 Derived data is synced as if it were the user's
`project.needs` / `needsAt` is a cache worked out from the pattern. It is stored and synced like user input, so a
stale device can overwrite fresh needs with old ones.

### 4.5 `account.signedIn` is a global mutable flag
Every store sets it ("the session says who is signed in: storage may not have been told yet"), and every API client
reads it. A 401 anywhere flips it for all of them. In local-first, "signed in" belongs to the sync engine, not to
each store.

### 4.6 Five copies of the same store
`stash.ts`, `wants.ts`, `projects.ts`, `progress.ts` and `prices.ts` each re-implement subscribe / emit / load /
reload / a save queue / rollback, with small differences: debounce or not, queue per item or global, optimistic
remove or not. This is the seam where a local database goes, so it should be written **once**.

### 4.7 Sign-out cleanup is ad hoc
`forgetAccountHere` calls `forgetAccountSpecials`, `forgetAccountPresets` and `trimCache` one by one. Every new local
store must remember to join. With one local database per user (§7.1) this becomes "close this user's database".

### 4.8 Smaller things
- The draft is written twice (IndexedDB + localStorage) to survive closing the page. Keep it, but it is a special case
  to document, not a pattern to copy.
- `pattern_windows` cleanup runs on 5 % of check-ins. Fine, but move it to a scheduled job when there is one.
- `listPatterns` fills in missing `stats` one pattern at a time, in the request. It is a one-off backfill, so run it as
  a script and drop the code.

---

## 5. What is good and stays

- **Pure `core/`** with `clean*` functions shared by browser and server. This is what makes "replay the same change
  on the server" (§7.3) cheap, and what lets mobile reuse the model.
- **Patterns' revision protocol** (`x-base-rev`, 409 with the server's copy, one editing window, handoff). A pattern is
  a big document edited by one window at a time. Whole-document saves with a conflict dialog are right for it, and it
  should **not** move into the records engine.
- **Pictures by content hash**, uploaded straight to the bucket, confirmed by `head`. Immutable, so they never
  conflict.
- **Deterministic ids** for stash (`stash:<ref>`), wants (`want:<ref>`) and progress (`progress:<project>:<day>`).
- **Copies in files:** patterns keep `customs` and `specialDefs`, so a `.xbird` is whole without the account. Keep
  this, and call it a snapshot, not a reference.
- `mergeTipState`: a merge written in core. It is the model for the few kinds that need a custom merge.

---

## 6. Target model

```
                      ┌──────────────── core/ (pure, shared by web, server, mobile) ───────────────┐
                      │  kinds (clean, max, role, merge)  ·  changes (named, pure: state → state)   │
                      └──────────────────────────────────────────────────────────────────────────────┘
 Browser / phone                                   │                         Server
 ┌──────────────────────────────┐                  │      ┌────────────────────────────────────────┐
 │ UI ← collection(kind) stores │                  │      │ PUT /api/items/:kind/:id over base rev │
 │        ↑ read  ↓ change      │  push items ────────▶   │   (409: theirs) clean, store, rev += 1,│
 │ local DB (IndexedDB/SQLite)  │                  │      │   seq = user's counter + 1, token      │
 │  records · outbox · meta     │  ◀── pull since seq ──  │ GET /api/sync/pull?since=<seq>         │
 └──────────────────────────────┘                  │      │   rows + tombstones changed since      │
                                                   │      └──── user_items · patterns · user_sync ─┘
 Patterns, versions, pictures: their own protocol (as today), their bookkeeping moved into the local DB
```

**Three kinds of data, three protocols, no more:**

| Class | What | Protocol |
|---|---|---|
| **Records** — small documents a user owns | own floss, beads, fabrics; stash; wants; prices; projects; progress; specials; presets; reader checks; tips | records engine (§7): local DB + outbox of named changes + pull by `seq` |
| **Documents** — big, edited in one window | patterns (+ refs/underlay), versions | as today: whole doc + `rev` + conflict dialog + live editing |
| **Blobs** — immutable | pictures, previews, project files | content-hash upload, as today |

Server-owned data (`account_plans`, `feature_grants`, `feature_usage`) is not the user's to write, and it stays as it
is.

### 6.1 The records table

The table keeps its name, `user_items` (a rename would be churn for nothing). Its columns after 015:

| Column | Why |
|---|---|
| `user_id, kind, id` (PK) | as now |
| `data jsonb` | the document |
| `parent text` | as now (progress → project) |
| `ref text` *generated from `data->>'ref'`* | find what uses a colour or fabric (id renames, "used in") |
| `v smallint` | the record's schema version (§7.5) |
| `rev int` | the item's revision: a push over a stale base rev gets 409 (§7.3) |
| `seq bigint` | the user's counter at this row's last write (insert, update or delete) — what the pull reads (§7.10) |
| `changed_by text`, `change_id text`, `app_version text` | the **change token** of the last write (§7.8) |
| `deleted_at timestamptz` | tombstone: a delete is an update, so devices learn of it by pulling; the time is for the 90-day purge (§7.6) |
| `updated_at` | server time, for humans |

`patterns` gets `seq`, `changed_by`, `change_id`, `app_version` and `deleted_at` too (015), so pattern headers — and a
pattern deleted on another device — come through the same feed (§15.8). Its `seq` moves only when the document, the
pictures (`rev`, `pictures_rev`), the header or `deleted_at` change — **not** on the live-editing columns (`editor`,
`editor_at`, `handoff_from`), which change every few seconds and would flood the pull.

**Children** (`parentOf` / `children` in `core/items`): deleting a project tombstones its progress days in the same
transaction, each with its own `seq`. That's the one thing the server does beyond checking and cleaning, and it's
already a rule of the kind today.

**`user_sync (user_id pk, seq bigint, purged_seq bigint)`** — one counter per user (`purged_seq`: the newest purged
tombstone's, §7.6; the row is made on the user's first write). Every write to `user_items` or `patterns` raises it
with `update … returning seq` **in the same transaction** and stores the value on the row. The row lock lines one
user's writes up, so for that user **seq order is commit order** and a pull can never skip a row (with a global
sequence, seq 100 can commit after seq 101 and a device that pulled in between never sees 100). One user writes
rarely, so the lock costs nothing.

### 6.2 Kinds after consolidation

| Kind | From | Id |
|---|---|---|
| `floss` | `threads` where kind = 'thread' | `custom:…` (unchanged, shared with pattern `customs`) |
| `bead` | `threads` where kind = 'bead' | `custom:…` |
| `fabric` | `user_items` fabric | `fabric:own-…` |
| `special` | `user_specials` | as now |
| `preset` | `user_presets` | as now |
| `check` | `reader_checks` | as now |
| `tips` | `user_tips` (one record, id `tips`) | `tips` |
| `stash`, `want`, `project`, `progress` | as now | as now |
| `price` | **split**: one record per key (`price:floss:DMC`, `price:beads:Mill Hill · Glass Seed`, `price:fabric:…`, `price:currency`) | |

Floss and beads become two kinds (not one `colour` kind) so the three material pages are symmetric: `floss`, `bead`,
`fabric`. The id stays `custom:…`, so patterns are not touched.

---

## 7. The records engine — how merging works

### 7.1 Local database
- **One IndexedDB database per owner** (new names — §8.1 step R3; the old `stitchwork` database is read once and
  deleted):
  - `xbird-u-<userId>` — everything of a signed-in person.
  - `xbird-guest` — only what works signed out: patterns (+ pictures), specials, presets, reader checks, tips. The
    stash, projects, progress, wants and prices never exist for a guest (§10.1).
- Signing out closes the account's database; nothing is mixed. Signing in **adopts** the guest's records into the
  account (§15.7) — the generic version of `syncLibrary` today, including its rule that the same drawing already in the
  account is that one, not a copy (`sameStitch`; presets the same by content). Once every adopted record is confirmed
  by the server, **`xbird-guest` is deleted** (decided 2026-12-09) — one copy, no "synced ids" lists.
- Stores: `records` (key `[kind, id]`, index on `kind`, `parent`; the row shape in §7.9), `outbox` (pending changes,
  in order), `problems` (entries set aside, §13.1), `meta` (the cursor §7.10, the client id and device label §7.8,
  the schema number §7.5).
- Patterns' IDB stores stay, moved under the same per-owner database. `accountRevs`, `pictureSync` and `editedPattern`
  move from localStorage into its `meta`.
- Mobile uses the same layout in SQLite: one `records` table, one `outbox`, one `problems`.

> **Your questions here** (local DB only? migrations on every load? something will fail): answered in §11.1–11.3.


### 7.2 One store for every kind
A generic `collection(kind)` (subscribe / get / byParent / apply(change)) replaces the five store modules and
`sessionCache` for records. The UI hooks (`useStash`, `useProjects`, …) keep their names and sit on top of it, so the
pages don't change. `AsyncView` still fits: "loading" becomes "local DB not opened yet" (a few ms), and "failed" means
the local DB can't be opened. Sync trouble is shown as a status (a toast or a dot), not as an empty page.

### 7.3 Closed items, redone on conflict (the answer to "merging") — revised after your note, §11.4
Every record is a **closed item**, like a pattern: `{ kind, id, v, rev, data }`, saved whole. The server is dumb. It
stores an item only if the `base rev` sent is still its `rev`; otherwise it answers 409 with its copy. That is the
patterns' protocol, used for everything.

Every user action is a **named change**, a pure function in `core/` on one item: `stash.step(ref, step, n)`,
`project.setStatus(status)`, `project.move(rank)`, `project.pin(ref, n)`, `progress.log(crosses)`, `price.set(key, v)`…

Each change also declares **which fields it writes and how**: *relative* (step skeins, add an event, pin an order,
log progress — combines with anything) or *set* (rename, set a note, a price, a status — the last one wins). That is
what tells a clean merge from one the person must hear about (§7.7).

1. **On the device:** the change runs on the local item at once (the screen updates), and `{ kind, id, change, args,
   baseRev, base, changeId }` goes into the outbox, in the same IndexedDB transaction. `base` is the values of the
   fields the change writes, as they were before it.
2. **Sync:** pull, merge, then push — the cycle in §7.7.
3. **On 409:** the device **redoes the change on the server's copy** and sends that. Patterns show a conflict dialog
   instead, because only a person can merge two drawings.
4. **Merging happens only on the device**, in one function, `rebase(server copy, pending entries)`. The server never
   merges.

Why this handles the hard cases without a merge algorithm:
- *Two devices take −1 skein offline:* the second push gets 409, takes −1 from the server's copy, and two skeins are
  gone, as in real life.
- *Queue moved on one device, an order pinned on the other:* the second gets 409, and `pin` redone on the moved project
  keeps both.
- *Same field changed on both* (the project's name): the last one redone wins — predictable — and the device that
  redid it says so, with **Keep theirs** (§7.7).
- *A change that no longer applies* (pin on a project deleted elsewhere): the change says "nothing to do", it's
  dropped, and a toast tells the user if it matters.

The server never runs the change functions; it only checks revs and `clean`s items. That keeps it as simple as the
patterns' route, and the phone needs nothing different. No third-party engine is needed. PowerSync would still fit the
same table if wanted later.

### 7.4 Derived data is not synced
**Changed 2026-12-16: `needs` / `needsAt` are synced** with the project (they're the pattern's, not the stash's: what is
had or missing is still worked out on each device, `plan()`). Kept on one device only, a project typed by hand or made
from a file lost its needs everywhere else, and a finished one never got them — its page waited forever. A device that
sees the pattern changed reads them again as `project.needsRead`: redone on the server's copy, an older read never wins
over a newer one (`needsAt`), and what's kept per colour (subs, pins, switches) only for colours still in it.

*Was (2026-12-09): never synced.* `project.needs` / `needsAt` is worked out on each device from the pattern and the
fabric, and cached in the local DB only. `clean` drops it from what goes up, so a stale device can't overwrite fresh
needs (§4.4). It's worked out from the pattern's **header** (its per-colour uses, §19 W2) and the stash, so it needs
no pattern document: the needs dot shows from P1 on (§15.3).

### 7.5 Schema versions and old apps
- Every record carries `v`. `clean` upgrades older shapes on read, as `cleanStashItem` already does for `scraps`.
- **Unknown fields survive:** `clean` keeps fields it doesn't know (in an `extra` bag, or by validating known fields
  and passing the rest). An older app can then re-save without destroying a newer app's data.
- **One schema number for all kinds**, `SCHEMA` in `core/`, raised whenever any kind's shape changes, and stamped as
  `v` on every item written. Every request sends it as `x-schema`. The server refuses a write from an app whose
  `x-schema` is lower than the stored item's `v` with `update_app` (§13.3); a device that pulls an item with a higher
  `v` than it knows doesn't save over it and asks for a reload (§13.1 D2). One number instead of one per kind: simpler,
  and a shape change is rare. The service worker's update prompt (step C, from the `archive/offline-app` tag) is how web
  users get there.

### 7.6 Pull horizon and tombstones
Tombstones are purged ~90 days after `deleted_at`. The server keeps, per user, the `seq` of the newest purged
tombstone; a pull whose cursor is below it answers `{ reset: true }`, and the device does a full re-read: the records
come down again from `seq 0`, and local items missing from it are dropped (except ones with pending outbox entries —
those go up as new items). That is rare and cheap, because there are only a few thousand records per user.
Tombstones **don't count** toward a kind's `max`, and list routes filter them out.

### 7.7 The sync cycle — pull, merge, push
Run by the one tab that holds the Web Lock `xbird-sync` (§13.1 E6): on start, on the `online` event, when the tab comes
back into view, on **Sync now**, on a back-off timer, and right after a local change (debounced ~0.4 s); also every
60 s while a window is in view and when a window gets focus (`poll()`: never cuts a back-off short) — two windows side
by side never come back into view (2026-12-18).

1. **Pull.** `GET /api/sync/pull?since=<cursor>` → every row of the user with `seq > cursor` (tombstones too), in
   `seq` order, pages of ~1000. The device doesn't work out what changed; the cursor does. While kinds move over one at
   a time (step B), the pull carries every kind and the device stores only the kinds it has moved; the rest still go
   through their old stores (a kind's first move starts with a full read of that kind).
2. **Merge** (on the device, per pulled item):
   - no pending entries for it → `server = pulled`, nothing else;
   - pending entries → `server = pulled`, `view = rebase(pulled, entries)`, each entry's `baseRev` becomes the pulled
     rev, and the **notice check** below runs;
   - the pulled item is our own last write (same `changed_by` and `rev` as our copy) → ignored.
   The cursor moves to the page's last `seq` after the page is stored.
3. **Push.** The outbox goes up in order, one item per request: the item as `view` shows it, over its `baseRev`, with
   its `changeId`. 200 → §7.9; 409 → step 2 for that item with the answer's copy, then push again (at most 5 times in a
   row, then back-off — §13.1 A7).

**Why pull first:** one request brings everything that changed, so the pushes then mostly pass on the first try (not
one 409 per item), and every notice is found at once, before anything goes up — one moment, not a trickle. Push-first
would be correct too (409 does the same merge); pull-first is just fewer round trips.

**The cursor moves only on a pull, never on a push answer.** Jumping to our own write's `seq` would skip another
device's write with a smaller `seq` made in between. Our own write comes back in the next pull and is ignored (step 2).

**The notice check** — tell the person only when **the result differs from what they did here** (decided 2026-12-09:
a clean merge is silent):

| Pending change | What the other device did | Result | Told |
|---|---|---|---|
| relative | anything to the item | both apply | no |
| set, field F | didn't touch F (`base.F` = theirs.F) | both apply | no |
| set, field F | changed F (`base.F` ≠ theirs.F, `changed_by` ≠ us) | ours wins | **yes** — B2, with **Keep theirs** |
| any | deleted it | not applied | **yes** — B3, **Restore it** |
| delete | changed it after our last pull | the delete wins | **yes** — B4, **Undo delete** |
| any | — | the rule clamped it | **yes** — B5 |

The other device **never resolves a resolved conflict**: the merged result is pushed as a normal write (new `rev`, new
`seq`, `changed_by` = this device), and for everyone else it's one more changed item, pulled silently. If the other
device has pending entries on it, it runs the same merge — not a second conflict, the same routine. A person whose
change was overridden elsewhere is told on the device that overrode it (which offers **Keep theirs**), not on theirs.

### 7.8 The change token
Every write stamps the row with **who made it**: `changed_by` (the client id), `change_id`, `app_version`. `rev` says an
item changed since our base; the token says **it wasn't us** — our own earlier entries and our other tabs bump `rev`
too, and those are never a problem.

- **Client id:** random, made once per local database, kept in `meta`; every tab of the browser shares it.
- **Device label** (decided 2026-12-09): a readable name made once from the browser ("iPhone · Safari", "Mac ·
  Chrome"), kept in `meta`, sent with the pull, and stored by the server per client id (`user_devices (user_id,
  client_id, label, last_pull_at, pending)`). Notices name it: "Renamed on **iPhone · Safari** too — kept yours". It's
  the person's own data, shown only to them; later Account → **Devices** lists them.
- Requests carry `x-client-id` and `x-schema`; each pushed entry carries its `changeId` (random, made with the entry).

What it's used for:
1. **A resend is applied once** (§13.1 A6): the same `change_id` as the row's last → "already saved", with the row.
2. **"Edited elsewhere"** for the notice check (§7.7): `changed_by` ≠ us.
3. **An old app writing**: a pulled item whose `app_version` is older than ours by a release → once per device:
   "**iPhone · Safari** has an old version — open it to update".
4. **Devices** (later), and E2 (§13.1): the server knows each device's pending count from its last pull.

The token holds only the **last** writer. That's enough: the question is always "was it someone other than me since my
base", never "who all".

### 7.9 The local copies — `server` and `view`
The device doesn't keep a third, "replayed" copy of everything. Each record row holds:

```
records: { kind, id, rev, server: <the server's last confirmed copy>, view?: <what the person sees> }
outbox:  [ { kind, id, change, args, baseRev, base, changeId }, … ]
```

`view` exists **only on items with pending entries** — usually a handful. The UI reads `view ?? server`.

**Invariant** (guarded, §16): `view` = `rebase(server, that item's entries)`; no entries ⇔ no `view`.

| Event | `server` | `outbox` | `view` |
|---|---|---|---|
| A change here (one IDB transaction) | — | + entry | `change(view ?? server)` |
| Push answered 200 (the stored item) | the answer | − that entry | entries left → `rebase(answer, rest)`; none → **deleted** |
| Push answered 409 (their copy) | theirs | kept, `baseRev` updated | `rebase(theirs, entries)` + notice check → push again |
| Pull brings the item | pulled | kept | entries → `rebase(pulled, entries)` + notice check; none → no `view` |
| Push refused (§13.1 C) | unchanged | entry → `problems` | `rebase(server, rest)` — the screen goes back to the server's |

So the read copy is never thrown away wholesale: it goes **item by item**, when an item's last entry is confirmed. Then
the screen reads `server`, which is normally identical; if the server cleaned something (a note trimmed, §12), the
server's version is right and is what shows.

### 7.10 The cursor
| Where | What |
|---|---|
| Server | the counter, per user — `user_sync.seq` (§6.1); every row keeps the counter value of its last write |
| Device | the cursor — the highest `seq` this device has pulled, in the local database's `meta` |

The server keeps no cursors for correctness (it notes each device's last pull in `user_devices`, for Devices and E2).
The pull is one range read over an index on `(user_id, seq)`: a row changed five times while away comes down once, in
its latest state; a row nobody touched never comes down.

---

## 8. Migration plan

Every step keeps the app working, and old tabs keep working through one deploy. Each SQL step is additive until the
last. Per memory: dev branch only, never production, until a release.

| # | Step | Breaks anything? |
|---|---|---|
| **0** | **Now, before the stash/projects release.** 0a stable fabric ids + alias map (§4.1) — **done**. 0b `clean*` keep unknown fields (§7.5). 0c stash saves retried, not dropped — an in-memory queue that **resends the whole entry** as today; no named changes yet (without the change token a resend could apply them twice). 0d text limits (§12), its own commit after 0b/0c (decided 2026-12-09) | no |
| **R** | **Rebranding: `stitchwork` → `xbird`** in every name the code still uses — package, debug hook, localStorage keys, IndexedDB, the file formats. Decided: the full rename, old files still read. Six sub-steps, §8.1 | no — new files not opening in older apps is accepted: there are none in use (decided 2026-12-09) |
| **015** | `user_sync` (the per-user counter, §6.1) and `user_devices` (§7.8). `user_items`: add `v`, `rev`, `seq`, `changed_by`, `change_id`, `app_version`, `deleted_at`, generated `ref`; index `(user_id, seq)`. `patterns`: add `seq` and the token columns. A trigger on both tables raises the user's counter and stamps `seq` on every insert / update (on `patterns`, not when only the live-editing columns change), so the old routes stamp it too. `patterns` gets `deleted_at` too; deleting a project tombstones its progress days. Deletes on `user_items` become `deleted_at = now()`; list routes and caps skip them. Backfill: existing rows get `seq` in `updated_at` order | no — additive; old clients don't see tombstones |
| **016** | Copy `threads` → `floss`/`bead`, `user_specials` → `special`, `user_presets` → `preset`, `reader_checks` → `check`, `user_tips` → `tips`. Idempotent (`on conflict do update where newer`), re-run right after the deploy to catch writes in between. The old routes (`/api/threads`, `/api/specials`, `/api/presets`, `/api/checks`, `/api/tips`) become thin wrappers over records, so open tabs keep working | no |
| **017** | Prices: split the one record into one per key (server-side script + `clean` that reads both shapes). Ships **in the same release** as the prices kind moving to the engine (step B), so prices move once | no (reads both) |
| **018** | `picture_uses (user_id, picture_id, owner_kind, owner_id)`, written when pattern records and projects are saved. Replaces the `LIKE` scans and `data->>'image'` in `server/pictures.ts` | no |
| **P** | **Preparation for speed (§19).** The load numbers: `tests/perf/load.perf.ts` and its baseline written in §19.3. The bundle check (§19 W5). Any time before A — the baseline must be taken before anything of B lands | no |
| **A** | Server: `PUT` / `DELETE /api/items/:kind/:id` over a base rev (409 with the server's copy), `GET /api/sync/pull?since=<seq>`, `GET /api/sync/manifest`, the change token and `x-schema` (§7.5, §7.8), error codes (§13.3), `seq` and headers of patterns in the pull (§15.8), one `patternHeader(doc)` (§15.10), the missing-`stats` backfill as a one-off script (its code leaves `listPatterns`), `needs` dropped from pushed projects (§7.4), the per-colour uses in the header (§19 W2), long-lived cache headers on thumbnails and pictures (§19 W4). The change functions in `core/` (stash first), each declaring its fields and relative/set — used by the devices only | no — a base rev is checked only when sent |
| **B** | Browser: per-owner IndexedDB + `collection(kind)` + outbox + `server`/`view` (§7.9) + the sync cycle (§7.7), with its status and problems (§13); the page painted from the local DB before any network (§19 W1); `collection(kind)` read in bulk, one update per pull page (§19 W3). Kinds move over **one at a time**, stash first (biggest gain), then wants, progress, projects, prices (with 017), own materials, specials/presets (their localStorage copies — `mySpecials`, `myPresets`, `lastPreset` — imported once, the "synced ids" lists `mySpecialsSynced` / `myPresetsSynced` dropped), checks (`readerChecks`), tips (`tips`). With the first kind: `navigator.storage.persist()` at sign-in (§20.4), and sign-out clears the `cache`-class keys (§20.3). With the last kind: I13 enforced (§20) | each kind is a release; the old API stays for the other kinds |
| **C** | The service worker (B21), ported from the `archive/offline-app` tag (§14.1): installed on this device → the whole app saved, opens and works offline; never installed → one "install the app" page | — |
| **D** | Patterns' bookkeeping (`accountRevs`, `pictureSync`) into the per-owner DB; the draft stays as it is | browser storage — read the old keys once, then remove them (RELEASING.md rule) |
| **019** | After a release with no old clients left: drop `threads`, `user_specials`, `user_presets`, `reader_checks`, `user_tips` and their wrapper routes | yes, for old tabs only — **ask first**; a MAJOR note |

Order for B68 as a whole: **0 + R1 + R4a + R4b → P → R2 → 015 → A + B (stash, with R3) → 016 → B (the rest; prices with
017) → C → 018 → D (finishes R3) → R5 → 019.** Step 0 belongs in the current release. The rest is B68's XL.

**Every step** ends with its guards from §16 green and the checks of §17.6. A step that changes stored data (015–019,
R2, R3, R4b, D) runs **on the Neon dev branch only, never production**, until its release; anything that breaks
stored data (019) is **asked first**. New `.xbird` files not opening in older apps (R4b) is accepted: there are
no older apps in use (decided 2026-12-09).

### 8.1 Rebranding — `stitchwork` → `xbird` (audit 2026-12-09)

The app has been пташечка / `.xbird` for a while, but its internal name is still `stitchwork` in ~45 places in code
(plus tests, fixtures and docs). Some are only names in code; others are **stored on people's devices, in the account
DB, or inside files they've already exported** — those need a read-both period, never a plain rename.

**Where `stitchwork` still is**

| Sort | Where | Stored? |
|---|---|---|
| Package name | `package.json` `"name"` | no |
| Debug / e2e hook | `window.__stitchwork` (`ui/EditorApp.tsx`), used by `tests/e2e/*` (`helpers.ts`, `editor.spec.ts`, `flows.spec.ts`), `tests/perf/drawing.perf.ts`, `scripts/help-shots.mjs` | no |
| localStorage keys | `stitchwork.*`, ~45 literals in ~30 files: `ui/theme/appTheme.ts`, `ui/account/{modeBoot,accountHint}.ts`, `ui/header/toolbarPrefs.ts`, `ui/side/*`, `ui/projects/*`, `ui/threads/ThreadsApp.tsx`, `ui/fabrics/FabricsApp.tsx`, `ui/home/HomeApp.tsx`, `ui/guide/Guide.tsx`, `ui/dialogs/ChangelogDialog.tsx`, `ui/stage/Stage.tsx`, `ui/readerCheck/CheckApp.tsx`, `editor/{tips,access,printOptions,keepPattern,panelSections,presetsLibrary,specialsLibrary}.ts`, `editor/images/largePhoto.ts`, `persistence/local/{browserLibrary,localChecks,indexedDbRepositories}.ts`, `persistence/cloud/{accountPatterns,accountPictures}.ts`; the `storage` event in `ui/stitches/StitchesApp.tsx`; the pre-paint boot scripts in `app/[locale]/layout.tsx` (theme, mode, signed-in) | **device** |
| IndexedDB | database `stitchwork` v5 (`persistence/local/indexedDb.ts` `DB_NAME`) | **device** |
| Pattern file marker | `app: "stitchwork"` — written by `core/formats/json/serialize.ts`, checked by `json/parse.ts` (`isDoc`), `formats/pdf/patternAttachment.ts` (the pattern inside a PDF), `server/patterns.ts` (validator) | **files people have + `patterns.doc` in the DB** |
| .oxs extras | attributes `stitchwork`, `stitchwork_x/_y`, `_special`, `_block`, `_def`, `_turn`, `_materials`, `_specials`; `software="Stitchwork" software_version="1.3"` — `core/formats/oxs/{exportOxs,importOxs}.ts`, `core/readerCheck/oxsSuite.ts` (test-file texts), the regex in several tests | **files people have** |
| Docs | `docs/ARCHITECTURE.md` (title "Stitchwork — …", key names), `docs/SPEC.md` (57), `.claude/HANDOFF.md`, `docs/IMPORT-PARITY.md`, this audit | no |
| Fixtures | `tests/fixtures/oxs-showcase/showcase.oxs` (+ `.txt`) — generated; `tests/fixtures/legacy/*`, `1.oxs`, `1.json`, `xbird-v1*.xbird` — **old files on purpose** | — |
| Left alone | `index.html` (the old single-file app, not edited); SPEC's history entries (they describe what was) | — |

**Decided (2026-12-09): the full rename, R1–R4b.** Old files keep opening: `app: "stitchwork"` and `stitchwork_*`
are read by every later version (`tests/fixtures/xbird-v1.xbird` and `legacy/*` prove it, never regenerated).
**Decided (2026-12-09): new files may not open in older apps** — there are no older apps in use, so R4b doesn't
wait a release for R4a: they ship together, with step 0.

**Steps**

| # | Step | Ships | Breaks anything? |
|---|---|---|---|
| **R1** | Names only: package, debug hook, docs | with step 0 | no |
| **R4a** | Readers take both names; writers unchanged | with step 0 | no |
| **R2** | localStorage keys through one helper + copy old → new on every load | next release | no — read-both |
| **R4b** | Writers switch to `xbird` (after R4a, in the same release) | with step 0, after R4a | no — older apps would refuse new files, but none are in use (accepted) |
| **R3** | IndexedDB: the new per-owner databases are `xbird-*`; `stitchwork` copied out, then deleted | with step B | no |
| **R5** | Clean-up: lint forbids `stitchwork` outside the compat readers and old fixtures | after R4b | no |

#### R1 — names only (one commit)
- `package.json` `"name": "xbird"`.
- `window.__stitchwork` → `window.__xbird`: `ui/EditorApp.tsx` (the hook + comment), `tests/e2e/helpers.ts`,
  `editor.spec.ts`, `tests/perf/drawing.perf.ts`, `scripts/help-shots.mjs`. One `type XbirdHook` in `helpers.ts`
  instead of the dozen inline `window as unknown as { __stitchwork: … }` casts.
- Docs: ARCHITECTURE.md title and current-state wording, HANDOFF.md, IMPORT-PARITY.md, RELEASING.md's
  compatibility rules (name both: "`xbird.*`, and `stitchwork.*` read once"). SPEC history stays as written.
- Check: `pnpm check`, full `pnpm test:e2e` (every spec uses the hook).

#### R4a — readers accept both (one commit)
- `core/formats/brand.ts` (new): `APP_IDS = ["xbird", "stitchwork"] as const`, `isAppId(v)`; `OXS_PREFIXES =
  ["xbird", "stitchwork"]`. The only place the old name lives after R5.
- `json/parse.ts` `isDoc`, `pdf/patternAttachment.ts`, `server/patterns.ts` validator → `isAppId(d.app)`.
  `PatternFile.app` typed `"xbird" | "stitchwork"`.
- `oxs/importOxs.ts`: one `ours(attrs, name)` = `attrs["xbird_" + name] ?? attrs["stitchwork_" + name]` (and the bare
  `xbird` / `stitchwork` palette attribute) for `_x`, `_y`, `_special`, `_block`, `_def`, `_turn`, `_materials`,
  `_specials`.
- Tests: every reader test gets a twin with the new names (a pattern with `app: "xbird"`, an .oxs with `xbird_*`
  attributes, the server validator, a PDF attachment); the existing old-name tests stay as they are.

#### R2 — localStorage keys
- `core/storageKey.ts` (new): `storageKey(name)` → `"xbird." + name`, `OLD_PREFIX = "stitchwork."`. Every literal in
  the ~30 files listed above uses it, including the dynamic ones (`refs.<id>`, `fold.<name>`, `tipSeen.<tour>`,
  `<kind>sView/Sort/Picked`) and `keptScroll.ts`'s sessionStorage keys.
- **It's a registry, not a string builder (§20.3):** every allowed name is listed with its class (`boot`, `setting`,
  `hint`, `seen`, `cache`, `draft`, `tab`); the data and sync-state keys of §20.2 are listed as `legacy` until step B
  moves them out. `localStorage` / `sessionStorage` are touched only through it — lint, with I8.
- `migrateKeys(storage)`: for each `stitchwork.*` key, if the `xbird.*` twin is missing copy it; then remove the old
  one. Pure, takes a `Storage`, unit-tested (copies, doesn't overwrite a newer twin, survives a full quota, skips
  junk). Runs on **every load** — a tab open from before the deploy may still write old keys.
- It must run **before anything reads a key**: as the first boot script in `app/[locale]/layout.tsx`, ahead of
  `THEME_BOOT_SCRIPT`, `MODE_BOOT_SCRIPT`, `ACCOUNT_BOOT_SCRIPT` (otherwise the first load after the deploy shows the
  default theme / mode / signed-out look). It's inline, so `MIGRATE_KEYS_BOOT_SCRIPT` is built from the same function
  (`.toString()`) and the test runs that string too. sessionStorage the same, in the same script.
- `storage` events: `StitchesApp` listens for the new name; an old tab's write lands under the old name and is picked
  up on the next load — acceptable for one deploy.
- `persistence/local/browserLibrary.ts` already reads the even older `stitchwork.library` once — it now looks for
  it under the old name only (it's pre-migration data), then removes it.
- e2e: helpers set `xbird.*`; one spec seeds `stitchwork.theme = "dark"`, `stitchwork.mode = "stitch"`,
  `stitchwork.mySpecials`, reloads, and checks: dark theme on the first paint (no flash in `layout.spec.ts` terms),
  stitch mode, the special in the library, no `stitchwork.*` keys left.
- Kept for good (RELEASING.md: old browser data is read).

#### R4b — writers switch (with R4a, in the same release)
- `json/serialize.ts` writes `app: "xbird"`; `oxs/exportOxs.ts` writes `xbird`, `xbird_*`, and
  `software="xbird" software_version="<package version>"` (the stale `1.3` goes).
- **No `XBIRD_VERSION` bump:** the content is the same, every app since R4a reads it, and a bump would make R4a-era
  apps refuse the file for nothing. An app older than R4a would refuse a new file ("not a pattern
  file"); there are none in use, so this is accepted (decided 2026-12-09) and R4a doesn't ship a release earlier.
  Release note in the MINOR notes, not a MAJOR.
- Regenerate `tests/fixtures/oxs-showcase` (`.oxs` + `.txt`); `readerCheck/oxsSuite.ts` texts say `xbird`; the tests'
  "strip our extras" regexes take both (`/ (xbird|stitchwork)(_\w+)?="[^"]*"/g`, once, in a test helper);
  expectations of `app: "stitchwork"` → `"xbird"` (routes, validators, snapshots, importExport, libraryPage, e2e).
- Account DB: rows in `patterns.doc` keep `"stitchwork"` until they're next saved — no SQL migration; the readers
  take both. (`patterns.sql.test` keeps one old-name row on purpose.)
- `docs/IMPORT-PARITY.md`: the attribute names.

#### R3 — IndexedDB (inside step B)
- IndexedDB can't rename a database; copying every picture blob now, and again in B, is waste. So `DB_NAME` stays
  `"stitchwork"` until B.
- B opens `xbird-u-<userId>` / `xbird-guest` (§7.1); D moves `patterns`, `patternMeta`, `drafts`, `refs`,
  `underlays`, `snaps`, `images` into them. The copy is checked (counts, and each blob's size), recorded in `meta`,
  and only then `deleteDatabase("stitchwork")`. Interrupted → it resumes on the next load; the old database is read
  as long as it exists.
- Guest vs account: the old database belongs to whoever is signed in at the time of the move; signed out it goes to
  `xbird-guest` (the account adopts it on sign-in, §7.1).
- e2e helpers delete both names; one spec seeds a `stitchwork` v5 database with a pattern and a picture and checks
  they're there after the move and the old database is gone.

#### R5 — clean-up
- `eslint.config.mjs`: no `stitchwork` string outside `core/formats/brand.ts`, `core/storageKey.ts`, the R3 move and
  tests' old-file fixtures.
- `grep -ri stitchwork` leaves only: those files, `index.html`, `tests/fixtures/legacy/*`, `xbird-v1*.xbird`,
  `1.oxs` / `1.json`, and SPEC's history.

## 9. What this gives the mobile app (B69)

The same `core/` (kinds, `clean`, changes, plan, calculator, progress), the same two sync routes, and the same records
table. The phone needs a SQLite `records` + `outbox` and the sync loop, and nothing on the server changes for it.
The list in BACKLOG §5 "what it needs first" becomes: B68 done ⇒ items 1–3 are done.

---

## 10. Decisions for you

1. **Stash and projects signed out?** Today they need an account (`role: "stitch"`). With a guest database they could
   work signed out and be adopted at sign-in, like specials. That is a product choice (free vs Pro, B62).
   **Decided: no.** The stash, projects, progress, wants and prices are for signed-in users only, so there's no guest
   database for them and nothing to adopt at sign-in (§7.1 simplifies: one local database per account).
2. **Floss and beads as two kinds** (`floss`, `bead`) or one `colour` kind? Recommended: two, symmetric with `fabric`.
   **Decided: two kinds.**
3. **Keep the stash as records** (recommended) or a typed `stash` table? See §3. **Decided: records.**
4. **Build the engine** (recommended: small, per user, reuses `core/`) or adopt PowerSync / Zero?
   **Decided 2026-12-09: our own.** With closed items (§7.3) it's an outbox and two routes; the table stays compatible
   with PowerSync should that ever be wanted.
5. **Step 0 now?** Stable fabric ids, unknown fields kept, and stash saves not lost are worth doing before the
   stash/projects release, because they protect real data from day one.
   **Decided: yes.** Ids that rely on nothing editable: done for fabrics (§4.1), checked for floss and beads (§11.5).
   Plus a new audit: a length limit on every text field (§12).
6. **Name the other device in notices?** **Decided: yes** — a device label ("iPhone · Safari"), §7.8.
7. **The guest database after sign-in?** **Decided: deleted** once everything adopted is confirmed by the server (§7.1).
8. **Tell the person when edits from two devices merge cleanly?** **Decided: no** — only when the result differs from
   what they did here (§7.7).
9. **Text limits in the current release?** **Decided: yes**, as step 0d, its own commit after 0b and 0c (§8).
10. **Is `project.needs` synced?** **Decided: no** — worked out on each device (§7.4). **Changed 2026-12-16: yes** (§7.4).
11. **§4.8 leftovers.** **Decided:** the missing-`stats` backfill becomes a one-off script in step A (with
    `patternHeader`), and the code in `listPatterns` goes; `pattern_windows` cleanup stays as it is.

---

## 11. Answers to your notes (2026-12-09)

### 11.1 "So the app works with the local DB only, and all changes go to the server async?"
Yes, for records of a signed-in user. The screen reads the local DB and writes the local DB + the outbox; sync runs
behind. But **the server stays the source of truth.** The local DB is a copy of the account plus the outbox. It can
be wiped and pulled again at any time; only the unsent outbox is precious. On a new device the first open pulls
everything (a few thousand small items), with skeletons until it's there; after that every open is instant.

### 11.2 "We'll have to run migrations of the local IndexedDB on every load"
No. There are two different things:
- **The database's structure** (its stores): with generic stores (`records`, `outbox`, `meta`), it almost never
  changes. When it does, IndexedDB's `onupgradeneeded` runs **once**, when the version number goes up — not on every
  load. That's how `stitchwork` went from v1 to v5 already.
- **An item's shape**: each item carries `v`. When it's read, a pure function in `core/` upgrades it from older shapes,
  as `XBIRD_MIGRATIONS` does for pattern files and `cleanStashItem` already does for `scraps`. It's lazy (only items
  that are read), the same code on server, web and phone, and tested with fixtures of old shapes. Nothing scans the
  whole database at load.

### 11.3 "Something will definitely fail at some point"
Yes. The rule is: **every failure is visible and recoverable, never a silent loss.**

| What fails | What happens |
|---|---|
| Offline, server down, timeout | The outbox waits and retries with back-off. A small "N not synced" status shows; nothing is lost |
| Tab closed or crashed mid-save | The outbox is in IndexedDB, written in the same transaction as the change, and is sent at the next open |
| 409 — changed elsewhere | The change is redone on the server's copy (§7.3) |
| The change no longer applies (item deleted elsewhere) | Dropped, with a toast if it matters |
| Server refuses (invalid, over the cap) | The local item goes back to the server's copy, and a toast says what wasn't saved |
| An old app meets a newer item (`v` higher than it knows) | It doesn't save over it, and says "update the app" |
| IndexedDB unavailable (private mode, quota) | Online-only mode, as today: reads and writes go straight to the server |
| Local DB broken, or a bug in a change | The same entry failing N times is set aside and shown. **Account → "Reset this device"** wipes the local DB and pulls again; the server copy is always whole |

### 11.4 "Treat every item as a closed item, like a pattern: JSON with a version. The stash too? Each project?"
Yes — and it makes the plan simpler; §7.3 is rewritten around it. A pattern is `doc + rev`, saved whole, refused when
stale. Every record works the same way: `{ kind, id, v, rev, data }`. There is one protocol for everything, a dumb
server that only checks revs, and no server-side change functions. Two questions decide how well it works:

**1. How big is one item?** Not "the whole stash" as one item:

| | The whole stash as one item | One item per colour / piece (recommended) |
|---|---|---|
| Size of a save | all of it (up to 5 000 entries, ~0.5 MB) on every tap of + | a few hundred bytes |
| When phone and laptop collide | any change on both, every time | only when the same colour is touched on both |
| A first sync / a pull | everything again | only what changed |

The rule: **one item is the smallest thing a person changes on its own.** A stash colour or fabric piece, a project
(with its settings, pins, events — it's edited as a whole), a progress day (logged on the phone while the project is
edited on the laptop), a want, a price key. A pattern stays one item, because it is edited as a whole.

**2. What happens when it's stale (409)?** For a pattern a person decides (the conflict dialog). For the stash or a
project a dialog would be wrong ("which stash do you keep?"). So the outbox remembers the **change**, not the result —
"take 1 skein of 310", not "310 has 4 skeins" — and redoes it on the server's copy. The change functions mostly exist
already (`step`, `withStatus`, `withEvent`, the order actions); they become one function per change, on one item.

### 11.5 Floss and bead ids rely on nothing editable
- **Catalogue:** `dmc:310`, `dmc:C310`, `anchor:403`, `madeira:2713`, `dimensions:…`, `avrora:…`, `cxc:…`, `bead:00557`
  (Mill Hill), `preciosa:13600` / `preciosa:<code>/<article>`. The prefix is a constant per catalogue in
  `catalog.ts`, not made from the brand's name; the rest is the maker's own number. Names, hex, series and the pack
  can be fixed in the data freely without moving an id.
- **One's own:** `custom:<random>` (floss and beads) and `fabric:own-<random>`. They are made once, and editing brand,
  series, code, name or colour keeps the id (`ThreadsApp.tsx:58`, `FabricsApp.tsx:155`).
- **Guarded:** `shippedIds.test.ts` (§4.1) covers all three catalogues; every one of v2.5.1's 2 653 floss and bead ids
  is still there.
- **Caveat:** a maker renumbering a colour is a new id; the old one stays, with an alias, as the test demands.

---

## 12. Text fields — a length limit on every one (light audit, 2026-12-09)

Today limits are scattered: in the field (`maxLength` 7, 40, 60, 200), in the cleaners (40, 60, 80, 120, 200), or
nowhere. Most fields have **no limit in the field**, and some none anywhere.

| Field | Where you type it | Limit in the field | Limit when stored |
|---|---|---|---|
| Pattern name | header, New pattern, My designs rename | — | — (only the 20 MB file) |
| Pattern info: designer, publisher, source, year, ref, mapped by/date | side panel ▸ Pattern info | — | — |
| Pattern info: copyright, notes, instructions | same (multi-line) | — | — |
| Reference window name | the window's title | — | — |
| Own floss / bead: brand, series, code, name | Floss / Beads ▸ +, key form | — | brand, series, name 120; code 40 |
| Own fabric: maker, fabric, code, colour name | Fabrics ▸ + | — | maker, fabric, colour name 80; code 30 |
| Project: name, maker | New project, project page | — | 200 |
| Project note, kit | project page | — | 200 |
| Progress day note | log dialog | 200 | 200 |
| Stash note | stash row | — | 200 |
| Preset name | Presets | 60 | 60 (brands 60 each) |
| Special stitch name | special editor | 40 | 40 |
| Reader check: app name, mark notes | Check page | 60 / — | 60 / — |
| New brand chip | "This pattern uses" | — | 60 |
| Admin grant note | Access page | 200 | 200 |
| Search boxes, Go to, palette number, typed codes | many | — | not stored |

**Decided 2026-12-09: three sizes (tiered), in one place** (`src/core/text/limits.ts`):
- **Code — 20:** a colour's number, an article.
- **Name — 50:** every name and short label: pattern, project, preset, special stitch, reference window, brand, series,
  maker, fabric, colour name, app name, designer and the other one-line pattern info fields.
- **Note — 200** (as now): stash, project, progress day, check notes, admin note. And **long text — 2 000** for a
  pattern's copyright, notes and instructions (OXS files carry real instructions; 50 would cut them).

How it's enforced:
1. **In the field:** the kit's `TextField`, `Combobox` (and so `BrandField`) and a `textarea` take `maxLength`, with
   Name as the default, so a new field is limited without anyone remembering to.
2. **When stored:** each `clean*` trims new writes to the same constants, on server and device.
3. **Old data is never cut:** something already stored longer is read as it is (RELEASING.md's rule). It's only
   limited when edited, the field showing the full text.
4. **Imported files** (`.oxs`, `.xsd`, PDF, CSV): a name longer than 50 is cut at import, and the full one kept in the
   pattern's notes.
5. A test walks `src/ui` for a text input without `maxLength` (as the motion test does for keyframes).

---

## 13. Sync status and problems — what the person sees (2026-12-09)

Extends §11.3. The rule stays: **every failure is visible and recoverable, never a silent loss.** Two parts: a status
that is always there (online / offline / waiting / needs attention), and a notice for every problem a person must
decide on.

### 13.1 Every failure, sorted by what we do with it

Each outbox entry's push ends in one of five outcomes. The sync loop sorts every error into one of them (one pure
`classify(error | response)` in `core/`, unit-tested with each case below).

**A. Transient → retry quietly, never give up.** The entry stays in the outbox and keeps its place.

| # | Case | Notes |
|---|---|---|
| A1 | No network (`navigator.onLine` false, `fetch` throws) | retry on the `online` event |
| A2 | Network looks up but nothing gets through (Wi-Fi without internet, captive portal, VPN down) | `onLine` lies → "offline" also when the last 3 requests failed to connect |
| A3 | Timeout (no answer in 15 s) | the request may have arrived — see A6 |
| A4 | Server 500 / 502 / 503 / 504 (deploy, Neon waking up, Vercel error) | |
| A5 | 429 too many requests | wait `Retry-After` |
| A6 | **Sent, answer lost** (connection dropped after the server saved) | the retry must not apply the change twice (−1 skein twice). Each entry has a `changeId`; the server stores the last `changeId` on the record, and a resend of the same one answers "already saved" with the record |
| A7 | 409 again and again (another device keeps saving the same item) | redo up to 5 times, then back off like A4 |

Back-off: 1 s, 2 s, 4 s … up to 5 min, with jitter; and at once on `online`, when the tab comes back into view, and on
**Sync now**. Transient never turns into "failed" or a lost change. It only gets louder: the status says **Can't reach
the server** after ~2 min of failures while online, and a notice comes after **24 h** of unsent changes (§13.3).

**B. Conflict → redone automatically; told only when the result isn't what the person did.** (§7.3)

| # | Case | What happens | Told? |
|---|---|---|---|
| B1 | Changed elsewhere, the change still applies (−1 skein on both, a pin on a moved project) | redone on the server's copy | no — the result is both changes |
| B2 | **The same field set on both** (a project's name, a note, a price — a *set* change whose field the other device changed, §7.7) | ours wins (redone last) | **yes**: "‹Project› was also renamed on ‹iPhone · Safari› — kept yours", with **Keep theirs** |
| B3 | **Item deleted elsewhere**, we changed it | the change doesn't apply | **yes**: "‹Project› was deleted on ‹iPhone · Safari› — your changes weren't applied", with **Restore it** (recreated from this device's copy) |
| B4 | We deleted it, it was changed elsewhere | the delete wins | **yes** if the other change was after our last pull: "deleted here, but it had been changed on another device", with **Undo delete** |
| B5 | Redone, the result breaks a rule (two devices used the last skein → −1) | clamped to the rule (0) | **yes**: what was clamped |
| B6 | **A pattern** changed on both (drawing can't be redone) | the conflict dialog as today: keep mine / take theirs / keep both (mine as a copy) | **yes** — a dialog, waits for the person; other entries keep going |

**C. Refused → not retried; the item goes back to the server's copy, and the person is told at once.** The entry is
**set aside**, not deleted (§13.3, **Problems**), with its data, so nothing typed is lost.

| # | Case | Said |
|---|---|---|
| C1 | 400 — invalid (a bug: the device made something `clean` refuses) | "‹What› wasn't saved — something went wrong", **Report** (copies the details) |
| C2 | 413 / 422 — too big, too long (§12), too many | "‹What› is too large to save" |
| C3 | Account full (pictures storage cap — today's `accountFull`) | "Your account is full — ‹what› stays only on this device", **Manage space** |
| C4 | 403 — not allowed (a stitcher-only kind without the role, a shared item one lost access to) | "‹What› couldn't be saved to your account" |
| C5 | 404 — gone on the server for good (purged past the 90-day horizon, §7.6) | as B3, with **Restore it** |

**D. The whole sync stops → a lasting notice; the outbox is kept and goes up once it's fixed.**

| # | Case | Said / done |
|---|---|---|
| D1 | 401 — the session ended (expired, signed out on another device, password changed) | **Sign in again to sync** — after signing in as the **same** account the outbox goes up; as **another** account it stays in the first one's database (§7.1), never mixed |
| D2 | **Update the app**: the server refuses an old app, or a pulled item has a `v` this app doesn't know (§7.5) | **A new version is ready — reload**; nothing is saved over the newer item; the outbox goes up after the reload |
| D3 | The account was deleted (on another device) | "This account no longer exists"; **Save a copy** (export) of this device's data, then the device's database is removed |
| D4 | The server is down for long (A4 for hours) | the same as A, the 24 h notice |

**E. On this device — not network at all.**

| # | Case | Said / done |
|---|---|---|
| E1 | **Device storage full** while saving an action (IndexedDB quota) | the action itself fails → an error toast at once (CLAUDE.md §3) — not a background error |
| E2 | **The browser cleared the site's data** (Safari drops it after 7 days unused for sites not installed; "Clear browsing data") | asked against with `navigator.storage.persist()` at sign-in; when it happens anyway, the device pulls everything again and says "This device's copy was cleared by the browser — anything not synced before is lost" (known from the server: this `clientId` was last seen with unsent changes counted, sent on every pull) |
| E3 | IndexedDB not available (private mode, a broken profile) | online-only mode as today, said once: "Changes go straight to your account — they need the internet" |
| E4 | The database upgrade is blocked by another open tab on an older version | "Close the other ‹app› tabs to finish updating" |
| E5 | **The same entry fails the same way 3 times** (a bug in a change function, a corrupt local item) | set aside like C1; the rest keep going; **Reset this device** in Account (§11.3) |
| E6 | Several tabs | any tab writes its changes into the shared outbox (IndexedDB keeps them in order); only the tab holding the Web Lock `xbird-sync` runs the cycle (§7.7); when it closes, mid-push or not, the lock passes to another tab, which goes on from the outbox (a push cut off is resent with the same `changeId` — A6). All tabs show the same status and re-read changed items via BroadcastChannel |

**F. Pictures** (go up before the records that use them, as today).

| # | Case | Said / done |
|---|---|---|
| F1 | Upload fails (transient) | as A; the record waits for its picture |
| F2 | Too large, account full | as C2 / C3; the record goes up **without** the picture, the picture stays on this device, marked |
| F3 | A record arrives whose picture never came (the other device's upload failed) | a placeholder "picture still on your other device", not an error |

**Signing out with unsent changes** — not an error, but a loss risk: sign-out asks "**N changes haven't reached
your account yet.** They stay on this device and go up the next time you sign in here." — **Sign out anyway** /
**Wait for sync**.

### 13.2 Online / offline — the status

One **sync status** in the header, its slot there from the first paint (CLAUDE.md §4: it never appears later or
pushes anything). Small: an icon, plus a word only when something needs a look. The editor's status bar
(`ui/status/StatusBar.tsx`, `saveState`) reads the same state instead of its own.

| State | Icon | Word | When |
|---|---|---|---|
| Guest | device | — (tooltip: "Saved on this device only") | signed out |
| Synced | cloud ✓ | — (tooltip: "Synced · 2 min ago") | outbox empty |
| Syncing | cloud ↑ (`pulse`) | — | a push or pull running |
| **Offline** | cloud with a slash | **Offline** (+ "· N waiting" if any) | A1/A2 |
| Can't reach the server | cloud ! | **Not synced** · N | A3–A5 after ~2 min |
| **Needs attention** | red dot | **N problems** | anything set aside (B6, C, E5) or D |

A click opens a popover (kit `Popover`): last synced, what's waiting (by kind: "3 stash changes, 1 project"),
**Sync now**, the **Problems** list (each with its actions: Retry, Keep theirs, Restore, Discard my change, Report),
and **Reset this device**. Discard is the only way a set-aside change is ever dropped, and it asks.

**Being told about it** — toasts for moments, the status for conditions:
- **Going offline:** one toast: "**You're offline.** Changes are kept on this device; your other devices won't see
  them until you're back online." Not again in this session unless it was back online for a while.
- **Back online:** if changes were waiting, one toast when they're all up: "Back online — 12 changes synced". If any
  failed, the toast says so and opens the Problems list.
- **Offline for long:** after 24 h with unsent changes, a lasting notice (an account notice, as an overlay — never a
  banner above content): "Changes from ‹date› are only on this device." With the editor's existing "Not saved" this
  is the one place the person is reminded the work is invisible elsewhere.
- **Each problem** (B2–B6, C, D, E) is a toast when it happens (with its action) **and** stays in Problems until
  dealt with — closing the toast doesn't lose it.
- No OS notifications (Notification API): the person is in the app when this happens. Possibly later for the
  installed app.

### 13.3 What the server needs for this
- The change token on every write (§7.8): `changeId` per pushed change and `x-client-id`, kept on the record with the
  app version → A6 answers "already saved"; B2–B4 know it wasn't us.
- `x-schema` on every request (§7.5) → `update_app`.
- Error answers with a code, not only a status: `{ error: "too_large" | "account_full" | "invalid" | "forbidden" |
  "gone" | "update_app" | "session" }`, so `classify` doesn't guess.
- The pull sends `clientId` and the outbox size → E2 can be told (and later: Account → **Devices**, each one's last
  sync, "your phone has 4 changes it hasn't sent").

### 13.4 Tests
The full list per step is §16; this section's part of it:
- `classify` and the back-off: unit, one per case above.
- e2e with `context.setOffline(true)` and `page.route` answering 500 / 401 / 409 / 413 / a dropped answer: the status
  word and icon, the toasts, Problems and its actions, nothing lost after a reload, A6 not applied twice.
- `layout.spec.ts`: the status slot doesn't move between states.

### 13.5 Where it goes in the plan
Built in **step B with the first kind (stash)** — the status, `classify`, back-off, Problems and the sign-out
question are the sync loop's own parts, not an add-on. Server bits (§13.3) in **step A**. The editor's `saveState`
moves onto it in **D**.

---

## 14. Offline only when installed (decided 2026-12-09)

Browser storage can be cleared (Chrome under disk pressure, Safari after 7 days without a visit, the person clearing
data). What can be lost is only what hasn't reached the server — so the risk grows with **time offline**. Decision:
**one sync engine, two policies**, chosen per window.

- **Installed** — `matchMedia("(display-mode: standalone)")` (+ `navigator.standalone` on iOS); a native app (B69, or
  a desktop pack later) sets it itself: **offline allowed**. The local DB is the working copy; everything in §13.
- **Browser tab: online first.** The same local DB and outbox (fast opens, a crashed tab, a few seconds' drop), but
  long offline work isn't allowed.

| | Browser tab | Installed app / native app |
|---|---|---|
| Local DB | a cache: instant opens; changes sent at once | the working copy |
| A short drop (seconds) | the outbox waits and goes up when back; nothing said | the same |
| **Offline confirmed** (§13.1 A1/A2) | **read-only**: what's shown stays, controls that change things are `disabled`, the status says **Offline — install the app to work without the internet** (+ **Install**) | works, §13.2's status |
| The editor | the open pattern stays editable (as today), "Saved only in this browser until you're back" — stopping someone mid-drawing is worse than the risk | works |
| `navigator.storage.persist()` | asked | asked (Chrome grants it to installed apps) |
| **Opened with no internet** | Never visited: the browser's own "No internet" page — nothing we can do. Visited, app **never installed on this device**: a tiny service worker answers with one saved page, **You're offline — install the app to use it without the internet**. App **installed on this device** (Chrome / Edge share one service worker): the whole app opens, read-only (the page decides, §14.1) | the service worker serves the whole app; it opens and works (B21) |

Notes:
- Chrome / Edge: the tab and the installed app share one origin, so **one storage**. Installing moves nothing; only the
  policy differs per window.
- Safari "Add to Dock" (Mac) and the iOS home screen: **their own storage** — a new sign-in and a first pull; no 7-day
  clearing there.
- Firefox mostly can't install: tabs only; the Install hint there says to use Chrome, Edge or Safari.
- Phones: installing isn't offered there today, so phone browsers are read-only when offline until B69.
- Installing lowers the risk; it doesn't remove it (clearing Chrome's data clears the installed app too). The server
  stays the real copy, and §13's reminder of unsent changes stays.
- **Guests** keep everything only in the browser, online or not — the biggest risk today. Said in the status's tooltip
  and in the Account menu: "Saved only in this browser — sign in, or install the app, to keep it safe." Never a banner
  above content (CLAUDE.md §3–4).

In a tab, most of §13 becomes rare (no 24 h notice, few offline conflicts), but the engine keeps all of it for the
installed app and for two devices online at once.

### 14.1 The service worker can't tell a tab from the installed app

Learned from the old branch: when a page is requested, the service worker doesn't know which window asks, and in
Chrome / Edge a tab and the installed app share one service worker and one set of saved files. So:

- **What is saved** follows the **device**: nothing installed → a tiny service worker that saves only the "install the
  app" page; once the app is installed here (`appinstalled`, or the app's own window starting) → the whole app is
  saved (as the branch did).
- **What may be done** follows the **window**: the page checks `display-mode: standalone` and applies the policy —
  full offline in the installed window, read-only in a tab (even when the saved app lets a tab open offline).

**Reusing the old work.** The `offline-app` branch was deleted on 2026-12-09; its one commit is kept as the tag
**`archive/offline-app`** (`6740e7d`, from v2.1.1). Port, don't merge:
- `src/app/sw.js/route.ts`, `src/server/offlineAssets.ts`, `src/ui/install/serviceWorker.ts` + tests — the service
  worker made at build time from the build's own files, the previous version kept for running windows, Reload to
  update. Update: the page list from `core/nav/pages.ts` (not a hard-coded list), the cache name `xbird-` (R1), a check
  of the current Next.js build output, the tiny tab-only mode above.
- `src/ui/install/offline.ts` — registration, hourly and on-focus update checks. (Its `navigator.storage.persist()`
  goes in step B, at sign-in — §20.4.)
- `src/ui/account/session.ts` (`resolveSession` + its test) — the last signed-in person, so the app starts at once and
  knows whose database to open offline. Folded into `useSession.ts` / `accountHint.ts`, not a second hook. **Ported
  in step B, not C** — painting from the local DB before the session check needs it (§19 W1).
- `tests/e2e/offline.spec.ts` — a starting point.
- Not reused: its offline page states (superseded by §13 / §14), `AppUpdate.tsx` (the update notice goes in the sync
  status, §13.2, with kit parts), `Editor.reconnected()` (the sync loop does it), its SPEC / BACKLOG text.

**In the plan:** the policy (`offlineAllowed`, read-only when offline in a tab) is part of **step B** with the stash.
**Step C** is the port above.

---

## 15. The first pull — what comes down, in what order (2026-12-09)

When someone signs in on a new device (or after the browser cleared it, §13.1 E2, or past the pull horizon, §7.6),
the device has nothing. This section is the order, the chunks, the progress and the placeholders.

### 15.1 What is actually big

| Data | Size per user (typical → large) | Needed for |
|---|---|---|
| Small records: stash, wants, prices, projects, progress, own floss / beads / fabrics, specials, presets, checks, tips | **tens to a few hundred KB** in all (a few thousand items) | every page except the editor |
| Pattern **headers** (id, name, size, designer, preview key, `stats`, rev) | ~0.5 KB each | the pattern lists, project cards (counts, ≈ days) |
| Pattern **thumbnails** (`preview`) | ~10–30 KB each | galleries |
| Pattern **documents** | 50 KB – a few MB each (cap 20 MB) | the editor, a project's page (its chart) — not its needs (§19 W2) |
| **Pictures** (underlays, references, photos) | 0.5–5 MB each; tens to hundreds of MB in all | the editor's layers, photos |
| Pattern **versions** (history) | like documents, × the versions | only the History panel |

So "so much data" is patterns and pictures. All the small records together are smaller than one big pattern —
which changes the order you proposed in one place (15.3).

### 15.2 The rule that comes before any order

**Whatever the person is looking at jumps the queue.** If they open a pattern or a project whose data hasn't come yet,
that request goes first, ahead of everything queued. The background order below only decides what to fetch while
nobody is waiting.

### 15.3 The order

| Phase | What | Chunks | Tab (online-first, §14) | Installed |
|---|---|---|---|---|
| **P0 — the lists** | a **manifest** (counts and bytes for each phase — for the progress), the pattern headers, the project records | one request | ✓ | ✓ |
| **P1 — all small records** | stash, wants, prices, own materials, progress, specials, presets, checks, tips | the sync feed from `seq 0`, pages of ~1000 records | ✓ | ✓ |
| **P2 — what's in use** | the full documents of patterns of **projects in progress** (then queued ones), and the **10 last opened** patterns; their thumbnails | documents in batches of ≤ 2 MB, 2 at a time | ✓ | ✓ |
| **P3 — the rest of the patterns** | all other documents, newest first; all thumbnails | as P2 | ✗ — on demand, when opened | ✓ in the background |
| **P4 — pictures** | the pictures of P2's patterns, then the rest | one per request, 3 at a time | ✗ — on demand | ✓ in the background; **asked first** if over ~200 MB or on a metered connection ("Download 340 MB of pictures for offline use?" · Now / On Wi-Fi / Only when opened) |
| never automatic | pattern versions (history) | — | on demand | on demand (online only) |

**One change to your order:** the stash comes **before** the full patterns (P1 before P2), not after. The small
records are all together smaller than one big pattern and come in one or two requests, so putting them first costs
the patterns about a second, and in return the stash page, the materials pages and every project's "what's missing"
work almost at once. Your other steps stay as you said: lists first, then projects in progress and the last patterns,
then everything else.

**A project's card** needs only its pattern's header (P0): `stats` for counts and ≈ days, and the per-colour uses
(§19 W2) which, with the stash (P1), give "what's missing". So the needs dot shows its empty shell (CLAUDE.md §4) only
until P1, not until P2. Projects in progress still go first in P2, for their pages' charts and the editor.

### 15.4 An item that is listed but not here yet

Each pattern (and later anything big) has a local state: **listed** (header only) → **here** (document) → **here with
pictures**; or **failed**.

| | Online | Offline (installed app, backfill unfinished) |
|---|---|---|
| In a list | shown normally, with its thumbnail when it comes (`Preview` keeps the box) | shown, slightly faded, a small "not on this device" icon; still clickable |
| Opened | fetched at once, the page's real skeleton meanwhile (`Async`) | `Placeholder`: **Not on this device yet** — "It downloads when you're online." |
| Failed | `Placeholder kind="error"` + **Try again** | the same |
| Picture missing in the editor | the layer's frame at its real size with a `Skeleton` in it, then the picture (`fadeIn`) — never a "Loading…" line (CLAUDE.md §2) | "This picture isn't on this device yet" in the frame (`Placeholder`) |

Never a blank: everything visible from P0 on has its place and size (CLAUDE.md §4).

### 15.5 Progress and notices

- **No modal, no blocking screen.** The pages render with skeletons; P0 + P1 usually take under 2 s.
- **The sync status (§13.2)** gets one more state, **Downloading**: a progress ring on the icon. Its popover shows
  what's coming, by phase: "Patterns 12 / 40 · Pictures 120 / 340 MB" — a determinate bar, from the manifest's totals.
  Pause / Resume there.
- **Installed app:** when the backfill ends, one toast: **Everything is on this device — it works offline now.** This
  is the moment offline becomes safe, so it's said. Going offline before that: "You're offline — 28 patterns and their
  pictures aren't on this device yet."
- **Tab:** nothing is said about P3 / P4; they don't happen there.
- **Not enough space** (`navigator.storage.estimate()` before P3 / P4): download what fits, in order, and say "Not
  enough space on this device for everything — N patterns stay online only".

### 15.6 Retries and resuming

- Every chunk is retried like §13.1 A (back-off, at once on `online`); the backfill pauses offline and goes on by
  itself.
- **Resumable:** the cursor of each phase and what's here are kept in the local DB's `meta`. A reload or a closed tab
  picks up where it stopped, never from the start.
- **One item failing for good** (a document the device can't read, a picture gone on the server): after 3 tries it's
  marked **failed** and skipped; the rest go on. Shown in its place (15.4) and in the status's Problems ("1 pattern
  couldn't be downloaded" + Try again).
- A pulled item never overwrites local changes: if the outbox has changes for it, they're redone on top (§7.3).
- Fair to the person: the backfill is paused while their own requests run (15.2), and runs slower in a hidden tab.

### 15.7 Sign-in with guest data on the device

The guest's records — only the guest kinds: patterns, specials, presets, checks, tips (§7.1) — are **adopted** into the
account. Order: P0 and P1 first (so a guest's preset or special that already exists in the account isn't duplicated —
`sameStitch` / same content is the same item), then the guest's records go up through the outbox, then P2 on. When the
outbox has confirmed every adopted record, `xbird-guest` is deleted. Interrupted → resumed on the next load; the guest
database is deleted only after the confirmation, never before.

### 15.8 What the server needs

- **`seq` on patterns** too (015, from the same per-user counter, §6.1), and their headers in the pull, so a pattern
  changed elsewhere is noticed by the same cursor as everything else.
- **`GET /api/sync/manifest`**: counts and bytes per phase; the ids of projects in progress and of the last opened
  patterns (so P2 is known at once).
- **Batch documents:** `POST /api/patterns/batch { ids }` answering up to ~2 MB. **Vercel caps a function's response
  at 4.5 MB**, and a pattern may be up to 20 MB: big documents (and pictures) must come by **streaming** or straight
  from storage (a signed URL), not as one JSON answer — to be checked against today's `GET /api/patterns/:id`.
- Thumbnails and pictures with long-lived caching headers (content never changes under the same key), so a tab
  re-opened gets them from the browser's cache.

### 15.9 After the first time

Every later open pulls only what changed since the cursor: usually nothing, or a few records. A full re-read (§7.6)
runs the same phases, but what's already shown stays shown — no skeletons, just the status's ring.

### 15.10 The light list is not a new table

It already exists on both sides, for patterns only:
- **Server:** the `patterns` table keeps the header as columns next to `doc` (`name`, `w`, `h`, `designer`,
  `preview_key`, `stats`, `rev`); `listPatterns` reads only those. No list table.
- **Browser:** the IndexedDB stores `patterns` (the document) and `patternMeta` (the header — what the lists show),
  written in the same transaction by `browserLibrary`.

Only patterns need it (and later pictures / versions, which are fetched by id anyway). A project, a stash item, a
price are small enough to be their own header — they come whole in P0 / P1.

What to keep it simple:
- **The header is derived, never edited.** One pure function in `core/` — `patternHeader(doc)` — makes it from the
  document, wherever the document is saved: on the device (local edits) and on the server (on `PUT`). Today there are
  two (the browser's `summary` and the server's columns + `statsOf`); step A makes them one, tested once.
- **It travels with the document's rev:** the sync feed carries `{ id, rev, header }` for patterns; a header newer than
  the local document marks that document stale (fetched on open, or by the backfill).
- **It's never synced as a change** and never sent up: the device sends the document, the server derives the header
  itself. So there's nothing extra to support or migrate — if the header's shape changes, it's re-derived from the
  documents (the server already fills in missing `stats` this way).
- In the per-owner DB (step D): a pattern record is `{ kind: "pattern", id, rev, header, state: "listed" | "here" |
  "failed" }` in `records`, and its document in a `bodies` store by id — one record per pattern, not two tables to keep
  in step.

**In the plan:** the manifest, `seq` on patterns, the batch route and streaming in **step A**; P0–P2 with the states
of 15.4 and the progress in **step B**; P3–P4 with the space check in **step C** (installed only); patterns' documents
and pictures moving into the per-owner DB in **D**.

---

## 16. Guardrails and tests — what proves each step

A step is done when its **guards** exist and are green, not when the code is written. A *guard* is a test or a lint
rule that fails the next time someone breaks the rule; a *test* proves this step once. Unit tests run in `pnpm test`
(vitest; IndexedDB through `fake-indexeddb`), SQL tests in `src/server/*.sql.test.ts` (dev branch), e2e in
`tests/e2e`.

### 16.1 Invariants — guarded for good, from the step that introduces them

| # | Invariant | Guard | From |
|---|---|---|---|
| I1 | **No silent loss.** Whatever the person did is, at every moment, on the server or in the outbox / `problems` | a seeded fuzz test (`core/sync/sync.fuzz.test.ts`): random changes on 2–3 simulated devices, random network failures (drop, 500, 409, lost answer), random reloads and tab crashes; at the end every device's `view ?? server` equals the server, and every change made is reflected or is in `problems` — never vanished. Fixed seeds in CI, a random seed printed on failure | B |
| I2 | `view` = `rebase(server, entries)`; no entries ⇔ no `view` (§7.9) | checked after every step of the fuzz test, and by a dev-only assertion in `collection` | B |
| I3 | A pull never skips a row (§6.1) | SQL test: two connections write for one user, committing in the opposite order of their start; a pull between the commits and one after see every row | 015 |
| I4 | One `changeId` is applied once (§7.8) | SQL + route test: the same push twice → one change, the second answers "already saved"; the fuzz test's lost answers | A |
| I5 | Shipped catalogue ids never disappear (§4.1) | `shippedIds.test.ts` — exists | 0a ✓ |
| I6 | An older app never destroys a newer app's fields (§7.5) | one table-driven test over **every** kind's `clean`: an item with an unknown field round-trips through `clean` → store → read → change → `clean` with the field intact | 0b |
| I7 | Old files and old browser data keep opening | `tests/fixtures/legacy/*`, `xbird-v1*.xbird`, `1.oxs`, `1.json` checksummed in a test, so they can't be regenerated by accident; every reader test of R4a stays | R4a |
| I8 | No new `stitchwork` | lint (R5); from R2 already: no `"stitchwork."` / `"xbird."` key literal outside `core/storageKey.ts` | R2 |
| I9 | Every text field has a limit (§12) | a test walks `src/ui` for a `TextField` / `Combobox` / `textarea` / raw text input without a limit (the kit's default counts), like `motion.test.ts`; each `clean*` trims to `core/text/limits.ts` (table test) | 0d |
| I10 | The layout never shifts with sync | `layout.spec.ts`: the status slot in every state (§13.2), pages before / after the first pull, offline read-only | B |
| I11 | Server-only data stays server-only | the routes for `account_plans`, `feature_grants` refuse pushes; `user_items` refuses unknown kinds (exists — keep a test) | A |
| I12 | **A warm open never waits for the server** (§19 W1) | e2e: open a page once, then again with every `/api` answer held forever → its rows show. Timed in `load.perf.ts`: warm content with the server answering in 0 ms and in 1.5 s differs by < 100 ms | B |
| I13 | localStorage holds only device settings (§20) | the key registry `core/storageKey.ts` + lint; e2e: after using every page signed in, every key is registered and all but `current` total < 32 KB | R2 → B |

### 16.2 Per step

**P — speed preparation (§19)**
- `tests/perf/load.perf.ts` runs every page of §19.1, cold and warm, and prints its table; the baseline is written in
  §19.3 (with the commit and the machine).
- The bundle check: what W5 found and what was changed, in §19.3; the JS figure after it.

**0b — unknown fields kept**
- I6 for stash, want, price, project, progress, fabric.
- `clean` still drops junk it knows to be wrong (a negative count, a 10 000-char note): the existing cleaner tests stay.

**0c — stash saves not lost**
- Unit: a failed save stays queued and is resent; two quick changes of one colour → one save with the last state;
  a save that fails 3 times stays queued (not dropped) and the stash says "Not saved" (`common.notSaved`) as a toast.
- e2e (`page.route` → 500, then 200): the change is on the server after the retry; reload in between → no change lost
  that had been answered 200; a closed tab within 0.4 s → `pagehide` sends it (`keepalive`).
- Not here: named changes (they need the token, §8).

**0d — text limits**
- I9. Unit: every `clean*` trims new writes; an old, longer stored value is read whole (RELEASING.md); an imported
  name over 50 is cut and the full one is in the notes (`.oxs`, `.xsd`, PDF, CSV — one test each).
- e2e: typing past the limit stops at it in one field per tier.

**R1** — `pnpm check` + the full `pnpm test:e2e` (every spec uses the hook). `type XbirdHook` used everywhere (grep:
no `__stitchwork` left).

**R4a** — the twins (§8.1) + I7. A file written by today's app (`app: "stitchwork"`) and one written as R4b will write
(`app: "xbird"`, `xbird_*`) both open in: the JSON reader, the PDF attachment, the server validator, `.oxs` import.

**R2** — `migrateKeys` unit (copies; doesn't overwrite a newer twin; survives a full quota; skips junk; idempotent);
the boot script is built from the same function and the test runs **the string**; the e2e of §8.1 (dark theme on the
first paint, no flash in `layout.spec` terms); I8; lint: no `localStorage` / `sessionStorage` outside
`core/storageKey.ts`; a unit test that every registered name has a class; I13's e2e written, with the `legacy` keys
allowed for now.

**R4b** — showcase fixtures regenerated; I7 still green; a file written by R4b opens in the same build's readers
(JSON, PDF attachment, server validator, `.oxs` import).

**015**
- I3. Backfill: every existing row gets a `seq`, in `updated_at` order, and the counter ends above the highest.
- A live-editing heartbeat on `patterns` (`editor_at`) does **not** move `seq`; a save of the document does.
- Deleting a project tombstones its progress days, each with a new `seq`.
- The trigger stamps `seq` and bumps the counter for writes through **today's** routes too (old tabs).
- A delete through today's `DELETE` → a tombstone; today's list routes don't return it; caps don't count it.
- Generated `ref` equals `data->>'ref'` for every kind that has one.
- Run on the dev branch twice: the second run changes nothing.

**016**
- Idempotent: run twice → the same rows; run again after new writes in the old tables → they're copied (newer wins).
- Counts per kind: old table = new kind, per user.
- **Contract tests**: every old route (`/api/threads`, `/api/specials`, `/api/presets`, `/api/checks`, `/api/tips`)
  answers **byte for byte** what it answered before 016, recorded from the current code on fixture data.

**017** — `clean` reads both shapes (one record, per key); the split is idempotent; a price written by an old tab after
the split (one record) is folded in on read.

**018** — `picture_uses` rows written on every pattern / project save; the picture accounting answers the same as the
`LIKE` scan on fixture data (both run in the test until the scan is removed).

**A**
- One SQL / route test per §13.3 error code, and per §13.1 C case.
- 409 answers the server's copy; a push without a base rev still works (old tabs).
- I4. The pull: pages, order by `seq`, tombstones included, `{ reset: true }` below the purge horizon (§7.6).
- `x-schema` lower than a stored item's `v` → `update_app`, nothing written.
- Response size: a batch never exceeds ~2 MB; a document over 4.5 MB comes by stream / signed URL (§15.8).
- The header's uses (§19 W2): for every fixture pattern, a project's needs from the header equal its needs from the
  document; the backfill script fills uses as it fills `stats`.
- Thumbnails and pictures answer with the immutable cache header (§19 W4); a route test per kind of picture.
- `patternHeader(doc)`: the browser and the server give the same header for every fixture pattern.
- The stats backfill script: run twice on the dev branch → the second run changes nothing; afterwards no pattern lacks
  `stats`, and `listPatterns` no longer writes.
- A project pushed with `needs` is stored without it; a pulled project's needs are worked out here.
- **Change functions** (`core/changes/<kind>.ts`), for each one: pure (same input → same output, input not mutated);
  declares its fields and relative / set, and a test checks the declaration against what it actually writes; redone on
  a server copy it keeps both intents (−1 and −1 → −2; pin + move → both); on a missing item → "nothing to do";
  clamps per the rule (B5) and says so.

**B (each kind)** — a kind may move only when:
- I1 and I2 run with that kind in the fuzz mix;
- the §7.9 table, one unit test per row (`fake-indexeddb`): the change and its outbox entry are written in **one**
  transaction (a crash between → both or neither);
- `classify` and the back-off: one unit per §13.1 case (A1–F3);
- the §7.7 notice check: one unit per row of its table, including "silent" rows (nothing shown);
- e2e: offline → change → reload → online → on the server; `page.route` answering 500 / 401 / 409 / 413 / a dropped
  answer → the status word and icon, the toast, Problems and its actions, nothing lost after a reload, A6 not applied
  twice; two pages of one context (two tabs) → one syncs, both show the same; two contexts (two devices) → B2 and B3
  notices name the other device;
- sign out with pending changes asks (§13.1); Reset this device pulls everything again;
- its old-API e2e still pass (the other kinds keep the old path);
- I10 and I12 for its page;
- bulk reads (§19 W3), unit: opening reads the kind with one request; a pull page of 1000 records is one transaction and
  one notice to the page; `load.perf.ts` run, figures added to §19.3;
- its localStorage keys (§20.2) read once into the local DB and removed — unit with a seeded `Storage`, e2e: seeded
  key → reload → the item is there, the key is gone; its `legacy` entries leave the registry.

**B (first kind)** — `navigator.storage.persist()` asked at sign-in (unit: a refusal is not an error); sign-out clears
the `cache`-class keys and keeps the settings (e2e).

**B (last kind)** — no `legacy` keys left in the registry; I13 strict: after using every page signed in, every key is
registered and all but `current` total < 32 KB.

**B (adoption, §15.7)** — a guest's special that the account already has (same drawing) isn't duplicated; an
interrupted adoption resumes; `xbird-guest` is deleted only after every adopted record is confirmed.

**C** — `tests/e2e/offline.spec.ts` (ported): never installed → the one "install the app" page offline; installed →
the app opens offline; a tab is read-only offline (controls disabled, not hidden); the editor stays editable.

**D / R3** — the e2e of §8.1 R3 (a `stitchwork` v5 database with a pattern and a picture → moved, counts and blob sizes
checked, the old database gone); an interrupted move resumes; the old keys `accountRevs`, `pictureSync`,
`editedPattern` read once and removed.

**019** — asked first; after it, the old routes answer 410 with `update_app`.

---

## 17. How it's built — the UI rules (CLAUDE.md) applied to this plan

CLAUDE.md is the rule; this section says where each rule lands in B68, so nobody builds a sync part by hand.

### 17.1 Kit parts
| What | Built from |
|---|---|
| The sync status in the header | `IconButton` (`label` = the state in words) + `Popover` (`usePopover`); the word ("Offline", "N problems") a `Tag`; counts `tabular-nums` with a min-width |
| The popover's content | kit rows; actions `Button size="sm"`; per-kind waiting counts as `Tag`s; **Reset this device** and **Discard** in a `Modal` (they ask) |
| The Problems list | a list of rows with a `Menu` (Retry, Keep theirs, Restore, Discard, Report); empty → `Placeholder` |
| Download progress | a determinate meter in the kit (add one if missing — never a hand-made bar) |
| "Not on this device yet", a failed download | `Placeholder` (§15.4); in lists, the tile's state through `common/Tiles` / `Preview` props |
| Asking about big downloads (§15.3 P4), signing out with pending changes | `Modal` with `buttons` (a Promise spins) |

A missing look or variant is added **to the kit part** (a prop), not copied.

### 17.2 Loading, errors, empty — `common/Async`
- `collection(kind)` feeds `Async` as today's stores do: `data` undefined until the local database is open (a few ms)
  and, on a new device, until the kind's first page has come (P1) — the page's real skeleton meanwhile.
- `failed` means **the local database can't be opened** (or, online-only mode §13.1 E3, the server can't be reached on
  the first load). **Sync trouble is never `failed` and never "empty"**: it's the status and its Problems.
- `reload()` stays on every store; Try again calls it. A loader resets `failed` in the retry handler.
- No `loading ? … : …` branches in pages, as now.

### 17.3 Actions — busy, then a toast
- A change to a record is local first (§7.3): **straight to the toast** with Undo where it can be undone — no busy
  state, nothing to wait for (CLAUDE.md §3, local-first).
- `useChange` (`ui/projects/changes.ts`) **becomes the front door of the outbox** — one path, not two: `useChange` →
  named change → `collection.apply` → toast + Undo. Undo is itself a named change (the inverse), pushed like any other.
- A change that can't be written **on this device** (quota, §13.1 E1) is an error toast at once.
- Every notice of §13 is a toast via `showToast` (pages) / `ed.toast` (editor), with its action (Keep theirs, Restore
  it, Undo delete), **and** stays in Problems. Never a banner above content.

### 17.4 The layout never shifts
- The status slot is in the header from the first paint, the same size in every state (I10).
- Offline in a tab (§14): controls are rendered **disabled**, never removed.
- A list shows what it has; items that arrive by pull come in at their place (`smoothly()`), never push the head.
- Pictures not here yet keep their box (`Preview`, §15.4). A new page or list head (Devices, Problems as a page if it
  ever becomes one) gets its `layout.spec.ts` entry.

### 17.5 Motion
- Syncing: the kit's `pulse`; a row changed by a pull: `flash`; content after a skeleton: `fadeIn`; the popover:
  `popIn`/`popOut` (the kit's). No new `@keyframes` (`motion.test.ts`).

### 17.6 Texts and checks
- Every text of §13–§15 in `messages/en.json` **and** `messages/uk.json`; "Try again" is `common.tryAgain`, "Not saved"
  `common.notSaved`; device labels are data, not translated.
- Short texts (memory: working style): the status says one word; a notice one sentence and its action.
- Before a step is done: `pnpm tsc --noEmit`, `pnpm lint`, `pnpm test`, the e2e specs that cover it, and always
  `layout.spec.ts` when a page, a list, a loading state or the header changed.
- Commit only the step's own files; the full e2e stress run only before a release.

---

## 18. Fixed after the first review (2026-12-09)

| Was | Now |
|---|---|
| §10.1 said one database per account, while §7.1, R3, §14, §15.7 still had `xbird-guest` | two databases; the guest's holds only the guest kinds and is deleted after adoption (§7.1, §15.7) |
| three names for the sync routes | `PUT`/`DELETE /api/items/:kind/:id`, `GET /api/sync/pull`, `GET /api/sync/manifest`; the table keeps the name `user_items` |
| §6.1 had no `rev`, no `changeId`, `deleted` with no time | `rev`, the change token, `deleted_at` (§6.1) |
| prices moved to the engine before being split (017) | 017 ships with the prices kind (§8) |
| `seq` on patterns had no migration | in 015, from the same per-user counter |
| a global sequence could let a pull skip a row | one counter per user, raised in the write's transaction (§6.1, I3) |
| text limits had no step | step 0d |
| "Loading the picture…" in §15.4 | the frame's skeleton |
| "update the app" had no mechanism | one `SCHEMA` number, `x-schema` (§7.5) |
| B2 couldn't be detected | changes declare fields and relative / set; the outbox keeps `base` (§7.3, §7.7) |
| caps vs tombstones unstated | tombstones don't count (§7.6) |
| several tabs: who sends, what if it closes | Web Lock + shared outbox + `changeId` (§13.1 E6) |
| step 0's retry could double-apply | 0c resends whole entries; named changes wait for the token (§8) |
| no guardrails, no UI rules | §16, §17 |
| patterns deleted on another device weren't in the pull; live-editing heartbeats would have moved `seq` | `deleted_at` on patterns; `seq` ignores the live-editing columns (§6.1) |
| deleting a project: its progress days unstated | tombstoned with it (§6.1) |
| §7.4 "local only, or synced with `needsAt`"; decision 4 open; §4.8 unscheduled | needs never synced; our own engine; stats backfill in step A (§10.4, 10–11) |
| kinds moving one at a time vs one pull | the pull carries all kinds; the device keeps only the moved ones (§7.7) |

---

## 19. Speed — the load numbers and the cheap wins (2026-12-09)

"Fast" and "no install" are what the app is sold on. Local-first makes opening faster by itself: pages stop waiting
for the server (§1.3), and the extra work on the device is small — a few thousand records, a few hundred KB (§15.1);
a rebase replays a handful of changes on one item. Drawing is already measured and fast (archive/ARCHITECTURE-REVIEW §1: 15–22
ms a frame with the CPU 4× slower). **Opening is not measured at all.** This section adds the numbers, and the few
places where a small cost buys a big win.

Where "fast" is really at risk: the first open on a new device (network-bound — §15's order is the answer), IndexedDB
on Safari (slow per transaction), and anything that needs a whole pattern document just to show a list.

### 19.1 The numbers — `tests/perf/load.perf.ts` (step P)

Set up like `drawing.perf.ts`: a production build, Chrome, CPU 4× slower, not part of `pnpm test` (timings depend on
the machine). Added: the network slowed to "slow 4G" (150 ms round trip, 1.6 Mbit/s, through CDP). The account's
answers come from fixtures through `page.route`, as `layout.spec.ts`'s `signedIn` does, with a set server delay — no
database, the same every run.

**The fixture account** — large but real: 3 000 stash entries, 300 own colours, 40 projects with two years of progress
(~700 days), 100 patterns (headers, thumbnails), wants and prices.

**Pages:** Projects, a project's page, Floss (the stash view), Patterns, Ordering, and the editor opening a 500 × 650
pattern.

**Each page opened four ways:** cold (empty cache, first visit) and warm (second open: browser cache, and after B the
local DB, filled), each with the server answering in 0 ms and in 1.5 s. Median of 5.

| Figure | What it is |
|---|---|
| JS | script downloaded on a cold open, gzipped |
| first paint | FCP |
| content | from navigation to the page's real content shown — the list's first row, the project's name, the chart (a `data-perf="content"` mark on each) |
| long tasks | count and total ms until content |
| CLS | 0, as `layout.spec.ts` |

**What it guards:**
- From P: nothing; it records the baseline (§19.3).
- From B: **I12** — a warm open shows content in the same time whether the server answers in 0 ms or 1.5 s (< 100 ms
  apart). That's the promise of local-first in one number, and it doesn't depend on the machine.
- After B: budgets from the measured figures, generous (as `drawing.perf.ts`), so a change that makes opening grow with
  the data fails.

### 19.2 The cheap wins, and where each goes in the plan

**W1 — Paint from the local DB before any network (step B).** Today a page shows the account's data only after the server answers. Instead: the last
signed-in person (`accountHint` + `resolveSession` from the `archive/offline-app` tag, moved from C into B, §14.1) →
open `xbird-u-<id>` → render; the session check and the pull run behind. If the session turns out ended, the usual
signed-out path. The biggest thing people will feel: every open after the first is instant, and a sleeping database
(Neon scaling to zero) or a slow auth round trip stop showing. Guard: I12.

**W2 — Per-colour uses in the pattern header (step A).** `patternHeader(doc)` (§15.10) also gives `uses`: whatever the
needs calculation reads from the document — each key entry's ref and its amounts as `computeUsage` counts them — and
nothing else. A project's needs = the calculator over `uses` and the project's fabric, against the stash: **no pattern
document**. So Projects and a project's card never parse a multi-MB pattern, and the needs dot no longer waits for P2
(§7.4, §15.3 changed with it). A few KB per header (~30 bytes × colours). Derived like `stats`, never synced as a change;
the one-off backfill script fills it too. Guard: for every fixture pattern, needs from the header = needs from the
document (§16.2 A).

**W3 — Read in bulk, update once (step B).** `collection(kind)` reads its whole kind with one `getAll` when the DB
opens and keeps it in memory; pages read memory, never IndexedDB item by item; a change writes memory + one
transaction (item and outbox, §7.9). A pull page is stored in one transaction and announced to the pages once per kind
— not 1 000 re-renders on the first pull. Built into `collection` from the start: added later, it would touch every
kind. Guard: §16.2 B.

**W4 — Long-lived caching of thumbnails and pictures (step A, already §15.8).** Their keys are content hashes, so they
never change under a key: `Cache-Control: private, max-age=31536000, immutable`. Galleries load thumbnails lazily
(`Preview` with `loading="lazy"`, its box keeps the place). A reopened gallery fetches nothing. Guard: §16.2 A.

**W5 — The bundle check (step P) — done 2026-12-09, see §19.3.** Every page loads ~510 KB of script (gzipped). The
biggest piece after React is **97 KB gz (278 KB raw) of export code on every page**: `ui/home/PagesShell.tsx` →
`useWarmAccount` → `editor/library.ts`, which imports at the top every exporter — `.oxs`, CSV, the Pattern Keeper PDF,
the chart PDF and images (`actions/importExport`), the chart renderer. Fix: those come by `import()` inside the
functions that export (as `platform/pdf.ts` already does for pdf.js); the library's lists and caches stay light. The
first guess (the catalogue in two chunks) was wrong: the catalogue is in one chunk (38 KB gz), and pdf.js (140 KB gz)
already loads only when a PDF is read. The Neon auth client is 73 KB gz on every page too — needed today for the
session; after W1 the boot could ask `/api/auth/get-session` with a plain `fetch` and load the client only for
sign-in. Guard: the JS figure of §19.1.

**W6 — Which patterns use each colour, from the headers (with W2; could ship before B68).** Measured: after any page
opens, `useWarmAccount` → `colourUses` downloads and parses **every pattern document of the account**, once per tab —
for the test account 100 documents, 3.1 MB gzipped, 31 s of slow 4G, ~400 ms of main-thread stalls; a real account's
documents are bigger. The Floss page's colour panel ("in my patterns") waits for it. With W2's per-colour uses in the
header, `colourUses` is a walk over the pattern list: no document at all. The server already works out `stats` on every
save, so the colour ids can join them now, without waiting for the rest of B68.

**W7 — The account's requests start late and in a row.** Measured (warm Projects, server at once): the first request,
the session, leaves at **3.7 s** — after the scripts load and React hydrates (the page's `load` event is at 3.66 s);
every list (stash, projects, patterns, own colours…) then waits for the session's answer. So content = hydration + two
or three server round trips in a row: with a server 1.5 s slow, +3–4.5 s. After B a warm open needs no request (W1).
For a cold open: ask the session and the lists **at once**, from the boot (the signed-in hint), not session → lists;
and less script before hydration (W5).

**Not in this plan:**
- Zoom redrawing the whole chart (~64 ms a step) and the pause after opening a big pattern (~230 ms) — editor work,
  already BACKLOG B30 and B31.
- The server's region next to the database's — BACKLOG B70.

**Not worth paying for** (at a few thousand records): sync in a Web Worker (a rebase is microseconds), SQLite-WASM / OPFS
instead of IndexedDB (W3 is enough), CRDTs or a third-party sync engine (§7.3 is the cheap, correct one).

### 19.3 Baseline — measured 2026-12-09

`d433d1e` (dev), production build, Apple M4 Pro, Chrome; CPU 4× slower, slow 4G (150 ms, 1.6 Mbit/s); median of 5;
`pnpm test:perf load`. The account: 3 000 stash entries, 40 projects, 688 progress days, 300 own colours, 150 wants,
100 patterns (11.6 MB of documents, 3.1 MB gzipped; the editor's 500 × 650 one: 143 KB gzipped). Times in ms from the
start of navigation; first paint was 1.0–1.3 s everywhere.

| Page | JS (KB gz) | content cold, server 0 / 1.5 s | content warm, server 0 / 1.5 s | long tasks before content (cold) |
|---|---|---|---|---|
| Projects | 468 | 4 329 / 8 835 | 4 291 / 7 188 | 1 · 53 ms |
| A project's page | 539 | 4 871 / 10 701 | 4 938 / 9 058 | 2 · 119 ms |
| Floss (stash) | 510 | 4 864 / 9 359 | 4 673 / 7 634 | 2 · 136 ms |
| Patterns | 444 | 4 303 / 7 008 | 4 192 / 7 048 | 1 · 53 ms |
| Ordering | 518 | 4 760 / 10 553 | 4 635 / 8 799 | 3 · 269 ms |
| Editor, 500 × 650 | 536 | 6 192 / 8 009 | 5 178 / 5 048 | 2 · 234 ms |
| *Background:* colour uses (W6) | — | 100 documents · 3.1 MB gz · 31 s | — | 3 · 387 ms (after content) |

What it says:
- **Warm is no faster than cold** on every account page (4.2–4.9 s either way), and a slow server adds 2.9–4.4 s even
  warm: today every open waits for the server. That's what B68 changes; I12's check (warm 0 vs 1.5 s < 100 ms) fails
  on all of them now.
- **The editor already behaves local-first:** warm, the slow server changes nothing (5.2 vs 5.0 s) — it opens this
  browser's copy.
- **Even with an instant server, content comes ~3 s after first paint:** ~2.3 s of loading and hydrating ~500 KB of
  script on a slow CPU, then the requests in a row (W7). W5 and W7 are the levers there; W1 removes the requests.
- The slowed set-up stands for a mid-range phone on mobile data; a fast computer wasn't measured (run with
  `PERF_THROTTLE=1` for it).

Bundle check (W5): see W5 above — the export code on every page (97 KB gz). **Changed 2026-12-09 (step P, `cacc232`):**
`editor/library.ts` imports no exporter, file reader or chart renderer at the top; they come by `import()` when used.
JS on a cold open after it (1 run, the same set-up; the figure counts every script loaded before content, so the
preview renderer some lists ask for comes back in part):

| Page | JS before (KB gz) | JS after |
|---|---|---|
| Projects | 468 | 426 |
| A project's page | 539 | 498 |
| Floss (stash) | 510 | 469 |
| Patterns | 444 | 434 |
| Ordering | 518 | 477 |
| Editor, 500 × 650 | 536 | 542 (the editor loads them anyway) |

Content times are unchanged within noise (one run); the requests in a row (W7) and the server's answers still
decide them, until B (W1).

**After B with the stash (2026-12-09, `96aa09e`, 1 run, the same set-up):**

| Page | JS (KB gz) | content cold 0 / 1.5 s | content warm 0 / 1.5 s | long tasks before content (cold) |
|---|---|---|---|---|
| Projects | 480 | 5 262 / 9 090 | 4 224 / 7 045 | 4 · 252 ms |
| A project's page | 515 | 5 201 / 10 559 | 4 876 / 8 949 | 4 · 222 ms |
| Floss (stash) | 488 | 5 468 / 9 504 | 4 588 / 7 202 | 6 · 707 ms |
| Patterns | 403 | 4 248 / 6 890 | 4 141 / 6 936 | 1 · 53 ms |
| Ordering | 494 | 5 270 / 10 622 | 4 694 / 8 609 | 4 · 394 ms |
| Editor, 500 × 650 | 557 | 6 420 / 7 987 | 5 391 / 5 435 | 3 · 303 ms |
| *Background:* colour uses (W6) | — | **0 documents** (was 100 · 3.1 MB · 31 s) | — | 0 |

- W6 done: "in my patterns" reads the colours from each pattern's light header — no document.
- The JS figure counts every script loaded before content: the engine (and the stash's change functions) now load
  with the first signed-in account, by `import()`, off the first script.
- Headers: the full per-island uses are ~37 KB a pattern in this fixture (far above §19 W2's guess), so lists and the
  pull carry a light header (figures, fabric, colour ids — < 4 KB); the uses come per pattern from
  `/api/patterns/:id/header` when a project's needs are worked out.
- I12 holds for the stash itself (e2e: every answer held, the stash shows from this device); the pages' content still
  waits for the kinds not moved yet (own colours, projects, patterns' list) — the warm 0 / 1.5 s gap closes as they move.
- Floss's long tasks before content grew (2 → 6): the first pull stores 3 000 records into the new database and the
  page draws them in the same moment. To look at when the remaining kinds move (one write per page of 1 000 is in place).

---

## 20. Storage other than IndexedDB — what each one is for (2026-12-09)

Today `localStorage` is the default place for anything small: 49 `stitchwork.*` keys, of which 13 are the person's
data or the sync state of that data (§1.2). After B68 the per-owner IndexedDB is the working copy, so everything else
gets a narrow job.

### 20.1 The rule

| Storage | Only for | Never for |
|---|---|---|
| **localStorage** | **This device's** settings and hints: small (≤ a few KB per key), losing one only brings back a default, and the same for whoever uses this browser. Plus what must be read **before the first paint** — inline boot scripts can't wait for IndexedDB (it's async) | the person's data; anything that must commit together with an outbox entry; anything per account except a small cache keyed by the user |
| **sessionStorage** | Where **this tab** was: scroll, the way back | anything that should survive closing the tab |
| **Cache API** | The service worker's saved build (step C) | data (the local DB has it), API answers |
| **Cookies** | The auth library's session cookie — the app never writes its own | — |
| **Memory** | What's derived from the local DB (W3's in-memory `collection`), per tab | the only copy of anything |

Why localStorage is wrong for data:
- **It isn't per owner.** Two people on one browser share it, so one person's specials would show for the other. The
  local DB is `xbird-u-<id>`, one per person (§7.1).
- **No transactions with the outbox.** A change and its outbox entry must be written together (§7.9, I1). localStorage
  can't be part of an IndexedDB transaction.
- **It's synchronous and string-only.** Every write is `JSON.stringify` of the whole list on the main thread, and the
  whole site gets ~5 MB.
- **Other tabs.** Its `storage` event says *a key changed* and nothing more. The local DB has BroadcastChannel per
  item, and the sync lock (E6).

### 20.2 Every key, with its verdict

| Class | Keys | Verdict |
|---|---|---|
| **Boot** — read by inline scripts before paint | `theme`, `mode`, `modes`, `signedIn` | **stay**. After W1 the hint becomes the last signed-in user's id (which DB to open), still just an id |
| **Device settings** | `toolbar`, `sideWidth`, `panelSections`, `openSection`, `sectionHeight`, `sections`, `keyView`, `checks`, `autofillView`, `colourMore`, `checkPage`, `printOptions`, `fold.*`, `projectMaterials`, `progressMode`, `logTime`, `patternsView/Sort`, `fabricsView/Sort`, `projectsView/By`, `<kind>sView/Sort` | **stay** |
| **Hints with an item's id** | `fabricsPicked`, `<kind>sPicked` | **stay** — only a hint: an id that's no longer there is ignored |
| **Seen once** | `guideSeen`, `tipSeen.*`, `seenVersion`, `queueIntroSeen`, `largePhotoOk` | **stay** |
| **Account cache** | `access` (roles, keyed by the user; only decides what to show, the server checks) | **stays**; cleared on sign-out |
| **The person's data** | `mySpecials`, `myPresets`, `lastPreset`, `readerChecks`, `tips`, `refs.*` (legacy) | **→ the local DB** in step B, each with its kind (already in the plan, §8 B); the old key is read once, then removed |
| **Sync state** | `accountRevs`, `pictureSync`, `mySpecialsSynced`, `myPresetsSynced`, `editedPattern` | **→ the owner DB's `meta`** (§7.1); the "synced ids" lists simply disappear |
| **The one exception** | `current` (the draft, while it fits) | **stays** — a synchronous write is the only one that surely finishes while the page is closing (§4.8). Documented as the exception, never copied |
| **sessionStorage** | `projectsScroll`, `projectsReturn` | **stay** — exactly its job |

### 20.3 Guards

- **R2's helper becomes a registry.** `core/storageKey.ts` lists every allowed name with its class (`boot`,
  `setting`, `hint`, `seen`, `cache`, `draft`, `tab`) instead of building any string. There is no "data" class:
  adding a key means picking a class, and a key holding data has nowhere to go. Today's data and sync-state keys sit
  as `legacy` until step B moves each out with its kind; no new name may be `legacy`. `localStorage` / `sessionStorage` are
  used only through it (lint, like I8).
- **I13 — localStorage holds only device settings.** e2e: sign in, use every page (add a special, a preset, a reader
  check, open a pattern), then every key in localStorage is in the registry, and everything except `current` totals
  < 32 KB. From R2 (the registry) and enforced at the end of B (data keys gone).
- **Sign-out:** `cache`-class keys are cleared and the boot hint is reset. Settings stay (they're the device's). The
  person's data lives in their DB, which is just closed (§4.7).

### 20.4 Keeping the local DB itself

Once the local DB is the working copy, the browser must not throw it away under storage pressure: call
`navigator.storage.persist()` at sign-in (§13.1 E2), in **step B**, not left to the offline port of step C. A refusal isn't an error: the server copy is whole, and the outbox is sent at every open. Safari still clears a
site's storage after 7 days without a visit (not for an app added to the Home Screen). That only matters for changes
never sent, and §13's "N waiting" status covers it.
