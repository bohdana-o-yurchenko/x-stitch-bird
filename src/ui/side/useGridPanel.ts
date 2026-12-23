"use client";

import { BASES, calcSettings, fabricSizes } from "@/core/calculator/fabric";
import type { Pattern } from "@/core/pattern/types";
import { useCommand, useEditorState } from "../hooks/editor";

/** The design's size and what to cut for it, its grid and numbering, and what changes them. */
export function useGridPanel() {
  const run = useCommand();
  useEditorState((st) => st.docRevision);
  const p = useEditorState((st) => st.doc);
  const set = calcSettings(p), size = fabricSizes(p), base = BASES[set.base];
  const grid = p.grid;
  return {
    set, size, cut: base.cut, grid, w: p.w, h: p.h,
    setMargin: (margin: number | null) => run("pattern.setFabric", { margin }),
    setGrid: (patch: Partial<Pattern["grid"]>) => run("pattern.setGrid", { ...grid, ...patch }),
    resize: () => run("pattern.requestResize"),
    extend: () => run("transform.requestExtend"),
    crop: () => run("transform.crop"),
  };
}

export type GridPanelVM = ReturnType<typeof useGridPanel>;
