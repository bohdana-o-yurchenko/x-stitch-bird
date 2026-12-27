"use client";

import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { LinkDesignDialog } from "./LinkDesignDialog";
import { ProjectMenuView } from "./ProjectMenuView";
import { useProjectMenu, type QueueMove } from "./useProjectMenu";

/** ⋯ of a project — the same menu on its card and its page. */
export function ProjectMenuSection({ project, canEdit, onDeleted, onNotice, lib, patterns, move }: {
  project: Project;
  lib: Library;
  /** The account's patterns, to link one to a project that has none. */
  patterns: PatternSummary[] | null;
  canEdit: boolean;
  onDeleted?: () => void;
  onNotice: (text: string) => void;
  /** Its moves in the queue, on the list. */
  move?: QueueMove;
}) {
  const m = useProjectMenu({ project, canEdit, onDeleted, onNotice, lib, patterns, move });
  return <ProjectMenuView name={project.name} items={m.items} dialog={m.dialog} onClose={m.closeDialog} onDelete={m.remove}
    linkDialog={m.dialog === "link" && patterns && <LinkDesignDialog lib={lib} patterns={patterns} onLink={m.link} onClose={m.closeDialog} />} />;
}
