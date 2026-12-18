# Seen tips: re-read before the daily tip — plan

Backlog: release plan, Must 3 ("Seen tips saved in the account"). Effort: XS (about an hour).

## Why

Seen tips are **already** synced: the record `tips` (`src/editor/tips.ts`, `TipsService`), in `ENGINE_KINDS`
(`src/editor/sync/account.ts`), every write a merge (`tips.merge`). Tips still reappear because the saved state is read
only once, when the editor starts (`reread()` in the constructor, async) and at sign-in / sign-out:
1. the daily card can open **before** that first read finishes — it picks from a "nothing seen" state;
2. a device left open never sees tips seen on another device until it reloads.

**Fix**: read the stored state again right before the daily card opens. Sync keeps the local database up to date, so
this one read covers both.

**Seen tips are not crucial.** A failed read or merge is not an error: the card shows with what is in memory. Never
add retries, error toasts, loading states or new UI for this.

## Steps

### 1. `src/editor/tips.ts`
- Rename the private `reread()` to a public `refresh()` (same body). Update its two callers (the constructor and
  `setSignedIn`). Doc comment: "What the open database has, merged into this one — on start, on sign-in / out, and
  before the daily tip (sync may have brought another device's)."
- It already swallows a failed read (`.catch(() => [])`) and ignores an invalid state — keep that.

### 2. `src/ui/tips/TipOfTheDay.tsx` — `TipOfTheDay`, the auto-open effect only
Inside the existing `setTimeout`, refresh first, then do the existing checks unchanged; a `cancelled` flag set in the
effect's cleanup stops a late result from opening the card:

```tsx
useEffect(() => {
  if (!ready || busy || open) return;
  let cancelled = false;
  const t = setTimeout(() => {
    void ed.tips.refresh().then(() => {
      if (cancelled) return;
      if (!tipDue(ed.tips.state, today()) || ed.state.tipCard) return;
      if (!tipsInOrder(ed.tips.state, !!ed.state.account).length) return;
      ed.store.setState({ tipCard: "auto" });
    });
  }, SETTLE_MS);
  return () => {
    cancelled = true;
    clearTimeout(t);
  };
}, [ed, ready, busy, open]);
```

### 3. Test — `src/editor/tips.test.ts`
One new `it` after the existing ones: a tip seen on another device is known after `refresh()`.
- Signed in as `"u1"` (as the last test), a `TipsService`; push a newer `tips` record to `memoryServer` with
  `shown: { d: 7 }` (like the "signing in" test's `memoryServer.push`), run `sync()`, then `await tips.refresh()` and
  expect `tips.state.shown` to match `{ d: 7 }` — with the earlier tips still there (merge, not replace).
- If pushing a second version of the record needs a different `seq` / base, follow how `memoryServer.push` is used
  elsewhere in `src/editor/sync/*.test.ts`; don't change `tests/support/memoryAccount`.

## Guardrails

- **Touch only** `src/editor/tips.ts`, `src/ui/tips/TipOfTheDay.tsx`, `src/editor/tips.test.ts` (and `docs/BACKLOG.md`,
  `docs/DONE.md`, SPEC §15.60 at the end — see Done when). Nothing else.
- **No data change**: the `tips` record, `TipState`, `core/tips`, `core/changes/tips.ts`, the server and the sync
  engine stay as they are. No new fields, no migrations, nothing in `.xbird`.
- **Don't** change the 10 s write delay, `flush`, `markShown`, the menu's "Tip of the day" (it may show seen tips —
  fine), `TipCard`, or the order tips are picked in.
- **Don't** subscribe to sync events, add a "loaded" flag to the store, or add live merging — the refresh before the
  card is the whole feature.
- **No new UI, texts, toasts or spinners.** No `en.json` / `uk.json` changes.
- Keep the code style: short comments saying *why*, no `eslint-disable`, no `any`.
- Commit only these files; one commit, message like
  `tips: re-read the saved tips before the daily one — none shown twice after a slow start or on a second device`.

## Done when

- `pnpm tsc --noEmit`, `pnpm lint` and `pnpm vitest run src/editor/tips.test.ts src/ui` pass.
- No e2e needed (no layout or page change).
- `docs/BACKLOG.md`: Must 3 crossed out — "done (date), `DONE.md`"; `docs/DONE.md`: one line under the date —
  "Seen tips re-read before the daily tip: none shown again after a slow start or one seen on another device."
- SPEC §15.60: one sentence added where the tips' memory is described — the stored state is read again before the
  daily tip.
