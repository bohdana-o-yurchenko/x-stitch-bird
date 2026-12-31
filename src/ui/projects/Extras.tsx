"use client";

import type { Extra } from "@/core/projects/extras";
import type { ProjectPlan } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";
import { AddExtraView, ExtraRowsView, ExtrasView } from "./ExtrasView";
import { useAddExtra } from "./useAddExtra";
import { useExtras } from "./useExtras";

function ExtraRows({ p, extras, canEdit, buying, way }: { p: Project; extras: readonly Extra[]; canEdit: boolean; buying: boolean; way: HTMLElement | null }) {
  const ex = useExtras(p);
  return <ExtraRowsView extras={extras} canEdit={canEdit} buying={buying} way={way} nameOf={ex.nameOf} onState={(e, state) => void ex.setState(e, state)} buttons={ex.buttons} onRename={ex.rename} onRemove={(e) => void ex.remove(e)} />;
}

function AddRow({ p }: { p: Project }) {
  const a = useAddExtra(p);
  return <AddExtraView text={a.text} busy={a.busy} onText={a.setText} onAdd={() => void a.add()} />;
}

/**
 * A project's "To get" (after its materials): its checklist — a blank of its own is a row of its fabric. `buying`:
 * only what's still to get or on its way, as the materials above it.
 */
export function Extras({ pp, canEdit, buying, way }: { pp: ProjectPlan; canEdit: boolean; buying: boolean; way: HTMLElement | null }) {
  const p = pp.project;
  const items = pp.extras.filter((e) => e.kind === "item"), shown = buying ? items.filter((e) => e.state !== "got") : items;
  // read only with nothing in it: nothing to show
  if (!canEdit && !items.length) return null;
  return <ExtrasView empty={!items.length} hidden={buying && shown.every((e) => e.state === "ordered")}
    rows={shown.length > 0 && <ExtraRows p={p} extras={shown} canEdit={canEdit} buying={buying} way={way} />} addRow={canEdit && !buying ? <AddRow p={p} /> : null} />;
}
