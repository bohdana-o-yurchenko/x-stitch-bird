import { NOBODY, roleLevel, type Level, type RoleId } from "@/core/access/access";
import { accessApi, type MyAccess } from "@/persistence";

/*
 * The signed-in user's roles (SPEC §15.68, §15.79), asked once per account and kept for the page's life. Only what to show
 * depends on it — the server checks every request itself.
 */

type Listener = () => void;

const KEY = "stitchwork.access";
let kept: { user: string; access: MyAccess } | null | undefined;
/** The last answer this browser had for `user` (read once; the same object each time, as the store must give). */
function keptFor(user: string): MyAccess | null {
  if (kept === undefined) {
    try {
      kept = JSON.parse(localStorage.getItem(KEY) ?? "null") as typeof kept;
    } catch {
      kept = null;
    }
  }
  // an answer from before roles (its features) isn't one
  return kept?.user === user && kept.access?.roles ? kept.access : null;
}
function keep(user: string, access: MyAccess) {
  kept = { user, access };
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {}
}
let current: { user: string; access: MyAccess | null } | null = null;
let asking: string | null = null;
const listeners = new Set<Listener>();
const notify = () => listeners.forEach((l) => l());

export const accessStore = {
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  /**
   * The levels of `user`'s account (null signed out, or not known yet): the answer of this page, else the one this
   * browser kept from last time — so what the account may use is drawn from the first frame, then checked.
   */
  get: (user: string | null): MyAccess | null => (!user ? null : current?.user === user ? current.access : keptFor(user)),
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
      // not answered (offline): what this browser knew from last time stays
      current = { user, access: access ?? keptFor(user) };
      if (access) keep(user, access);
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

/** What this browser knew last time, of whoever was signed in then (opening the app, before the session is known). */
export function lastKnownAccess(): MyAccess | null {
  try {
    const last = JSON.parse(localStorage.getItem(KEY) ?? "null") as typeof kept;
    return last?.access?.roles ? last.access : null;
  } catch {
    return null;
  }
}

/** A role's level from what's known: signed out or not known yet, the rules for nobody. */
export const levelOf = (access: MyAccess | null, r: RoleId): Level => access?.roles?.[r] ?? roleLevel(r, NOBODY);

/** The admin page's calls (SPEC §15.68): accounts by email, and setting one's plan and roles. */
export const adminAccess = { list: accessApi.list, set: accessApi.set };
