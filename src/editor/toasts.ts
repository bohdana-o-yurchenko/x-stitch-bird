/** How long a message that went well stays, ms (the pages' own: ui/kit Toast). */
export const TOAST_MS = 6000;

/** What the person asked for didn't happen: these messages are red and stay until they are closed. */
export const FAILED_TOASTS: ReadonlySet<string> = new Set([
  "badFile", "badImage", "badPdf", "newerFile", "openFailed", "ownNotSaved", "patternLimit", "patternTooBig", "pdfFailed", "photosFull", "pictureFormat", "refsTooBig", "saveFailed", "tooLarge",
].map((k) => `toasts.${k}`));
