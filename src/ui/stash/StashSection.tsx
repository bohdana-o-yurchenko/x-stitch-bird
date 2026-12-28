"use client";

import { useState } from "react";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { FabricLine, Line, Plan, ProjectPlan } from "@/core/projects/plan";
import type { BeadNeed, ThreadNeed } from "@/core/projects/projects";
import { amountParts, beadUnit, DEFAULT_PRECIOSA_SIZE, emptyBead, emptyThread, type BeadStash, type FabricStash, type PreciosaSize, type StashItem, type ThreadStash } from "@/core/stash/stash";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { useProjectPicture } from "../projects/useProjectPicture";
import { BuyActions } from "./StashManager";
import { FabricToBuy } from "./ShopControls";
import { ColourProjectsView, FabricPiecesView, FabricProjectsView, FabricProjectUseView, ProjectUseView, NoteFieldView, StashNoteView, StashSectionView } from "./StashSectionView";
import { ColourStockView, PreciosaStockView, type NeedMeter } from "./ColourStockView";
import { useNeedMeter } from "./useNeedMeter";
import { useItemNote, useNotes } from "./useNotes";
import { useColourSteps, useFabricPieces, usePreciosaSteps, useStashPlan, useStashSection } from "./useStashSection";

export { useStashShort } from "./useStashSection";

/**
 * "My stash" in a colour's or fabric's panel (SPEC §15.70): the logic is in `useStashSection.ts`, the looks in
 * `StashSectionView.tsx`. Read-only without the stitching role (§15.79).
 */
export function StashSection({ refId, entry, kind, label = "" }: { refId: string; entry?: ColorEntry; kind: "thread" | "bead" | "fabric"; /** A fabric's name, for the toasts. */ label?: string }) {
  // (changes that haven't reached the account yet are the sync status's to say — B68 §13.2)
  const st = useStashSection(refId);
  const { waiting, mine, plan } = st;
  if (st.level === "none" && !waiting) return null;
  const canEdit = st.canEdit || waiting;
  return <StashSectionView waiting={waiting} canEdit={canEdit} items={st.items} failed={st.failed} onRetry={st.reload} titled={kind === "fabric"}
    body={kind === "fabric" ? <FabricPieces refId={refId} label={label} pieces={mine as FabricStash[]} canEdit={canEdit} plan={plan} />
      : <ColourAmounts refId={refId} kind={kind} entry={entry} mine={mine} plan={plan} canEdit={canEdit} amount={st.amount} />}
    note={<NoteField what={kind} refId={refId} canEdit={canEdit} />}
    buy={kind !== "fabric" && canEdit && entry && <BuyActions entry={entry} kind={kind} />} />;
}

/** How much of a colour or bead there is, and what the projects need of it. */
function ColourAmounts({ refId, kind, entry, mine, plan, canEdit, amount }: { refId: string; kind: "thread" | "bead"; entry?: ColorEntry; mine: StashItem[]; plan: Plan | null; canEdit: boolean; amount: (i: ThreadStash | BeadStash) => string }) {
  const meter = useNeedMeter(kind, entry, mine, plan);
  if (kind === "bead" && entry && beadUnit(entry) === "weight") return <PreciosaSizes refId={refId} entry={entry} entries={mine as BeadStash[]} meter={meter} canEdit={canEdit} amount={amount} />;
  const item = (mine[0] as ThreadStash | BeadStash | undefined) ?? (kind === "thread" ? emptyThread(refId) : emptyBead(refId));
  return <Steps item={item} entry={entry} meter={meter} canEdit={canEdit} amount={amount} />;
}

function Steps({ item, entry, meter, canEdit, amount, label }: { item: ThreadStash | BeadStash; entry?: ColorEntry; meter: NeedMeter | null; canEdit: boolean; amount: (i: ThreadStash | BeadStash) => string; label?: string }) {
  const st = useColourSteps(entry, item);
  const some = amountParts(item).length > 0;
  // the biggest first, taking as adding
  return <ColourStockView label={label} said={some ? amount(item) : ""} some={some} meter={meter} canEdit={canEdit} take={[...st.take].reverse()} add={st.add} onRemoveAll={st.removeAll} />;
}

