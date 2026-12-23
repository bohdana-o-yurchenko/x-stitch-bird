"use client";

import { useMemo } from "react";
import { parsePattern } from "@/core/formats/json/parse";
import type { PatternFile } from "@/core/formats/json/serialize";
import { buildPalette } from "@/core/pattern/palette";
import type { Pattern } from "@/core/pattern/types";
import { renderChartImage } from "@/render/exportChart";
import { useEditor, useEditorState } from "../hooks/editor";

/** The side of each picture, px. */
const PREVIEW = 200;

export interface LiveConflictProps {
  theirs: { rev: number; doc: PatternFile };
}

/** A small colour picture of a pattern, or null. */
function preview(p: Pattern | null, theme: Parameters<typeof renderChartImage>[3]): string | null {
  if (!p) return null;
  try {
    const cell = Math.max(1, Math.floor(PREVIEW / Math.max(p.w, p.h)));
    return renderChartImage(p, buildPalette(p), "color", theme, { heading: "", key: [] }, cell).toDataURL("image/png");
  } catch {
    return null;
  }
}

/** Both patterns, their pictures, and what each choice does. */
export function useLiveConflict({ theirs }: LiveConflictProps) {
  const ed = useEditor();
  const mine = useEditorState((st) => st.doc);
  const symbols = useEditorState((st) => st.symbols);
  const other = useMemo(() => {
    try {
      return parsePattern(theirs.doc, symbols).pattern;
    } catch {
      return null;
    }
  }, [theirs, symbols]);
  const pics = useMemo(() => ({ mine: preview(mine, ed.theme), other: preview(other, ed.theme) }), [mine, other, ed]);
  return { side: PREVIEW, mine, other, pics, keepMine: () => void ed.live.keepMine(theirs), takeTheirs: () => void ed.live.useTheirs(theirs) };
}

export type LiveConflictVM = ReturnType<typeof useLiveConflict>;
