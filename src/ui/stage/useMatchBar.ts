"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { local } from "@/core/storageKey";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";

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
  // the bar follows the block across the screen only while one is being reviewed: otherwise panning and zooming
  // don't redraw it at all
  useEditorState((st) => (st.match?.phase === "review" ? st.viewport : null));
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
  // centred on the block, but always whole inside the chart area — never under the side panel
  const bar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el) return;
    const want = Number(el.dataset.x), half = el.offsetWidth / 2, edge = 8;
    el.style.left = `${Math.max(half + edge, Math.min(ed.viewport.width - half - edge, want))}px`;
  });
  // while another tool is held (Alt: picker), Autofill steps aside
  if (!m || held) return null;
  if (m.phase === "pick") return { phase: "pick" as const, paused };
  const a = ed.viewport.toScreen({ x: m.block.x + m.block.w / 2, y: m.block.y }), below = ed.viewport.toScreen({ x: 0, y: m.block.y + m.block.h }).y;
  return {
    phase: "review" as const,
    bar, x: a.x, y: a.y, below, found: m.proposals.length, unsure: m.unsure,
    tip, setTip, view, toggleView, peek, setPeek,
    accept: () => { setTip(false); run("match.accept"); },
    decline: () => { setTip(false); run("match.decline"); },
  };
}

export type MatchBarVM = NonNullable<ReturnType<typeof useMatchBar>>;
