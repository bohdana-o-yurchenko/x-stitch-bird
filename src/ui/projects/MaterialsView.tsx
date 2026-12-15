"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { CustomColor } from "@/core/pattern/types";
import type { Line, ProjectPlan } from "@/core/projects/plan";
import type { BeadNeed, Category, Needs, Project, Source, ThreadNeed } from "@/core/projects/projects";
import { Modal, ui } from "../common/widgets";
import s from "./projects.module.css";
import { Button, ButtonGroup, Card, fieldClass, GroupItem, NumberField } from "../kit";
import { ColourRows } from "./ColourRows";

/** The project is on a fabric, count or base of its own (not as its pattern says). */
const isChanged = (p: Project) => !!(p.fabric.ref || p.fabric.base || p.fabric.count !== undefined || p.fabric.thickness !== undefined);

/** Where a category comes from, in its card's head: kit | stash (switching it resets its colours' own switches). */
function SourceSwitch({ pp, c, canEdit, onSource }: { pp: ProjectPlan; c: Category; canEdit: boolean; onSource: (c: Category, v: Source | "own") => void }) {
  const t = useTranslations("projectsPage");
  const p = pp.project;
  return (
    <ButtonGroup className={s.sourceSeg} label={t("sourceOf", { what: t(`cat_${c}`) })}>
      {(c === "fabric" && p.fabric.base ? (["kit", "own"] as const) : (["kit", "stash"] as const)).map((v) => (
        <GroupItem key={v} on={c === "fabric" ? p.fabric.from === v : p.sources[c] === v} disabled={!canEdit} onClick={() => onSource(c, v)} testId={`source-${c}-${v}`}>{t(`src_${v}`)}</GroupItem>
      ))}
    </ButtonGroup>
  );
}


export function MaterialsView({ pp, canEdit, summary, fabricLine, renderTable, extras, dialogs, onSource, onTake, onEditColours }: {
  pp: ProjectPlan;
  canEdit: boolean;
  /** A card's meta line: how many colours, from the stash, lacking. */
  summary: (lines: Line<ThreadNeed | BeadNeed>[]) => string;
  /** The fabric's table (connected part). */
  fabricLine: ReactNode;
  /** A colour table (connected part). */
  renderTable: (kind: "floss" | "beads", lines: Line<ThreadNeed | BeadNeed>[]) => ReactNode;
  extras: ReactNode;
  /** The dialogs, while one is open. */
  dialogs: ReactNode;
  onSource: (c: Category, v: Source | "own") => void;
  onTake: (kind: "floss" | "beads") => void;
  onEditColours: () => void;
}) {
  const t = useTranslations("projectsPage");
  const p = pp.project;
  const manual = !!p.needs?.manual;
  return (
    <div className={s.materials}>
      {pp.fabric && (
        <Card title={t("cat_fabric")} testId="project-fabric" flush={!(manual && pp.fabric.source === "kit" && !pp.fabric.need.w && !isChanged(p))} actions={<SourceSwitch pp={pp} c="fabric" canEdit={canEdit} onSource={onSource} />}>
          {manual && pp.fabric.source === "kit" && !pp.fabric.need.w && !isChanged(p) ? <p className={ui.hint}>{t("allFromKit")}</p> : fabricLine}
        </Card>
      )}
      {(["floss", "beads"] as const).map((c) => {
        const lines = (c === "floss" ? pp.threads : pp.beads) as Line<ThreadNeed | BeadNeed>[];
        if (!lines.length && !manual) return null;
        // a kit with nothing typed: it brings everything; one colour can still be taken from the stash
        const allKit = !lines.length && p.sources[c] === "kit";
        return (
          <Card key={c} title={t(`cat_${c}`)} meta={lines.length ? summary(lines) : null} flush={lines.length > 0} testId={`card-${c}`}
            actions={<>
              {manual && canEdit && (p.sources[c] === "kit"
                ? <Button size="sm" onClick={() => onTake(c)} testId={`take-${c}`}>{t("takeFromStash")}</Button>
                : <Button size="sm" onClick={onEditColours}>{t("editColours")}</Button>)}
              <SourceSwitch pp={pp} c={c} canEdit={canEdit} onSource={onSource} />
            </>}>
            {lines.length > 0 ? renderTable(c, lines)
              : <p className={ui.hint}>{allKit ? t("allFromKit") : t("noColoursYet")}</p>}
          </Card>
        );
      })}
      {extras}
      {dialogs}
    </div>
  );
}


/** One or a few colours of a kit's taken from the stash instead (typed: code and amount). */
export function TakeDialogView({ kind, own, onSave, onClose }: { kind: "floss" | "beads"; own: readonly CustomColor[]; onSave: (found: (ThreadNeed | BeadNeed)[]) => void; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [items, setItems] = useState<(ThreadNeed | BeadNeed)[]>([]);
  return (
    <Modal title={t("takeFromStash")} wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, disabled: !items.length, onClick: () => onSave(items) }]}>
      <p className={ui.hint}>{t("takeHint")}</p>
      <ColourRows kind={kind} items={items} own={own} onChange={setItems} />
    </Modal>
  );
}

export function ExtraDialogView({ kind, now, onSave, onClose }: { kind: "floss" | "beads"; now: number; onSave: (n: number) => void; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [v, setV] = useState(now ? String(now) : "");
  return (
    <Modal title={t("extraTitle")} onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, onClick: () => onSave(Math.max(0, Number(v.replace(",", ".")) || 0)) }]}>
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
    <Modal title={t("editColours")} wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, onClick: () => onSave(n) }]}>
      <div className={s.npCards}>
        <Card title={t("cat_floss")}><ColourRows kind="floss" items={n.threads} own={own} onChange={(threads: ThreadNeed[]) => setN({ ...n, threads })} /></Card>
        <Card title={t("cat_beads")}><ColourRows kind="beads" items={n.beads} own={own} onChange={(beads: BeadNeed[]) => setN({ ...n, beads })} /></Card>
      </div>
    </Modal>
  );
}
