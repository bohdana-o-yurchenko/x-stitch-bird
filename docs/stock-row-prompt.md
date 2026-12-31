# Prompt: the amount in a stash row adds and takes away (laptop)

For Claude Opus, high effort, in a new session on a branch from `dev`. Paste everything under the line.

---

Rebuild how the amount works in a stash row (`StockRow` → `AmountKnob`) on the **laptop**. The design is chosen; build it as drawn.

## Why

During a stash audit, one colour turns up in several places. The person goes through the stash and **adds** what they find to
what is already written down. Today a slide sets an exact number ("exactly 3 skeins"), so they have to add in their head. The
new slide is relative: up adds, down takes away.

## Scope

- Laptop only (`useDevice() === "laptop"`), floss and beads, in the Stash view.
- Phone and tablet come later: there the tap, the buttons over the bottom bar and today's slide stay exactly as they are, with
  their tests. Split the code so that the new columns can be switched on for touch later, but don't build that now.
- Fabric rows don't change.
- No new stored data, no migration, no new named change. If you think you need one, stop and ask.

## Read first

- The design, canvas <https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe>, page Parts: **StockRow** (live, slide it) and
  **StockRow-states**, with the note beside it. Local copies, not in git, so only in the main folder:
  `docs/redesign-canvas/StockRow.dc.html` (its script is the reference for the sums), the `.amc` rules at the end of
  `docs/redesign-canvas/kit.css`, pictures in `docs/redesign-pictures/canvas/StockRow-states*.png`.
- `docs/UI.md` §1, 2, 4–7, `docs/ARCHITECTURE.md` §14, 15, 12.3.
- Code: `src/ui/stash/{AmountKnob,StockRow,StockRows}.tsx`, `useStockRows.ts`, `useShopActions.ts` (`useStashStep`),
  `useStashSteps.ts`, `useSitting.ts`, `amountKnob.module.css`; `useSlide` in `src/ui/kit/gesture.ts` (only `AmountKnob` uses
  it); `src/core/stash/{amount,stash}.ts`, `src/core/changes/stash.ts`; `src/ui/common/OwnStock.tsx`.

## Behaviour

**Columns.** Sideways is what, farther is how many. The order is the same on both sides.

| Kind | Columns, first step → last |
|---|---|
| Floss | skein 1–5 · metres 1–7 · halves 0.5, 1.5 … 6.5 m |
| Beads by the pack | pack 1–5 · beads 30, 60 … 150, only below what a pack holds |
| Big beads (counted by piece) | pack 1–5 · bead 1–7 |
| Beads by weight | grams 5, 10 … 30 · beads 30, 60 … 150 |

1. **Quick click** (under 350 ms, no slide): one more skein / pack / 5 g, as today. The columns never flash.
2. **Held 130 ms, or slid**: a line of first steps over the amount (one `+`) and one under it (one `−`). The second column
   stands over the button.
