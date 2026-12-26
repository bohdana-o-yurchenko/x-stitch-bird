"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { CustomColor } from "@/core/pattern/types";
import type { Line, ProjectPlan } from "@/core/projects/plan";
import type { BeadNeed, Category, Needs, Project, Source, ThreadNeed } from "@/core/projects/projects";
import { Modal, ui } from "../common/widgets";
import { projectStyles as shared } from "../common/projectStyles";
import s from "./materials.module.css";
import { Button, ButtonGroup, Card, fieldClass, GroupItem, NumberField } from "../kit";
import { ColourRows } from "./ColourRows";
import { EmptyState } from "../common/EmptyState";
import { ReadinessStrip } from "../common/ReadinessStrip";
import type { useMaterials } from "./useMaterials";

/** The project is on a fabric, count or base of its own (not as its pattern says). */
const isChanged = (p: Project) => !!(p.fabric.ref || p.fabric.base || p.fabric.count !== undefined || p.fabric.thickness !== undefined);

/** Where a category comes from, in its card's head: kit | stash (switching it resets its colours' own switches). */
function SourceSwitch({ pp, c, canEdit, onSource }: { pp: ProjectPlan; c: Category; canEdit: boolean; onSource: (c: Category, v: Source | "own") => void }) {
  const t = useTranslations("projectsPage");
  const p = pp.project;
  return (
    <ButtonGroup className={shared.sourceSeg} label={t("sourceOf", { what: t(`cat_${c}`) })}>
      {(c === "fabric" && p.fabric.base ? (["kit", "own"] as const) : (["kit", "stash"] as const)).map((v) => (
        <GroupItem key={v} on={c === "fabric" ? p.fabric.from === v : p.sources[c] === v} disabled={!canEdit} onClick={() => onSource(c, v)} testId={`source-${c}-${v}`}>{t(`src_${v}`)}</GroupItem>
      ))}
    </ButtonGroup>
  );
}


export function MaterialsView({ pp, canEdit, m, fabricLine, renderTable, extras, tools, dialogs, onStart, onKitted }: {
  pp: ProjectPlan;
  canEdit: boolean;
  m: ReturnType<typeof useMaterials>;
  /** The fabric's card (connected part). */
  fabricLine: ReactNode;
  /** A colour table (connected part). */
  renderTable: (kind: "floss" | "beads", lines: Line<ThreadNeed | BeadNeed>[]) => ReactNode;
  extras: ReactNode;
  /** Copy and CSV, while only what's to buy is shown. */
  tools: ReactNode;
  /** The dialogs, while one is open. */
  dialogs: ReactNode;
  onStart?: () => void;
  onKitted?: () => void;
}) {
  const t = useTranslations("projectsPage");
  const p = pp.project;
  const manual = !!p.needs?.manual;
  const { buying, has, setSource: onSource, setTaking: onTake } = m;
  return (
    <div>
      {m.strip && (
        <ReadinessStrip r={m.readiness} filter={m.filter} onFilter={m.setFilter} compact={m.mode === "stitch"}
          action={onKitted ? <Button variant="primary" size="sm" onClick={onKitted} title={t("kittedHint")} testId="mark-kitted">{t("markKitted")}</Button>
            : onStart ? <Button variant="primary" size="sm" onClick={onStart} testId="start-stitching">{t("startStitching")}</Button> : null} />
      )}
      {buying && p.status === "wish" && <p className={s.wishNote} data-testid="wish-note">{t("wishBuyHint")}</p>}
      <div className={s.materials}>
        {m.nothing && <EmptyState testId="nothing-to-buy" title={t("allSetAllTitle")} hint={t("allSetHint")} />}
        {pp.fabric && (!buying || has.fabric) && (
          <Card title={t("cat_fabric")} testId="project-fabric" flush={!(manual && pp.fabric.source === "kit" && !pp.fabric.need.w && !isChanged(p))} actions={<SourceSwitch pp={pp} c="fabric" canEdit={canEdit} onSource={onSource} />}>
            {manual && pp.fabric.source === "kit" && !pp.fabric.need.w && !isChanged(p) ? <p className={ui.hint}>{t("allFromKit")}</p> : fabricLine}
          </Card>
        )}
        {(["floss", "beads"] as const).map((c) => {
          const lines = (c === "floss" ? pp.threads : pp.beads) as Line<ThreadNeed | BeadNeed>[];
          if (buying ? !has[c] : !lines.length && !manual) return null;
          // a kit with nothing typed: it brings everything; one colour can still be taken from the stash
          const allKit = !lines.length && p.sources[c] === "kit";
          return (
            <Card key={c} title={t(`cat_${c}`)} meta={lines.length ? m.summary(lines) : null} flush={lines.length > 0} testId={`card-${c}`}
              actions={<>
                {manual && canEdit && (p.sources[c] === "kit"
                  ? <Button size="sm" onClick={() => onTake(c)} testId={`take-${c}`}>{t("takeFromStash")}</Button>
                  : <Button size="sm" onClick={() => m.setEditing(true)}>{t("editColours")}</Button>)}
                <SourceSwitch pp={pp} c={c} canEdit={canEdit} onSource={onSource} />
              </>}>
              {lines.length > 0 ? renderTable(c, lines)
                : <p className={ui.hint}>{allKit ? t("allFromKit") : t("noColoursYet")}</p>}
            </Card>
          );
        })}
        {extras}
        {tools && <div className={s.buyBar}>{tools}</div>}
        {dialogs}
      </div>
    </div>
  );
}


/** One or a few colours of a kit's taken from the stash instead (typed: code and amount). */
export function TakeDialogView({ kind, own, onSave, onClose }: { kind: "floss" | "beads"; own: readonly CustomColor[]; onSave: (found: (ThreadNeed | BeadNeed)[]) => void; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [items, setItems] = useState<(ThreadNeed | BeadNeed)[]>([]);
  return (
    <Modal title={t("takeFromStash")} help="project#kit-or-stash" wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, disabled: !items.length, onClick: () => onSave(items) }]}>
      <p className={ui.hint}>{t("takeHint")}</p>
      <ColourRows kind={kind} items={items} own={own} onChange={setItems} />
    </Modal>
  );
}

export function ExtraDialogView({ kind, now, onSave, onClose }: { kind: "floss" | "beads"; now: number; onSave: (n: number) => void; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [v, setV] = useState(now ? String(now) : "");
  return (
    <Modal title={t("extraTitle")} help="project#kit-or-stash" onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, onClick: () => onSave(Math.max(0, Number(v.replace(",", ".")) || 0)) }]}>
      <p className={ui.hint}>{t("extraHint")}</p>
      <label className={fieldClass}>
        {t(kind === "floss" ? "extraMetres" : "extraBeads")}
        <NumberField min={0} step={kind === "floss" ? 0.5 : 10} autoFocus value={v} onChange={(v) => setV(v)} />
      </label>
    </Modal>
  );
}

export function EditColoursView({ needs, own, onSave, onClose }: { needs: Needs; own: readonly CustomColor[]; onSave: (n: Needs) => void; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [n, setN] = useState(needs);
  return (
    <Modal title={t("editColours")} help="project#replace-colour" wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, onClick: () => onSave(n) }]}>
      <div className={shared.npCards}>
        <Card title={t("cat_floss")}><ColourRows kind="floss" items={n.threads} own={own} onChange={(threads: ThreadNeed[]) => setN({ ...n, threads })} /></Card>
        <Card title={t("cat_beads")}><ColourRows kind="beads" items={n.beads} own={own} onChange={(beads: BeadNeed[]) => setN({ ...n, beads })} /></Card>
      </div>
    </Modal>
  );
}
