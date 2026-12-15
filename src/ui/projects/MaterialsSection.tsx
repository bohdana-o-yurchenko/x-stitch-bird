"use client";

import type { Plan, ProjectPlan } from "@/core/projects/plan";
import type { StashItem } from "@/core/stash/stash";
import type { Library } from "@/editor/library";
import { ColourTableSection } from "./ColourTableSection";
import { Extras } from "./Extras";
import { FabricLine } from "./FabricLine";
import { EditColoursView, ExtraDialogView, MaterialsView, TakeDialogView } from "./MaterialsView";
import { useMaterials } from "./useMaterials";

/** A project's materials: its fabric, floss and beads, what is to get. */
export function MaterialsSection({ lib, pp, all, stash, canEdit, onNotice, patternCount }: { lib: Library; pp: ProjectPlan; all: Plan; stash: StashItem[]; canEdit: boolean; onNotice: (text: string) => void; patternCount?: number }) {
  const m = useMaterials(lib, pp);
  const p = pp.project;
  return <MaterialsView pp={pp} canEdit={canEdit} summary={m.summary} onSource={m.setSource} onTake={m.setTaking} onEditColours={() => m.setEditing(true)}
    fabricLine={<FabricLine lib={lib} pp={pp} all={all} stash={stash} canEdit={canEdit} onNotice={onNotice} patternCount={patternCount} />}
    renderTable={(kind, lines) => <ColourTableSection lib={lib} kind={kind} project={p} lines={lines} all={all} canEdit={canEdit} onExtra={(ref, now) => m.setExtraFor({ ref, kind, now })} />}
    extras={<Extras pp={pp} canEdit={canEdit} />}
    dialogs={<>
      {m.editing && p.needs && <EditColoursView own={m.own} needs={p.needs} onClose={() => m.setEditing(false)} onSave={m.saveNeeds} />}
      {m.taking && p.needs && <TakeDialogView own={m.own} kind={m.taking} onClose={() => m.setTaking(null)} onSave={(found) => m.take(m.taking!, found)} />}
      {m.extraFor && <ExtraDialogView kind={m.extraFor.kind} now={m.extraFor.now} onClose={() => m.setExtraFor(null)} onSave={(n) => m.saveExtra(m.extraFor!.ref, n)} />}
    </>} />;
}
