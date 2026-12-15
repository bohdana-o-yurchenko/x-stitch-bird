"use client";

import type { Extra } from "@/core/projects/extras";
import type { ProjectPlan } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";
import { useFlash } from "./changes";
import { AddExtraView, ExtraBuyButtonsView, ExtraBuyMenuView, ExtraRowsView, ExtrasView } from "./ExtrasView";
import { useAddExtra } from "./useAddExtra";
import { extraKey, useExtras } from "./useExtras";

/** A project's things to get, as a table. */
export function ExtraRows({ p, extras, canEdit }: { p: Project; extras: readonly Extra[]; canEdit: boolean }) {
  const ex = useExtras(p);
  const flashing = useFlash();
  return <ExtraRowsView extras={extras} canEdit={canEdit} nameOf={ex.nameOf} flashing={(e) => flashing.has(extraKey(p, e))} onState={(e, state) => void ex.setState(e, state)} onRename={ex.rename} onRemove={(e) => void ex.remove(e)} />;
}

/** What to buy: *Bought* (got it) and *Ordered* while to get, *Received* while on its way; `onGot` once it's got. */
export function ExtraBuyButtons({ p, extra: e, onGot }: { p: Project; extra: Extra; onGot: () => void }) {
  const ex = useExtras(p);
  const got = async () => {
    if (await ex.setState(e, "got")) onGot();
  };
  return <ExtraBuyButtonsView state={e.state} onGot={() => void got()} onOrder={() => void ex.setState(e, "ordered")} />;
}

/** Its ⋯ there: not ordered after all; a checklist item removed. */
export function ExtraBuyMenu({ p, extra: e, name }: { p: Project; extra: Extra; name: string }) {
  const ex = useExtras(p);
  return <ExtraBuyMenuView extra={e} name={name} onNotOrdered={() => void ex.setState(e, "get")} onRemove={() => void ex.remove(e)} />;
}

function AddRow({ p }: { p: Project }) {
  const a = useAddExtra(p);
  return <AddExtraView text={a.text} busy={a.busy} onText={a.setText} onAdd={() => void a.add()} />;
}

/** A project's "To get" card (after its materials): its checklist — a blank of its own is a row of its fabric. */
export function Extras({ pp, canEdit }: { pp: ProjectPlan; canEdit: boolean }) {
  const p = pp.project;
  const items = pp.extras.filter((e) => e.kind === "item");
  // read only with nothing in it: nothing to show
  if (!canEdit && !items.length) return null;
  return <ExtrasView empty={!items.length} rows={<ExtraRows p={p} extras={items} canEdit={canEdit} />} addRow={canEdit ? <AddRow p={p} /> : null} />;
}
