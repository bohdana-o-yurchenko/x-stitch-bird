"use client";

import { saveOwnSpecial, type SpecialDraft } from "@/editor/actions/specials";
import { useSpecialName } from "../common/specialName";
import { useEditor } from "../hooks/editor";

export interface SpecialDrawDialogProps {
  onClose: () => void;
}

export function useSpecialDrawDialog({ onClose }: SpecialDrawDialogProps) {
  const ed = useEditor();
  const name = useSpecialName();
  return { name, save: (d: SpecialDraft) => !!saveOwnSpecial(ed, d), onClose };
}

export type SpecialDrawDialogVM = ReturnType<typeof useSpecialDrawDialog>;
