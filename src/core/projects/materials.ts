import type { ColorEntry } from "../color/colorEntry";
import { shopCount, unitSize } from "../stash/shop";
import type { WantUnit } from "../stash/wants";
import type { Line, Plan, ProjectPlan } from "./plan";
import type { Status } from "./projects";
import { lineState, type StatePart } from "./readiness";

/*
 * A project page's materials (tables redesign): what the page shows at each phase, a colour row's state, reservations
 * across projects, and the "To buy" figures. Pure.
 */

/** Planning (also a wished-for one), stitching (and paused), finished. */
export type PageMode = "plan" | "stitch" | "done";

export const pageMode = (s: Status): PageMode => (s === "done" ? "done" : s === "active" || s === "paused" ? "stitch" : "plan");

export type MaterialsFilter = "all" | "buy";

type Amounts = Pick<Line<unknown>, "short" | "coming">;

/** Still to get: short, and what's on its way. */
export const missingOf = (l: Amounts): number => Math.round((l.short + l.coming) * 10) / 10;
/** 0 short, 1 on its way, 2 ready. */
const rankOf = (l: Amounts) => (l.short > 0 ? 0 : l.coming > 0 ? 1 : 2);

/**
 * A table's rows: `shown` in order, `folded` behind "N ready colours". To buy: what's short or on its way. Open
 * projects: those first (short, then on its way), the ready ones folded. A finished one: everything, as listed.
 */
export function splitRows<L extends Amounts>(lines: readonly L[], mode: PageMode, filter: MaterialsFilter): { shown: L[]; folded: L[] } {
  if (mode === "done") return { shown: [...lines], folded: [] };
  const open = lines.filter((l) => rankOf(l) < 2).sort((a, b) => rankOf(a) - rankOf(b));
  return { shown: open, folded: filter === "buy" ? [] : lines.filter((l) => rankOf(l) === 2) };
}

/** An amount in what a shop sells ("2 skeins", "1 pack"); null where that's the amount itself. */
export function shopAmount(unit: WantUnit, amount: number, e: Pick<ColorEntry, "brand" | "pack"> | undefined): { unit: WantUnit; n: number } | null {
  if (amount <= 0 || unit === "loose" || (unit !== "grams" && !unitSize(unit, e))) return null;
  return { unit, n: shopCount(unit, amount, e) };
}

/** "Together ≈": the shop units of every amount, unit by unit. */
export function together(rows: readonly ({ unit: WantUnit; n: number } | null)[]): { unit: WantUnit; n: number }[] {
  const sums = new Map<WantUnit, number>();
  for (const r of rows) if (r) sums.set(r.unit, (sums.get(r.unit) ?? 0) + r.n);
  return [...sums].map(([unit, n]) => ({ unit, n }));
}

const refOf = (l: Line<{ ref: string }>) => l.sub ?? l.need.ref;
const linesOf = (p: ProjectPlan) => [...p.threads, ...p.beads];

/** What's free of a line's colour for it: in the stash, less what others took. */
export function freeFor(plan: Plan, l: Line<{ ref: string }>): number {
  const h = plan.held.get(refOf(l));
  return h ? Math.max(0, Math.round((h.have - h.booked + l.fromStash + l.coming) * 10) / 10) : 0;
}

/**
 * The other projects a row's grey line names. Short here: those that have it ("there is some, for …"). Covered from
 * the stash: the later ones in the queue that lack it ("also needed by …").
 */
export function reservation(plan: Plan, pp: ProjectPlan, l: Line<{ ref: string }>): { kind: "taken" | "also"; projects: ProjectPlan[] } | null {
  if (l.would || l.want <= 0) return null;
  const ref = refOf(l);
  if (l.short > 0) {
    const projects = (plan.held.get(ref)?.by ?? []).filter((x) => x.project !== pp.project.id)
      .map((x) => plan.projects.find((o) => o.project.id === x.project)).filter((o): o is ProjectPlan => !!o);
    return projects.length ? { kind: "taken", projects } : null;
  }
  if (!pp.place || l.coming > 0 || l.fromStash <= 0) return null;
  const projects = plan.projects.filter((o) => (o.place ?? 0) > pp.place! && linesOf(o).some((x) => refOf(x) === ref && x.short > 0));
  return projects.length ? { kind: "also", projects } : null;
}

export type RowPart = StatePart | { dot: "free"; is: "setAside"; n: 0 };

/** A colour row's status lines: what was ordered for this project says so first, then what's on its way. */
export function rowParts(l: Pick<Line<unknown>, "want" | "would" | "short" | "fromStash" | "coming" | "pinned">): RowPart[] {
  const parts = lineState(l);
  if (!parts.some((p) => p.is === "pinned")) return parts;
  const rest = parts.filter((p) => p.is !== "pinned");
  return [...rest.filter((p) => p.is === "stash"), { dot: "free", is: "setAside", n: 0 }, ...rest.filter((p) => p.is !== "stash")];
}

/** The project has a kit at all (something comes from it). */
export const hasKit = (p: ProjectPlan["project"]) => p.sources.floss === "kit" || p.sources.beads === "kit" || p.fabric.from === "kit";

/** What the fabric card shows. */
export type FabricState =
  | { is: "kit" }
  | { is: "own"; state: "get" | "ordered" | "got" }
  /** A stash piece: in hand, on its way, or too small (and then short). */
  | { is: "piece" | "coming" | "small" }
  /** No piece: to buy — `taken`: the one chosen went to an earlier project; `unnamed`: no fabric chosen to buy. */
  | { is: "buy"; taken?: ProjectPlan }
  | { is: "unnamed" };

export function fabricState(plan: Plan, pp: ProjectPlan, chosen: { ordered?: boolean; w: number; h: number } | null, fits: boolean): FabricState {
  const f = pp.fabric!, p = pp.project;
  if (f.source === "kit") return { is: "kit" };
  if (f.source === "own") return { is: "own", state: p.fabric.state ?? "get" };
  if (chosen) return { is: !fits ? "small" : chosen.ordered ? "coming" : "piece" };
  const by = p.fabric.piece ? plan.pieces.get(p.fabric.piece) : undefined;
  const taken = by && by !== p.id ? plan.projects.find((o) => o.project.id === by) : undefined;
  if (taken) return { is: "buy", taken };
  return f.need.ref ? { is: "buy" } : { is: "unnamed" };
}

/**
 * A started project's materials under its progress: open as last left; with no choice yet, open when something was
 * still to get as the page opened (mockup P3).
 */
export const materialsShown = (choice: "auto" | "closed" | "open", toGetAtFirst: boolean): boolean => choice === "open" || (choice === "auto" && toGetAtFirst);
