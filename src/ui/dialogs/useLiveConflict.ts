"use client";

import { useMemo, useState } from "react";
import { parsePattern } from "@/core/formats/json/parse";
import { buildPalette } from "@/core/pattern/palette";
import type { Pattern } from "@/core/pattern/types";
import { renderChartImage } from "@/render/exportChart";
import type { DialogRequest } from "@/editor/store/editorStore";
import { useFormat } from "../common/useFormat";
import { useEditor, useEditorState } from "../hooks/editor";

/** The side each picture is drawn at, px; shown at its column's width. */
const PREVIEW = 360;

export type LiveConflictProps = Omit<Extract<DialogRequest, { type: "liveConflict" }>, "type">;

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
export function useLiveConflict({ theirs, mineAt }: LiveConflictProps) {
  const ed = useEditor();
  const f = useFormat();
  // as the question was opened: a time shown doesn't change under the reader
  const [now] = useState(Date.now);
  const changed = (at?: number) => (at ? { today: f.isToday(at, now), when: f.moment(at, now) } : null);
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
  return { mine, other, pics, mineChanged: changed(mineAt), otherChanged: changed(theirs.updatedAt), keepMine: () => void ed.live.keepMine(theirs), takeTheirs: () => void ed.live.useTheirs(theirs) };
}

export type LiveConflictVM = ReturnType<typeof useLiveConflict>;
