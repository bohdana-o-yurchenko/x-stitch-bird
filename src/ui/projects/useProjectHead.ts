"use client";

import type { ProjectPlan } from "@/core/projects/plan";
import { toBuyFor } from "@/core/projects/plan";
import { makerChoices, type Project } from "@/core/projects/projects";
import type { PatternSummary } from "@/editor/types";
import { needsLines, toBuyLines } from "@/core/stash/prices";
import type { StashItem } from "@/core/stash/stash";
import { onItsWay } from "@/editor/orders";
import { projectsStore } from "@/editor/projects";
import { useRouter } from "@/i18n/navigation";
import { useStitchOnly } from "../account/mode";
import type { Sums } from "./useProjectInfo";
import { useProjects } from "./useProjects";

/**
 * A project's head — the left column: its name and maker edited where they are, what it costs (the sums of what is to
 * buy and of all it needs), where to go once it's deleted.
 */
export function useProjectHead({ p, pp, open, stash, patterns }: { p: Project; pp: ProjectPlan | undefined; open: boolean; stash: ReadonlyMap<string, StashItem> | null; patterns: PatternSummary[] | null }) {
  const router = useRouter();
  const projects = useProjects();
  // stitching only (SPEC §15.80): the pattern isn't opened in the editor — said plainly
  const stitchOnly = !!useStitchOnly();
  const sums: Sums | null | undefined = !open || (!p.needs && !p.checklist?.length) ? undefined : pp ? [{ label: "toBuy", lines: toBuyLines(toBuyFor(pp), new Set(onItsWay(stash).map((i) => i.ref))) }, { label: "all", lines: needsLines(p) }] : null;
  return {
    stitchOnly,
    /** The maker field's choices, as in the new project dialog. */
    makers: makerChoices([...(projects.items?.values() ?? [])].map((x) => x.maker).concat((patterns ?? []).map((x) => x.designer))),
    sums,
    rename: (name: string) => projectsStore.update(p.id, { name }),
    setMaker: (maker: string) => projectsStore.update(p.id, { maker: maker || undefined }),
    afterDelete: () => router.replace("/projects"),
  };
}
