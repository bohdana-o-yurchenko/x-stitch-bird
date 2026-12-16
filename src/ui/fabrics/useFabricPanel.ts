"use client";

import { useState } from "react";
import { type Fabric } from "@/core/fabrics/fabrics";
import { remembered } from "../threads/useChoice";
import { useWide } from "../threads/useWide";
import { local } from "@/core/storageKey";

import type { FabricList } from "./useFabricList";

/** The fabric looked at in Fabrics (its panel): the one picked (kept in this browser), the sheet on a narrow screen. */
export function useFabricPanel(list: FabricList) {
  const { items, shown } = list;
  const [picked, setPicked] = useState<string | null>(() => remembered("fabricsPicked"));
  const wide = useWide();
  const [sheetOpen, setSheetOpen] = useState(false);
  const pickedItem = (picked ? items.find((i) => i.fabric.id === picked) : undefined) ?? shown[0] ?? null;
  const panelShown = !!pickedItem && (wide || sheetOpen);

  const show = (f: Fabric) => {
    setPicked(f.id);
    setSheetOpen(true);
    try {
      local.set("fabricsPicked", f.id);
    } catch {}
  };

  return { picked, setPicked, wide, sheetOpen, setSheetOpen, pickedItem, panelShown, show };
}

export type FabricPanelState = ReturnType<typeof useFabricPanel>;
