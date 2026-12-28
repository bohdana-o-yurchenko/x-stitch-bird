"use client";

import { useCommand, useEditorState } from "../hooks/editor";
import { useByBlock } from "./useByBlock";

/** What can be done with the selection, or with the piece being placed. */
export function useSelectionActions() {
  const run = useCommand();
  const floating = useEditorState((st) => !!st.floating);
  // what the buttons are about: the piece being placed, or the selection
  const piece = useEditorState((st) => st.floating);
  const selected = useEditorState((st) => st.selection?.bounds ?? null);
  const place = useByBlock(piece ? { x: piece.at.x, y: piece.at.y, w: piece.preview.pattern.w, h: piece.preview.pattern.h } : selected);
  return {
    floating, ...place,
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
