import { libraryColor } from "../catalog/catalog";
import { beadUnit, DEFAULT_PRECIOSA_SIZE, emptyBead, emptyThread, type BeadStash, type StashItem, type ThreadStash } from "../stash/stash";
import { takeFromStash, type Look, type ProjectPlan } from "./plan";

/*
 * Finishing a project: what it set aside leaves the stash, its fabric piece is used up. A kit brings more than the
 * pattern needs, and how much is unknown: what's left of a kit's floss and beads is said afterwards, colour by colour
 * (floss in metres, beads by count, Preciosa's in grams), and added to the stash. Pure.
 */

export interface KitLeftover {
  ref: string;
  kind: "floss" | "beads";
  unit: "m" | "beads" | "g";
  brand: string;
  code: string;
  name: string;
  hex: string;
  left: number;
}

const round = (n: number) => Math.round(n * 10) / 10;

/** The stash after finishing: what the project set aside taken, its piece in hand used up. */
export function finishStash(p: ProjectPlan, stash: readonly StashItem[], look: Look): { put: StashItem[]; remove: string[] } {
  const piece = p.fabric?.piece;
  return { put: takeFromStash(p, stash, look), remove: piece && !piece.ordered ? [piece.id] : [] };
}

/** The floss and beads a project took from its kit, one row per colour, nothing left yet. */
export function kitLeftovers(p: ProjectPlan): KitLeftover[] {
  const out = new Map<string, KitLeftover>();
  for (const kind of ["floss", "beads"] as const) {
    for (const l of kind === "floss" ? p.threads : p.beads) {
      if (l.source !== "kit") continue;
      const ref = l.sub ?? l.need.ref, key = `${kind}|${ref}`;
      if (out.has(key)) continue;
      const e = libraryColor(ref);
      const unit = kind === "floss" ? "m" : e && beadUnit(e) === "weight" ? "g" : "beads";
      out.set(key, { ref, kind, unit, brand: e?.brand ?? l.need.brand, code: e?.code ?? l.need.code, name: e?.name ?? l.need.name, hex: e?.hex ?? l.need.hex, left: 0 });
    }
  }
  return [...out.values()];
}

/** The left amount set (never below 0). */
export const withLeft = (r: KitLeftover, left: number): KitLeftover => ({ ...r, left: r.unit === "beads" ? Math.max(0, Math.round(left || 0)) : round(Math.max(0, left || 0)) });

/** The stash's entries with what's left of the kit added (a colour without one gets a new entry). */
export function addLeftovers(rows: readonly KitLeftover[], stash: readonly StashItem[]): StashItem[] {
  const put = new Map<string, StashItem>();
  for (const r of rows) {
    if (r.left <= 0) continue;
    const what = r.kind === "floss" ? "thread" : "bead";
    const now = [...put.values(), ...stash.filter((i) => !put.has(i.id))];
    const had = now.find((i) => i.ref === r.ref && i.what === what) as ThreadStash | BeadStash | undefined;
    const was = had ?? (what === "thread" ? emptyThread(r.ref) : emptyBead(r.ref, r.unit === "g" ? DEFAULT_PRECIOSA_SIZE : undefined));
    put.set(was.id, was.what === "thread" ? { ...was, metres: round(was.metres + r.left) }
      : r.unit === "g" ? { ...was, grams: round((was.grams ?? 0) + r.left), size: was.size ?? DEFAULT_PRECIOSA_SIZE }
      : { ...was, loose: was.loose + r.left });
  }
  return [...put.values()];
}
