import { create } from "zustand";

/**
 * What the main pages show by themselves, one after another: What's new, then a guide. `news`: not known yet ("wait"), open
 * (the version it goes on from), or out of the way ("done"). `guide`: the projects' guide is on.
 */
export const usePageMoments = create<{ news: "wait" | "done" | { since: string | null }; guide: boolean }>()(() => ({ news: "wait", guide: false }));

const free = () => !document.querySelector("[role=dialog]");

/** Runs `then` once no dialog is open. Returns how to stop waiting. */
export function whenFree(then: () => void): () => void {
  if (free()) {
    then();
    return () => {};
  }
  const timer = setInterval(() => {
    if (!free()) return;
    clearInterval(timer);
    then();
  }, 400);
  return () => clearInterval(timer);
}
