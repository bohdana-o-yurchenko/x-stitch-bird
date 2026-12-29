"use client";

import type { StashItem } from "@/core/stash/stash";
import { BuyToolsView } from "./BuyToolsView";
import { ColourTableSection } from "./ColourTableSection";
import { Extras } from "./Extras";
import { FabricLineSection } from "./FabricLineSection";
import { EditColoursView, ExtraDialogView, MaterialsView, TakeDialogView } from "./MaterialsView";
import { useBuyTools } from "./useBuyTools";
import { useMaterials } from "./useMaterials";
import type { ProjectContext } from "./useProjectContext";

/** Copy and CSV of what this project has to buy. */
function BuyTools({ toBuy, stash, fileName }: { toBuy: Parameters<typeof useBuyTools>[0]; stash: StashItem[]; fileName: string }) {
  const b = useBuyTools(toBuy, new Map(stash.map((i) => [i.id, i])), fileName);
  return <BuyToolsView empty={b.empty} copied={b.copied} onCopy={b.copy} onDownload={b.download} />;
}

/** A project's materials: how ready they are, its fabric, floss and beads, what it has to get besides. */
export function MaterialsSection({ ctx, end, onStart, onKitted }: {
  ctx: ProjectContext;
  /** The right end of the tabs' line. */
  end: HTMLElement | null;
  /** Nothing to buy, not started: start stitching it. */
  onStart?: () => void;
  /** Everything gathered: kitting is over. */
  onKitted?: () => void;
}) {
  const { lib, pp, all, stash, canEdit, onNotice, patternCount } = ctx;
  const m = useMaterials(lib, pp, stash);
  const p = pp.project;
  return <MaterialsView pp={pp} canEdit={canEdit} m={m} end={end} onStart={onStart} onKitted={onKitted}
    fabricLine={(places) => <FabricLineSection lib={lib} pp={pp} all={all} stash={stash} canEdit={canEdit} mode={m.mode} onNotice={onNotice} patternCount={patternCount} buying={m.buying} way={places.way} />}
    renderTable={(kind, lines, places) => <ColourTableSection places={places} lib={lib} kind={kind} pp={{ ...pp, [kind === "floss" ? "threads" : "beads"]: lines }} all={all} stash={stash} canEdit={canEdit} filter={m.filter} onExtra={(ref, now) => m.setExtraFor({ ref, kind, now })} />}
    renderExtras={(places) => <Extras pp={pp} canEdit={canEdit} buying={m.buying} way={places.way} />}
    tools={m.toBuy && <BuyTools toBuy={m.toBuy} stash={stash} fileName={p.name} />}
    dialogs={<>
      {m.editing && p.needs && <EditColoursView own={m.own} needs={p.needs} onClose={() => m.setEditing(false)} onSave={m.saveNeeds} />}
      {m.taking && p.needs && <TakeDialogView own={m.own} kind={m.taking} onClose={() => m.setTaking(null)} onSave={(found) => m.take(m.taking!, found)} />}
      {m.extraFor && <ExtraDialogView kind={m.extraFor.kind} now={m.extraFor.now} onClose={() => m.setExtraFor(null)} onSave={(n) => m.saveExtra(m.extraFor!.ref, n)} />}
    </>} />;
}
