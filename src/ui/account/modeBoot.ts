/** Where the mode is kept in this browser (SPEC §15.79). */
export const MODE_KEY = "stitchwork.mode";

/** Runs before the first paint (inlined in the page head): `<html data-mode="stitch">`, so the bar shows its tabs. */
export const MODE_BOOT_SCRIPT = `try{if(localStorage.getItem("${MODE_KEY}")==="stitch")document.documentElement.dataset.mode="stitch"}catch(e){}`;
