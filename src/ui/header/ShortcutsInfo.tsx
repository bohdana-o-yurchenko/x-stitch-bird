"use client";

import { ShortcutsInfoView } from "./ShortcutsInfoView";
import { useShortcutsInfo } from "./useShortcutsInfo";

/** ⌨ in the header, left of ☰: every keyboard shortcut in a panel under it; closes on Esc, a click outside or ⌨ again. */
export function ShortcutsPanel() {
  const vm = useShortcutsInfo();
  return <ShortcutsInfoView {...vm} />;
}
