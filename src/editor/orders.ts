import { libraryColor } from "@/core/catalog/catalog";
import { skeinMetres } from "@/core/calculator/skeins";
import type { ColorEntry } from "@/core/color/colorEntry";
import { beadUnit, DEFAULT_PRECIOSA_SIZE, emptyBead, emptyThread, exactly, newPieceId, PRECIOSA_SIZES, type BeadStash, type FabricStash, type StashItem, type ThreadStash } from "@/core/stash/stash";
import { canBeOverTwo, fabricFromPiece, withFabric } from "@/core/projects/fabric";
import type { Project } from "@/core/projects/projects";
import { fabricById, ownFabrics } from "./fabrics";
import { projectsStore, snapshot } from "./projects";
import { stashStore } from "./stash";
import { newFabricWantId, wantId, type Want, type WantUnit } from "@/core/stash/wants";
import { wantsStore } from "./wants";

/*
 * Orders (SPEC §15.73): what was bought goes on its way — into the colour's stash entry as `ordered` — and, ordered from
 * one project's list, is pinned to that project up to what it lacked; when it comes it goes into the stash. Each
 * action gives back its Undo.
 */

export type Undo = () => Promise<boolean>;

/** What was ordered: floss in skeins or metres; beads in packs, beads (big ones) or grams (Preciosa). */
export type OrderAmount = { skeins?: number; metres?: number } | { packs?: number; loose?: number; grams?: number };

/** How much an order makes, in metres (floss) or beads — to pin it to a project. */
function amountOf(entry: ThreadStash | BeadStash, a: OrderAmount): number {
  const e = libraryColor(entry.ref);
  if (entry.what === "thread") {
    const t = a as { skeins?: number; metres?: number };
    return (t.skeins ?? 0) * skeinMetres({ brand: e?.brand ?? "" }) + (t.metres ?? 0);
  }
  const b = a as { packs?: number; loose?: number; grams?: number };
  return (b.packs ?? 0) * (e?.pack ?? 0) + (b.loose ?? 0) + Math.floor((b.grams ?? 0) * PRECIOSA_SIZES[entry.size ?? DEFAULT_PRECIOSA_SIZE]);
}

/**
 * The stash's change (already shown) and the project's with it, in the same moment; the stash not saved — the project
 * goes back too.
 */
async function both(stash: Promise<boolean>, projectId: string | null, change: (q: Project) => Project, undo: Undo, offList: string[] = []): Promise<Undo | null> {
  const was = projectId ? projectsStore.get().items?.get(projectId) : undefined;
  const project = projectId ? projectsStore.update(projectId, change) : Promise.resolve(true);
  // bought or ordered: off the list by hand
  const listed = offList.filter((id) => wantsStore.get().items?.has(id));
  const list = listed.length ? wantsStore.change([], listed) : Promise.resolve(true);
  const ok = await stash;
  await project;
  await list;
  if (ok) return undo;
  if (was) await projectsStore.update(projectId!, () => was);
  return null;
}

/**
 * A piece of fabric ordered (on its way in the stash) or bought (in it) — for a project (then the project's), or not;
 * `want`: the list's entry it was bought from, off the list.
 */
export async function getFabric(how: "order" | "buy", projectId: string | null, ref: string, w: number, h: number, want?: string): Promise<Undo | null> {
  const piece: FabricStash = { id: newPieceId(ref), what: "fabric", ref, w, h, ...(how === "order" ? { ordered: true as const } : {}) };
  const undo = snapshot({ stash: [piece.id], ...(projectId ? { projects: [projectId] } : {}), ...(want ? { wants: [want] } : {}) });
  return both(stashStore.change([piece], []), projectId, (q) => {
    // a piece is its fabric: the project goes on it (its count kept when that was over two)
    const f = fabricById(piece.ref, ownFabrics.peek() ?? []), overTwo = !!f && canBeOverTwo(f) && q.fabric.count === f.count / 2;
    return withFabric(q, fabricFromPiece(piece, f, overTwo, q.fabric));
  }, undo, want ? [want] : []);
}

/** A piece of fabric ordered for a project: on its way in the stash, and the project's. */
export const orderFabric = (projectId: string, ref: string, w: number, h: number) => getFabric("order", projectId, ref, w, h);

/** What a colour's entry is of, for its named changes (core/changes/stash.ts). */
const ofEntry = (e: ThreadStash | BeadStash) => ({ what: e.what, ref: e.ref, ...(e.what === "bead" && e.size ? { size: e.size } : {}) });

