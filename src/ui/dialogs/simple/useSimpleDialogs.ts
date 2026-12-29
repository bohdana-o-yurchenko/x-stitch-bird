"use client";

import { useMemo, useState } from "react";
import { parseCellRef } from "@/core/grid/numbering";
import { clampSize } from "@/core/pattern/createPattern";
import { mirrorTargetHasContent, resizeCuts, type MirrorFromCentre } from "@/core/transform/wholeChart";
import { stopAskingLargePhoto } from "@/editor/images/largePhoto";
import { copyText, isPdfFile } from "@/platform/files";
import { useCommand, useEditor, useEditorState } from "../../hooks/editor";
import { useEntryLabel } from "../../i18n/labels";

/* One small hook for each of the simple dialogs that needs the editor. */

/** The design's fabric, under a sample drawn as the key draws it. */
export const useFabricColour = () => useEditorState((st) => st.doc.fabric);

export function useDeleteEntry(index: number) {
  const run = useCommand();
  const label = useEntryLabel();
  const slot = useEditorState((st) => st.palette[index]);
  return { slot, ...label(index), remove: () => run("key.delete", index) };
}

export function useResize() {
  const run = useCommand();
  const p = useEditorState((st) => st.doc);
  const [o, set] = useState({ w: p.w, h: p.h, anchor: "centre" as "centre" | "topLeft" });
  // as it will be made: a number still being typed is held to the smallest and the largest
  const w = clampSize(o.w), h = clampSize(o.h);
  const cuts = useMemo(() => resizeCuts(p, w, h, o.anchor), [p, w, h, o.anchor]);
  return { o, set, cuts, resize: () => run("pattern.resize", o) };
}

export function useGoToCell() {
  const ed = useEditor();
  const [text, setText] = useState("");
  const [error, setError] = useState(false);
  const type = (v: string) => {
    setText(v);
    setError(false);
  };
  const go = () => {
    const p = ed.doc, c = parseCellRef(text, p.grid, p);
    if (!c) {
      setError(true);
      return false;
    }
    ed.viewport.centreOn(c.y * p.w + c.x);
  };
  return { text, error, type, go };
}

export function useMirrorFromCentre() {
  const run = useCommand();
  const ed = useEditor();
  const [dir, setDir] = useState<MirrorFromCentre>("leftToRight");
  return { dir, setDir, targetFull: mirrorTargetHasContent(ed.doc, dir), mirror: () => run("transform.mirror", dir) };
}

export function useExtendCanvas() {
  const run = useCommand();
  const [m, set] = useState({ left: 0, right: 0, top: 0, bottom: 0 });
  return { m, set, extend: () => run("transform.extend", m) };
}

export function useDropChoice(file: File, onClose: () => void) {
  const run = useCommand();
  // a PDF is a reference only (SPEC §15.41): there's no picture to turn into a pattern
  const pdf = isPdfFile(file);
  // the dialog goes first: the way chosen may open one of its own (turning into a pattern)
  const go = (id: string) => () => {
    onClose();
    run(id, file);
  };
  return { pdf, go };
}

export function useLargePhoto(answer: (use: boolean) => void, onClose: () => void) {
  const [noAsk, setNoAsk] = useState(false);
  // closing any other way (Esc, outside, Cancel) is a no
  const close = () => {
    answer(false);
    onClose();
  };
  const use = () => {
    if (noAsk) stopAskingLargePhoto();
    answer(true);
    onClose();
    return false;
  };
  return { noAsk, setNoAsk, close, use };
}

export function useFileChoice(onClose: () => void) {
  const run = useCommand();
  const save = (format: "pattern" | "oxs") => () => {
    // closed first: saving may ask something of its own (copying the text where downloads are blocked)
    onClose();
    void run("file.export", format);
    return false as const;
  };
  return { save };
}

export function usePickPdfPattern() {
  const run = useCommand();
  return () => run("file.pickPdfPattern");
}

/** Copy the text of a file that couldn't be downloaded; the dialog stays. */
export function useTextFallback(text: string) {
  const ed = useEditor();
  const copy = async () => {
    ed.toast((await copyText(text)) ? "toasts.copied" : "toasts.pressCopy");
    return false;
  };
  return { copy };
}

export function usePatternKeeperExport() {
  const run = useCommand();
  return () => run("file.exportPatternKeeper", true);
}
