"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { colourNameIn, fabricName, fabricTitle, lookHex, type Fabric } from "@/core/fabrics/fabrics";
import { BASES, LIMITS } from "@/core/calculator/fabric";
import { bigEnough } from "@/core/projects/plan";
import { NAME } from "@/core/text/limits";
import type { FabricNeed, ProjectFabric } from "@/core/projects/projects";
import type { FabricStash } from "@/core/stash/stash";
import type { BaseId } from "@/core/pattern/types";
import { Icon } from "../common/Icon";
import { Modal, cx, ui } from "../common/widgets";
import { BaseSwitch, CountSelect, NumberSetting } from "../common/base";
import { FabricPickDialog } from "../fabrics/FabricPickDialog";
import s from "./projects.module.css";
import { ButtonGroup, GroupItem, iconButtonClass, Menu, numClass, Select, Table, Tag, TextField, type MenuItem } from "../kit";
import type { BaseChoice, useFabricLine } from "./useFabricLine";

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
 * A project's fabric (SPEC §15.88): which one is needed — any real one, for this project alone; another count or base,
 * and what it needs is worked out anew — and, from the stash, the piece: it *is* its fabric (premobile §1.3).
 */
export function FabricLineView({ line, canEdit, patternCount, titleOf, fabricOf }: {
  line: ReturnType<typeof useFabricLine>;
  canEdit: boolean;
  /** The pattern's own count: where the project's differs, its strands are the pattern's (D1). */
  patternCount?: number;
  /** The words for what a need is on. */
  titleOf: (n: FabricNeed) => string;
  fabricOf: (ref: string) => Fabric | undefined;
}) {
  const t = useTranslations("projectsPage");
  const tf = useTranslations("fabric");
  const { p, f, n, chosen, choices, busy } = line;
  const locale = useLocale();
  const [picking, setPicking] = useState(false);
  const [basing, setBasing] = useState(false);
  const label = (x: FabricStash) => {
    const fabric = fabricOf(x.ref);
    return `${fabric ? fabricTitle(fabric) : ""} ${x.w} × ${x.h} ${t("cm")}`.trim();
  };
  // only pieces of this fabric (a named one) or of its count (any fabric): the size says it; another fabric, its name too
  const mine = p.fabric.ref ?? n.ref;
  const offered = mine ? choices.same : choices.sameCount;
  const pieces = chosen && !offered.some((x) => x.id === chosen.id) ? [chosen, ...offered] : offered;
  const option = (x: FabricStash) => <option key={x.id} value={x.id}>{mine && x.ref === mine ? `${x.w} × ${x.h} ${t("cm")}` : label(x)}</option>;
  const changed = !!(p.fabric.ref || p.fabric.base || p.fabric.count !== undefined || p.fabric.thickness !== undefined);
  const blank = n.base !== "fabric";
  const known = n.ref && !blank ? fabricOf(n.ref) : undefined;
  const size = n.w ? (blank ? `${n.w} × ${n.h} ${t("cm")}` : `${Math.ceil(n.w)} × ${Math.ceil(n.h)} ${t("cm")}`) : "—";
  const full = blank ? t("blank", { w: n.w, h: n.h }) : n.w ? t("fabricCut", { w: Math.ceil(n.w), h: Math.ceil(n.h), count: n.count }) : t("fabricCount", { count: n.count });
  const ownState = f.source === "own" ? (p.fabric.state ?? "get") : null;
  const hint = p.needs?.manual && changed ? t("notRecounted") : p.fabric.count !== undefined && patternCount !== undefined && p.fabric.count !== patternCount ? t("patternStrands") : null;
  // a blank: its own words (or "Wooden blank, 16 ct"); a real fabric: as in the other tables — article and code, the colour's name beside
  const name = p.fabric.label ?? (known ? fabricTitle(known) : titleOf(n));
  const colour = p.fabric.label ? titleOf(n) : known && known.colourName && known.colourName !== known.code ? colourNameIn(known, locale) : undefined;
  // the last column: a blank's state, or the stash's piece — none from the kit
  const last = f.source === "own" ? t("stateCol") : f.source === "stash" ? t("stash") : null;
  const items: MenuItem[] = [
    { label: t(n.ref ? "changeFabricItem" : "chooseFabric"), onClick: () => setPicking(true), testId: "project-fabric-pick" },
    { label: t("otherBaseItem"), onClick: () => setBasing(true), testId: "project-base" },
    ...(changed ? ["-" as const, { label: t("fabricAsPattern"), onClick: () => void line.reset(), testId: "project-fabric-reset" }] : []),
  ];
  return (
    <>
      <Table edge="card" className={s.needsTable} testId="project-fabric-table" columns={[{ label: t("fabric") }, { label: t("needs"), num: true }, { label: t("from") }, ...(last ? [{ label: last }] : []), {}]}>
        <tr>
          <td>
            {/* a piece of cloth, not a colour chip: bigger, woven; the name, then its colour and count under it */}
            <span className={s.fabricCell} title={[name, colour].filter(Boolean).join(" · ")}>
              <span className={cx(s.fabricSwatch, blank && s.fabricBlank)} style={{ backgroundColor: (known && lookHex(known.look)) ?? undefined }} aria-hidden />
              <span className={s.fabricNames}>
                <span className={s.fabricName}>{name}</span>
                <small className={s.fabricSub}>
                  {[colour, blank ? null : t("fabricCount", { count: n.count })].filter(Boolean).join(" · ")}
                  {hint && <>{(colour || !blank) && " · "}<span data-testid="fabric-hint">{hint}</span></>}
                </small>
              </span>
            </span>
          </td>
          <td className={numClass} title={full}>{busy ? t("recounting") : size}</td>
          <td><span className={s.fabricFrom}>{t(`fabricFrom_${f.source}`)}</span></td>
          {last && (
            <td>
              {/* a blank of its own: its state only — it is ordered and got in What to buy, as the fabric is */}
              {ownState && <Tag tone={ownState === "got" ? "success" : ownState === "ordered" ? "accent" : "danger"} testId="fabric-state">{t(ownState === "got" ? "checkGot" : ownState === "ordered" ? "checkOrdered" : "toGetTitle")}</Tag>}
              {f.source === "stash" && (
                <span className={s.fabricPiece}>
                  {/* nothing of its kind in the stash: only that it's to buy */}
                  {pieces.length > 0 && (
                    <Select size="sm" className={s.pieceSelect} label={t("piece")} value={chosen?.id ?? ""} disabled={!canEdit || busy} onChange={(v) => void line.pick(v)} testId="project-piece">
                      <option value="">{t("noPiece")}</option>
                      {pieces.map(option)}
                    </Select>
                  )}
                  {chosen?.ordered && <span className={cx(s.word, s.wordComing)}><Icon name="truck" size={13} />{t("onItsWayWord")}</span>}
                  {chosen && n.w > 0 && !bigEnough(n, chosen) && <span className={cx(s.word, s.wordShort)}>{t("pieceTooSmall")}</span>}
                  {f.short && <span className={cx(s.word, f.would ? s.wordWould : s.wordShort)} data-testid="fabric-short">{pieces.length ? t("pickPiece") : t("noFittingPiece")}</span>}
                </span>
              )}
            </td>
          )}
          <td className={s.rowMenu}>
            {canEdit && <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name })} label="⋯" items={items.map((x) => (typeof x === "object" && "onClick" in x ? { ...x, disabled: busy } : x))} testId="project-fabric-menu" />}
          </td>
        </tr>
      </Table>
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
    </>
  );
}