/** The colour's stash entry (a new, empty one when there's none). */
function entryOf(ref: string, kind: "thread" | "bead"): ThreadStash | BeadStash {
  const items = stashStore.get().items;
  const found = items ? [...items.values()].find((i) => i.ref === ref && i.what === kind) : undefined;
  if (found) return found as ThreadStash | BeadStash;
  const e = libraryColor(ref);
  return kind === "thread" ? emptyThread(ref) : emptyBead(ref, e && beadUnit(e) === "weight" ? DEFAULT_PRECIOSA_SIZE : undefined);
}

/**
 * Marks a colour ordered. `forProject`: ordered from that project's list — what it lacked (`short`, metres / beads)
 * is pinned to it, the rest is free for the queue. False: not saved.
 */
export const orderColour = (ref: string, kind: "thread" | "bead", amount: OrderAmount, forProject?: { id: string; short: number }) => getColour("order", ref, kind, amount, forProject);

/**
 * A colour ordered (on its way) or bought (straight into the stash — a shop: BACKLOG B61). Either way it leaves the
 * list by hand; `forProject`: from that project's list — what it lacked is pinned to it.
 */
export async function getColour(how: "order" | "buy", ref: string, kind: "thread" | "bead", amount: OrderAmount, forProject?: { id: string; short: number }): Promise<Undo | null> {
  const entry = entryOf(ref, kind), listed = wantsStore.get().items?.has(wantId(ref)) ? [wantId(ref)] : [];
  const undo = snapshot({ stash: [entry.id], wants: listed, ...(forProject ? { projects: [forProject.id] } : {}) });
  const pin = forProject ? Math.min(forProject.short, amountOf(entry, amount)) : 0;
  return both(
    // relative (B68 §7.3): an order or a purchase on two devices counts twice, as it happened
    stashStore.applyMany([{ id: entry.id, change: how === "order" ? "stash.order" : "stash.add", args: [ofEntry(entry), amount] }]),
    forProject && pin > 0 ? forProject.id : null,
    (q) => ({ ...q, pins: { ...(q.pins ?? {}), [ref]: Math.round(((q.pins?.[ref] ?? 0) + pin) * 10) / 10 } }),
    undo,
    listed,
  );
}

/**
 * A colour's stash set to exactly `n` skeins (packs, grams), or metres (beads) beside them — `exactly`. Several steps are
 * written together, and go back together. Null: not saved, or it's that already.
 */
export async function setExactly(item: ThreadStash | BeadStash, part: "whole" | "part", n: number, e: Partial<Pick<ColorEntry, "brand" | "pack">>): Promise<Undo | null> {
  const { steps } = exactly(item, part, n, e);
  if (!steps.length) return null;
  const undo = snapshot({ stash: [item.id] }), of = ofEntry(item), look = { brand: e.brand, ...(e.pack !== undefined ? { pack: e.pack } : {}) };
  return (await stashStore.applyMany(steps.map(([s, by]) => ({ id: item.id, change: "stash.step", args: [of, s, by, look] })))) ? undo : null;
}

// ——— the shopping list by hand (BACKLOG B61) ———

/** A colour put on the list (or its amount changed). */
export async function wantColour(ref: string, kind: "thread" | "bead", unit: WantUnit, n: number): Promise<Undo | null> {
  const id = wantId(ref), was = wantsStore.get().items?.get(id);
  const undo = snapshot({ wants: [id] });
  const w: Want = { id, what: kind, ref, unit, n, at: was?.at ?? Date.now() };
  return (await wantsStore.change([w], [])) ? undo : null;
}

/** A piece of fabric put on the list. */
export async function wantFabric(ref: string, w: number, h: number): Promise<Undo | null> {
  const id = newFabricWantId(ref);
  const undo = snapshot({ wants: [id] });
  return (await wantsStore.change([{ id, what: "fabric", ref, w, h, at: Date.now() }], [])) ? undo : null;
}

/** Off the list (one entry, or a fabric's several). */
export async function unwant(id: string | readonly string[]): Promise<Undo | null> {
  const ids = [id].flat().filter((x) => wantsStore.get().items?.has(x));
  if (!ids.length) return null;
  const undo = snapshot({ wants: ids });
  return (await wantsStore.change([], ids)) ? undo : null;
}

