/**
 * Whether this browser was signed in last time — a guess for the moments before the session is known, so the bars
 * can hold the right room (the avatar and the tabs, or Sign in) from the first paint and nothing moves once it is.
 */
const KEY = "stitchwork.signedIn";

/** Runs before the first paint (inlined in the page head): `<html data-account="in">` when signed in last time. */
export const ACCOUNT_BOOT_SCRIPT = `try{if(localStorage.getItem("${KEY}")==="1")document.documentElement.dataset.account="in"}catch(e){}`;

/** Sets the mark from what's remembered (MarksSync). */
export function restoreAccountMark() {
  try {
    if (localStorage.getItem(KEY) === "1") document.documentElement.dataset.account = "in";
  } catch {}
}

/** The session is known: remembered for next time. */
export function rememberSignedIn(on: boolean) {
  try {
    if (on) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {}
  if (on) document.documentElement.dataset.account = "in";
  else delete document.documentElement.dataset.account;
}
