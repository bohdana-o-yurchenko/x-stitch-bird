"use client";

import { fabricTitle } from "@/core/fabrics/fabrics";
import { FabricProjects, StashSection } from "../stash/StashSection";
import { EmptyPanel } from "../common/MaterialPanel";
import { FabricCard } from "./FabricCard";
import type { FabricList } from "./useFabricList";
import type { FabricPanelState } from "./useFabricPanel";
import type { FabricEdits } from "./useOwnFabricEdits";

/** The fabric looked at, beside the list or as a sheet; wide with nothing to show: the column keeps its place. */
export function FabricPanelSection({ list, panel, edits }: { list: FabricList; panel: FabricPanelState; edits: FabricEdits }) {
  const { all, usedIds, usesFailed, retryUses, lib, stitching, patternOf } = list;
  const { wide, pickedItem, panelShown, show, setSheetOpen } = panel;
  const { setEditing, remove } = edits;
  return (
    <>
      {wide && !pickedItem && <EmptyPanel />}
      {panelShown && pickedItem && (
        <FabricCard
          fabric={pickedItem.fabric}
          sheet={!wide}
          all={all}
          uses={usedIds}
          usesFailed={usesFailed}
          onRetryUses={retryUses}
          preview={lib.previewUrl}
          projects={stitching ? <FabricProjects refId={pickedItem.fabric.id} lib={lib} patternOf={patternOf} /> : undefined}
          onPick={show}
          onClose={() => setSheetOpen(false)}
          onDuplicate={() => setEditing({ copyOf: pickedItem.fabric })}
          onEdit={pickedItem.fabric.own ? () => setEditing({ fabric: pickedItem.fabric }) : undefined}
          onDelete={pickedItem.fabric.own ? () => void remove(pickedItem.fabric) : undefined}
          extra={stitching ? <StashSection refId={pickedItem.fabric.id} kind="fabric" label={fabricTitle(pickedItem.fabric)} /> : undefined}
        />
      )}
    </>
  );
}
