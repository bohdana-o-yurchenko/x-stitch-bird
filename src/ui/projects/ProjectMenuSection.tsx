"use client";

import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { FocusFullDialog } from "./FocusFullDialog";
import { LinkDesignDialog } from "./LinkDesignDialog";
import { ProjectMenuView } from "./ProjectMenuView";
import { useFocus } from "./useFocus";
import { useProjectMenu, type QueueMove } from "./useProjectMenu";

/** ⋯ of a project — the same menu on its card and its page. */
export function ProjectMenuSection({ project, canEdit, onDeleted, onNotice, lib, patterns, move, withFocus }: {
  project: Project;
  lib: Library;
  /** The account's patterns, to link one to a project that has none. */
  patterns: PatternSummary[] | null;
  canEdit: boolean;
  onDeleted?: () => void;
  onNotice: (text: string) => void;
  /** Its moves in the queue, on the list. */
  move?: QueueMove;
  /** On the list: ★ is in ⋯ too, and Delete… */
  withFocus?: boolean;
}) {
  const f = useFocus(project, canEdit, onNotice);
  const focus = withFocus && canEdit && f.shown ? { on: f.on, toggle: () => void f.toggle() } : undefined;
  const m = useProjectMenu({ project, canEdit, onDeleted, onNotice, lib, patterns, move, focus, inList: withFocus });
  return (<>
    <ProjectMenuView name={project.name} items={m.items} dialog={m.dialog} onClose={m.closeDialog} onDelete={m.remove}
      linkDialog={m.dialog === "link" && patterns && <LinkDesignDialog lib={lib} patterns={patterns} onLink={m.link} onClose={m.closeDialog} />} />
    {f.full && <FocusFullDialog name={project.name} others={f.inFocus()} onClose={f.closeFull} onReplace={f.replace} />}
  </>);
}
