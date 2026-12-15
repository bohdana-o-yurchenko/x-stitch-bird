import type { Extra } from "@/core/projects/extras";
import type { ProjectPlan } from "@/core/projects/plan";
import type { BeadStash, FabricStash, ThreadStash } from "@/core/stash/stash";
import type { ColourWant, FabricWant } from "@/core/stash/wants";

export type Kind = "thread" | "bead";
export type Unit = "skeins" | "packs" | "loose" | "grams";
export const STEP: Record<Unit, number> = { skeins: 1, packs: 1, loose: 10, grams: 5 };

/** One colour of the list: what's to buy of it, what's on its way, or that it just came. */
export interface Item {
  ref: string;
  kind: Kind;
  hex: string;
  label: string;
  name: string;
  /** To buy: metres (floss) or beads, and in shop units. */
  short: number;
  units: number;
  projects: string[];
  /** Its stash entry with something on its way. */
  coming?: ThreadStash | BeadStash;
  /** Put on the shopping list by hand (BACKLOG B61). */
  want?: ColourWant;
}

export interface FabricRow {
  project: ProjectPlan | null;
  /** Put on the list by hand (no project). */
  want?: FabricWant;
  /** The piece ordered for it (on its way, or just come); null: to buy. */
  piece: FabricStash | null;
  /** A plastic or wooden blank got for this project alone: its to get → ordered → got it. */
  blank?: Extra;
}
