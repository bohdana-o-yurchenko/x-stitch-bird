"use client";

import { KeyColourPickerView } from "./KeyColourPickerView";
import { useKeyColourPicker, type KeyColourPick } from "./useKeyColourPicker";

/**
 * Searchable list of threads or beads, with your own colours (SPEC §8.1, §15.28). Threads come in one tab per brand of
 * the pattern — a brand can be added here, and removed while no entry uses it. Enter in the search picks the top match.
 */
export function ColourPicker({ height = 240, autoFocus, ...pick }: KeyColourPick & { height?: number; autoFocus?: boolean }) {
  const vm = useKeyColourPicker(pick);
  return <KeyColourPickerView {...vm} height={height} autoFocus={autoFocus} />;
}
