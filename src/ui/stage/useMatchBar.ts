"use client";

import { useEffect, useState } from "react";
import { local } from "@/core/storageKey";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";
import { useByBlock } from "./useByBlock";

const MATCH_VIEW_KEY = "autofillView";
const loadMatchView = (): "both" | "symbols" | null => {
  try {
    const v = local.get(MATCH_VIEW_KEY);
    return v === "both" || v === "symbols" ? v : null;
  } catch {
    return null;
  }
};
const saveMatchView = (v: "both" | "symbols") => {
  try {
    local.set(MATCH_VIEW_KEY, v);
  } catch {
    // private mode: just not remembered
  }
};

/**
 * The Autofill bar's state and where it goes: null when there's none to show, the hint while a block is being picked,
 * or the block's review — just above it on screen, or below when it's at the top of the view.
 */
export function useMatchBar() {
  const run = useCommand();
  const ed = useEditor();
  const m = useEditorState((st) => st.match);
  const paused = useEditorState((st) => !!st.underlay && !st.underlay.behind);
  const [tip, setTip] = useState(false);
  const held = useEditorState((st) => !!st.momentaryTool);
  const view = useEditorState((st) => st.matchView ?? (st.view === "symbols" ? "symbols" : "both"));
  const peek = useEditorState((st) => st.matchPeek);
  useEffect(() => {
    // the preview's own view, as last chosen in this browser
    const v = loadMatchView();
    if (v) ed.store.setState({ matchView: v });
  }, [ed]);
  const toggleView = () => {
    const next = view === "symbols" ? "both" : "symbols";
    ed.store.setState({ matchView: next });
    saveMatchView(next);
  };
  const setPeek = (on: boolean) => ed.state.matchPeek !== on && ed.store.setState({ matchPeek: on });
  const place = useByBlock(m?.phase === "review" ? m.block : null);
  // while another tool is held (Alt: picker), Autofill steps aside
  if (!m || held) return null;
  if (m.phase === "pick") return { phase: "pick" as const, paused };
  return {
    phase: "review" as const,
    ...place, found: m.proposals.length, unsure: m.unsure,
    tip, setTip, view, toggleView, peek, setPeek,
    accept: () => { setTip(false); run("match.accept"); },
    decline: () => { setTip(false); run("match.decline"); },
  };
}

export type MatchBarVM = NonNullable<ReturnType<typeof useMatchBar>>;
