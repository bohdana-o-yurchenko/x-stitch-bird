"use client";

import { useState } from "react";
import type { Rect } from "@/core/pattern/types";
import type { UnderlayData } from "@/core/underlay/underlay";
import { useCommand, useEditorState, useKeyNames } from "../hooks/editor";

/** The image behind the chart as it is, and everything that can be done with it. */
export function useUnderlayPanel() {
  const keys = useKeyNames();
  const run = useCommand();
  const u = useEditorState((st) => st.underlay);
  const pageBusy = useEditorState((st) => !!st.underlayPageBusy);
  const [confirm, setConfirm] = useState(false);
  const update = (patch: Partial<UnderlayData>) => run("underlay.update", patch);
  return {
    keys, u, pageBusy, confirm, setConfirm, update,
    setRect: (patch: Partial<Rect>) => u && update({ rect: { ...u.rect, ...patch } }),
    add: () => run("underlay.pick"),
    page: (n: number) => run("underlay.page", n),
    rotate: (deg: number) => run("underlay.setRotation", deg),
    straighten: () => run("underlay.openStraighten"),
    fit: () => run("underlay.fit"),
    resetCrop: () => run("underlay.resetCrop"),
    match: () => run("tool.select", "autofill"),
    replace: () => run("underlay.replacePick"),
    remove: () => run("underlay.remove"),
  };
}

export type UnderlayPanelVM = ReturnType<typeof useUnderlayPanel>;
