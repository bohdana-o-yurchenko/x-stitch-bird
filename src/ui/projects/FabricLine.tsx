"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { fabricName, fabricTitle } from "@/core/fabrics/fabrics";
import { bigEnough, piecesFor, type Plan, type ProjectPlan } from "@/core/projects/plan";
import { withFabric } from "@/core/projects/fabric";
import type { ProjectFabric } from "@/core/projects/projects";
import type { FabricStash, StashItem } from "@/core/stash/stash";
import { fabricById, ownFabrics } from "@/editor/fabrics";
import type { Library } from "@/editor/library";
import { projectsStore } from "@/editor/projects";
import { Icon } from "../common/Icon";
import { Modal, cx, ui } from "../common/widgets";
import { BASES, countsFor } from "@/core/calculator/fabric";
import type { BaseId } from "@/core/pattern/types";
import { BaseSwitch, CountSelect } from "../threads/FabricPick";
import { FabricPickDialog } from "../fabrics/FabricPickDialog";
import { projectNeeds } from "./needs";
import s from "./projects.module.css";
import { Button, Select } from "../kit";

const fabricOf = (ref: string) => fabricById(ref, ownFabrics.peek() ?? []);

/**
 * A project's fabric (SPEC §15.88): which one is needed — any real one, for this project alone; another count and what
 * it needs is worked out anew — and, from the stash, the piece: of that very fabric first, then similar ones.
 */
