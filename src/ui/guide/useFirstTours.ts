"use client";

import { useEffect } from "react";
import { type SeenKey, seenMarks } from "@/editor/seenMarks";
import { useEditor, useEditorState } from "../hooks/editor";

/** The intro opens by itself on the very first visit; each tip once, the first time its feature is used. */
const seenKey = (tour: string): SeenKey => (tour === "intro" ? "guideSeen" : `tipSeen.${tour}`);

/**
 * Opens the tours that come by themselves: the intro on the first visit, a feature tip once its feature is on screen.
 * Each once — on this device or, signed in, on any (what the account says is waited for). Where storage is unavailable
 * they stay quiet.
 */
export function useFirstTours(tours: Record<string, unknown>) {
  const ed = useEditor();
  // whose marks to ask: known once the session is
  const ready = useEditorState((st) => st.ready && st.accountKnown);
  const pending = useEditorState((st) => st.pendingTip);
  // a tip waits until nothing else is in the way: no dialog (e.g. straightening), no other tour, picture loaded
  const blocked = useEditorState((st) => !st.accountKnown || !!st.dialog || !!st.guide || (st.pendingTip === "underlay" && !st.underlayImage));

  useEffect(() => {
    if (!ready) return;
    let gone = false;
    void seenMarks.has(seenKey("intro")).then((seen) => {
      if (!gone && !seen && seenMarks.mark(seenKey("intro"))) ed.store.setState({ guide: "intro" });
    });
    return () => void (gone = true);
  }, [ed, ready]);

  useEffect(() => {
    if (!pending || blocked) return;
    let gone = false;
    void seenMarks.has(seenKey(pending)).then((seen) => {
      // something came in the way meanwhile: asked again once it's gone
      if (gone || ed.state.dialog || ed.state.guide) return;
      const first = !seen && seenMarks.mark(seenKey(pending));
      ed.store.setState({ pendingTip: null, ...(first && tours[pending] ? { guide: pending } : {}) });
    });
    return () => void (gone = true);
  }, [ed, tours, pending, blocked]);
}
