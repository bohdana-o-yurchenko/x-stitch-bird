import { storageKey } from "@/core/storageKey";
/** Where the mode is kept in this browser (SPEC §15.79), and whether the account has both roles (the switch). */
export const MODE_KEY = "mode";
export const MODES_KEY = "modes";

/**
 * Runs before the first paint (inlined in the page head): `<html data-mode="stitch">` and `data-modes="both"`, so the
 * bar shows its tabs and its switch as they'll be.
 */
export const MODE_BOOT_SCRIPT = `try{var d=document.documentElement;if(localStorage.getItem("${storageKey(MODE_KEY)}")==="stitch")d.dataset.mode="stitch";if(localStorage.getItem("${storageKey(MODES_KEY)}")==="both")d.dataset.modes="both"}catch(e){}`;
