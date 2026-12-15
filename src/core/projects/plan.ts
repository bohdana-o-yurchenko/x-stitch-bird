import { skeinMetres } from "../calculator/skeins";
import { beadCount, DEFAULT_PRECIOSA_SIZE, orderedBeads, orderedMetres, PRECIOSA_SIZES, SCRAP_BEADS, threadMetres, type BeadStash, type FabricStash, type StashItem, type ThreadStash } from "../stash/stash";
import { libraryColor } from "../catalog/catalog";
import { calcSettings } from "../calculator/fabric";
import { crossMetres } from "../calculator/shopping";
import { extrasOf, type Extra } from "./extras";
import { inQueue, isOpen, QUEUE_ORDER, sourceOf, supplyOf, type BeadNeed, type FabricNeed, type Project, type ThreadNeed } from "./projects";

/*
 * Who gets what (SPEC §15.71–15.73, §15.77). Each colour's supply is what the stash has plus what's on its way.
 * Projects in the queue (gathered, planned, stitching, paused) take from it: first what was ordered for them (pins),
 * then in the queue's order — stitching, paused, planned, gathered, each as arranged. Each takes what's still there of what it wants (all
 * it needs from the stash, or a kit's extra) and lacks the rest — to buy. A project one only wishes to stitch takes
 * nothing; it shows what it would lack of what's left. Finished ones take nothing: their share left the stash.
 */

/** One colour of one project: what it wants of the supply, what it got (from the stash, on its way) and lacks. */
export interface Line<N> {
  need: N;
  source: "kit" | "stash";
  /** Asked of the supply: everything (stash), or the extra on top of the kit. */
  want: number;
  /** Got, all told (= fromStash + coming). */
  booked: number;
  /** …of it in the stash now. */
  fromStash: number;
  /** …of it on its way. */
  coming: number;
  /** Of what it got, ordered for it (pinned). */
  pinned: number;
  short: number;
  /** A wished-for project: nothing is taken — `short` is what it would lack of what's left. */
  would: boolean;
  /** Stitched with this stash colour instead (an equivalent): what it took and lacks are of it. */
  sub?: string;
}

export interface FabricLine {
  need: FabricNeed;
  source: "kit" | "stash" | "own";
  /** The piece it's on (booked), if one is chosen and still there and free. */
  piece: FabricStash | null;
  /**
   * To get: from the stash but no piece yet (or the chosen one is gone, or taken by an earlier project); one's own
   * blank not got yet. A wished-for project's: what it would lack (nothing is booked for it).
   */
  short: boolean;
  /** A wished-for project: nothing is booked — `short` is what it would lack. */
  would: boolean;
}

export interface ProjectPlan {
  project: Project;
  /** Its place in the queue (1, 2, …); none outside it. */
  place: number | null;
  threads: Line<ThreadNeed>[];
  beads: Line<BeadNeed>[];
  fabric: FabricLine | null;
  /** What it has to get besides: a base got for this project alone, the checklist (premobile §2) — in every status. */
  extras: Extra[];
}

/** One colour: what the stash has, what's on its way, and who got how much of it. */
export interface Held {
  have: number;
  coming: number;
  booked: number;
  by: { project: string; amount: number; pinned: boolean }[];
}

export interface ToBuy {
  threads: { need: ThreadNeed; metres: number; skeins: number; projects: string[] }[];
  beads: { need: BeadNeed; beads: number; packs?: number; projects: string[] }[];
  fabrics: { need: FabricNeed; project: string }[];
  /** A project's one-off base and checklist items not got yet (a wished-for project's: only `toBuyFor`). */
  extras: { project: string; extra: Extra }[];
}

export interface Plan {
  projects: ProjectPlan[];
  /** By colour (stash ref). */
  held: Map<string, Held>;
  /** Fabric pieces booked, by piece id → project id. */
  pieces: Map<string, string>;
  toBuy: ToBuy;
}

