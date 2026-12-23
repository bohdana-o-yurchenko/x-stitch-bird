"use client";

import type { Plan, ProjectPlan } from "@/core/projects/plan";
import type { StashItem } from "@/core/stash/stash";
import type { Library } from "@/editor/library";
import { useProjectPage } from "./useProjectPage";

/** What a project's sections take: the page's plumbing, the same for every one of them. */
export interface ProjectContext {
  lib: Library;
  pp: ProjectPlan;
  /** The plan over every project and the stash. */
  all: Plan;
  stash: StashItem[];
  /** May be changed: the account allows it and the project is open. */
  canEdit: boolean;
  onNotice: (text: string) => void;
  /** The fabric count the pattern is drawn for. */
  patternCount?: number;
}

/**
 * One project's page (`useProjectPage`) and `ctx` for its sections, built once: the laptop's and the phone's project
 * screens call this and hand `ctx` on. `ctx` is null until the project's plan is there.
 */
export function useProjectContext(id: string) {
  const page = useProjectPage(id);
  const { lib, pp, plan, stashList, edit, setNotice, pattern } = page;
  const ctx: ProjectContext | null = pp && plan ? { lib, pp, all: plan, stash: stashList, canEdit: edit, onNotice: setNotice, patternCount: pattern?.header?.fabric.count } : null;
  return { ...page, ctx };
}