/** A colour's or a fabric's entries out of the stash. What's on its way stays on its way. */
export async function takeOut(ref: string): Promise<Undo | null> {
  const mine = [...(stashStore.get().items?.values() ?? [])].filter((i) => i.ref === ref);
  const put: StashItem[] = [], gone: string[] = [];
  for (const i of mine) {
    if (i.what === "fabric") { if (!i.ordered) gone.push(i.id); }
    else if (!i.ordered) gone.push(i.id);
    else put.push(i.what === "thread" ? { ...i, skeins: 0, metres: 0 } : { ...i, packs: 0, loose: 0, scraps: 0, ...(i.grams !== undefined ? { grams: 0 } : {}) });
  }
  if (!put.length && !gone.length) return null;
  const undo = snapshot({ stash: [...gone, ...put.map((i) => i.id)] });
  return (await stashStore.change(put, gone)) ? undo : null;
}

/**
 * The amount on its way set to `n` of one unit (the others kept), in the row (SPEC §15.77); 0 takes that unit off.
 * `forProject`: changed from that project's list — its pin follows the change, up to what it wants (`want`).
 */
export async function changeOrder(ref: string, kind: "thread" | "bead", unit: string, n: number, forProject?: { id: string; want: number }): Promise<Undo | null> {
  const entry = entryOf(ref, kind);
  const was = (entry.ordered as Record<string, number> | undefined)?.[unit] ?? 0;
  if (n === was) return null;
  const undo = snapshot({ stash: [entry.id], ...(forProject ? { projects: [forProject.id] } : {}) });
  const by = amountOf(entry, { [unit]: n - was } as OrderAmount);
  return both(stashStore.applyMany([{ id: entry.id, change: "stash.order", args: [ofEntry(entry), { [unit]: n - was }] }]), forProject?.id ?? null, (q) => {
    const pin = Math.round(Math.min(forProject!.want, Math.max(0, (q.pins?.[ref] ?? 0) + by)) * 10) / 10, pins = { ...(q.pins ?? {}) };
    if (pin > 0) pins[ref] = pin;
    else delete pins[ref];
    return { ...q, pins };
  }, undo);
}

const arrived = (p: FabricStash): FabricStash => {
  const here = { ...p };
  delete here.ordered;
  return here;
};

/** These came: each one's order goes into the stash, all in one save. */
export async function receiveOrders(ids: string[]): Promise<Undo | null> {
  const items = stashStore.get().items;
  const entries = ids.map((id) => items?.get(id)).filter((i): i is StashItem => !!i?.ordered);
  if (!entries.length) return null;
  const undo = snapshot({ stash: entries.map((i) => i.id) });
  const came = entries.map((i) => (i.what === "fabric" ? { id: i.id, change: "stash.put", args: [arrived(i)] } : { id: i.id, change: "stash.receive", args: [] }));
  return (await stashStore.applyMany(came)) ? undo : null;
}

/** The order is off: nothing on its way any more (pins stay — the project still wants the colour). */
export async function cancelOrderOf(id: string): Promise<Undo | null> {
  const i = stashStore.get().items?.get(id);
  if (!i?.ordered) return null;
  if (i.what === "fabric") {
    // the piece goes, and the project it was for lacks one again
    const p = [...(projectsStore.get().items?.values() ?? [])].find((x) => x.fabric.piece === id);
    const undo = snapshot({ stash: [id], ...(p ? { projects: [p.id] } : {}) });
    return both(stashStore.change([], [id]), p?.id ?? null, (q) => withFabric(q, { ...q.fabric, piece: undefined }), undo);
  }
  const undo = snapshot({ stash: [id] });
  return (await stashStore.applyMany([{ id: i.id, change: "stash.cancelOrder", args: [] }])) ? undo : null;
}

/** Several orders off at once (a colour's sizes, a fabric's pieces), one Undo for all. */
export async function cancelOrders(ids: readonly string[]): Promise<Undo | null> {
  const undos = (await Promise.all(ids.map(cancelOrderOf))).filter((u): u is Undo => !!u);
  return undos.length ? async () => (await Promise.all(undos.map((u) => u()))).every(Boolean) : null;
}

/** A project's pin on a colour is taken off: the queue decides again. */
export async function unpin(projectId: string, ref: string): Promise<Undo | null> {
  const undo = snapshot({ projects: [projectId] });
  const ok = await projectsStore.update(projectId, (q) => {
    const pins = { ...(q.pins ?? {}) };
    delete pins[ref];
    return { ...q, pins };
  });
  return ok ? undo : null;
}

/** Entries with something on its way. */
export const onItsWay = (items: ReadonlyMap<string, StashItem> | null): (ThreadStash | BeadStash)[] =>
  items ? ([...items.values()].filter((i) => i.what !== "fabric" && !!i.ordered) as (ThreadStash | BeadStash)[]) : [];
