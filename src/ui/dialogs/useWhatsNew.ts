"use client";

import { useEffect, useRef, useState } from "react";
import { compareVersions } from "@/core/release/changelog";
import { seenMarks } from "@/editor/seenMarks";
import { useAccountUser } from "../account/useAccountUser";
import { useSession } from "../account/useSession";
import { usePageMoments, whenFree } from "../guide/pageMoments";
import { useEditor, useEditorState } from "../hooks/editor";
import { remembered } from "../hooks/useChoice";

/**
 * What to tell after an update to `version`: the notes since the version seen last — signed in, on any device. Null: nothing
 * (a brand-new user only starts counting from this one); undefined: not known yet. `who`: whose marks to ask, null until it's known.
 */
function useNews(version: string, who: string | null) {
  // read before the guide marks its first visit
  const [newUser] = useState(() => !remembered("guideSeen"));
  const [news, setNews] = useState<{ since: string | null } | null>();
  useEffect(() => {
    if (who === null) return;
    let gone = false;
    void seenMarks.version(version).then((seen) => {
      if (gone) return;
      const tell = seen ? compareVersions(version, seen) > 0 : !newUser;
      if (!tell) seenMarks.markVersion(version);
      setNews(tell ? { since: seen } : null);
    });
    return () => void (gone = true);
  }, [who, newUser, version]);
  return news;
}

/**
 * Opens "What's new" in the editor once after an update to `version`, when nothing else is on screen — signed in, unless another
 * device has shown it. Brand-new users get the intro guide instead (they only start counting from the current version).
 */
export function useWhatsNew(version: string) {
  const ed = useEditor();
  // whose marks to ask: known once the session is
  const ready = useEditorState((st) => st.ready && st.accountKnown);
  const free = useEditorState((st) => !st.dialog && !st.guide);
  const news = useNews(version, ready ? "editor" : null);
  const done = useRef(false);
  useEffect(() => {
    if (!news || !free || done.current) return;
    done.current = true;
    if (seenMarks.markVersion(version)) ed.openDialog({ type: "changelog", since: news.since });
  }, [ed, news, free, version]);
}

/** The same on every other page, for someone signed in. The version it goes on from while it's open, else null. */
export function usePageNews(version: string) {
  const user = useAccountUser();
  const { data, isPending } = useSession();
  const news = useNews(version, !isPending && data?.user && user === data.user.id ? user : null);
  const now = usePageMoments((st) => st.news);
  useEffect(() => {
    if (news === undefined || now !== "wait") return;
    if (!news) return usePageMoments.setState({ news: "done" });
    return whenFree(() => usePageMoments.setState({ news: seenMarks.markVersion(version) ? news : "done" }));
  }, [news, now, version]);
  return { open: typeof now === "object" ? now : null, close: () => usePageMoments.setState({ news: "done" }) };
}
