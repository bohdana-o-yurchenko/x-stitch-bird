"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { fabricName } from "@/core/fabrics/fabrics";
import { BASES, LIMITS } from "@/core/calculator/fabric";
import { NAME } from "@/core/text/limits";
import type { ProjectFabric } from "@/core/projects/projects";
import type { BaseId } from "@/core/pattern/types";
import { Link } from "@/i18n/navigation";
import { Modal, cx, ui } from "../common/widgets";
import { CutSelect } from "../common/CutSelect";
import { ColourTable } from "../common/ColourTable";
import { GetRow } from "../common/GetRow";
import type { BuyAction } from "../common/OrderButton";
import { BaseSwitch, CountSelect } from "../common/base";
import { projectStyles as shared } from "../common/projectStyles";
import { FabricPickDialog } from "../fabrics/FabricPickDialog";
import m from "./materials.module.css";
import { Field, Select, Stepper, Tabs, TextField } from "../kit";
import type { BaseChoice } from "./useFabricLine";
import type { useFabricCard } from "./useFabricCard";

const tenths = (v: number) => Math.round(v * 100) / 100;

/**
 * Another base for this project alone (B42): a plastic canvas or a wooden blank, its count and thickness — never fabric
 * (a fabric is chosen with Change fabric…, the pattern's with As in the pattern).
 */
function BaseDialog({ fabric, base: was, count: wasCount, onSave, onClose }: {
  fabric: ProjectFabric; base: BaseId; count: number;
  onSave: (b: BaseChoice) => unknown; onClose: () => void;
}) {
  const t = useTranslations("projectsPage"), tf = useTranslations("fabric");
  const locale = useLocale();
  // on fabric now: a blank to start with, of its usual thickness
  const onFabric = was === "fabric";
  const [base, setBase] = useState<BaseId>(onFabric ? "plastic" : was);
  const [count, setCount] = useState(wasCount);
  const [thickness, setThickness] = useState<number | null>(onFabric ? null : (fabric.thickness ?? null));
  const [from, setFrom] = useState<"kit" | "own">(fabric.from === "own" ? "own" : "kit");
  const [label, setLabel] = useState(fabric.label ?? "");
  const blank = base !== "fabric";
  const thick = thickness ?? BASES[base].thickness;
  const changed = base !== was || count !== wasCount || thickness !== (fabric.thickness ?? null) || (blank && (from !== (fabric.from === "own" ? "own" : "kit") || (from === "own" && label.trim() !== (fabric.label ?? ""))));
  return (
    <Modal icon="cloth" title={t("baseTitle")} help="project#project-fabric" onClose={onClose} testId="base-dialog" buttons={[
      { label: t("cancel") },
      { label: t("useBase"), primary: true, disabled: !changed, onClick: async () => void (await onSave({ base, count, ...(thickness !== null ? { thickness } : {}), from: blank ? from : "kit", ...(blank && from === "own" ? { label } : {}) })) },
    ]}>
      <div className={m.baseForm}>
        <BaseSwitch only={["plastic", "wood"]} value={base} onChange={(b) => {
          setBase(b);
          setThickness(null);
        }} />
        <div className={shared.npPair}>
          <Field label={tf("count")}><CountSelect value={count} onChange={setCount} /></Field>
          <Field group label={t("baseThicknessMm")}>
            <Stepper value={thick} step={0.1} min={LIMITS.thickness[0]} max={LIMITS.thickness[1]} locale={locale} unit={t("unitMm")} label={t("baseThicknessMm")} fieldTestId="base-thickness" wide
              labels={{ dec: t("thinner"), inc: t("thicker") }} onStep={(d) => setThickness(tenths(thick + d))} onValue={(v) => setThickness(tenths(v))} />
          </Field>
        </div>
        {blank && (
          <>
            <Field group label={t("baseFrom")}>
              <Tabs testId="base-from" value={from} onChange={setFrom} options={[{ value: "kit", label: t("baseKit"), testId: "base-kit" }, { value: "own", label: t("baseOwn"), testId: "base-own" }]} />
            </Field>
            {from === "own" && <Field label={t("baseWhat")}><TextField placeholder={t("baseLabel")} maxLength={NAME} value={label} onChange={setLabel} testId="base-label" /></Field>}
          </>
        )}
      </div>
      <p className={cx(ui.hint, m.baseHint)}>{t("baseHint")}</p>
    </Modal>
  );
}

/**
 * A project's fabric, a row like its colours: the cloth, the cut it needs, where from and its state; in To buy, what is
 * answered about it. `blank`: the answers of a blank got for this project alone.
 */
