"use client";

import type { PageMode } from "@/core/projects/materials";
import type { Plan, ProjectPlan } from "@/core/projects/plan";
import type { StashItem } from "@/core/stash/stash";
import type { Library } from "@/editor/library";
import { FabricCardView } from "./FabricCardView";
import { useExtras } from "./useExtras";
import { useFabricCard } from "./useFabricCard";

/** A project's fabric: which one is needed, and from the stash, the piece. */
export function FabricLineSection(props: {
  lib: Library; pp: ProjectPlan; all: Plan; stash: StashItem[]; canEdit: boolean; mode: PageMode; onNotice: (text: string) => void;
  /** The pattern's own count: where the project's differs, its strands are the pattern's (D1). */
  patternCount?: number;
  /** Only what's to buy is shown; `way`: where what's on its way goes. */
  buying: boolean;
  way: HTMLElement | null;
}) {
  const card = useFabricCard(props);
  const base = props.pp.extras.find((e) => e.kind === "base");
  const ex = useExtras(props.pp.project);
  const blank = base && props.canEdit && base.state !== "got" ? {
    bought: base.state === "get" ? () => void ex.setState(base, "got") : undefined,
    order: base.state === "get" ? () => void ex.setState(base, "ordered") : undefined,
    receive: base.state === "ordered" ? () => void ex.setState(base, "got") : undefined,
  } : undefined;
  return <FabricCardView card={card} canEdit={props.canEdit} buying={props.buying} way={props.way} blank={blank} />;
}
