"use client";

import type { Line, Plan } from "@/core/projects/plan";
import type { BeadNeed, Project, ThreadNeed } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import { ColourTableView } from "./ColourTableView";
import { SubDialog } from "./SubDialog";
import { useColourTable } from "./useColourTable";

/** A project's floss or beads table, and the stand-in dialog of its rows. */
export function ColourTableSection({ lib, kind, project, lines, all, canEdit, onExtra }: {
  lib: Library;
  kind: "floss" | "beads";
  project: Project;
  lines: Line<ThreadNeed | BeadNeed>[];
  all: Plan;
  canEdit: boolean;
  onExtra: (ref: string, now: number) => void;
}) {
  const c = useColourTable({ lib, kind, project, onExtra });
  return <ColourTableView kind={kind} project={project} lines={lines} all={all} canEdit={canEdit} flash={c.flash} labelOf={c.labelOf} rowActions={c.rowActions} onFlip={c.flip}
    subDialog={c.subFor && <SubDialog kind={kind} need={c.subFor} all={all} own={c.own} onClose={c.closeSub} onPick={c.pickSub} />} />;
}
