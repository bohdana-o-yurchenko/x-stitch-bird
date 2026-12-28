"use client";

import { SpecialPickerView } from "./SpecialPickerView";
import { useSpecialPicker, type SpecialPickerProps } from "./useSpecialPicker";

/**
 * Which special stitch (SPEC §15.58, §15.65): in place of the key form, under "‹ Other kinds" — every one there is,
 * built in, then yours (the pattern's and your library's), each a tile with its drawing in the chosen colour and its
 * size, and **＋ Draw your own**. A tile the entry can't become (a placed stitch keeps its size) is greyed, its hint
 * saying why.
 */
export function SpecialPicker({ sizeFixed, ...props }: SpecialPickerProps & { sizeFixed: { w: number; h: number } | null }) {
  return <SpecialPickerView {...useSpecialPicker(props)} sizeFixed={sizeFixed} />;
}
