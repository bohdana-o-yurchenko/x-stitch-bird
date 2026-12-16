import type { BeadStash, StashItem, ThreadStash } from "@/core/stash/stash";
import { MAX_CHANGES } from "@/core/items/items";
import type { ReadStash, StashKind } from "@/core/stash/transfer";
import { noteFor, type ItemNote } from "@/core/notes/notes";
import { notesStore } from "./notes";
import type { Undo } from "./orders";
import { stashStore } from "./stash";

/*
 * A stash file read in (BACKLOG): added to what's there, or in place of it — for the kinds the file has. What's on its
 * way stays; a piece set aside for a project stays. Saved in parts (the account takes so many changes at once), with
 * one Undo for the lot.
 */

/** Many changes, in parts the account takes; false: a part wasn't saved (the parts before it were). */
async function changeMany(put: StashItem[], remove: string[]): Promise<boolean> {
  const n = MAX_CHANGES / 2;
  for (let i = 0; i < Math.max(put.length, remove.length); i += n)
    if (!(await stashStore.change(put.slice(i, i + n), remove.slice(i, i + n)))) return false;
  return true;
}

/** What one has of a colour, both added up (what's on its way: the one there's kept). */
function added(a: ThreadStash | BeadStash, b: ThreadStash | BeadStash): StashItem {
  if (a.what === "thread" && b.what === "thread") return { ...a, skeins: a.skeins + b.skeins, metres: Math.round((a.metres + b.metres) * 100) / 100 };
  const x = a as BeadStash, y = b as BeadStash;
  return { ...x, packs: x.packs + y.packs, loose: x.loose + y.loose, scraps: x.scraps + y.scraps, ...(x.grams !== undefined || y.grams !== undefined ? { grams: Math.round(((x.grams ?? 0) + (y.grams ?? 0)) * 100) / 100 } : {}) };
}

/** The amounts of `b` in `a` (its order kept). */
function replaced(a: ThreadStash | BeadStash, b: ThreadStash | BeadStash): StashItem {
  return { ...b, ...(a.ordered ? { ordered: a.ordered } : {}) } as StashItem;
}

const nothing = (i: ThreadStash | BeadStash): StashItem => (i.what === "thread" ? { ...i, skeins: 0, metres: 0 } : { ...i, packs: 0, loose: 0, scraps: 0, ...(i.grams !== undefined ? { grams: 0 } : {}) });

/**
 * Puts a file's entries into the stash: `add` — to what's there; `replace` — what's there of `kinds` is the file's
 * (colours not in it: none left, unless on their way; free pieces go, pieces `booked` for projects stay).
 */
export async function importStash(read: readonly StashItem[], mode: "add" | "replace", kinds: readonly StashKind[], booked: ReadonlySet<string>, notes: ReadStash["notes"] = []): Promise<{ ok: boolean; undo: Undo | null }> {
  const now = stashStore.get().items;
  if (!now) return { ok: false, undo: null };
  const put: StashItem[] = [], remove: string[] = [];
  const inFile = new Set(read.map((i) => i.id));
  for (const i of read) {
    const was = now.get(i.id);
    if (i.what === "fabric" || !was || was.what === "fabric") put.push(i);
    else put.push(mode === "add" ? added(was, i as ThreadStash | BeadStash) : replaced(was, i as ThreadStash | BeadStash));
  }
  if (mode === "replace")
    for (const i of now.values()) {
      if (!kinds.includes(i.what) || inFile.has(i.id)) continue;
      if (i.what === "fabric") {
        if (!i.ordered && !booked.has(i.id)) remove.push(i.id);
      } else if (i.ordered) put.push(nothing(i));
      else remove.push(i.id);
    }
  const before = new Map([...put.map((i) => i.id), ...remove].map((id) => [id, now.get(id)]));
  // the file's notes: in place of the ones there (a colour's or fabric's — not the stash's)
  const noted = notes.flatMap((n) => noteFor(n.what, n.ref, n.text) ?? []);
  const notesBefore = new Map(noted.map((n) => [n.id, notesStore.get().items?.get(n.id)]));
  const undo: Undo = async () => {
    const ok = await changeMany([...before.values()].filter((x): x is StashItem => !!x), [...before].filter(([, was]) => !was).map(([id]) => id));
    return (!noted.length || await notesStore.change([...notesBefore.values()].filter((x): x is ItemNote => !!x), [...notesBefore].filter(([, was]) => !was).map(([id]) => id))) && ok;
  };
  const ok = (await changeMany(put, remove)) && (!noted.length || await notesStore.change(noted, []));
  return { ok, undo };
}
