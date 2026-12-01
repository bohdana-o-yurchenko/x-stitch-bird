import { skeinMetres } from "../calculator/skeins";
import { beadCount, DEFAULT_PRECIOSA_SIZE, PRECIOSA_SIZES, SCRAP_BEADS, threadMetres, type BeadStash, type FabricStash, type StashItem, type ThreadStash } from "../stash/stash";
import { isOpen, sourceOf, type BeadNeed, type FabricNeed, type Project, type ThreadNeed } from "./projects";

/*
 * Who takes what from the stash (SPEC §15.71–15.72). Open projects take in order — in progress first (earliest
 * started), then paused, then planned (earliest made) — so two projects never count the same skein. For each colour a
 * project wants from the stash (all it needs, or a kit's extra) it books what's still free and is short of the rest.
 * A finished project books nothing: its share was taken out of the stash when it was finished.
 */

/** One colour of one project: what it wants from the stash, what it got, what it lacks (metres or beads). */
export interface Line<N> {
  need: N;
  source: "kit" | "stash";
  /** Asked of the stash: everything (stash), or the extra on top of the kit. */
  want: number;
  booked: number;
  short: number;
}

export interface FabricLine {
  need: FabricNeed;
  source: "kit" | "stash";
  /** The piece it's on (booked), if one is chosen and still there and free. */
  piece: FabricStash | null;
  /** From the stash but no piece yet (or the chosen one is gone, or taken by an earlier project). */
  short: boolean;
}

export interface ProjectPlan {
  project: Project;
  threads: Line<ThreadNeed>[];
  beads: Line<BeadNeed>[];
  fabric: FabricLine | null;
}

/** One stash colour's total, booked and free (metres or beads). */
export interface Held {
  have: number;
  booked: number;
}

export interface ToBuy {
  threads: { need: ThreadNeed; metres: number; skeins: number; projects: string[] }[];
  beads: { need: BeadNeed; beads: number; packs?: number; projects: string[] }[];
  fabrics: { need: FabricNeed; project: string }[];
}

export interface Plan {
  projects: ProjectPlan[];
  /** By colour (stash ref): how much the stash has and how much of it open projects booked. */
  held: Map<string, Held>;
  /** Fabric pieces booked, by piece id → project id. */
  pieces: Map<string, string>;
  toBuy: ToBuy;
}

const ORDER = { active: 0, paused: 1, planned: 2, done: 3 } as const;
export const projectOrder = (a: Project, b: Project) => ORDER[a.status] - ORDER[b.status] || (a.started ?? a.created) - (b.started ?? b.created) || a.created - b.created;

const round = (n: number) => Math.round(n * 10) / 10;

/** How much each colour of the stash holds, in metres (floss) or beads. `brandOf` gives a floss colour's brand. */
function holdings(stash: readonly StashItem[], packOf: (ref: string) => number | undefined, brandOf: (ref: string) => string | undefined): Map<string, number> {
  const have = new Map<string, number>();
  for (const i of stash) {
    if (i.what === "thread") have.set(i.ref, (have.get(i.ref) ?? 0) + threadMetres(i, { brand: brandOf(i.ref) ?? "" }));
    if (i.what === "bead") have.set(i.ref, (have.get(i.ref) ?? 0) + beadCount(i, { pack: packOf(i.ref) }));
  }
  return have;
}

/**
 * The plan for these projects and this stash. `packOf` / `brandOf` look a stash colour up (packs of beads, a floss
 * brand's skein length) — the projects' needs carry their own.
 */
