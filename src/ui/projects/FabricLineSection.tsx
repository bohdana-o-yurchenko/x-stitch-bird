"use client";

import type { Plan, ProjectPlan } from "@/core/projects/plan";
import type { StashItem } from "@/core/stash/stash";
import type { Library } from "@/editor/library";
import { FabricLineView } from "./FabricLineView";
import { fabricOf, useFabricLine, useFabricTitle } from "./useFabricLine";

/** A project's fabric: which one is needed, and from the stash, the piece. */
export function FabricLineSection({ lib, pp, all, stash, canEdit, onNotice, patternCount }: {
  lib: Library; pp: ProjectPlan; all: Plan; stash: StashItem[]; canEdit: boolean; onNotice: (text: string) => void;
  /** The pattern's own count: where the project's differs, its strands are the pattern's (D1). */
  patternCount?: number;
}) {
  const line = useFabricLine({ lib, pp, all, stash, onNotice });
  const titleOf = useFabricTitle();
  return <FabricLineView line={line} canEdit={canEdit} patternCount={patternCount} titleOf={titleOf} fabricOf={fabricOf} />;
}
