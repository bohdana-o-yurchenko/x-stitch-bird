"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { fabricName, fabricTitle } from "@/core/fabrics/fabrics";
import { bigEnough, piecesFor, type Plan, type ProjectPlan } from "@/core/projects/plan";
import type { ProjectFabric } from "@/core/projects/projects";
import type { FabricStash, StashItem } from "@/core/stash/stash";
import { fabricById, ownFabrics } from "@/editor/fabrics";
import type { Library } from "@/editor/library";
import { projectsStore } from "@/editor/projects";
import { Icon } from "../common/Icon";
import { Modal, cx, ui } from "../common/widgets";
import { FabricPickDialog } from "../fabrics/FabricPickDialog";
import { projectNeeds } from "./needs";
import s from "./projects.module.css";

const fabricOf = (ref: string) => fabricById(ref, ownFabrics.peek() ?? []);

/**
 * A project's fabric (SPEC §15.88): which one is needed — any real one, for this project alone; another count and what
 * it needs is worked out anew — and, from the stash, the piece: of that very fabric first, then similar ones.
 */
export function FabricLine({ lib, pp, all, stash, canEdit, onNotice }: { lib: Library; pp: ProjectPlan; all: Plan; stash: StashItem[]; canEdit: boolean; onNotice: (text: string) => void }) {
  const t = useTranslations("projectsPage");
  const p = pp.project, f = pp.fabric!, n = f.need;
  // the piece chosen: booked — or only chosen (a wished-for project books nothing), unless another project has it
  const chosen = f.piece ?? (p.piece && !all.pieces.has(p.piece) ? stash.find((x): x is FabricStash => x.id === p.piece && x.what === "fabric") : undefined) ?? null;
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  /** Chosen while a piece of another fabric is on its way for it: asked what to do with that piece. */
  const [asking, setAsking] = useState<{ fabric: ProjectFabric | undefined } | null>(null);
  const change = async (fabric: ProjectFabric | undefined, keepPiece = false) => {
    setBusy(true);
    const needs = await projectNeeds(lib, p, fabric);
    setBusy(false);
    if (!needs) return onNotice(t("needsFailed"));
    const piece = chosen, count = piece ? fabricOf(piece.ref)?.count : undefined;
    // a piece that doesn't fit any more is let go; a similar one stays, and it's said
    const fits = !!piece && (keepPiece || (bigEnough(needs.fabric, piece) && (piece.ref === needs.fabric.ref || count === needs.fabric.count || count === needs.fabric.count * 2)));
    await projectsStore.update(p.id, (q) => ({ ...q, fabric, needs, ...(q.piece && !fits ? { piece: undefined } : {}) }));
  };
  const choose = (fabric: ProjectFabric | undefined) => (chosen?.ordered && chosen.ref !== fabric?.ref ? setAsking({ fabric }) : void change(fabric));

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
  const what = n.base !== "fabric" ? t("blank", { w: n.w, h: n.h }) : n.w ? t("fabricCut", { w: Math.ceil(n.w), h: Math.ceil(n.h), count: n.count }) : t("fabricCount", { count: n.count });
  return (
    <div className={s.fabricLine}>
      <span className={s.fabricWhat}><b>{n.name ?? t("anyFabric", { count: n.count })}</b><span>{busy ? t("recounting") : what}</span></span>
      {canEdit && n.base === "fabric" && (
        <span className={s.fileButtons}>
          <button type="button" className={cx(ui.btn, ui.sm)} disabled={busy} onClick={() => setPicking(true)} data-testid="project-fabric-pick">{t(n.ref ? "changeFabric" : "chooseFabric")}</button>
          {p.fabric && <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} disabled={busy} onClick={() => choose(undefined)} data-testid="project-fabric-reset">{t("fabricAsPattern")}</button>}
        </span>
      )}
      {f.source === "stash" && (
        <>
          <select className={ui.input} aria-label={t("piece")} value={chosen?.id ?? ""} disabled={!canEdit || busy} onChange={(e) => void projectsStore.update(p.id, { piece: e.target.value || undefined })} data-testid="project-piece">
            <option value="">{t("noPiece")}</option>
            {exact.map((x) => <option key={x.id} value={x.id}>{label(x)}</option>)}
            {similar.length > 0 && <optgroup label={t("similarPieces")}>{similar.map((x) => <option key={x.id} value={x.id}>{label(x)}</option>)}</optgroup>}
          </select>
          {chosen?.ordered && <span className={cx(s.word, s.wordComing)}><Icon name="truck" size={13} />{t("onItsWayWord")}</span>}
          {chosen && !same(chosen.ref) && <span className={cx(s.word, s.wordShort)} data-testid="other-fabric">{t("otherFabric")}</span>}
          {chosen && n.w > 0 && !bigEnough(n, chosen) && <span className={cx(s.word, s.wordShort)}>{t("pieceTooSmall")}</span>}
          {f.short && <span className={cx(s.word, s.wordShort)}>{free.length ? t("pickPiece") : t("noFittingPiece")}</span>}
        </>
      )}
      {picking && <FabricPickDialog count={n.count} current={n.ref} onClose={() => setPicking(false)} onPick={({ fabric, count }) => choose({ ref: fabric.id, name: fabricName(fabric), count })} />}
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