/** What the plan looks up about a stash colour: a bead's pack, a floss's brand (its skein length). */
export interface Look {
  packOf: (ref: string) => number | undefined;
  brandOf: (ref: string) => string | undefined;
  /** Floss or bead (a stash colour's own entry says it first); unknown: taken as the need's kind. */
  kindOf?: (ref: string) => "thread" | "bead" | undefined;
}

const floOrBead = (k: string | undefined) => (k === "thread" || k === "bead" ? k : undefined);

/**
 * A pattern's needs as they're stitched (SPEC §15.78): a bead stitched with floss instead is a floss need — one
 * cross for each bead, in two strands, at the pattern's count — and floss stitched with a bead is a bead need, one
 * bead for each cross. The need keeps its ref (and what it is); its amount is in the stand-in's units.
 */
export function asStitched(p: Project, kindOf: (ref: string) => "thread" | "bead" | undefined): { threads: ThreadNeed[]; beads: BeadNeed[] } {
  const n = p.needs!;
  if (!p.subs) return { threads: n.threads, beads: n.beads };
  const perCross = crossMetres(calcSettings({ count: n.fabric.count, base: n.fabric.base }));
  const threads: ThreadNeed[] = [], beads: BeadNeed[] = [];
  for (const t of n.threads) {
    const sub = p.subs[t.ref];
    if (sub && kindOf(sub) === "bead") beads.push({ ref: t.ref, brand: t.brand, code: t.code, name: t.name, hex: t.hex, beads: Math.ceil(t.metres / perCross - 1e-9) });
    else threads.push(t);
  }
  for (const b of n.beads) {
    const sub = p.subs[b.ref];
    if (sub && kindOf(sub) === "thread") threads.push({ ref: b.ref, brand: b.brand, code: b.code, name: b.name, hex: b.hex, metres: round(b.beads * perCross) });
    else beads.push(b);
  }
  return { threads, beads };
}

/** Its place among the others of its status: as arranged, else when it was made. */
export const rankOf = (p: Project) => p.rank ?? p.created;
/** The queue's order: by status (stitching, paused, planned, gathered; then wished-for, finished), each as arranged. */
export const projectOrder = (a: Project, b: Project) => QUEUE_ORDER.indexOf(a.status) - QUEUE_ORDER.indexOf(b.status) || rankOf(a) - rankOf(b) || a.created - b.created;

/** A rank between two neighbours (either may be missing: the end of the queue). */
export function rankBetween(before: number | undefined, after: number | undefined): number {
  if (before !== undefined && after !== undefined) return (before + after) / 2;
  if (before !== undefined) return before + 1000;
  if (after !== undefined) return after - 1000;
  return 0;
}

const round = (n: number) => Math.round(n * 10) / 10;

/** Each colour's supply: in the stash, on its way (metres of floss, beads). */
function supplies(stash: readonly StashItem[], look: Look): Map<string, { have: number; coming: number }> {
  const out = new Map<string, { have: number; coming: number }>();
  const add = (ref: string, have: number, coming: number) => {
    const s = out.get(ref) ?? { have: 0, coming: 0 };
    out.set(ref, { have: s.have + have, coming: s.coming + coming });
  };
  for (const i of stash) {
    if (i.what === "thread") {
      const e = { brand: look.brandOf(i.ref) ?? "" };
      add(i.ref, threadMetres(i, e), orderedMetres(i, e));
    }
    if (i.what === "bead") {
      const e = { pack: look.packOf(i.ref) };
      add(i.ref, beadCount(i, e), orderedBeads(i, e));
    }
  }
  return out;
}

