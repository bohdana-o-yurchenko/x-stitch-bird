"use client";

import { SpecialEditor } from "./key-entry/SpecialEditor";
import type { SpecialDrawDialogVM } from "./useSpecialDrawDialog";

export function SpecialDrawDialogView({ name, save, onClose }: SpecialDrawDialogVM) {
  return <SpecialEditor builtInName={name} onSave={save} onClose={onClose} />;
}
