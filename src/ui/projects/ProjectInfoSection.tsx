"use client";

import type { Project } from "@/core/projects/projects";
import type { PatternSummary } from "@/editor/types";
import { PricesDialog } from "../prices/PricesDialog";
import { StitchesPlanSection } from "./StitchesPlanSection";
import { ProjectInfoView } from "./ProjectInfoView";
import { useProgressOf } from "./useProgress";
import { useProjectInfo, type Sums } from "./useProjectInfo";

/** Under a project's name: what it is, how long it'd take, what it costs. `sums`: none for a project that buys nothing; null while it's worked out. */
export function ProjectInfoSection({ p, pattern, canEdit, sums }: { p: Project; pattern: PatternSummary | undefined; canEdit: boolean; sums: Sums | null | undefined }) {
  const i = useProjectInfo(p, sums);
  // one forecast on the page: here until something is logged, then on the Progress tab; a finished one has none
  const logged = useProgressOf(p).days.length > 0 || p.status === "done";
  return <ProjectInfoView p={p} pattern={pattern} canEdit={canEdit} showSums={sums !== undefined} cost={i.cost} takes={logged ? null : <StitchesPlanSection p={p} />}
    pricesDialog={i.pricing && i.cost ? <PricesDialog project={p} lines={i.cost.lines} onClose={() => i.setPricing(false)} /> : null}
    onSaveStitches={i.saveStitches} onOpenPrices={() => i.setPricing(true)} />;
}