export function plan(projects: readonly Project[], stash: readonly StashItem[], look: Look): Plan {
  const supply = supplies(stash, look);
  // a stand-in's kind: its stash entry's, else the catalogue's (or as the look knows one's own colours)
  const stashKinds = new Map(stash.flatMap((i) => (i.what === "fabric" ? [] : [[i.ref, i.what] as const])));
  const kindOf = (ref: string) => stashKinds.get(ref) ?? look.kindOf?.(ref) ?? floOrBead(libraryColor(ref)?.kind);
  const needsOf = new Map(projects.filter((p) => p.needs).map((p) => [p.id, asStitched(p, kindOf)]));
  const used = new Map<string, { have: number; coming: number }>();
  const by = new Map<string, Held["by"]>();
  const pieces = new Map<string, string>();
  const stashPieces = new Map(stash.filter((i): i is FabricStash => i.what === "fabric").map((i) => [i.id, i]));
  const free = (ref: string) => {
    const s = supply.get(ref) ?? { have: 0, coming: 0 }, u = used.get(ref) ?? { have: 0, coming: 0 };
    return { have: Math.max(0, s.have - u.have), coming: Math.max(0, s.coming - u.coming) };
  };
  /** Takes up to `amount` of a colour for a project: from the stash first, then what's on its way. */
  const take = (project: string, ref: string, amount: number, pinned: boolean) => {
    const f = free(ref), fromStash = Math.min(f.have, amount), coming = Math.min(f.coming, amount - fromStash);
    if (fromStash + coming <= 0) return { fromStash: 0, coming: 0 };
    const u = used.get(ref) ?? { have: 0, coming: 0 };
    used.set(ref, { have: u.have + fromStash, coming: u.coming + coming });
    // one line per project: what was pinned to it and what the queue gave it, together
    const list = by.get(ref) ?? [], had = list.find((x) => x.project === project);
    if (had) Object.assign(had, { amount: round(had.amount + fromStash + coming), pinned: had.pinned || pinned });
    else list.push({ project, amount: round(fromStash + coming), pinned });
    by.set(ref, list);
    return { fromStash, coming };
  };

  const ordered = [...projects].sort(projectOrder);
  const queued = ordered.filter((p) => inQueue(p.status) && p.needs);
  type Got = { fromStash: number; coming: number; pinned: number };
  const got = new Map<string, Got>();
  const key = (p: Project, ref: string) => `${p.id}|${ref}`;
  const wantOf = (p: Project, category: "floss" | "beads", ref: string, amount: number) => (sourceOf(p, category, ref) === "stash" ? amount : (p.extra[ref] ?? 0));
  const each = (p: Project, f: (category: "floss" | "beads", ref: string, want: number) => void) => {
    const n = needsOf.get(p.id)!;
    for (const t of n.threads) f("floss", t.ref, wantOf(p, "floss", t.ref, t.metres));
    for (const b of n.beads) f("beads", b.ref, wantOf(p, "beads", b.ref, b.beads));
  };
  // a need stitched with an equivalent takes that colour of the stash; it's still the need's (by its ref) here
  // what was ordered for a project is its own first; then the queue, in order
  for (const p of queued)
    each(p, (_c, ref, want) => {
      const pin = Math.min(p.pins?.[ref] ?? 0, want);
      if (pin <= 0) return;
      const g = take(p.id, supplyOf(p, ref), pin, true);
      got.set(key(p, ref), { ...g, pinned: g.fromStash + g.coming });
    });
  for (const p of queued)
    each(p, (_c, ref, want) => {
      const before = got.get(key(p, ref)) ?? { fromStash: 0, coming: 0, pinned: 0 };
      const rest = want - before.fromStash - before.coming;
      if (rest <= 0) return;
      const g = take(p.id, supplyOf(p, ref), rest, false);
      got.set(key(p, ref), { fromStash: before.fromStash + g.fromStash, coming: before.coming + g.coming, pinned: before.pinned });
    });

  let place = 0;
  const plans = ordered.map((p): ProjectPlan => {
    const queuedNow = inQueue(p.status) && !!p.needs;
    const n = p.needs;
    if (!n) return { project: p, place: inQueue(p.status) ? ++place : null, threads: [], beads: [], fabric: null, extras: extrasOf(p) };
    const line = <N extends ThreadNeed | BeadNeed>(category: "floss" | "beads", need: N, amount: number): Line<N> => {
      const source = sourceOf(p, category, need.ref), want = wantOf(p, category, need.ref, amount);
      const sub = p.subs?.[need.ref] ? { sub: p.subs[need.ref] } : {};
      if (p.status === "wish") {
        const f = free(supplyOf(p, need.ref));
        return { need, source, want, booked: 0, fromStash: 0, coming: 0, pinned: 0, short: round(Math.max(0, want - f.have - f.coming)), would: true, ...sub };
      }
      const g = queuedNow ? (got.get(key(p, need.ref)) ?? { fromStash: 0, coming: 0, pinned: 0 }) : { fromStash: 0, coming: 0, pinned: 0 };
      const booked = g.fromStash + g.coming;
      return { need, source, want, booked: round(booked), fromStash: round(g.fromStash), coming: round(g.coming), pinned: round(g.pinned), short: queuedNow ? round(Math.max(0, want - booked)) : 0, would: false, ...sub };
    };
    const stitched = needsOf.get(p.id)!;
    const threads = stitched.threads.map((t) => line("floss", t, t.metres));
    const beads = stitched.beads.map((b) => line("beads", b, b.beads));
    const source = p.fabric.from, id = p.fabric.piece;
    let piece: FabricStash | null = null;
    if (queuedNow && source === "stash" && id && stashPieces.has(id) && !pieces.has(id)) {
      piece = stashPieces.get(id)!;
      pieces.set(id, p.id);
    }
    const would = p.status === "wish";
    // a wished-for project books no piece: it would lack one when none is chosen, or the chosen one is gone or taken
    const chosenFree = would && source === "stash" && !!id && stashPieces.has(id) && !pieces.has(id);
    const short = (queuedNow || would) && ((source === "stash" && !piece && !chosenFree) || (source === "own" && p.fabric.state !== "got"));
    return { project: p, place: queuedNow ? ++place : null, threads, beads, extras: extrasOf(p), fabric: { need: n.fabric, source, piece, short, would } };
  });

  const held = new Map<string, Held>();
  for (const ref of new Set([...supply.keys(), ...by.keys()])) {
    const s = supply.get(ref) ?? { have: 0, coming: 0 }, u = used.get(ref) ?? { have: 0, coming: 0 };
    held.set(ref, { have: round(s.have), coming: round(s.coming), booked: round(u.have + u.coming), by: by.get(ref) ?? [] });
  }
  return { projects: plans, held, pieces, toBuy: toBuy(plans) };
}

