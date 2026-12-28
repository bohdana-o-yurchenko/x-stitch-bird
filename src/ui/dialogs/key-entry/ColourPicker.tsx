"use client";

import { KeyColourPickerView } from "./KeyColourPickerView";
import { useKeyColourPicker, type KeyColourPick } from "./useKeyColourPicker";

/**
 * Searchable list of threads or beads, with your own colours (SPEC §8.1, §15.28). The pattern's brands are chosen
 * beside the search — a brand can be added there, and removed while no entry uses it. Enter in the search picks the
 * top match.
 */
export function ColourPicker({ autoFocus, ...pick }: KeyColourPick & { autoFocus?: boolean }) {
  const vm = useKeyColourPicker(pick);
  return <KeyColourPickerView {...vm} autoFocus={autoFocus} />;
}
