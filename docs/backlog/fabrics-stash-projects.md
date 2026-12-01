# Fabrics · Stash · Projects · Access — design (draft)

> BACKLOG 14 (real fabrics) and 13 / B27 (stash, projects, kits), plus the access model they need.
> Built 2026-12-01 on `dev` (SPEC §15.68–15.72), not released. Floss has no leftovers: + 0.5 m instead. Still open: the fabric colours' DMC matches (scripts/catalog/fabrics/colours.csv); Permin, Übelhör, Thieffry data.

Order: **A. Access** → **B. Fabrics** → **C. Stash** → **D. Projects** → **E. To buy**.
Each step ships on its own; C–E stay hidden behind A (only you) until you open them.

---

## A. Who can use what — features, plans, grants · S–M

Today: one role, `admin`, in the sign-in service's `role` column (`server/roles.ts`), and fixed limits for everyone
(`server/limits.ts`). Not enough for "only me now, paid later, maybe bigger limits for Pro".

**One list of features, in code** (`core/access/features.ts`):

```ts
stash:    { access: "grant" }       // only people given it (you)
projects: { access: "grant" }
fabrics:  { access: "everyone" }
// later, one-line changes:  access: "pro"   |   access: "signedIn"
```

- `access` levels: `everyone` · `signedIn` · `pro` · `grant` (only listed people) · `admin`.
- **Plan** per account: `free` (default) or `pro`, with an optional end date — table `account_plans`.
- **Grants**: a feature for one person, with an optional end date and a note ("tester") — table `feature_grants`.
  Admin always passes.
- **Limits by plan**: `limits.ts` becomes `{ free: { patterns: 20, … }, pro: { patterns: 100, … } }` — lifting the
  account limit for Pro is a number change.
- **Server decides**: every stash / projects route starts with `requireFeature(user, "stash")` → 403 otherwise.
  The client gets the list once (`/api/account/features`) and `useFeature("stash")` only hides tabs and buttons.
- **Admin page**: give / take a grant, set a plan — so no SQL by hand.
- **When a feature moves behind the paywall**: people who already have data keep **read-only** access to it,
  never lose it.
- Payments (Stripe or similar) come later and only *set* the plan row — nothing else changes.

---

## B. Real fabrics · M (code) + data

