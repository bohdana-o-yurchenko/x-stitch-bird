"use client";

import type { MaterialsFilter } from "@/core/projects/materials";
import type { Plan, ProjectPlan } from "@/core/projects/plan";
import type { StashItem } from "@/core/stash/stash";
import type { Library } from "@/editor/library";
import { ColourTableView } from "./ColourTableView";
import type { BuyPlaces } from "./MaterialsView";
import { SubDialog } from "./SubDialog";
import { useColourTable } from "./useColourTable";

/** A project's floss or beads table, and the stand-in dialog of its rows. */
export function ColourTableSection({ places, lib, kind, pp, all, stash, canEdit, filter, onExtra }: {
  places: BuyPlaces;
  lib: Library;
  kind: "floss" | "beads";
  pp: ProjectPlan;
  all: Plan;
  stash: readonly StashItem[];
  canEdit: boolean;
  filter: MaterialsFilter;
  onExtra: (ref: string, now: number) => void;
}) {
  const c = useColourTable({ lib, kind, pp, all, stash, canEdit, filter, onExtra });
  return (
    <>
      <ColourTableView kind={kind} vm={c.vm} buying={filter === "buy"} canEdit={canEdit} places={places} />
      {c.subFor && <SubDialog kind={kind} need={c.subFor} all={all} project={pp.project} own={c.own} onClose={c.closeSub} onPick={c.pickSub} />}
    </>
  );
}