/** The colour's or fabric's note: the thing as a whole, in the stash or not. */
function NoteField({ what, refId, canEdit }: { what: "thread" | "bead" | "fabric"; refId: string; canEdit: boolean }) {
  const n = useItemNote(what, refId);
  return <NoteFieldView note={n.note} ready={n.ready} canEdit={canEdit} onSave={n.save} />;
}

function PreciosaSizes({ refId, entry, entries, meter, canEdit, amount }: { refId: string; entry: ColorEntry; entries: BeadStash[]; meter: NeedMeter | null; canEdit: boolean; amount: (i: ThreadStash | BeadStash) => string }) {
  const steps = usePreciosaSteps(entry);
  const [size, setSize] = useState<PreciosaSize>(DEFAULT_PRECIOSA_SIZE);
  const adding = entries.find((e) => e.size === size) ?? emptyBead(refId, size);
  return <PreciosaStockView entries={entries} size={size} onSize={setSize} canEdit={canEdit} meter={meter} add={steps(adding).add}
    renderEntry={(e, label, first) => <Steps key={e.id} item={e} entry={entry} meter={first} canEdit={canEdit} amount={amount} label={label} />} />;
}

function FabricPieces({ refId, label, pieces, canEdit, plan }: { refId: string; label: string; pieces: FabricStash[]; canEdit: boolean; plan: Plan | null }) {
  const f = useFabricPieces(refId, plan);
  return <FabricPiecesView pieces={pieces} canEdit={canEdit} plan={plan} f={f} toBuy={<FabricToBuy refId={refId} label={label} canEdit={canEdit} stacked />}
 />;
}

/** The stash in a line, for designing (SPEC §15.79): "у запасах: 3 мотки · відкладено 16 м · вільно 8 м". */
export function StashNote({ refId, kind }: { refId: string; kind: "thread" | "bead" | "fabric" }) {
  const st = useStashSection(refId);
  const notes = useNotes();
  const { mine } = st;
  if (st.level === "none" || !st.items) return null;
  if (!mine.some((i) => i.what !== "fabric" || !i.ordered)) return null;
  return <StashNoteView refId={refId} kind={kind} mine={mine} plan={st.plan} amount={st.amount} note={notes.byRef.get(refId) ?? ""} />;
}

/** The projects a colour is in (SPEC §15.78), stitching (§15.79). */
export function ColourProjects({ refId, kind, lib, patternOf }: { refId: string; kind: "thread" | "bead"; lib: Library; patternOf: (id: string) => PatternSummary | undefined }) {
  const st = useStashPlan();
  return <ColourProjectsView refId={refId} kind={kind} plan={st.plan} failed={st.failed} onRetry={st.reload}
    renderUse={(pp, l, n) => <ProjectUse key={pp.project.id} refId={refId} pp={pp} l={l} n={n} lib={lib} pattern={pp.project.patternId ? patternOf(pp.project.patternId) : undefined} />} />;
}

/** The projects a fabric is on (SPEC §15.78), stitching. */
export function FabricProjects({ refId, lib, patternOf }: { refId: string; lib: Library; patternOf: (id: string) => PatternSummary | undefined }) {
  const st = useStashPlan();
  return <FabricProjectsView refId={refId} plan={st.plan} failed={st.failed} onRetry={st.reload}
    renderUse={(pp, l, size) => <FabricProjectUse key={pp.project.id} pp={pp} l={l} size={size} lib={lib} pattern={pp.project.patternId ? patternOf(pp.project.patternId) : undefined} />} />;
}

function FabricProjectUse({ pp, l, size, lib, pattern }: { pp: ProjectPlan; l: FabricLine; size: string; lib: Library; pattern: PatternSummary | undefined }) {
  return <FabricProjectUseView pp={pp} l={l} size={size} pic={useProjectPicture(lib, pp.project, pattern)} />;
}

function ProjectUse({ refId, pp, l, n, lib, pattern }: { refId: string; pp: ProjectPlan; l: Line<ThreadNeed | BeadNeed>; n: (v: number) => string; lib: Library; pattern: PatternSummary | undefined }) {
  return <ProjectUseView refId={refId} pp={pp} l={l} n={n} pic={useProjectPicture(lib, pp.project, pattern)} />;
}
