"use client";

import { useEffect, useRef, useState } from "react";
import { compareVersions } from "@/core/release/changelog";
import { seenMarks } from "@/editor/seenMarks";
import { useEditor, useEditorState } from "../hooks/editor";
import { remembered } from "../threads/useChoice";

/**
 * Opens "What's new" once after an update to `version`, when nothing else is on screen — signed in, unless another
 * device has shown it. Brand-new users get the intro guide instead (they only start counting from the current version).
 */
export function useWhatsNew(version: string) {
  const ed = useEditor();
  // whose marks to ask: known once the session is
  const ready = useEditorState((st) => st.ready && st.accountKnown);
  const free = useEditorState((st) => !st.dialog && !st.guide);
  // read before the guide marks its first visit
  const [newUser] = useState(() => !remembered("guideSeen"));
  const [news, setNews] = useState<{ since: string | null } | null>(null);
  useEffect(() => {
    if (!ready) return;
    let gone = false;
    void seenMarks.version(version).then((seen) => {
      if (gone) return;
      if (seen ? compareVersions(version, seen) > 0 : !newUser) setNews({ since: seen });
      else seenMarks.markVersion(version);
    });
    return () => void (gone = true);
  }, [ready, newUser, version]);
  const done = useRef(false);
  useEffect(() => {
    if (!news || !free || done.current) return;
    done.current = true;
    if (seenMarks.markVersion(version)) ed.openDialog({ type: "changelog", since: news.since });
  }, [ed, news, free, version]);
}
