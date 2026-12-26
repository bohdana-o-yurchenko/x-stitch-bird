"use client";

import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { LinkDesignDialog } from "./LinkDesignDialog";
import { ProjectMenuView } from "./ProjectMenuView";
import { useProjectMenu } from "./useProjectMenu";

/** ⋯ of a project — the same menu on its card and its page. */
export function ProjectMenuSection({ project, canEdit, onDeleted, onNotice, lib, patterns, touch }: {
  project: Project;
  lib: Library;
  /** The account's patterns, to link one to a project that has none. */
  patterns: PatternSummary[] | null;
  canEdit: boolean;
  /** A touch target (phones and tablets): the ⋯ and its items at 48 px. */
  touch?: boolean;
  onDeleted?: () => void;
  onNotice: (text: string) => void;
}) {
  const m = useProjectMenu({ project, canEdit, onDeleted, onNotice, lib, patterns });
  return <ProjectMenuView name={project.name} items={m.items} touch={touch} dialog={m.dialog} onClose={m.closeDialog} onDelete={m.remove}
    linkDialog={m.dialog === "link" && patterns && <LinkDesignDialog lib={lib} patterns={patterns} onLink={m.link} onClose={m.closeDialog} />} />;
}
