"use client";

import { useEditorState } from "../hooks/editor";

/** Whether the selection's buttons are shown: there's something selected, and Autofill isn't on. */
export function useStage() {
  const hasSelection = useEditorState((st) => !!st.selection || !!st.floating);
  const matching = useEditorState((st) => !!st.match);
  return { selectionActions: hasSelection && !matching };
}