export function FabricCardView({ card, canEdit, buying, way, blank }: {
  card: ReturnType<typeof useFabricCard>;
  canEdit: boolean;
  buying: boolean;
  way: HTMLElement | null;
  blank?: { bought?: BuyAction; order?: BuyAction; receive?: BuyAction };
}) {
  const t = useTranslations("projectsPage");
  const { vm, line, picking, basing, pieceLabel } = card;
  const { p, n, chosen } = line;
  const code = vm.code ?? vm.name;
  const note = vm.note
    ? <span title={vm.note.title} data-testid="taken-by">{vm.note.words} <Link href={vm.note.href} data-testid="taken-by-link">«{vm.note.name}»</Link>{vm.note.place ? ` (№${vm.note.place})` : ""}</span>
    : vm.sub && <span data-testid={vm.sub.short ? "fabric-short" : undefined}>{vm.sub.text}</span>;
  const hint = vm.hint && <span data-testid="fabric-hint">{vm.sub || vm.note ? " · " : ""}{vm.hint}</span>;
  const cut = vm.cut && <CutSelect label={t("pieceSize")} value={vm.cut.value} choices={vm.cut.choices} onChange={vm.cut.onChange} testId="piece-size" />;
  const piece = vm.piece && (
    <Select label={t("piece")} value={vm.piece.value} disabled={vm.piece.disabled} onChange={vm.piece.onChange} testId="project-piece">
      <option value="">{t("noPiece")}</option>
      {vm.piece.options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
    </Select>
  );
  const receive = vm.receive ?? blank?.receive;
  const get = (
    <GetRow moveAs="needs fabric" state={receive ? "way" : "get"} read={!canEdit} testId="project-fabric-table"
      thing={{ hex: vm.hex, cloth: true, code, copy: !!vm.code, title: vm.detail, note: <>{note}{cut && <span className={m.answer}>{cut}</span>}</> }}
      need={vm.size} onBought={vm.bought ?? blank?.bought} onOrdered={vm.order ?? blank?.order} onReceived={receive} />
  );
  return (
    <>
      {buying ? (receive ? way && createPortal(get, way) : <ul className={m.list}>{get}</ul>) : (
        <div className={m.table} data-testid="project-fabric-table">
          <ColourTable label={t("cat_fabric")} rows={[{
            id: "fabric", cloth: true, hex: vm.hex, code, copy: !!vm.code, title: vm.detail, need: vm.size,
            source: piece || cut ? <>{piece}{cut}</> : undefined,
            states: vm.lines.map((l) => ({ kind: l.dot, text: <span data-testid={vm.ownBlank ? "fabric-state" : undefined}>{l.text}</span> })),
            note: <>{vm.unnamed && t("chooseToSee")}{note}{hint}</>,
            act: vm.unnamed && canEdit && !piece ? { label: t("chooseFabric"), press: card.choose } : undefined,
            menu: vm.menu,
          }]} />
        </div>
      )}
      {picking && <FabricPickDialog help="project#project-fabric" count={n.count} current={n.ref} onClose={card.closePick} onPick={({ fabric, count }) => void line.choose({ ref: fabric.id, name: fabricName(fabric), count })} />}
      {basing && <BaseDialog fabric={p.fabric} base={n.base} count={n.count} onClose={card.closeBase} onSave={line.setBase} />}
      {line.over && (
        <Modal icon="needle" title={t("overTitle")} help="project#over-two" onClose={line.dismiss} testId="over-dialog" buttons={[
          { label: t("cancel") },
          { label: t("overOne"), onClick: () => line.pickOver(false), testId: "over-one" },
          { label: t("overTwo"), primary: true, onClick: () => line.pickOver(true), testId: "over-two" },
        ]}>
          <p>{pieceLabel(line.over.piece)}: {line.over.fabric.count} → {line.over.fabric.count / 2}</p>
          <p className={ui.hint}>{t("overHint")}</p>
        </Modal>
      )}
      {line.asking && chosen && (
        <Modal icon="truck" testId="ordered-other" title={t("orderedOther")} onClose={line.dismiss} buttons={[
          { label: t("cancel") },
          { label: t("freePiece"), testId: "ordered-other-free", onClick: () => line.answer(false) },
          { label: t("keepPiece"), primary: true, onClick: () => line.answer(true) },
        ]}>
          <p>{t("orderedOtherBody", { piece: pieceLabel(chosen) })}</p>
        </Modal>
      )}
    </>
  );
}
