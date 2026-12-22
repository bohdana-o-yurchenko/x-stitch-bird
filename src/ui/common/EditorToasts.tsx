"use client";

import { useTranslations } from "next-intl";
import { useEditorState, useKeyNames } from "../hooks/editor";
import { Toast, ToastStack, useLeavingList } from "../kit";

/** The editor's messages: a stack over the status bar, each going by itself. */
export function EditorToasts() {
  const toasts = useEditorState((st) => st.toasts);
  const t = useTranslations();
  const keys = useKeyNames();
  const shown = useLeavingList(toasts, (x) => x.id);
  return (
    <ToastStack bottom={44}>
      {shown.map(({ item: x, leaving }) => (
        <Toast key={x.id} leaving={leaving}>{t.has(x.key) ? t(x.key, { ...keys, ...x.values } as never) : x.key}</Toast>
      ))}
    </ToastStack>
  );
}
