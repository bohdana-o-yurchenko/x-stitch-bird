import { libraryColor } from "@/core/catalog/catalog";
import { skeinMetres } from "@/core/calculator/skeins";
import { addOrdered, beadUnit, cancelOrder, DEFAULT_PRECIOSA_SIZE, emptyBead, emptyThread, PRECIOSA_SIZES, receive, type BeadStash, type StashItem, type ThreadStash } from "@/core/stash/stash";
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
  if (!(await stashStore.change([addOrdered(entry, amount as never)], []))) return null;
  if (forProject) {
    const pin = Math.min(forProject.short, amountOf(entry, amount));
    if (pin > 0) await projectsStore.update(forProject.id, (q) => ({ ...q, pins: { ...(q.pins ?? {}), [ref]: Math.round(((q.pins?.[ref] ?? 0) + pin) * 10) / 10 } }));
  }
  return undo;
}

/** These came: each one's order goes into the stash, all in one save. */
export async function receiveOrders(ids: string[]): Promise<Undo | null> {
  const items = stashStore.get().items;
  const entries = ids.map((id) => items?.get(id)).filter((i): i is ThreadStash | BeadStash => !!i && i.what !== "fabric" && !!i.ordered);
  if (!entries.length) return null;
  const undo = snapshot({ stash: entries.map((i) => i.id) });
  return (await stashStore.change(entries.map((i) => receive(i)), [])) ? undo : null;
}

/** The order is off: nothing on its way any more (pins stay — the project still wants the colour). */
export async function cancelOrderOf(id: string): Promise<Undo | null> {
  const i = stashStore.get().items?.get(id);
  if (!i || i.what === "fabric" || !i.ordered) return null;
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
