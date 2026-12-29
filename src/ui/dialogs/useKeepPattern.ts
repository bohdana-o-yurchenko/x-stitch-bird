"use client";

import { useState } from "react";
import { useEditor, useEditorState } from "../hooks/editor";

export interface KeepPatternProps {
  then: { command: string; args?: unknown };
  onClose: () => void;
}

/** What each answer does; `then` is the command that was about to replace the pattern. */
export function useKeepPattern({ then, onClose }: KeepPatternProps) {
  const ed = useEditor();
  const name = useEditorState((st) => st.doc.name);
  const [busy, setBusy] = useState<"download" | "signIn" | "replace" | null>(null);
  const go = () => ed.commands.run(then.command, then.args, true);
  /** A row is pressed: it spins while its work runs, then the question closes — unless that work opened another dialog. */
  const choose = (way: NonNullable<typeof busy>, act: () => unknown) => async () => {
    setBusy(way);
    try {
      await act();
      if (ed.state.dialog?.type === "keepPattern") onClose();
    } finally {
      setBusy(null);
    }
  };
  return {
    name,
    busy,
    signIn: choose("signIn", () => ed.store.setState({ signInOpen: true })),
    replace: choose("replace", go),
    download: choose("download", async () => {
      await ed.commands.run("file.export", "pattern");
      await go();
    }),
    onClose,
  };
}

export type KeepPatternVM = ReturnType<typeof useKeepPattern>;
