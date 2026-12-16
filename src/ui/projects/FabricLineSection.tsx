"use client";

import type { MaterialsFilter, PageMode } from "@/core/projects/materials";
import type { Plan, ProjectPlan } from "@/core/projects/plan";
import type { StashItem } from "@/core/stash/stash";
import type { Library } from "@/editor/library";
import { ExtraBuyButtons } from "./Extras";
import { FabricCardView } from "./FabricCardView";
import { useFabricCard } from "./useFabricCard";

/** A project's fabric: which one is needed, and from the stash, the piece. */
export function FabricLineSection(props: {
  lib: Library; pp: ProjectPlan; all: Plan; stash: StashItem[]; canEdit: boolean; mode: PageMode; filter: MaterialsFilter; onNotice: (text: string) => void;
  /** The pattern's own count: where the project's differs, its strands are the pattern's (D1). */
  patternCount?: number;
}) {
  const card = useFabricCard(props);
  const base = props.pp.extras.find((e) => e.kind === "base");
  return <FabricCardView card={card} canEdit={props.canEdit} blankActions={base && props.canEdit ? <ExtraBuyButtons p={props.pp.project} extra={base} onGot={() => {}} /> : null} />;
}
