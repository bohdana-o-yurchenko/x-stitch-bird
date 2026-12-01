import { featureLevel, NOBODY, type FeatureId, type Level } from "@/core/access/access";
import { accessApi, type MyAccess } from "@/persistence";

/*
 * The signed-in user's levels (SPEC §15.68), asked once per account and kept for the page's life. Only what to show
 * depends on it — the server checks every request itself.
 */

type Listener = () => void;
let current: { user: string; access: MyAccess | null } | null = null;
let asking: string | null = null;
const listeners = new Set<Listener>();
const notify = () => listeners.forEach((l) => l());

export const accessStore = {
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  /** The levels of `user`'s account (null signed out, or not known yet). */
  get: (user: string | null): MyAccess | null => (user && current?.user === user ? current.access : null),
  /** Asks the server once for this account; signed out (null), forgets. */
  load(user: string | null): void {
    if (!user) {
      if (current) {
        current = null;
        notify();
      }
      return;
    }
    if (current?.user === user || asking === user) return;
    asking = user;
    void accessApi.mine().then((access) => {
      if (asking !== user) return;
      asking = null;
      current = { user, access };
      notify();
    });
  },
  /** Asks again (after an admin changed someone's access — perhaps their own). */
  reload(user: string | null): void {
    current = null;
    asking = null;
    this.load(user);
  },
};

/** A feature's level from what's known: signed out or not known yet, the rules for nobody. */
export const levelOf = (access: MyAccess | null, f: FeatureId): Level => access?.features[f] ?? featureLevel(f, NOBODY);

/** The admin page's calls (SPEC §15.68): accounts by email, and setting one's plan and grants. */
export const adminAccess = { list: accessApi.list, set: accessApi.set };
