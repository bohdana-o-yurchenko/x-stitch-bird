import { useSyncExternalStore } from "react";

const WIDE = "(min-width: 1100px)";

/** Room for a panel as a column of its own beside the list (else it's a sheet from the bottom): Floss, Beads, Stitches. */
export function useWide(): boolean {
  return useSyncExternalStore(
    (changed) => {
      const q = window.matchMedia(WIDE);
      q.addEventListener("change", changed);
      return () => q.removeEventListener("change", changed);
    },
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
}