export function plan(projects: readonly Project[], stash: readonly StashItem[], look: { packOf: (ref: string) => number | undefined; brandOf: (ref: string) => string | undefined }): Plan {
  const have = holdings(stash, look.packOf, look.brandOf);
  const booked = new Map<string, number>();
  const pieces = new Map<string, string>();
  const stashPieces = new Map(stash.filter((i): i is FabricStash => i.what === "fabric").map((i) => [i.id, i]));
  const take = (ref: string, want: number) => {
    const free = Math.max(0, (have.get(ref) ?? 0) - (booked.get(ref) ?? 0)), got = Math.min(free, want);
    booked.set(ref, (booked.get(ref) ?? 0) + got);
    return got;
  };
  const line = <N extends ThreadNeed | BeadNeed>(p: Project, category: "floss" | "beads", need: N, amount: number): Line<N> => {
    const source = sourceOf(p, category, need.ref);
    const want = source === "stash" ? amount : (p.extra[need.ref] ?? 0);
    const got = isOpen(p.status) && want > 0 ? take(need.ref, want) : 0;
    return { need, source, want, booked: round(got), short: isOpen(p.status) ? round(Math.max(0, want - got)) : 0 };
  };

  const plans = [...projects].sort(projectOrder).map((p): ProjectPlan => {
    const n = p.needs;
    if (!n) return { project: p, threads: [], beads: [], fabric: null };
    const threads = n.threads.map((t) => line(p, "floss", t, t.metres));
    const beads = n.beads.map((b) => line(p, "beads", b, b.beads));
    const source = p.sources.fabric;
    let piece: FabricStash | null = null;
    if (isOpen(p.status) && source === "stash" && p.piece && stashPieces.has(p.piece) && !pieces.has(p.piece)) {
      piece = stashPieces.get(p.piece)!;
      pieces.set(p.piece, p.id);
    }
    return { project: p, threads, beads, fabric: { need: n.fabric, source, piece, short: isOpen(p.status) && source === "stash" && !piece } };
  });

  const held = new Map<string, Held>();
  for (const [ref, h] of have) held.set(ref, { have: round(h), booked: round(booked.get(ref) ?? 0) });
  for (const [ref, b] of booked) if (!held.has(ref)) held.set(ref, { have: 0, booked: round(b) });
  return { projects: plans, held, pieces, toBuy: toBuy(plans) };
}

/** Everything the open projects lack, by colour: metres → whole skeins of the brand, beads → packs. */
function toBuy(plans: readonly ProjectPlan[]): ToBuy {
  const threads = new Map<string, ToBuy["threads"][number]>();
  const beads = new Map<string, ToBuy["beads"][number]>();
  const fabrics: ToBuy["fabrics"] = [];
  for (const p of plans) {
    for (const l of p.threads) {
      if (!l.short) continue;
      const t = threads.get(l.need.ref) ?? { need: l.need, metres: 0, skeins: 0, projects: [] };
      t.metres = round(t.metres + l.short);
      t.projects.push(p.project.id);
      threads.set(l.need.ref, t);
    }
    for (const l of p.beads) {
      if (!l.short) continue;
      const b = beads.get(l.need.ref) ?? { need: l.need, beads: 0, projects: [] };
      b.beads += Math.ceil(l.short);
      b.projects.push(p.project.id);
      beads.set(l.need.ref, b);
    }
    if (p.fabric?.short) fabrics.push({ need: p.fabric.need, project: p.project.id });
  }
  for (const t of threads.values()) t.skeins = Math.ceil(t.metres / skeinMetres(t.need) - 1e-9);
  for (const b of beads.values()) if (b.need.pack) b.packs = Math.ceil(b.beads / b.need.pack);
  return { threads: [...threads.values()], beads: [...beads.values()], fabrics };
}

/** What a project lacks, alone: as `toBuy`, for one. */
export const toBuyFor = (p: ProjectPlan): ToBuy => toBuy([p]);

/** Fabric pieces of the stash big enough for a need (either way round). */
export const piecesFor = (need: FabricNeed, stash: readonly StashItem[], fits: (ref: string) => boolean): FabricStash[] =>
  stash.filter((i): i is FabricStash => i.what === "fabric" && fits(i.ref) && ((i.w >= need.w && i.h >= need.h) || (i.w >= need.h && i.h >= need.w)));

// ——— finishing ———

