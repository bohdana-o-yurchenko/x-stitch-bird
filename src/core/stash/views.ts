import type { ColorEntry } from "../color/colorEntry";
import { bigEnough, type Plan } from "../projects/plan";
import { inQueue } from "../projects/projects";
import { meterParts, supplyDot, type DotKind } from "./coverage";
import { shopCount, unitSize } from "./shop";
import { beadCount, orderedBeads, orderedMetres, threadMetres, type BeadStash, type FabricStash, type StashItem, type ThreadStash } from "./stash";
import { wantId, wantUnitOf, type FabricWant, type Want, type WantUnit } from "./wants";

/*
 * The rows of the Stash and Ordering views (tables redesign): what projects need of a colour or fabric against what's in
 * the stash and on its way. "Need" counts the projects in the queue — wished-for and finished ones don't. Pure.
 */

type Kind = "thread" | "bead";
type Look = (ref: string) => Pick<ColorEntry, "brand" | "pack"> | undefined;

export interface Stock {
  /** Metres or beads in hand, on its way, needed by the queue's projects. */
  have: number;
  coming: number;
  need: number;
  /** Who needs it, in the queue's order. */
  projects: string[];
  /** On its way, in the shop's units. */
  ordered: Partial<Record<WantUnit, number>>;
  /** The stash entries with something on its way. */
  orderIds: string[];
}

const round = (n: number) => Math.round(n * 10) / 10;
const EMPTY: Stock = { have: 0, coming: 0, need: 0, projects: [], ordered: {}, orderIds: [] };
export const noStock = (): Stock => EMPTY;

/** By colour: the stash and the queue's needs together. */
export function colourStocks(kind: Kind, plan: Plan | null, items: Iterable<StashItem>, look: Look): Map<string, Stock> {
  const out = new Map<string, Stock>();
  const of = (ref: string) => out.get(ref) ?? (out.set(ref, { ...EMPTY, projects: [], ordered: {}, orderIds: [] }), out.get(ref)!);
  for (const i of items) {
    if (i.what !== kind) continue;
    const item = i as ThreadStash | BeadStash, s = of(i.ref), e = look(i.ref);
    const have = item.what === "thread" ? threadMetres(item, { brand: e?.brand ?? "" }) : beadCount(item, e);
    const coming = item.what === "thread" ? orderedMetres(item, { brand: e?.brand ?? "" }) : orderedBeads(item, e);
    s.have = round(s.have + have);
    s.coming = round(s.coming + coming);
    for (const [u, n] of Object.entries(item.ordered ?? {}) as [WantUnit | "metres", number][]) if (u !== "metres") s.ordered[u] = round((s.ordered[u] ?? 0) + n);
    if (item.ordered) s.orderIds.push(item.id);
  }
  for (const p of plan?.projects ?? []) {
    if (!inQueue(p.project.status)) continue;
    for (const l of kind === "thread" ? p.threads : p.beads) {
      if (l.would || l.want <= 0) continue;
      const s = of(l.sub ?? l.need.ref);
      s.need = round(s.need + l.want);
      if (!s.projects.includes(p.project.name)) s.projects.push(p.project.name);
    }
  }
  return out;
}

export interface FabricStock {
  /** Needs a piece in hand, on its way; needs in all; pieces in hand beyond them. */
  have: number;
  coming: number;
  need: number;
  spare: number;
  projects: string[];
  needs: { project: string; name: string; w: number; h: number }[];
  /** The needs with no piece in hand or coming. */
  lacking: { project: string; name: string; w: number; h: number }[];
  /** A free piece in hand (or coming) fits none of the lacking needs. */
  small: boolean;
  smallComing: boolean;
  orderIds: string[];
}

const EMPTY_FABRIC: FabricStock = { have: 0, coming: 0, need: 0, spare: 0, projects: [], needs: [], lacking: [], small: false, smallComing: false, orderIds: [] };
export const noFabricStock = (): FabricStock => EMPTY_FABRIC;