/** What a project is stitched on, for it alone (B42): fabric, a plastic canvas or a wooden blank, and its count. */
function BaseDialog({ base: was, count: wasCount, onSave, onClose }: { base: BaseId; count: number; onSave: (base: BaseId, count: number) => unknown; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [base, setBase] = useState(was);
  const [count, setCount] = useState(wasCount);
  return (
    <Modal title={t("baseTitle")} narrow onClose={onClose} testId="base-dialog" buttons={[
      { label: t("cancel") },
      { label: t("useBase"), primary: true, disabled: base === was && count === wasCount, onClick: async () => void (await onSave(base, count)) },
    ]}>
      <div className={s.baseForm}>
        <BaseSwitch value={base} onChange={(b) => {
          setBase(b);
          if (!countsFor(b).includes(count)) setCount(BASES[b].counts[0]!);
        }} />
        <CountSelect base={base} value={count} onChange={setCount} />
        <p className={ui.hint}>{t("baseHint")}</p>
      </div>
    </Modal>
  );
}

export function FabricLine({ lib, pp, all, stash, canEdit, onNotice }: { lib: Library; pp: ProjectPlan; all: Plan; stash: StashItem[]; canEdit: boolean; onNotice: (text: string) => void }) {
  const t = useTranslations("projectsPage");
  const tf = useTranslations("fabric");
  const p = pp.project, f = pp.fabric!, n = f.need;
  // the piece chosen: booked — or only chosen (a wished-for project books nothing), unless another project has it
  const chosen = f.piece ?? (p.fabric.piece && !all.pieces.has(p.fabric.piece) ? stash.find((x): x is FabricStash => x.id === p.fabric.piece && x.what === "fabric") : undefined) ?? null;
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  /** Chosen while a piece of another fabric is on its way for it: asked what to do with that piece. */
  const [asking, setAsking] = useState<{ fabric: Partial<ProjectFabric> | undefined } | null>(null);
  // (premobile P1: the old choices, written in the new shape — the page is reworked in P3)
  const asFabric = (f: Partial<ProjectFabric> | undefined): ProjectFabric => ({ ...(f ?? {}), from: f?.base ? "kit" : p.fabric.from === "own" ? "kit" : p.fabric.from });
  const change = async (chosenFabric: Partial<ProjectFabric> | undefined, keepPiece = false) => {
    const fabric = asFabric(chosenFabric);
    setBusy(true);
    const needs = await projectNeeds(lib, p, fabric);
    setBusy(false);
    if (!needs) return onNotice(t("needsFailed"));
    const piece = chosen, count = piece ? fabricOf(piece.ref)?.count : undefined;
    // a piece that doesn't fit any more is let go; a similar one stays, and it's said
    const fits = !!piece && (keepPiece || (bigEnough(needs.fabric, piece) && (piece.ref === needs.fabric.ref || count === needs.fabric.count || count === needs.fabric.count * 2)));
    await projectsStore.update(p.id, (q) => ({ ...withFabric(q, { ...fabric, ...(fits && q.fabric.piece ? { piece: q.fabric.piece } : {}) }), needs, ...(q.needsAt ? { needsAt: q.needsAt } : {}) }));
  };
  const choose = (fabric: Partial<ProjectFabric> | undefined) => (chosen?.ordered && chosen.ref !== fabric?.ref ? setAsking({ fabric }) : change(fabric));
  const [basing, setBasing] = useState(false);

  const same = (ref: string) => !n.ref || ref === n.ref;
  const fits = (ref: string) => ref === n.ref || [fabricOf(ref)?.count].some((c) => !!c && (c === n.count || c === n.count * 2));
  const free = piecesFor(n, stash, fits).filter((x) => !all.pieces.has(x.id) || all.pieces.get(x.id) === p.id);
  // the one chosen is always among them, whatever it is
  const pieces = chosen && !free.some((x) => x.id === chosen!.id) ? [chosen, ...free] : free;
  const exact = pieces.filter((x) => same(x.ref)), similar = pieces.filter((x) => !same(x.ref));
  const label = (x: FabricStash) => {
    const fabric = fabricOf(x.ref);
    return `${fabric ? fabricTitle(fabric) : ""} ${x.w} × ${x.h} ${t("cm")}`.trim();
  };
  const title = n.name ?? (n.base === "fabric" ? t("anyFabric", { count: n.count }) : t("baseCount", { base: tf(`base_${n.base}`), count: n.count }));
  const what = n.base !== "fabric" ? t("blank", { w: n.w, h: n.h }) : n.w ? t("fabricCut", { w: Math.ceil(n.w), h: Math.ceil(n.h), count: n.count }) : t("fabricCount", { count: n.count });
  return (
    <div className={s.fabricLine}>
      <span className={s.fabricWhat}><b>{title}</b><span>{busy ? t("recounting") : what}</span></span>
      {canEdit && (
        <span className={s.fileButtons}>
          <Button size="sm" disabled={busy} onClick={() => setPicking(true)} testId="project-fabric-pick">{t(n.ref ? "changeFabric" : "chooseFabric")}</Button>
          <Button size="sm" disabled={busy} onClick={() => setBasing(true)} testId="project-base">{t("otherBase")}</Button>
          {(p.fabric.ref || p.fabric.base || p.fabric.count !== undefined) && <Button variant="ghost" size="sm" disabled={busy} onClick={() => choose(undefined)} testId="project-fabric-reset">{t("fabricAsPattern")}</Button>}
        </span>
      )}
      {f.source === "stash" && (
        <>
          <Select label={t("piece")} value={chosen?.id ?? ""} disabled={!canEdit || busy} onChange={(v) => void projectsStore.update(p.id, (q) => ({ ...q, fabric: { ...q.fabric, piece: v || undefined } }))} testId="project-piece">
            <option value="">{t("noPiece")}</option>
            {exact.map((x) => <option key={x.id} value={x.id}>{label(x)}</option>)}
            {similar.length > 0 && <optgroup label={t("similarPieces")}>{similar.map((x) => <option key={x.id} value={x.id}>{label(x)}</option>)}</optgroup>}
          </Select>
          {chosen?.ordered && <span className={cx(s.word, s.wordComing)}><Icon name="truck" size={13} />{t("onItsWayWord")}</span>}
          {chosen && !same(chosen.ref) && <span className={cx(s.word, s.wordShort)} data-testid="other-fabric">{t("otherFabric")}</span>}
          {chosen && n.w > 0 && !bigEnough(n, chosen) && <span className={cx(s.word, s.wordShort)}>{t("pieceTooSmall")}</span>}
          {f.short && <span className={cx(s.word, s.wordShort)}>{free.length ? t("pickPiece") : t("noFittingPiece")}</span>}
        </>
      )}
      {picking && <FabricPickDialog count={n.count} current={n.ref} onClose={() => setPicking(false)} onPick={({ fabric, count }) => choose({ ref: fabric.id, name: fabricName(fabric), count })} />}
      {basing && <BaseDialog base={n.base} count={n.count} onClose={() => setBasing(false)}
        onSave={(base, count) => choose(base === "fabric" ? (count === n.count && n.ref && n.base === "fabric" ? p.fabric : { count }) : { base, count })} />}
      {asking && (
        <Modal title={t("orderedOther")} onClose={() => setAsking(null)} buttons={[
          { label: t("cancel") },
          { label: t("freePiece"), onClick: () => change(asking.fabric) },
          { label: t("keepPiece"), primary: true, onClick: () => change(asking.fabric, true) },
        ]}>
          <p>{t("orderedOtherBody", { piece: label(chosen!) })}</p>
        </Modal>
      )}
    </div>
  );
}