/** How much the open projects lack, by stash colour (metres, beads); a fabric: how many pieces. */
export function missingByRef(plan: Plan | null): Map<string, number> {
  const out = new Map<string, number>();
  const add = (ref: string, n: number) => out.set(ref, round((out.get(ref) ?? 0) + n));
  for (const pp of plan?.projects ?? []) for (const l of [...pp.threads, ...pp.beads]) if (l.short > 0 && !l.would) add(l.sub ?? l.need.ref, l.short);
  for (const f of plan?.toBuy.fabrics ?? []) if (f.need.ref) add(f.need.ref, 1);
  return out;
}

/**
 * Everything the queue's projects lack, by colour: metres → whole skeins of the brand, beads → packs. `would`: also
 * what a wished-for one would lack (its own list: nothing is set aside for it, so it's in no one else's).
 */
function toBuy(plans: readonly ProjectPlan[], would = false): ToBuy {
  const threads = new Map<string, ToBuy["threads"][number]>();
  const beads = new Map<string, ToBuy["beads"][number]>();
  const fabrics: ToBuy["fabrics"] = [], extras: ToBuy["extras"] = [];
  for (const p of plans) {
    for (const l of p.threads) {
      if (!l.short || (l.would && !would)) continue;
      const need = l.sub ? asNeed(l.sub, l.need) : l.need;
      const t = threads.get(need.ref) ?? { need, metres: 0, skeins: 0, projects: [] };
      t.metres = round(t.metres + l.short);
      t.projects.push(p.project.id);
      threads.set(need.ref, t);
    }
    for (const l of p.beads) {
      if (!l.short || (l.would && !would)) continue;
      const need = l.sub ? asNeed(l.sub, l.need) : l.need;
      const b = beads.get(need.ref) ?? { need, beads: 0, projects: [] };
      b.beads += Math.ceil(l.short);
      b.projects.push(p.project.id);
      beads.set(need.ref, b);
    }
    // a base got for this project alone is one of its extras, not a fabric to buy
    if (p.fabric?.short && p.fabric.source !== "own" && (!p.fabric.would || would)) fabrics.push({ need: p.fabric.need, project: p.project.id });
    const st = p.project.status;
    if (inQueue(st) || (would && st === "wish")) for (const extra of p.extras) if (extra.state !== "got") extras.push({ project: p.project.id, extra });
  }
  for (const t of threads.values()) t.skeins = Math.ceil(t.metres / skeinMetres(t.need) - 1e-9);
  for (const b of beads.values()) if (b.need.pack) b.packs = Math.ceil(b.beads / b.need.pack);
  return { threads: [...threads.values()], beads: [...beads.values()], fabrics, extras };
}

