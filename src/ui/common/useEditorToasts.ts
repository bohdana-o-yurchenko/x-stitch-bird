"use client";

import { useTranslations } from "next-intl";
import type { EditorState } from "@/editor/store/editorStore";
import { useEditor, useEditorState, useKeyNames } from "../hooks/editor";

/** The editor's messages, what each says, and its ✕. */
export function useEditorToasts() {
  const ed = useEditor();
  const toasts = useEditorState((st) => st.toasts);
  const t = useTranslations();
  const keys = useKeyNames();
  return {
    toasts,
    words: (x: EditorState["toasts"][number]) => (t.has(x.key) ? t(x.key, { ...keys, ...x.values } as never) : x.key),
    close: (id: number) => ed.dismissToast(id),
  };
}
