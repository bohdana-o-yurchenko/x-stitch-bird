"use client";

import { lacksOf, type ProjectPlan } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { FocusCardView } from "./FocusCardView";
import { QuickLog } from "./Progress";
import { StarButton } from "./parts";
import { useFocusCard } from "./useFocusCard";

/** A project in focus (the top card). */
export function FocusCardSection({ lib, p, pattern, plan, canEdit, onNotice }: { lib: Library; p: Project; pattern: PatternSummary | undefined; plan: ProjectPlan | undefined; canEdit: boolean; onNotice: (t: string) => void }) {
  const f = useFocusCard(lib, p, pattern);
  return <FocusCardView p={p} pic={f.pic} g={f.g} guessDays={f.guessDays} hasNeeds={!!plan && !!plan.project.needs} lacks={lacksOf(plan)}
    star={<StarButton p={p} canEdit={canEdit} onNotice={onNotice} size={16} />} quickLog={canEdit ? <QuickLog p={p} compact /> : undefined} />;
}
