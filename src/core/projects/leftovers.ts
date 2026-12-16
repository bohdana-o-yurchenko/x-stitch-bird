import { libraryColor } from "../catalog/catalog";
import { beadCount, beadUnit, DEFAULT_PRECIOSA_SIZE, emptyBead, emptyThread, threadMetres, type BeadStash, type StashItem, type ThreadStash } from "../stash/stash";
import { takeFromStash, type Look, type ProjectPlan } from "./plan";

/*
 * What's left of a finished project (tables redesign): one row per colour, however it was sourced. Used and left are
 * one number seen from two sides; the kit's floss is used up first, then the stash's; what's left of the kit's is added
 * to the stash. Amounts in metres (floss) or beads. Pure.
 */

export interface Leftover {
  ref: string;
  kind: "floss" | "beads";
  brand: string;
  code: string;
  name: string;
  hex: string;
  /** What the kit brought, and what the stash has of it. */
  kit: number;
  stash: number;
  used: number;
}

const round = (n: number) => Math.round(n * 10) / 10;

export const hadOf = (r: Pick<Leftover, "kit" | "stash">): number => round(r.kit + r.stash);
export const leftOf = (r: Pick<Leftover, "kit" | "stash" | "used">): number => round(hadOf(r) - r.used);
/** Used set; left follows. */
export const withUsed = <R extends Leftover>(r: R, used: number): R => ({ ...r, used: round(Math.min(hadOf(r), Math.max(0, used || 0))) });
/** Left set; used follows. */
export const withLeft = <R extends Leftover>(r: R, left: number): R => withUsed(r, hadOf(r) - (left || 0));

/** The kit's is used first, then the stash's; the rest of the kit's goes into the stash. */
export function split(r: Pick<Leftover, "kit" | "stash" | "used">): { fromKit: number; fromStash: number; kitLeft: number } {
  const fromKit = Math.min(r.used, r.kit);
  return { fromKit: round(fromKit), fromStash: round(r.used - fromKit), kitLeft: round(r.kit - fromKit) };
}

/** The colours a project used, from the kit or the stash (a stand-in by its own code); used: what it needed. */
export function leftoverRows(p: ProjectPlan, stash: readonly StashItem[], look: Look): Leftover[] {
  const out = new Map<string, Leftover & { took: number }>();
  for (const kind of ["floss", "beads"] as const) {
    for (const l of kind === "floss" ? p.threads : p.beads) {
      const kit = l.source === "kit" ? ("metres" in l.need ? l.need.metres : l.need.beads) : 0;
      if (kit <= 0 && l.fromStash <= 0) continue;
      const ref = l.sub ?? l.need.ref, key = `${kind}|${ref}`, e = l.sub ? libraryColor(l.sub) : undefined;
      const r = out.get(key) ?? { ref, kind, brand: e?.brand ?? l.need.brand, code: e?.code ?? l.need.code, name: e?.name ?? l.need.name, hex: e?.hex ?? l.need.hex, kit: 0, stash: 0, used: 0, took: 0 };
      out.set(key, { ...r, kit: round(r.kit + kit), took: round(r.took + l.fromStash) });
    }
  }
  return [...out.values()].map(({ took, ...r }) => {
    // the stash's own amount counts only where the project took from it
    const have = took <= 0 ? 0 : round(stash.reduce((n, i) => n + (i.ref !== r.ref ? 0
      : r.kind === "floss" && i.what === "thread" ? threadMetres(i, { brand: look.brandOf(r.ref) ?? r.brand })
      : r.kind === "beads" && i.what === "bead" ? beadCount(i, { pack: look.packOf(r.ref) }) : 0), 0));
    return { ...r, stash: have, used: round(r.kit + Math.min(have, took)) };
  });
}

/** A stash entry of the colour to add to (a new, empty one when there's none). */
function entry(ref: string, what: "thread" | "bead", items: readonly StashItem[]): ThreadStash | BeadStash {
  const had = items.find((i) => i.ref === ref && i.what === what);
  if (had) return had as ThreadStash | BeadStash;
  if (what === "thread") return emptyThread(ref);
  const e = libraryColor(ref);
  return emptyBead(ref, e && beadUnit(e) === "weight" ? DEFAULT_PRECIOSA_SIZE : undefined);
}

/**
 * The stash's entries after finishing: what each colour's "used" takes from the stash, what's left of the kit's added;
 * the fabric piece (in hand) used up.
 */
export function finishStash(p: ProjectPlan, rows: readonly Leftover[], stash: readonly StashItem[], look: Look): { put: StashItem[]; remove: string[] } {
  const line = (r: Leftover) => ({ need: { ref: r.ref, brand: r.brand, pack: look.packOf(r.ref) }, fromStash: split(r).fromStash });
  const taken = { ...p, threads: rows.filter((r) => r.kind === "floss").map(line), beads: rows.filter((r) => r.kind === "beads").map(line) } as unknown as ProjectPlan;
  const put = new Map(takeFromStash(taken, stash, look).map((i) => [i.id, i]));
  for (const r of rows) {
    const more = split(r).kitLeft;
    if (more <= 0) continue;
    const now = [...put.values(), ...stash.filter((i) => !put.has(i.id))];
    const was = entry(r.ref, r.kind === "floss" ? "thread" : "bead", now);
    put.set(was.id, was.what === "thread" ? { ...was, metres: round(was.metres + more) } : { ...was, loose: was.loose + Math.round(more) });
  }
  const piece = p.fabric?.piece;
  return { put: [...put.values()], remove: piece && !piece.ordered ? [piece.id] : [] };
}
