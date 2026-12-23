"use client";

import { StashFileSection } from "../stash/StashFileSection";
import { FabricsAppView } from "./FabricsAppView";
import { useFabricList } from "./useFabricList";
import { useFabricPanel } from "./useFabricPanel";
import { useOwnFabricEdits } from "./useOwnFabricEdits";

/** Fabrics, signed in: a layout over the fabric hooks — its looks are `FabricsAppView`. */
export default function FabricsApp() {
  const parts = useFabricList();
  const panel = useFabricPanel(parts);
  const fab = { ...parts, ...panel, ...useOwnFabricEdits(parts, panel) };
  if (!fab.allowed) return null;
  return <FabricsAppView fab={fab} stashFile={fab.stitching && <StashFileSection kind="fabric" />} />;
}