3. **Slid up or down** (more than 20 px from the button's middle): the other side goes away, and the column under the pointer
   opens with its further steps. The chosen cell is in the floss colour and says its unit ("3 мотки", "2,5 м"); the others are
   bare numbers. The button shows the **new total** all the time.
4. **Past the first step the column holds**: drifting sideways never changes skeins into metres. The other columns go pale.
   Back in the first step, another column can be chosen.
5. **Down shows only what there is.** Steps that can't be taken aren't in the column; a first step that can't be is pale and
   does nothing. Metres count the whole skeins too: taking 2 m from one skein opens it (the rule in `core/stash` as it is).
6. **Near the window's edge** the steps get lower (30 px, down to 22), then fewer. Nothing goes outside the window. In the top
   row of a 1000 px window metres reach 6: that is accepted.
7. **Cancelling**, nothing is saved: 44 px off to the side of the column (of the line, while in the first step), where the
   numbers go pale and the button shows the old amount, and coming back chooses again; back onto the button; Escape while
   held; held without a slide and let go after 350 ms.
8. **Let go on a step**: one change, one toast with Undo ("+3 мотки — DMC 310"), one entry in the sitting, so Ctrl+Z and
   "Undo all" work as today.
9. **Keys**: Enter one more, ↑ ↓ a skein, ← → a metre, as today. A digit, `+` or `−` starts typing. `2` is exactly two
   (as today); `+3м`, `+2 + 1,5м` add; `−1м` (also with a hyphen) takes, never below 0. The "…" cell is gone on the laptop.

**Motion: one movement for one action.** A double one was rejected.
- Slide let go or cancelled: the columns fold back into the button once, about 160 ms. The number on the button doesn't
  animate, as it already shows the total.
- Quick click: only the button answers. Nothing opens or closes.
- Freeze what is drawn while it folds, so it doesn't change with the new amount.
- Reduced motion: no movement.

**The side card (`OwnStock`)**: its − row is in the same order as the + row (skein · 1 m · 0.5 m), as on the canvas. Today
`take` is reversed in `useStockRows.ts` and `useStashSteps.ts`. This one also shows on touch, and that is fine.

## How to build it

- The sums go to `core` as pure functions with tests: which columns a kind has, what can be taken, the amount after a step,
  reading a typed `+` / `−`. The geometry (pointer → side, column, step, cancelled) is a pure tested function too.
- Save a slide with the existing `stash.step` and its count (`n` may be 3, −2 or 2.5 with `metre`), in **one** `apply`. It is
  relative, so two devices that both add keep both. Don't `put` an absolute amount for a slide or for a typed `+` / `−`. A
  typed sum such as `+2 + 1,5м` is two steps with one Undo and one toast. An exact typed amount stays a `put`, as today.
- **Trap 1:** `step(item, "scrap", −n)` takes only from `scraps` when there are any, and drops the rest: with 1 scrap and 100
  loose beads, taking 90 removes only 30. Write the failing test first. Fixing it in `core/stash` changes what a shipped
  named change does, so say it in the commit; its name and arguments stay.
- **Trap 2:** loose metres may be more than a skein ("1 моток + 9,5 м"). Don't turn them into skeins.
- **Trap 3:** the columns float in the float host, as today's lanes, not inside the list, which would cut them off.
- **Trap 4:** toasts must say "2,5 м" in Ukrainian and "2.5 m" in English.
- Keep the test ids `row-amount`, `row-amount-typed`, `amount-lanes` and `[data-cell]`.
- `AmountKnob.tsx` is in the layers baseline: move code out of it, never raise a number.
- Tokens only, texts in `messages/en.json` and `messages/uk.json` (the hint: "Натисніть — ще моток. Тримайте й ведіть: угору —
  додати, униз — забрати").
- Remove what the laptop no longer uses, but keep what touch still needs.

## Tests

- Unit: columns for all four kinds, what can be taken, `+` / `−` typed, the pointer's geometry at the edges, the scrap trap.
- Change the e2e that describe the old laptop slide (`tests/e2e/stash.spec.ts`, `parts.spec.ts`; check `pictures-c2`,
  `pictures-d3`, `helpShots`, `stashFile`, `sync`). Leave the touch ones.
- New e2e: +3 skeins; +2.5 m; −2 m from a whole skein; drift holds the column; all four ways to cancel save nothing; a quick
  click never shows `amount-lanes`; Undo and Ctrl+Z; after letting go there is one closing and then no `amount-lanes`.
- Look at it yourself in the running app: light and dark, first and last row on the screen, opening **and** closing.
- Work on the Neon dev branch only, never production. Stop only processes you started.

## Documents

`docs/SPEC.md` (the Запаси view), `docs/redesign-decisions.md` (31 Dec 2026, replaces the 24 Dec "Press, slide, let go"),
`DESIGN.md` (Stock row), the help in `src/ui/help/content.{en,uk}.ts` (it still speaks of − and + by each colour), and the
part's page (`src/ui/parts/examples` and `play`). Say in each that phone and tablet follow later.

## Done when

`pnpm check` and the e2e specs above pass; it matches StockRow-states in both themes; any difference from the canvas is listed.
Then report: changed files, results, differences, and anything you decided yourself. Don't commit or push until asked.
