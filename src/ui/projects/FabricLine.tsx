"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { fabricName, fabricTitle } from "@/core/fabrics/fabrics";
import { BASES, LIMITS } from "@/core/calculator/fabric";
import { bigEnough, type Plan, type ProjectPlan } from "@/core/projects/plan";
import { NAME } from "@/core/text/limits";
import type { ProjectFabric } from "@/core/projects/projects";
import type { FabricStash, StashItem } from "@/core/stash/stash";
import type { BaseId } from "@/core/pattern/types";
import type { Library } from "@/editor/library";
import { Icon } from "../common/Icon";
import { Modal, cx, ui } from "../common/widgets";
import { BaseSwitch, CountSelect, NumberSetting } from "../common/base";
import { FabricPickDialog } from "../fabrics/FabricPickDialog";
import s from "./projects.module.css";
import { Button, ButtonGroup, GroupItem, Select, Tag, TextField } from "../kit";
import { fabricOf, useFabricLine, useFabricTitle, type BaseChoice } from "./useFabricLine";

/** What a project is stitched on, for it alone (B42): fabric, a plastic canvas or a wooden blank, its count and thickness. */
function BaseDialog({ fabric, base: was, count: wasCount, onSave, onClose }: { fabric: ProjectFabric; base: BaseId; count: number; onSave: (b: BaseChoice) => unknown; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [base, setBase] = useState(was);
  const [count, setCount] = useState(wasCount);
  const [thickness, setThickness] = useState<number | null>(fabric.thickness ?? null);
  const [from, setFrom] = useState<"kit" | "own">(fabric.from === "own" ? "own" : "kit");
  const [label, setLabel] = useState(fabric.label ?? "");
  const blank = base !== "fabric";
  const changed = base !== was || count !== wasCount || thickness !== (fabric.thickness ?? null) || (blank && (from !== (fabric.from === "own" ? "own" : "kit") || (from === "own" && label.trim() !== (fabric.label ?? ""))));
  return (
    <Modal title={t("baseTitle")} narrow onClose={onClose} testId="base-dialog" buttons={[
      { label: t("cancel") },
      { label: t("useBase"), primary: true, disabled: !changed, onClick: async () => void (await onSave({ base, count, ...(thickness !== null ? { thickness } : {}), from: blank ? from : "kit", ...(blank && from === "own" ? { label } : {}) })) },
    ]}>
      <div className={s.baseForm}>
        <BaseSwitch size="md" value={base} onChange={(b) => {
          setBase(b);
          setThickness(null);
          if (!BASES[b].counts.includes(count)) setCount(BASES[b].counts[0]!);
        }} />
        <CountSelect size="md" base={base} value={count} onChange={setCount} />
        <NumberSetting size="md" label={t("baseThickness")} unit="mm" value={thickness ?? BASES[base].thickness} step={0.1} limits={LIMITS.thickness} testId="base-thickness" onChange={setThickness} />
        {blank && (
          <>
            <ButtonGroup label={t("baseFrom")} testId="base-from">
              <GroupItem on={from === "kit"} onClick={() => setFrom("kit")} testId="base-kit">{t("baseKit")}</GroupItem>
              <GroupItem on={from === "own"} onClick={() => setFrom("own")} testId="base-own">{t("baseOwn")}</GroupItem>
            </ButtonGroup>
            {from === "own" && <TextField size="md" aria-label={t("baseLabel")} placeholder={t("baseLabel")} maxLength={NAME} value={label} onChange={setLabel} testId="base-label" />}
          </>
        )}
        <p className={ui.hint}>{t("baseHint")}</p>
      </div>
    </Modal>
  );
}

/**
 * A project's fabric (SPEC §15.88): which one is needed — any real one, for this project alone; another count or base,
 * and what it needs is worked out anew — and, from the stash, the piece: it *is* its fabric (premobile §1.3).
 */
export function FabricLine({ lib, pp, all, stash, canEdit, onNotice, patternCount }: {
  lib: Library; pp: ProjectPlan; all: Plan; stash: StashItem[]; canEdit: boolean; onNotice: (text: string) => void;
  /** The pattern's own count: where the project's differs, its strands are the pattern's (D1). */
  patternCount?: number;
}) {
  const t = useTranslations("projectsPage");
  const tf = useTranslations("fabric");
  const line = useFabricLine({ lib, pp, all, stash, onNotice });
  const { p, f, n, chosen, choices, busy } = line;
  const titleOf = useFabricTitle();
  const [picking, setPicking] = useState(false);
  const [basing, setBasing] = useState(false);
  const label = (x: FabricStash) => {
    const fabric = fabricOf(x.ref);
    return `${fabric ? fabricTitle(fabric) : ""} ${x.w} × ${x.h} ${t("cm")}`.trim();
  };
  const option = (x: FabricStash) => <option key={x.id} value={x.id}>{label(x)}</option>;
  const changed = !!(p.fabric.ref || p.fabric.base || p.fabric.count !== undefined || p.fabric.thickness !== undefined);
  const what = n.base !== "fabric" ? t("blank", { w: n.w, h: n.h }) : n.w ? t("fabricCut", { w: Math.ceil(n.w), h: Math.ceil(n.h), count: n.count }) : t("fabricCount", { count: n.count });
  const ownState = f.source === "own" ? (p.fabric.state ?? "get") : null;
  const hint = p.needs?.manual && changed ? t("notRecounted") : p.fabric.count !== undefined && patternCount !== undefined && p.fabric.count !== patternCount ? t("patternStrands") : null;
  return (
    <div className={s.fabricLine}>
      <span className={s.fabricWhat}>
        <b>{p.fabric.label ?? titleOf(n)}</b>
        <span>{busy ? t("recounting") : what}</span>
        {hint && <span className={ui.hint} data-testid="fabric-hint">{hint}</span>}
      </span>
      {ownState && <Tag tone={ownState === "got" ? "success" : ownState === "ordered" ? "accent" : "danger"} testId="fabric-state">{t(ownState === "got" ? "checkGot" : ownState === "ordered" ? "checkOrdered" : "toGetTitle")}</Tag>}
      {canEdit && (
        <span className={s.fileButtons}>
          <Button size="sm" disabled={busy} onClick={() => setPicking(true)} testId="project-fabric-pick">{t(n.ref ? "changeFabric" : "chooseFabric")}</Button>
          <Button size="sm" disabled={busy} onClick={() => setBasing(true)} testId="project-base">{t("otherBase")}</Button>
          {changed && <Button variant="ghost" size="sm" disabled={busy} onClick={() => void line.reset()} testId="project-fabric-reset">{t("fabricAsPattern")}</Button>}
        </span>
      )}
      {f.source === "stash" && (
        <>
          <Select label={t("piece")} value={chosen?.id ?? ""} disabled={!canEdit || busy} onChange={(v) => void line.pick(v)} testId="project-piece">
            <option value="">{t("noPiece")}</option>
            {choices.same.map(option)}
            {choices.sameCount.length > 0 && <optgroup label={t("piecesSameCount")}>{choices.sameCount.map(option)}</optgroup>}
            {choices.other.length > 0 && <optgroup label={t("piecesOther")}>{choices.other.map(option)}</optgroup>}
          </Select>
          {chosen?.ordered && <span className={cx(s.word, s.wordComing)}><Icon name="truck" size={13} />{t("onItsWayWord")}</span>}
          {chosen && n.w > 0 && !bigEnough(n, chosen) && <span className={cx(s.word, s.wordShort)}>{t("pieceTooSmall")}</span>}
          {f.short && <span className={cx(s.word, s.wordShort)}>{line.free ? t("pickPiece") : t("noFittingPiece")}</span>}
        </>
      )}
      {picking && <FabricPickDialog count={n.count} current={n.ref} onClose={() => setPicking(false)} onPick={({ fabric, count }) => void line.choose({ ref: fabric.id, name: fabricName(fabric), count })} />}
      {basing && <BaseDialog fabric={p.fabric} base={n.base} count={n.count} onClose={() => setBasing(false)} onSave={line.setBase} />}
      {line.over && (
        <Modal title={t("overTitle")} narrow onClose={line.dismiss} testId="over-dialog" buttons={[
          { label: t("cancel") },
          { label: t("overOne"), onClick: () => line.pickOver(false), testId: "over-one" },
          { label: t("overTwo"), primary: true, onClick: () => line.pickOver(true), testId: "over-two" },
        ]}>
          <p>{label(line.over.piece)} — {tf("count")}: {line.over.fabric.count} → {line.over.fabric.count / 2}</p>
          <p className={ui.hint}>{t("overHint")}</p>
        </Modal>
      )}
      {line.asking && chosen && (
        <Modal title={t("orderedOther")} onClose={line.dismiss} buttons={[
          { label: t("cancel") },
          { label: t("freePiece"), onClick: () => line.answer(false) },
          { label: t("keepPiece"), primary: true, onClick: () => line.answer(true) },
        ]}>
          <p>{t("orderedOtherBody", { piece: label(chosen) })}</p>
        </Modal>
      )}
    </div>
  );
}
