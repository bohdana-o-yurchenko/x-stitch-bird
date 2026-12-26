"use client";

import { FabricPickDialog } from "../fabrics/FabricPickDialog";
import { FabricPanelView } from "./FabricPanelView";
import { useFabricPanel } from "./useFabricPanel";

/**
 * Fabric (SPEC §7.3, §15.67, §15.69): what it's stitched on — either a generic base (fabric, plastic or wood; its count,
 * thickness and colour) or a real fabric from the catalogue (its count and colour come with it). Never both.
 */
export function FabricPanel() {
  const { picking, ...vm } = useFabricPanel();
  return <FabricPanelView {...vm} picker={picking && <FabricPickDialog help="start#real-fabric" {...picking} />} />;
}
