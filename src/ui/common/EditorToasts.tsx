"use client";

import { Toast, ToastStack } from "../kit";
import { useEditorToasts } from "./useEditorToasts";

/** The editor's messages: a stack over the status bar, each going by itself, but one that failed. */
export function EditorToasts() {
  const { toasts, words, close } = useEditorToasts();
  return (
    <ToastStack bottom={44}>
      {toasts.map((x) => <Toast key={x.id} bad={x.bad} onClose={() => close(x.id)}>{words(x)}</Toast>)}
    </ToastStack>
  );
}
