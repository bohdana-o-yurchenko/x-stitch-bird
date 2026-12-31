"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { RefWindowData } from "@/editor/types";
import { showToast } from "../common/PageToast";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";
import type { MenuItem } from "../kit";

type Renaming = { id: string; name: string };

/** The photos in floating windows: shown or hidden, renamed, deleted with Undo, one more added. */
export function useReferencesPanel() {
  const t = useTranslations("references");
  const run = useCommand();
  const ed = useEditor();
  const windows = useEditorState((st) => st.references);
  const [renaming, setRenaming] = useState<Renaming | null>(null);
  // the field's blur may follow Enter or Escape: the name is kept (or given up) once
  const open = useRef<Renaming | null>(null);
  const edit = (next: Renaming | null) => {
    open.current = next;
    setRenaming(next);
  };
  const remove = (w: RefWindowData) => showToast(t("deleted", { name: w.name }), ed.references.remove(w.id), t("bringBack"));
  return {
    windows,
    toggle: (w: RefWindowData) => (w.hidden ? ed.references.show(w.id) : ed.references.hide(w.id)),
    items: (w: RefWindowData): MenuItem[] => [
      // after the menu has given the focus back to its button, or the field would lose it at once
      { label: t("renameItem"), onClick: () => setTimeout(() => edit({ id: w.id, name: w.name })) },
      "-",
      { label: t("delete"), danger: true, onClick: () => remove(w) },
    ],
    renaming,
    type: (name: string) => open.current && edit({ ...open.current, name }),
    keepName: () => {
      const now = open.current, name = now?.name.trim();
      edit(null);
      if (now && name) ed.references.update(now.id, { name });
    },
    cancelName: () => edit(null),
    add: () => run("reference.pick"),
  };
}

export type ReferencesPanelVM = ReturnType<typeof useReferencesPanel>;
