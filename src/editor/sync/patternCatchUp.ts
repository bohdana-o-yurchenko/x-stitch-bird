import { account, createPersistence, patternsReady, patternsWaiting, type PatternRepository } from "@/persistence";

/*
 * The designs changed (or deleted) here that the account hasn't had go up (docs/refactor-audit.md C1): after every
 * finished sync cycle, whichever page is open, and as the editor starts. One run at a time in this tab.
 */

let own: PatternRepository | null = null;
let running: Promise<void> | null = null;
/** Asked while a run was under way: once more after it. */
let again: { editor?: PatternRepository } | null = null;

const offline = () => typeof navigator !== "undefined" && navigator.onLine === false;

async function once(editor?: PatternRepository) {
  if (!account.signedIn || offline()) return;
  await patternsReady();
  if (!editor && !patternsWaiting()) return;
  const patterns = editor ?? (own ??= createPersistence().patterns);
  // what couldn't go now stays marked, and is tried again after the next cycle
  await patterns.catchUp?.().catch(() => {});
}

/**
 * `editor`: the editor starting, with its library — the whole catch-up runs even when no design waits, for what isn't
 * counted: photo windows not sent yet, and copies from before revisions.
 */
export function sendWaitingPatterns(editor?: PatternRepository): Promise<void> {
  if (running) {
    again = { editor: editor ?? again?.editor };
    return running;
  }
  running = (async () => {
    await once(editor);
    while (again) {
      const next = again;
      again = null;
      await once(next.editor);
    }
  })().finally(() => (running = null));
  return running;
}
