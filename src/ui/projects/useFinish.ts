"use client";

import { useTranslations } from "next-intl";
import { finishStash } from "@/core/projects/leftovers";
import type { ProjectPlan } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";
import type { StashItem } from "@/core/stash/stash";
import { projectsStore, snapshot, stashLook, withStatus } from "@/editor/projects";
import { stashStore } from "@/editor/stash";
import { useChange } from "./changes";

/**
 * Finishing a project (SPEC §15.82, §15.107): at once, with Undo — what it set aside leaves the stash, its fabric piece
 * is used up. What's left of a kit is said afterwards (LeftoversDialog, from the congratulations).
 */
export function useFinish() {
  const t = useTranslations("projectsPage");
  const run = useChange();
  return (p: Project, plan: ProjectPlan | undefined, stash: readonly StashItem[]): Promise<boolean> => {
    const { put, remove } = plan ? finishStash(plan, stash, stashLook) : { put: [], remove: [] };
    return run(async () => {
      const undo = snapshot({ stash: [...put.map((i) => i.id), ...remove], projects: [p.id] });
      if ((put.length || remove.length) && !(await stashStore.change(put, remove))) return null;
      return (await projectsStore.update(p.id, (q) => withStatus(q, "done"))) ? undo : null;
    }, () => t("finishedToast", { name: p.name }), { smooth: true, stays: true });
  };
}
