"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { fabricName } from "@/core/fabrics/fabrics";
import { BASES, LIMITS } from "@/core/calculator/fabric";
import { NAME } from "@/core/text/limits";
import type { ProjectFabric } from "@/core/projects/projects";
import type { BaseId } from "@/core/pattern/types";
import { Link } from "@/i18n/navigation";
import { Modal, cx, ui } from "../common/widgets";
import { StateCell } from "../common/StateCell";
import { BaseSwitch, CountSelect, NumberSetting } from "../common/base";
import { FabricPickDialog } from "../fabrics/FabricPickDialog";
import s from "./projects.module.css";
import m from "./materials.module.css";
import { Button, ButtonGroup, GroupItem, RowMenu, Select, SourceChip, TextField } from "../kit";
import type { BaseChoice } from "./useFabricLine";
import type { useFabricCard } from "./useFabricCard";

/**
 * Another base for this project alone (B42): a plastic canvas or a wooden blank, its count and thickness — never fabric
 * (a fabric is chosen with Change fabric…, the pattern's with As in the pattern).
 */
function BaseDialog({ fabric, base: was, count: wasCount, onSave, onClose }: {
  fabric: ProjectFabric; base: BaseId; count: number;
  onSave: (b: BaseChoice) => unknown; onClose: () => void;
}) {
  const t = useTranslations("projectsPage"), tf = useTranslations("fabric");
  // on fabric now: a blank to start with, of its usual thickness
  const onFabric = was === "fabric";
  const [base, setBase] = useState<BaseId>(onFabric ? "plastic" : was);
  const [count, setCount] = useState(wasCount);
  const [thickness, setThickness] = useState<number | null>(onFabric ? null : (fabric.thickness ?? null));
  const [from, setFrom] = useState<"kit" | "own">(fabric.from === "own" ? "own" : "kit");
  const [label, setLabel] = useState(fabric.label ?? "");
  const blank = base !== "fabric";
  const changed = base !== was || count !== wasCount || thickness !== (fabric.thickness ?? null) || (blank && (from !== (fabric.from === "own" ? "own" : "kit") || (from === "own" && label.trim() !== (fabric.label ?? ""))));
  return (
    <Modal title={t("baseTitle")} onClose={onClose} testId="base-dialog" buttons={[
      { label: t("cancel") },
      { label: t("useBase"), primary: true, disabled: !changed, onClick: async () => void (await onSave({ base, count, ...(thickness !== null ? { thickness } : {}), from: blank ? from : "kit", ...(blank && from === "own" ? { label } : {}) })) },
    ]}>
      <div className={s.baseForm}>
        <span className={s.baseLabel}>{tf("base")}</span>
        <BaseSwitch size="md" only={["plastic", "wood"]} value={base} onChange={(b) => {
          setBase(b);
          setThickness(null);
        }} />
        <span className={s.baseLabel}>{tf("count")}</span>
        <CountSelect size="md" className={s.baseControl} value={count} onChange={setCount} />
        <div className={s.baseWide}>
          <NumberSetting size="md" label={t("baseThicknessMm")} unit="" value={thickness ?? BASES[base].thickness} step={0.1} limits={LIMITS.thickness} testId="base-thickness" onChange={setThickness} />
        </div>
        {blank && (
          <>
            <span className={s.baseLabel}>{t("baseFrom")}</span>
            <ButtonGroup label={t("baseFrom")} testId="base-from">
              <GroupItem on={from === "kit"} onClick={() => setFrom("kit")} testId="base-kit">{t("baseKit")}</GroupItem>
              <GroupItem on={from === "own"} onClick={() => setFrom("own")} testId="base-own">{t("baseOwn")}</GroupItem>
            </ButtonGroup>
            {from === "own" && (
              <>
                <span className={s.baseLabel}>{t("baseWhat")}</span>
                <TextField size="md" className={s.baseControl} aria-label={t("baseLabel")} placeholder={t("baseLabel")} maxLength={NAME} value={label} onChange={setLabel} testId="base-label" />
              </>
            )}
          </>
        )}
      </div>
      <p className={cx(ui.hint, s.baseHint)}>{t("baseHint")}</p>
    </Modal>
  );
}

/**
 * A project's fabric as a card (tables redesign): the cloth, the cut it needs, where from and its state. `blankActions`:
 * the buttons of a blank got for this project alone.
 */
