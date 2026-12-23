"use client";

import { useCommand, useEditorState } from "../hooks/editor";

/** What can be done with the selection, or with the piece being placed. */
export function useSelectionActions() {
  const run = useCommand();
  const floating = useEditorState((st) => !!st.floating);
  return {
    floating,
    flipH: () => run("selection.flipH"),
    flipV: () => run("selection.flipV"),
    rotate: () => run("selection.rotate"),
    commit: () => run("floating.commit"),
    cancel: () => run("floating.cancel"),
    clear: () => run("selection.clear"),
    replaceKey: () => run("selection.requestReplaceKey"),
    crop: () => run("selection.crop"),
    deselect: () => run("selection.none"),
  };
}

export type SelectionActionsVM = ReturnType<typeof useSelectionActions>;