/** The equivalent that stands in for a need, as a need (what's bought is it). */
function asNeed<N extends ThreadNeed | BeadNeed>(ref: string, of: N): N {
  const e = libraryColor(ref);
  return { ...of, ref, ...(e ? { brand: e.brand, code: e.code, name: e.name, hex: e.hex, ...("beads" in of && e.pack ? { pack: e.pack } : {}) } : {}) };
}

/** What a project lacks, alone: as `toBuy`, for one. */
export const toBuyFor = (p: ProjectPlan): ToBuy => toBuy([p], true);

/**
 * How many things a project still lacks (its page's, its card's number): floss and beads short, fabric to find, extras
 * not got — a finished project lacks nothing.
 */
export const lacksOf = (plan: ProjectPlan | undefined): number =>
  !plan || !isOpen(plan.project.status)
    ? 0
    : plan.threads.filter((l) => l.short).length + plan.beads.filter((l) => l.short).length + (plan.fabric?.short && plan.fabric.source !== "own" ? 1 : 0) + plan.extras.filter((e) => e.state !== "got").length;

/** The piece is big enough for the need (either way round). */
export const bigEnough = (need: FabricNeed, p: Pick<FabricStash, "w" | "h">): boolean => (p.w >= need.w && p.h >= need.h) || (p.w >= need.h && p.h >= need.w);

/** Fabric pieces of the stash big enough for a need (either way round). */
export const piecesFor = (need: FabricNeed, stash: readonly StashItem[], fits: (ref: string) => boolean): FabricStash[] =>
  stash.filter((i): i is FabricStash => i.what === "fabric" && fits(i.ref) && bigEnough(need, i));

// ——— finishing ———

/**
 * The stash after a finished project took what it booked: floss from loose metres first, then from skeins opened
 * (what's left of an opened skein becomes loose metres); beads from loose ones, then packs opened, then grams, then
 * leftovers; its fabric piece used up. Entries left with nothing are returned empty (to be removed).
 */
export function takeFromStash(p: ProjectPlan, stash: readonly StashItem[], look: Look): StashItem[] {
  const changed: StashItem[] = [];
  const byRef = (ref: string, what: "thread" | "bead") => stash.filter((i) => i.ref === ref && i.what === what) as (ThreadStash | BeadStash)[];
  for (const l of p.threads) {
    // what's still on its way can't be taken: only what's in the stash
    let rest = l.fromStash;
    for (const i of byRef(l.sub ?? l.need.ref, "thread") as ThreadStash[]) {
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
    let rest = Math.ceil(l.fromStash);
    for (const i of byRef(l.sub ?? l.need.ref, "bead") as BeadStash[]) {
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

/**
 * The kit's floss colours, to say what's left of each when a project is finished — from zero: a kit's floss isn't the
 * pattern's totals, so nothing is guessed (decided 2026-12-01).
 */
export const kitLeftovers = (p: ProjectPlan): { need: ThreadNeed; metres: number }[] =>
  p.threads.filter((l) => l.source === "kit").map((l) => ({ need: l.need, metres: 0 }));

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