/** By fabric: its pieces against the queue's needs — a project's chosen piece first, then any free one big enough. */
export function fabricStocks(plan: Plan | null, items: Iterable<StashItem>): Map<string, FabricStock> {
  const pieces = new Map<string, FabricStash[]>(), needs = new Map<string, (FabricStock["needs"][number] & { piece: string | null })[]>();
  for (const i of items) if (i.what === "fabric") pieces.set(i.ref, [...(pieces.get(i.ref) ?? []), i]);
  for (const p of plan?.projects ?? []) {
    const f = p.fabric;
    if (!inQueue(p.project.status) || !f || f.source !== "stash" || !f.need.ref) continue;
    needs.set(f.need.ref, [...(needs.get(f.need.ref) ?? []), { project: p.project.id, name: p.project.name, w: f.need.w, h: f.need.h, piece: f.piece?.id ?? null }]);
  }
  const out = new Map<string, FabricStock>();
  for (const ref of new Set([...pieces.keys(), ...needs.keys()])) {
    const all = pieces.get(ref) ?? [], wants = needs.get(ref) ?? [];
    const used = new Set(wants.map((n) => n.piece).filter((id): id is string => !!id && all.some((p) => p.id === id)));
    let have = 0, coming = 0;
    const lacking: FabricStock["lacking"] = [];
    for (const n of wants) {
      const chosen = all.find((p) => p.id === n.piece);
      const free = (ordered: boolean) => all.find((p) => !!p.ordered === ordered && !used.has(p.id) && bigEnough({ w: n.w, h: n.h } as never, p));
      const piece = chosen ?? free(false) ?? free(true);
      if (!piece) {
        lacking.push({ project: n.project, name: n.name, w: n.w, h: n.h });
        continue;
      }
      used.add(piece.id);
      if (piece.ordered) coming++;
      else have++;
    }
    const spare = all.filter((p) => !p.ordered && !used.has(p.id));
    const tooSmall = (ordered: boolean) => lacking.length > 0 && all.some((p) => !!p.ordered === ordered && !used.has(p.id));
    out.set(ref, {
      have: wants.length ? have : all.filter((p) => !p.ordered).length,
      coming: wants.length ? coming : all.filter((p) => p.ordered).length,
      need: wants.length, spare: wants.length ? spare.length : 0,
      projects: [...new Set(wants.map((n) => n.name))],
      needs: wants.map(({ project, name, w, h }) => ({ project, name, w, h })),
      lacking, small: tooSmall(false), smallComing: tooSmall(true),
      orderIds: all.filter((p) => p.ordered).map((p) => p.id),
    });
  }
  return out;
}

/** A gallery tile's dot; a piece too small doesn't cover, so it says "missing" through the counts. */
export const stockDot = (s: { have: number; coming: number; need: number }): DotKind | null => supplyDot(s);

/** What's left of the need after what's here and coming. */
export const missingOf = (s: { have: number; coming: number; need: number }) => meterParts(s).missing;

export interface ColourOrderRow {
  ref: string;
  section: "todo" | "way";
  /** Only on the list by hand: nothing lacks it. */
  byHand: boolean;
  listed: boolean;
  missing: number;
  stock: Stock;
  unit: WantUnit;
  /** To order, in the unit (the list's amount, else what covers the need). */
  n: number;
  /** What's left over of `n` after the missing part. */
  spare: number;
}

/** A colour's Ordering rows: what's still to order (short, or on the list), and what's on its way. */
export function colourOrderRows(kind: Kind, refs: readonly string[], stocks: ReadonlyMap<string, Stock>, wants: ReadonlyMap<string, Want> | null, look: Look): ColourOrderRow[] {
  const todo: ColourOrderRow[] = [], way: ColourOrderRow[] = [];
  for (const ref of refs) {
    const stock = stocks.get(ref) ?? EMPTY, listed = wants?.get(wantId(ref));
    const e = look(ref), unit = wantUnitOf(kind, e);
    const missing = stock.need > 0 ? missingOf(stock) : 0;
    const base = { ref, stock, unit, listed: !!listed, missing };
    if (missing > 0 || listed) {
      const n = listed && listed.what !== "fabric" ? listed.n : shopCount(unit, missing, e);
      todo.push({ ...base, section: "todo", byHand: missing <= 0, n, spare: missing > 0 ? Math.max(0, round(n * unitSize(unit, e) - missing)) : 0 });
    }
    if (stock.orderIds.length) way.push({ ...base, section: "way", byHand: false, n: 0, spare: 0 });
  }
  return [...todo, ...way];
}

export type FabricOrderRow =
  | { key: string; ref: string; section: "todo"; want: FabricWant | null; stock: FabricStock }
  | { key: string; ref: string; section: "way"; stock: FabricStock };

/** A fabric's Ordering rows: one for what projects lack of it, one for each piece on the list, one for what's coming. */
export function fabricOrderRows(refs: readonly string[], stocks: ReadonlyMap<string, FabricStock>, wants: ReadonlyMap<string, Want> | null): FabricOrderRow[] {
  const todo: FabricOrderRow[] = [], way: FabricOrderRow[] = [];
  const listed = [...(wants?.values() ?? [])].filter((w): w is FabricWant => w.what === "fabric");
  for (const ref of refs) {
    const stock = stocks.get(ref) ?? EMPTY_FABRIC;
    if (stock.lacking.length) todo.push({ key: `todo:${ref}`, ref, section: "todo", want: null, stock });
    for (const want of listed.filter((w) => w.ref === ref)) todo.push({ key: want.id, ref, section: "todo", want, stock });
    if (stock.orderIds.length) way.push({ key: `way:${ref}`, ref, section: "way", stock });
  }
  return [...todo, ...way];
}
