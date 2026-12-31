import { BY_PIECE_PACK, SCRAP_BEADS } from "./stash";
import { USUAL_SKEIN_METRES } from "../calculator/skeins";

/** What an amount is counted in: skeins and metres · packs and beads · grams and beads. */
export type AmountKind = "thread" | "bead" | "gram";

/** Whole skeins (packs, grams), and what is loose beside them: metres (beads). */
export interface Amount {
  whole: number;
  part: number;
}

/** What the amount's lanes offer: wholes above it, what is loose under it (beads: only what a pack holds). */
export function amountLanes(kind: AmountKind, pack = 0): { whole: readonly number[]; part: readonly number[] } {
  if (kind === "thread") return { whole: [0, 1, 2, 3, 4, 5, 6], part: [0.5, 1, 2, 3, 4, 5, 6, 7] };
  const beads = [1, 2, 3, 4, 5].map((n) => n * SCRAP_BEADS);
  if (kind === "gram") return { whole: [0, 5, 10, 15, 20, 25, 30], part: beads };
  return { whole: [0, 1, 2, 3, 4, 5, 6], part: pack <= BY_PIECE_PACK ? [] : beads.filter((n) => n < pack) };
}

/** The words an amount is typed with, their beginnings: "2 мот", "2 skeins", "3m", "30 шт". */
const WHOLE = /^(мот|пак|г$|гр|sk|pa|g)/, METRE = /^(м|m)/, BEAD = /^(шт|бі|p|be)/;
const MOST = 9999;

/**
 * An amount as it is typed: "2" (skeins), "½", "3m", "2 + 3м". A part of a skein is its metres, to half a metre. Null: it
 * can't be read. Nothing typed is none.
 */
export function readAmount(text: string, kind: AmountKind, { metres = USUAL_SKEIN_METRES, pack = 0 }: { metres?: number; pack?: number } = {}): Amount | null {
  const typed = text.toLowerCase().replace(/\s/g, "").replace(/,/g, ".").replace(/½/g, ".5");
  const to: Amount = { whole: 0, part: 0 };
  if (!typed) return to;
  for (const word of typed.split("+")) {
    const [, digits, unit = ""] = /^(\d*\.?\d+)([a-zа-яіїєґ]*)\.?$/.exec(word) ?? [];
    if (!digits) return null;
    if (!unit || WHOLE.test(unit)) to.whole += Number(digits);
    else if ((kind === "thread" ? METRE : BEAD).test(unit)) to.part += Number(digits);
    else return null;
  }
  if (kind !== "gram") {
    const open = to.whole % 1;
    if (open && kind === "bead" && !pack) return null;
    to.whole -= open;
    to.part += open * (kind === "thread" ? metres : pack);
  } else to.whole = Math.round(to.whole * 10) / 10;
  to.part = kind === "thread" ? Math.round(to.part * 2) / 2 : Math.round(to.part);
  return to.whole > MOST || to.part > MOST ? null : to;
}

/** Typed over an amount there is: `by` 0 is exactly that much, 1 adds ("+3m", "+2 + 1.5m"), −1 takes all that is after the sign. */
export interface TypedAmount {
  by: 0 | 1 | -1;
  amount: Amount;
}

export function readTyped(text: string, kind: AmountKind, of?: { metres?: number; pack?: number }): TypedAmount | null {
  const typed = text.trim(), by = typed.startsWith("+") ? 1 : /^[-−–]/.test(typed) ? -1 : 0;
  const amount = readAmount(by ? typed.slice(1) : typed, kind, of);
  return amount && { by, amount };
}
