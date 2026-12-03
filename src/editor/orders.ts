import { libraryColor } from "@/core/catalog/catalog";
import { skeinMetres } from "@/core/calculator/skeins";
import { addOrdered, beadUnit, cancelOrder, DEFAULT_PRECIOSA_SIZE, emptyBead, emptyThread, newPieceId, PRECIOSA_SIZES, receive, type BeadStash, type FabricStash, type StashItem, type ThreadStash } from "@/core/stash/stash";
import type { Project } from "@/core/projects/projects";
import { projectsStore, snapshot } from "./projects";
import { stashStore } from "./stash";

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
async function both(stash: Promise<boolean>, projectId: string | null, change: (q: Project) => Project, undo: Undo): Promise<Undo | null> {
  const was = projectId ? projectsStore.get().items?.get(projectId) : undefined;
  const project = projectId ? projectsStore.update(projectId, change) : Promise.resolve(true);
  const ok = await stash;
  await project;
  if (ok) return undo;
  if (was) await projectsStore.update(projectId!, () => was);
  return null;
}

/** A piece of fabric ordered for a project: on its way in the stash, and the project's. */
export async function orderFabric(projectId: string, ref: string, w: number, h: number): Promise<Undo | null> {
  const piece: FabricStash = { id: newPieceId(ref), what: "fabric", ref, w, h, ordered: true };
  const undo = snapshot({ stash: [piece.id], projects: [projectId] });
  return both(stashStore.change([piece], []), projectId, (q) => ({ ...q, piece: piece.id }), undo);
}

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
export async function orderColour(ref: string, kind: "thread" | "bead", amount: OrderAmount, forProject?: { id: string; short: number }): Promise<Undo | null> {
  const entry = entryOf(ref, kind);
  const undo = snapshot({ stash: [entry.id], ...(forProject ? { projects: [forProject.id] } : {}) });
  const pin = forProject ? Math.min(forProject.short, amountOf(entry, amount)) : 0;
  return both(
    stashStore.change([addOrdered(entry, amount as never)], []),
    forProject && pin > 0 ? forProject.id : null,
    (q) => ({ ...q, pins: { ...(q.pins ?? {}), [ref]: Math.round(((q.pins?.[ref] ?? 0) + pin) * 10) / 10 } }),
    undo,
  );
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
  return both(stashStore.change([addOrdered(entry, { [unit]: n - was } as never)], []), forProject?.id ?? null, (q) => {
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
  return (await stashStore.change(entries.map((i) => (i.what === "fabric" ? arrived(i) : receive(i))), [])) ? undo : null;
}

/** The order is off: nothing on its way any more (pins stay — the project still wants the colour). */
export async function cancelOrderOf(id: string): Promise<Undo | null> {
  const i = stashStore.get().items?.get(id);
  if (!i?.ordered) return null;
  if (i.what === "fabric") {
    // the piece goes, and the project it was for lacks one again
    const p = [...(projectsStore.get().items?.values() ?? [])].find((x) => x.piece === id);
    const undo = snapshot({ stash: [id], ...(p ? { projects: [p.id] } : {}) });
    return both(stashStore.change([], [id]), p?.id ?? null, (q) => ({ ...q, piece: undefined }), undo);
  }
  const undo = snapshot({ stash: [id] });
  return (await stashStore.change([cancelOrder(i)], [])) ? undo : null;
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