### What a fabric is
- **Maker** (Zweigart, DMC, …) · **line** (Aida, Lugana, Murano, Belfast, Cashel…) · **type** (Aida / evenweave /
  linen / plastic / wood) · **material** ("100% cotton", "52% cotton 48% viscose") · **count** (each count of a line,
  with its article number) · **colour** (maker's number + name).
- **Colour = a reference, not its own hex**: `dmc:550`, or a **blend** `dmc:3865 + dmc:ecru`, or a hex (custom only).
  So a fabric "like DMC 550" is drawn with *exactly* our DMC 550. A blend is shown like a floss blend in swatches,
  as their mix on the chart background.
- Makers share colour numbers across lines (Zweigart 101 Antique White is in Aida, Lugana, Cashel…) → one colour
  table per maker + which colours each line comes in.
- **Custom fabric** (signed in, like own threads): maker / line free text, type, count, material, colour as a DMC
  pick, a DMC blend or any colour. + it's nice to allow them to select a dmc color first and then edit the color (aka. this fabric is a bit lighter than 550 color)

### Where the data comes from — the real risk
- **No open, official "fabric → DMC" table found.** Zweigart doesn't publish one; retailers give "approximate DMC
  equivalent" (e.g. 123Stitch: Lugana Lavender ≈ DMC 156), and makers warn colours may differ.
- **DMC's own fabrics** are sold under DMC floss numbers (Aida 712, Ecru, 3865…) — exact by definition. Easy.
- Lines, counts, materials, colour numbers and names: facts from the makers' own pages and labels.
- The DMC equivalent is a judgment → **your list, as with Avrora** (a CSV you fill or confirm), maybe seeded by me
  from what sellers state, every row checked by you. Not copied from someone's compiled table.
- **Makers** (decided 2026-12-01): **Zweigart, DMC, Permin, Übelhör (Eva, Monica), Thieffry.** DMC first (exact),
  then Zweigart; the others after.

### Where fabrics live in the app
Agree with you: **not in the New dialog.** Nobody picks Lugana 3270 when starting a pattern.
- **Pattern** keeps what it has: base, count, colour — "designed for 28 ct, light background".
  Added (optional, no `.xbird` bump): the colour can be a **DMC reference** (`fabricColour: "dmc:3865"`), and an
  optional **"designed for: Zweigart Lugana 28 ct 3270"** (`fabricRef`) in the side panel's Fabric section — it fills
  count and colour. Shown in the PDF next to the finished size. The plain hex `fabric` stays filled for old readers.
- **Project** (D) is where the *actual* fabric lives: the piece from the kit or the stash.
- **New page "Тканини / Fabrics"** next to Floss and Beads: same gallery / compact, filters by maker, type, count,
  colour family; each fabric shows its DMC look.

---

## C. My stash (Мої запаси) · M–L

Account only (signed in + `stash` feature). On **Floss, Beads, Fabrics**: filter **Мої запаси**, and on every item an
**Add to my stash** control.

| | Quick add | Kept as | Counted as (for "enough?") |
|---|---|---|---|
| **Floss** | + моток · + 1 м · + залишки | skeins, metres, scrap pieces | skein = brand's length (DMC 8 m, Madeira 10 m); 1 м = 1 m; залишки = **postponed** (see below) |
| **Beads**, Mill Hill seed | + пакет · + залишки | packs, loose (≈ 30) | pack = maker's count; залишки ≈ 30 |
| **Beads**, Preciosa | + 5 г · + 10 г · + залишки | grams **and size** | grams × beads per gram for the size |
| **Beads**, large (Treasures, crystals) | + 1 шт · + пакет | pieces | exact count |
| **Fabric** | + шматок: size | one row per piece | W × H cm |

- Each item shows its total ("2 мотки + 1 м + залишки") with − / + and a note (box, bobbin card).
- **Fabric sizes** (decided): **cm only**; offered **25×35 · 35×50 · 50×70**, or own W × H.
- **Leftover floss (залишки) in "enough?"** — postponed. Until decided they're stored and shown, but count as 0
  (never claims "enough" wrongly). One constant to change later.
- **Preciosa by weight** (decided: do it). Its colours come in several sizes, so a stash entry carries the **size**
  (default 10/0, the usual one in kits). Beads per gram by size, approximate (from a table credited to Preciosa;
  Preciosa's own infocard has a pieces-per-kg table, to check against before building):
  6/0 ≈ 13 · 8/0 ≈ 42 · 10/0 ≈ 91 · 11/0 ≈ 130 per gram. Shown as "≈" everywhere.
  So 5 г of 10/0 ≈ 455 beads; a pattern needing 600 → "докупити ≈ 2 г".
- Large beads by piece: series with small packs (Treasures etc.) — rule in data, not by hand.
- Fast entry later: "add this pattern's whole key", a typed list `310 2, 3865 1`, CSV.

**Data** — one table, so needles / hoops later are just new kinds:
`stash_items {user_id, id, kind (thread | bead | fabric), ref (catalogue id or own id), amount jsonb, note, updated_at}`.
The amount's shape per kind is checked in `core/stash` (pure, tested).

---

## D. Projects (Проєкти) · L

A new tab. **Project = a pattern from My patterns + where the materials come from + status.**

- **Status**: заплановано → вишиваю → завершено (maybe *на паузі*).
- **Per category default**: Fabric · Floss · Beads — *з набору* / *з запасів*.
- **Per item override**: any floss or bead can switch to *з запасів*.
- **Different colour than the kit's?** You change the pattern itself (as you said) — the project follows the key.
- **Kit ran short → add, not replace**: an item can be *з набору + N м з запасів*.
- **Fabric**: from the kit, or a piece from the stash (offered: pieces of that count big enough, with the cut
  size from the calculator).
- **Booked**: while a project is planned or in progress, its *з запасів* items are booked. Every stash item shows
  *є 3 мотки · заброньовано 2 · вільно 1*.
- **Finished** (decided): kit materials are **never in the stash**. On finish only the *з запасів* amounts (and
  the extra *+ N м з запасів*) are subtracted — on a screen listing what will go, editable, then confirm.
  Then: "add the kit's leftovers to my stash?" (as залишки).
- Needs per project come from the calculator (metres per thread, beads, fabric cut) — worked out once when the pattern
  changes and kept with the project, so the Projects page doesn't open every pattern.

---

## E. What to buy · M

- **Per project**: needed − free in stash → *докупити: DMC 310 — 1 моток (бракує 5.2 м)*.
- **All projects**: one list — everything planned minus everything you have.
- Projects take stash in order (in progress first, then planned by date) so two projects never count the same
  skein; a project shows *вистачає сам по собі, але не з іншими*.
- **Equivalents** (Anchor 403 for DMC 310): shown as *є заміна*, not counted as "have" unless you accept it for
  that project (decided).
- Export: the list as CSV / PDF / text to send to a shop.

---

## Effort and order

| Step | What | Effort | Stored data |
|---|---|---|---|
| A | Features, plans, grants, admin page | S–M | 2 new tables |
| B1 | Fabric catalogue model + Fabrics page + DMC-linked colour | M | none (data in code) |
| B2 | Fabric data: DMC + Zweigart first | depends on the list | none |
| B3 | Pattern: DMC fabric colour, "designed for" | S | optional `.xbird` fields |
| C | Stash: table, API, quick add on 3 pages, filter | M–L | 1 new table |
| D | Projects: tab, sources, booking, finish | L | 1 new table |
| E | To buy, per project and all | M | none |

Altogether **XL** (several weeks). Nothing breaks `.xbird` files or stored data: optional fields and new tables only
(migrations 011+, Neon dev branch; prod only at release).
