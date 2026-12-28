import { useSyncExternalStore } from "react";

const WIDE = "(min-width: 1240px)";

/** Room for a panel as a column of its own beside the list (else it lies over the list; on touch it's a sheet): Floss, Beads, Stitches. */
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
