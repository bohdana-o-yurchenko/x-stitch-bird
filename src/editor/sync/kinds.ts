import type { ItemKindId } from "@/core/items/items";
import type { CustomColor } from "@/core/pattern/types";
import type { Item } from "@/core/sync/rebase";
import { accountSync } from "./account";

/*
 * Reading kinds from the records engine for code that asks once (a page's own colours, its fabrics): the items as
 * soon as this device has them all — at once on a warm open (B68 W1) — null when there's no account open or its first
 * read failed (the page's Try again), undefined from `peekKinds` when they aren't here yet.
 */

export function peekKinds<T>(kinds: readonly ItemKindId[]): T[] | undefined {
  const e = accountSync.get().engine;
  if (!e || !kinds.every((k) => e.hasKind(k))) return undefined;
  return kinds.flatMap((k) => [...e.items(k).values()]) as unknown as T[];
}

export function readKinds<T>(kinds: readonly ItemKindId[]): Promise<T[] | null> {
  return new Promise((resolve) => {
    const offs: (() => void)[] = [];
    const done = (v: T[] | null) => {
      offs.forEach((o) => o());
      resolve(v);
    };
    const check = () => {
      const { engine: e, user } = accountSync.get();
      // an account opening: its engine comes in a moment
      if (!e) return user ? undefined : done(null);
      const got = peekKinds<T>(kinds);
      if (got) return done(got);
      if (e.status().firstPullFailed) return done(null);
    };
    let hooked: unknown = null;
    const hook = () => {
      const e = accountSync.get().engine;
      if (e && e !== hooked) {
        hooked = e;
        offs.push(e.subscribe(check), e.onStatus(check));
      }
      check();
    };
    if (!accountSync.get().user && !accountSync.get().engine) return resolve(null);
    offs.push(accountSync.subscribe(hook));
    hook();
  });
}

/** A whole item put into its kind (and taken out of another it moved from — a floss that became a bead). */
export async function putItem(kind: ItemKindId, item: Item, from?: ItemKindId): Promise<boolean> {
  const e = accountSync.get().engine;
  if (!e) return false;
  try {
    await e.applyMany([...(from && from !== kind ? [{ kind: from, id: item.id, change: `${from}.remove`, args: [] as unknown[] }] : []), { kind, id: item.id, change: `${kind}.put`, args: [item] }]);
    return true;
  } catch {
    return false;
  }
}

export async function removeItem(kinds: readonly ItemKindId[], id: string): Promise<boolean> {
  const e = accountSync.get().engine;
  if (!e) return false;
  try {
    await e.applyMany(kinds.map((kind) => ({ kind, id, change: `${kind}.remove`, args: [] })));
    return true;
  } catch {
    return false;
  }
}

/** One's own floss and beads (SPEC §15.28): two kinds, read together. */
export const OWN_COLOURS = ["floss", "bead"] as const;

/** One of them kept — the pages' and the editor's one way in; false only when this device couldn't keep it. */
export const saveOwnColour = (c: CustomColor): Promise<boolean> =>
  putItem(c.kind === "thread" ? "floss" : "bead", c as unknown as Item, c.kind === "thread" ? "bead" : "floss");