export function FabricCardView({ card, canEdit, blankActions }: { card: ReturnType<typeof useFabricCard>; canEdit: boolean; blankActions: ReactNode }) {
  const t = useTranslations("projectsPage");
  const tf = useTranslations("fabric");
  const { vm, line, picking, basing, pieceLabel } = card;
  const { p, n, chosen } = line;
  const actions = vm.piece || vm.cut || vm.receive || vm.unnamed || vm.ownBlank;
  return (
    <>
      <div className={m.fab} data-row data-testid="project-fabric-table">
        {/* a piece of cloth, not a colour chip: bigger, woven */}
        <span className={cx(s.fabricSwatch, m.swatch, vm.blank && s.fabricBlank)} style={{ backgroundColor: vm.hex }} aria-hidden />
        <div className={m.body}>
          <div className={m.head}>
            <div>
              <b>{vm.name}</b>{" "}
              <small>
                {vm.detail}
                {vm.hint && <>{vm.detail && " · "}<span data-testid="fabric-hint">{vm.hint}</span></>}
              </small>
            </div>
            <SourceChip tone={vm.from.tone} label={vm.from.label} items={vm.from.items} title={t("from")} testId="from-fabric" />
          </div>
          <div className={m.need} title={vm.full}>{t("needs")} <b>{vm.size}</b></div>
          {vm.unnamed && <small className={ui.hint}>{t("chooseToSee")}</small>}
          <StateCell
            testId="state"
            lines={vm.ownBlank ? vm.lines.map((l) => ({ ...l, text: <span data-testid="fabric-state">{l.text}</span> })) : vm.lines}
            sub={vm.note ? (
              <span title={vm.note.title} data-testid="taken-by">{vm.note.words} <Link href={vm.note.href}>«{vm.note.name}»</Link>{vm.note.place ? ` (№${vm.note.place})` : ""}</span>
            ) : vm.sub ? <span data-testid={vm.sub.short ? "fabric-short" : undefined}>{vm.sub.text}</span> : undefined}
            actions={actions ? (
              <>
                {vm.piece && (
                  <Select size="sm" className={s.pieceSelect} label={t("piece")} value={vm.piece.value} disabled={vm.piece.disabled} onChange={vm.piece.onChange} testId="project-piece">
                    <option value="">{t("noPiece")}</option>
                    {vm.piece.options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                  </Select>
                )}
                {vm.cut && (
                  <Select size="sm" label={t("pieceSize")} value={vm.cut.value} onChange={vm.cut.onChange} testId="piece-size">
                    {vm.cut.choices.map((c) => <option key={c} value={c}>{c.replace("x", " × ")} {t("cm")}</option>)}
                  </Select>
                )}
                {vm.bought && <Button size="sm" busy={vm.bought.busy} onClick={vm.bought.press} title={t("boughtTitle")} testId="bought">{vm.bought.done && "✓ "}{t("bought")}</Button>}
                {vm.order && <Button size="sm" variant="primary" busy={vm.order.busy} onClick={vm.order.press} title={t("orderedTitle")} testId="order">{vm.order.done && "✓ "}{t("orderIt")}</Button>}
                {vm.receive && <Button size="sm" variant="soft" busy={vm.receive.busy} onClick={vm.receive.press} testId="fabric-received">{t("received")}</Button>}
                {vm.unnamed && canEdit && <Button size="sm" variant="primary" onClick={card.choose} testId="choose-fabric">{t("chooseFabric")}</Button>}
                {vm.ownBlank && blankActions}
              </>
            ) : undefined}
          />
        </div>
        <RowMenu title={t("moreFor", { name: vm.menuName })} items={vm.menu} testId="project-fabric-menu" />
      </div>
      {picking && <FabricPickDialog count={n.count} current={n.ref} onClose={card.closePick} onPick={({ fabric, count }) => void line.choose({ ref: fabric.id, name: fabricName(fabric), count })} />}
      {basing && <BaseDialog fabric={p.fabric} base={n.base} count={n.count} onClose={card.closeBase} onSave={line.setBase} />}
      {line.over && (
        <Modal title={t("overTitle")} narrow onClose={line.dismiss} testId="over-dialog" buttons={[
          { label: t("cancel") },
          { label: t("overOne"), onClick: () => line.pickOver(false), testId: "over-one" },
          { label: t("overTwo"), primary: true, onClick: () => line.pickOver(true), testId: "over-two" },
        ]}>
          <p>{pieceLabel(line.over.piece)} — {tf("count")}: {line.over.fabric.count} → {line.over.fabric.count / 2}</p>
          <p className={ui.hint}>{t("overHint")}</p>
        </Modal>
      )}
      {line.asking && chosen && (
        <Modal title={t("orderedOther")} onClose={line.dismiss} buttons={[
          { label: t("cancel") },
          { label: t("freePiece"), onClick: () => line.answer(false) },
          { label: t("keepPiece"), primary: true, onClick: () => line.answer(true) },
        ]}>
          <p>{t("orderedOtherBody", { piece: pieceLabel(chosen) })}</p>
        </Modal>
      )}
    </>
  );
}
