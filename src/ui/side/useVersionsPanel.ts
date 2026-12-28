"use client";

import { useEffect, useState } from "react";
import type { SnapshotSummary } from "@/editor/types";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";

/** The open pattern's automatic copies, newest first (null until read), and restoring one. */
export function useVersionsPanel() {
  const run = useCommand();
  const ed = useEditor();
  const id = useEditorState((st) => st.doc.id);
  const revision = useEditorState((st) => st.settledRevision);
  const arrived = useEditorState((st) => st.versionsRevision);
  // signed in: the versions from other devices join these (SPEC §15.34)
  useEffect(() => void ed.snapshots.sync(id), [ed, id]);
  const [snaps, setSnaps] = useState<SnapshotSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  // copies are taken before risky changes: look again once editing pauses, not on every stroke
  useEffect(() => {
    let live = true;
    void ed.snapshots.list().then((list) => {
      if (!live) return;
      setSnaps(list);
      setFailed(false);
    }, () => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [ed, id, revision, arrived, tries]);
  const retry = () => {
    setFailed(false);
    setTries((n) => n + 1);
  };
  // read before: the list stays, the next change reads it again
  return { snaps, failed: failed && !snaps, retry, restore: (time: number) => run("snapshot.restore", time) };
}

export type VersionsPanelVM = ReturnType<typeof useVersionsPanel>;
