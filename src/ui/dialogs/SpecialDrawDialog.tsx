"use client";

import { SpecialDrawDialogView } from "./SpecialDrawDialogView";
import { useSpecialDrawDialog, type SpecialDrawDialogProps } from "./useSpecialDrawDialog";

/** Draw a special stitch of one's own (`specials.open`): kept in the pattern and in your library (SPEC §15.58). */
export function SpecialDrawDialog(props: SpecialDrawDialogProps) {
  return <SpecialDrawDialogView {...useSpecialDrawDialog(props)} />;
}
