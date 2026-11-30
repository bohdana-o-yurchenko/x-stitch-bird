"use client";

import { useEffect, useMemo, useState } from "react";
import type { Pattern } from "@/core/pattern/types";
import type { ShoppingList } from "@/core/calculator/types";
import { chartTotals, computeUsage } from "@/core/calculator/usage";
import { useEditor, useEditorState } from "../hooks/editor";

const usageOf = (p: Pattern) => {
  const usage = computeUsage(p);
  return { usage, totals: chartTotals(p, usage) };
};

/** Usage and totals, worked out once editing pauses (SPEC §6.5): never on every stroke. */
export function useUsage() {
  const ed = useEditor();
  const rev = useEditorState((s) => s.settledRevision);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the pattern changes in place; the settled revision says when
  return useMemo(() => ed.derived.of(usageOf), [ed, rev]);
}

/**
 * What to buy (SPEC §15.67), off the main thread: asked for when the one showing it appears and each time editing
 * pauses — never while drawing. Until the answer for the chart as it is comes, the last one stays, `stale`.
 */
export function useShopping(): { list: ShoppingList | null; stale: boolean } {
  const ed = useEditor();
  const rev = useEditorState((s) => s.settledRevision);
  const [got, setGot] = useState<{ rev: number; id: string; list: ShoppingList } | null>(null);
  useEffect(() => {
    let alive = true;
    const id = ed.doc.id, at = ed.state.docRevision;
    ed.jobs.run("shopping", ed.doc).then(
      (list) => alive && ed.doc.id === id && setGot({ rev: at, id, list }),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [ed, rev]);
  // a yes / no, so a stroke doesn't draw the list again
  const stale = useEditorState((s) => !got || got.id !== s.doc.id || got.rev !== s.docRevision);
  return { list: got && got.id === ed.doc.id ? got.list : null, stale };
}
