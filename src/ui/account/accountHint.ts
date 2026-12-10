import { local, storageKey } from "@/core/storageKey";
/**
 * Whether this browser was signed in last time — a guess for the moments before the session is known, so the bars
 * can hold the right room (the avatar and the tabs, or Sign in) from the first paint and nothing moves once it is.
 */
const KEY = "signedIn";

/** Runs before the first paint (inlined in the page head): `<html data-account="in">` when signed in last time. */
export const ACCOUNT_BOOT_SCRIPT = `try{if(localStorage.getItem("${storageKey(KEY)}")==="1")document.documentElement.dataset.account="in"}catch(e){}`;

/** Sets the mark from what's remembered (MarksSync). */
export function restoreAccountMark() {
  try {
    if (local.get(KEY) === "1") document.documentElement.dataset.account = "in";
  } catch {}
}

/** What's kept of the person signed in here last: enough to show their account while the session can't be reached. */
export interface LastAccount {
  id: string;
  email: string;
  name?: string;
  role?: string;
}

/** The session is known: remembered for next time. */
export function rememberSignedIn(on: boolean, userId?: string, account?: LastAccount) {
  const was = lastUser();
  rememberAccount(on ? account : undefined);
  try {
    // written only when it changes: every part of a page that asks the session lands here
    if (on && local.get(KEY) !== "1") local.set(KEY, "1");
    else if (!on && local.get(KEY) !== null) local.remove(KEY);
    // whose local database to open at once next time, before the session is known (B68 §19 W1)
    if (on && userId && local.get("lastUser") !== userId) local.set("lastUser", userId);
    else if (!on && local.get("lastUser") !== null) local.remove("lastUser");
  } catch {}
  if (on) document.documentElement.dataset.account = "in";
  else delete document.documentElement.dataset.account;
  // the patterns' stores follow who uses this browser (B68 step D)
  if (!on || userId) void import("@/editor/sync/patternOwner").then((m) => m.setPatternOwner(on ? userId! : null, was));
}

let lastAccountRead: { raw: string | null; account: LastAccount | null } | null = null;
function rememberAccount(a: LastAccount | undefined) {
  try {
    const raw = a ? JSON.stringify({ id: a.id, email: a.email, ...(a.name ? { name: a.name } : {}), ...(a.role ? { role: a.role } : {}) }) : null;
    // written only when it changes (every part of a page that asks the session lands here)
    if (raw === local.get("lastAccount")) return;
    if (raw) local.set("lastAccount", raw);
    else local.remove("lastAccount");
  } catch {}
}

/** The person signed in here last (the same object while unchanged); null when none, or it's not the last user. */
export function lastAccount(): LastAccount | null {
  try {
    const raw = local.get("lastAccount");
    if (lastAccountRead?.raw !== raw) {
      const a = raw ? (JSON.parse(raw) as LastAccount) : null;
      lastAccountRead = { raw, account: a && typeof a.id === "string" && typeof a.email === "string" && a.id === lastUser() ? a : null };
    }
    return lastAccountRead.account;
  } catch {
    return null;
  }
}

/** Who was signed in on this browser last time (B68 §19 W1): their records are shown before the session is known. */
export function lastUser(): string | null {
  try {
    return local.get("lastUser");
  } catch {
    return null;
  }
}
