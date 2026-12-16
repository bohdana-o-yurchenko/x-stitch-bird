import type { ColorEntry } from "../color/colorEntry";
import { beadUnit } from "./stash";
import { canonicalFabricId } from "../fabrics/fabrics";
import { fields, keepUnknown } from "../items/unknown";

/*
 * The shopping list by hand (BACKLOG B61): a colour or a fabric one means to buy, whether a project needs it or not —
 * kept apart from the stash, so nothing that sums the stash sees it. Bought or ordered, it leaves the list.
 */

/** What a colour is bought in: floss in skeins; beads in packs, beads (big ones) or grams (Preciosa). */
export const WANT_UNITS = ["skeins", "packs", "loose", "grams"] as const;
export type WantUnit = (typeof WANT_UNITS)[number];

/** The unit a colour is bought in: floss in skeins; beads by how they're counted (packs, beads, grams). */
export function wantUnitOf(kind: "thread" | "bead", e: Pick<ColorEntry, "brand" | "pack"> | undefined): WantUnit {
  if (kind === "thread") return "skeins";
  const u = e ? beadUnit(e) : "pack";
  return u === "weight" ? "grams" : u === "piece" ? "loose" : "packs";
}

/** One step of − / + when buying, in the unit: a skein, a pack, 10 beads, 5 g. */
export const WANT_STEP: Record<WantUnit, number> = { skeins: 1, packs: 1, loose: 10, grams: 5 };

export interface ColourWant {
  id: string;
  what: "thread" | "bead";
  ref: string;
  unit: WantUnit;
  n: number;
  /** When it was added (ms). */
  at: number;
}

export interface FabricWant {
  id: string;
  what: "fabric";
  ref: string;
  /** The piece, cm. */
  w: number;
  h: number;
  at: number;
}

export type Want = ColourWant | FabricWant;

const REF = /^[\w:./+@-]{1,120}$/;
const ID = /^want:[\w:./+@~-]{1,140}$/;
const pos = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) && v > 0 && v <= max ? Math.round(v * 100) / 100 : null);

/** One colour is on the list once; a fabric can be on it in several pieces. */
export const wantId = (ref: string) => `want:${ref}`;
export const newFabricWantId = (ref: string) => `want:${ref}~${Math.random().toString(36).slice(2, 8)}`;

const WANT_FIELDS = fields("id", "what", "ref", "unit", "n", "w", "h", "at");

/** A list entry as stored, cleaned; null when it isn't one. Fields of a newer app are kept (B68 §7.5). */
export function cleanWant(v: unknown): Want | null {
  const want = cleanWantFields(v);
  return want && keepUnknown(v, want, WANT_FIELDS);
}

function cleanWantFields(v: unknown): Want | null {
  const x = v as Record<string, unknown> | null;
  if (!x || typeof x !== "object" || typeof x.id !== "string" || !ID.test(x.id) || typeof x.ref !== "string" || !REF.test(x.ref)) return null;
  const at = typeof x.at === "number" && Number.isFinite(x.at) && x.at > 0 ? Math.round(x.at) : null;
  if (at === null) return null;
  if (x.what === "thread" || x.what === "bead") {
    const n = pos(x.n, 9999), unit = (WANT_UNITS as readonly unknown[]).includes(x.unit) ? (x.unit as WantUnit) : null;
    return n === null || !unit ? null : { id: x.id, what: x.what, ref: x.ref, unit, n, at };
  }
  if (x.what === "fabric") {
    const w = pos(x.w, 1000), h = pos(x.h, 1000);
    return w === null || h === null ? null : { id: x.id, what: "fabric", ref: canonicalFabricId(x.ref), w, h, at };
  }
  return null;
}
