"use client";

import { useEditor, useEditorState } from "../hooks/editor";

export interface KeepPatternProps {
  then: { command: string; args?: unknown };
  onClose: () => void;
}

/** What each answer does; `then` is the command that was about to replace the pattern. */
export function useKeepPattern({ then, onClose }: KeepPatternProps) {
  const ed = useEditor();
  const name = useEditorState((st) => st.doc.name);
  const go = () => ed.commands.run(then.command, then.args, true);
  const download = async () => {
    await ed.commands.run("file.export", "pattern");
    await go();
  };
  return { name, signIn: () => ed.store.setState({ signInOpen: true }), replace: go, download, onClose };
}

export type KeepPatternVM = ReturnType<typeof useKeepPattern>;
