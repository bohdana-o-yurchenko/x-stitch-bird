"use client";

import { ColourProjects, StashNote, StashSection } from "../stash/StashSection";
import { ColourCard } from "./ColourCard";
import { EmptyPanel } from "../common/MaterialPanel";
import type { ColourPanelState } from "./useColourPanel";
import type { InventoryList } from "./useInventoryList";
import { asCustom, type InventoryEdits } from "./useOwnColourEdits";

/** The colour looked at, beside the list or as a sheet; wide with nothing to show: the column keeps its place. */
export function ColourPanelSection({ kind, list, panel, edits }: { kind: "thread" | "bead"; list: InventoryList; panel: ColourPanelState; edits: InventoryEdits }) {
  const { uses, lib, stitching } = list;
  const { wide, pickedItem, panelShown, pool, show, setSheetOpen, patternOf } = panel;
  const { setEditing, remove } = edits;
  return (
    <>
      {wide && !pickedItem && <EmptyPanel round={kind === "bead"} />}
      {panelShown && pickedItem && (
        <ColourCard
          item={pickedItem}
          sheet={!wide}
          pool={pool}
          uses={uses}
          preview={lib.previewUrl}
          onPick={show}
          onClose={() => setSheetOpen(false)}
          onDuplicate={() => setEditing({ kind, copyOf: pickedItem.own ?? asCustom(pickedItem.entry) })}
          onEdit={pickedItem.own ? () => setEditing({ kind, thread: pickedItem.own! }) : undefined}
          onDelete={pickedItem.own ? () => void remove(pickedItem.own!) : undefined}
          extra={stitching ? <StashSection refId={pickedItem.entry.id} entry={pickedItem.entry} kind={kind} /> : <StashNote refId={pickedItem.entry.id} kind={kind} />}
          projects={stitching ? <ColourProjects refId={pickedItem.entry.id} kind={kind} lib={lib} patternOf={patternOf} /> : undefined}
        />
      )}
    </>
  );
}
