"use client";

import { useCommand, useEditor, useEditorState } from "../hooks/editor";

/** The photos in floating windows: shown or hidden, removed, one more added. */
export function useReferencesPanel() {
  const run = useCommand();
  const ed = useEditor();
  const windows = useEditorState((st) => st.references);
  return {
    windows,
    toggle: (w: (typeof windows)[number]) => ed.references.update(w.id, { min: !w.min }),
    remove: (id: (typeof windows)[number]["id"]) => ed.references.remove(id),
    add: () => run("reference.pick"),
  };
}

export type ReferencesPanelVM = ReturnType<typeof useReferencesPanel>;
