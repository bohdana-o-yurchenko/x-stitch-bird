"use client";

import { useState } from "react";
import { calcSettings } from "@/core/calculator/fabric";
import { fabricName } from "@/core/fabrics/fabrics";
import { clothColour, isClear } from "@/core/pattern/cloth";
import { perInch } from "@/core/pattern/createPattern";
import type { BaseId } from "@/core/pattern/types";
import type { PickedFabric } from "../fabrics/useFabricPick";
import { useCommand, useEditorState } from "../hooks/editor";
import { useChartCloth } from "../hooks/useChartCloth";

export type FabricMode = "generic" | "catalogue";

/** What the pattern is stitched on, changing it, and picking a real fabric for it. */
export function useFabricPanel() {
  const run = useCommand();
  const [picking, setPicking] = useState(false);
  useEditorState((st) => st.docRevision);
  const p = useEditorState((st) => st.doc);
  const tone = useChartCloth();
  const set = calcSettings(p);
  const ref = p.fabricRef;
  const mode: FabricMode = ref ? "catalogue" : "generic";
  const choose = (next: FabricMode) => {
    if (next === mode) return;
    // generic: the count and colour stay as the fabric had them; the catalogue: its fabric is picked first
    if (next === "generic") run("pattern.setFabric", { fabricRef: null });
    else setPicking(true);
  };
  return {
    set, real: ref, mode, choose, count: p.count, colour: clothColour(p, tone), clear: isClear(p),
    setBase: (base: BaseId) => run("pattern.setFabric", { base }),
    setCount: (count: number) => run("pattern.setFabric", { count }),
    setThickness: (thickness: number | null) => run("pattern.setFabric", { thickness }),
    setColour: (fabric: string) => run("pattern.setFabric", { fabric }),
    setClear: (clearCloth: boolean) => run("pattern.setFabric", { clearCloth }),
    pick: () => setPicking(true),
    /** The fabric picker while it's open. */
    picking: picking ? {
      count: perInch(p.count),
      current: ref?.id,
      onClose: () => setPicking(false),
      // a real fabric is fabric of its count and colour, of the usual thickness
      onPick: ({ fabric, count, hex }: PickedFabric) => run("pattern.setFabric", { base: "fabric", count, thickness: null, ...(hex ? { fabric: hex } : {}), fabricRef: { id: fabric.id, name: fabricName(fabric) } }),
    } : null,
  };
}

export type FabricPanelVM = ReturnType<typeof useFabricPanel>;
