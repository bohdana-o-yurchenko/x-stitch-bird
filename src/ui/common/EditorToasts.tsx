"use client";

import { Toast, ToastStack, useLeavingList } from "../kit";
import { useEditorToasts } from "./useEditorToasts";

/** The editor's messages: a stack over the status bar, each going by itself, but one that failed. */
export function EditorToasts() {
  const { toasts, words, close } = useEditorToasts();
  const shown = useLeavingList(toasts, (x) => x.id);
  return (
    <ToastStack bottom={44}>
      {shown.map(({ item: x, leaving }) => <Toast key={x.id} leaving={leaving} bad={x.bad} onClose={() => close(x.id)}>{words(x)}</Toast>)}
    </ToastStack>
  );
}
