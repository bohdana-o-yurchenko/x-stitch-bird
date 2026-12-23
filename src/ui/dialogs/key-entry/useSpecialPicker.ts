"use client";

import { useState } from "react";
import { saveOwnSpecial, specialChoices, type SpecialDraft } from "@/editor/actions/specials";
import { useSpecialName } from "../../common/specialName";
import { useEditor, useEditorState } from "../../hooks/editor";

export interface SpecialPickerProps {
  value: string;
  hex: string;
  /** Why the entry can't become this one, or null. */
  refusal: (id: string) => string | null;
  onPick: (id: string) => void;
  onBack: () => void;
}

/** Your own special stitches (the pattern's and the library's), and the drawing of a new one. */
export function useSpecialPicker(props: SpecialPickerProps) {
  const ed = useEditor();
  useEditorState((st) => st.keyRevision);
  const name = useSpecialName();
  const [drawing, setDrawing] = useState(false);
  const { own } = specialChoices(ed.doc);
  const save = (d: SpecialDraft) => {
    const id = saveOwnSpecial(ed, d);
    if (!id) return false;
    // drawn from here: it's the one to use
    props.onPick(id);
    return true;
  };
  return { ...props, name, own, drawing, setDrawing, save };
}

export type SpecialPickerVM = ReturnType<typeof useSpecialPicker>;