/**
 * The stash after a finished project took what it booked: floss from loose metres first, then from skeins opened
 * (what's left of an opened skein becomes loose metres); beads from loose ones, then packs opened, then grams, then
 * leftovers; its fabric piece used up. Entries left with nothing are returned empty (to be removed).
 */
export function takeFromStash(p: ProjectPlan, stash: readonly StashItem[], look: { packOf: (ref: string) => number | undefined; brandOf: (ref: string) => string | undefined }): StashItem[] {
  const changed: StashItem[] = [];
  const byRef = (ref: string, what: "thread" | "bead") => stash.filter((i) => i.ref === ref && i.what === what) as (ThreadStash | BeadStash)[];
  for (const l of p.threads) {
    let rest = l.booked;
    for (const i of byRef(l.need.ref, "thread") as ThreadStash[]) {
      if (rest <= 0) break;
      const len = skeinMetres({ brand: look.brandOf(i.ref) ?? l.need.brand }), next = { ...i };
      const loose = Math.min(next.metres, rest);
      next.metres = round(next.metres - loose);
      rest = round(rest - loose);
      if (rest > 0 && next.skeins > 0) {
        const open = Math.min(next.skeins, Math.ceil(rest / len - 1e-9));
        next.skeins -= open;
        next.metres = round(next.metres + Math.max(0, open * len - rest));
        rest = Math.max(0, round(rest - open * len));
      }
      changed.push(next);
    }
  }
  for (const l of p.beads) {
    let rest = Math.ceil(l.booked);
    for (const i of byRef(l.need.ref, "bead") as BeadStash[]) {
      if (rest <= 0) break;
      const pack = look.packOf(i.ref) ?? l.need.pack ?? 0, next = { ...i };
      const loose = Math.min(next.loose, rest);
      next.loose -= loose;
      rest -= loose;
      if (rest > 0 && pack && next.packs > 0) {
        const open = Math.min(next.packs, Math.ceil(rest / pack));
        next.packs -= open;
        next.loose += Math.max(0, open * pack - rest);
        rest = Math.max(0, rest - open * pack);
      }
      if (rest > 0 && next.grams) {
        const perGram = PRECIOSA_SIZES[next.size ?? DEFAULT_PRECIOSA_SIZE], grams = Math.min(next.grams, Math.ceil((rest / perGram) * 10) / 10);
        next.grams = round(next.grams - grams);
        rest = Math.max(0, rest - Math.floor(grams * perGram));
      }
      if (rest > 0 && next.scraps) {
        const scraps = Math.min(next.scraps, Math.ceil(rest / SCRAP_BEADS));
        next.scraps -= scraps;
        rest = Math.max(0, rest - scraps * SCRAP_BEADS);
      }
      changed.push(next);
    }
  }
  return changed;
}

/** The first guess of a kit's floss left over when a project is finished: this share of what each colour needed. */
export const LEFTOVER_SHARE = 0.15;

/** Each kit colour's leftover, guessed: 15 % of its need, to the nearest half metre (it may be 0). */
export const kitLeftovers = (p: ProjectPlan): { need: ThreadNeed; metres: number }[] =>
  p.threads.filter((l) => l.source === "kit").map((l) => ({ need: l.need, metres: Math.round(l.need.metres * LEFTOVER_SHARE * 2) / 2 }));

/**
 * The stash entries after adding leftovers (metres per colour) — on top of `changed` (what finishing already took),
 * else the stash's own entry, else a new one. Colours with nothing to add are left alone.
 */
export function addLeftovers(changed: readonly StashItem[], stash: readonly StashItem[], leftovers: readonly { need: ThreadNeed; metres: number }[]): StashItem[] {
  const out = new Map(changed.map((i) => [i.id, i]));
  for (const { need, metres } of leftovers) {
    if (metres <= 0) continue;
    const id = `stash:${need.ref}`;
    const was = (out.get(id) ?? stash.find((i) => i.id === id) ?? { id, what: "thread", ref: need.ref, skeins: 0, metres: 0 }) as ThreadStash;
    out.set(id, { ...was, metres: round(was.metres + metres) });
  }
  return [...out.values()];
}
