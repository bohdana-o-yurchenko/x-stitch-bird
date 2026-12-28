"use client";

import type { ReactNode } from "react";
import type { Project, Status } from "@/core/projects/projects";
import type { ProjectPlan } from "@/core/projects/plan";
import type { StashItem } from "@/core/stash/stash";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { ProjectHeadView } from "./ProjectHeadView";
import { ProjectInfoSection } from "./ProjectInfoSection";
import { ProjectMenuSection } from "./ProjectMenuSection";
import { StarButtonSection } from "./StarButtonSection";
import { useProjectHead } from "./useProjectHead";
import type { ProjectPicture } from "./useProjectPicture";

/** The panel and the name of a project's page. */
export function ProjectHeadSection({ p, pp, pattern, picture, canEdit, open, stash, lib, patterns, onNotice, onPhoto, onSetStatus, children }: {
  p: Project;
  pp: ProjectPlan | undefined;
  pattern: PatternSummary | undefined;
  picture: ProjectPicture;
  canEdit: boolean;
  open: boolean;
  stash: ReadonlyMap<string, StashItem> | null;
  lib: Library;
  patterns: PatternSummary[] | null;
  onNotice: (text: string) => void;
  onPhoto: () => void;
  onSetStatus: (st: Status) => void;
  /** Under the name, beside the panel. */
  children: ReactNode;
}) {
  const h = useProjectHead({ p, pp, open, stash, patterns });
  return <ProjectHeadView p={p} picture={picture} canEdit={canEdit} place={pp?.place} patternNote={!!pattern && h.stitchOnly}
    info={<ProjectInfoSection p={p} pattern={pattern} canEdit={canEdit} sums={h.sums} />}
    star={<StarButtonSection p={p} canEdit={canEdit} onNotice={onNotice} />}
    menu={<ProjectMenuSection project={p} canEdit={canEdit} onNotice={onNotice} onDeleted={h.afterDelete} lib={lib} patterns={patterns} />}
    onPhoto={onPhoto} onSetStatus={onSetStatus} onRename={h.rename} onMaker={h.setMaker} makers={h.makers}>{children}</ProjectHeadView>;
}
