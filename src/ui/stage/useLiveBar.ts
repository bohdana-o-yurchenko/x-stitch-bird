"use client";

import { useEditor, useEditorState } from "../hooks/editor";

/** Who edits the open pattern, when it isn't this window, and taking it over. */
export function useLiveBar() {
  const ed = useEditor();
  const role = useEditorState((st) => st.live.role);
  const nudge = useEditorState((st) => st.live.nudge ?? 0);
  return {
    shown: role === "following" || role === "takingOver",
    taking: role === "takingOver",
    nudge,
    takeOver: () => void ed.live.takeOver(),
  };
}

export type LiveBarVM = ReturnType<typeof useLiveBar>;
