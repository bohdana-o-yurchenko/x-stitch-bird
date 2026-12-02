"use client";

import { useState, type DragEvent } from "react";
import { useTranslations } from "next-intl";
import type { ProjectPlan } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import { changeStatus, groupOf, moveProject, nudge, type Group } from "@/editor/queue";
import type { PatternSummary } from "@/editor/types";
import { Link } from "@/i18n/navigation";
import { cx, ui } from "../common/widgets";
import home from "../home/home.module.css";
import { useChange, useFlash } from "./changes";
import { ProjectChips, projectHref, useProjectPicture } from "./parts";
import { Card } from "./Card";
import s from "./projects.module.css";

const GROUPS: Exclude<Group, "done">[] = ["active", "next", "wish"];

/**
 * The queue (SPEC §15.73): who gets the stash first. Groups are the statuses — stitching (always first), next (planned
 * and paused, as arranged), wished-for (outside the queue: nothing is set aside); finished folded away. A row is
 * dragged to another place or group (that's a change of status), or moved with ↑ ↓; each change says what it did.
 */
export function QueueView({ lib, list, plans, patternOf, canEdit }: {
  lib: Library;
  list: Project[];
  plans: ReadonlyMap<string, ProjectPlan>;
  patternOf: (p: Project) => PatternSummary | undefined;
  canEdit: boolean;
}) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  const flash = useFlash();
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<{ group: Group; before: string | null } | null>(null);
  const [showDone, setShowDone] = useState(false);
  const drop = (group: Exclude<Group, "done">, before: string | null) => {
    const id = dragging;
    setDragging(null);
    setOver(null);
    if (id && id !== before) void run(() => moveProject(id, group, before), undefined, { smooth: true });
  };
  const dragTo = (group: Exclude<Group, "done">, before: string | null) => (e: DragEvent) => {
    if (!dragging) return;
    e.preventDefault();
    e.stopPropagation();
    if (over?.group !== group || over.before !== before) setOver({ group, before });
  };
  const done = list.filter((p) => p.status === "done");

  return (
    <div className={s.queue} data-testid="queue">
      {GROUPS.map((g) => {
        const rows = list.filter((p) => groupOf(p.status) === g);
        if (!rows.length && !dragging) return null;
        return (
          <div key={g} className={cx(s.group, g === "wish" && s.groupWish)} onDragOver={dragTo(g, null)} onDrop={(e) => {
            e.preventDefault();
            drop(g, over?.group === g ? over.before : null);
          }} data-testid={`queue-${g}`}>
            <Card title={t(`group_${g}`)} meta={t(`groupHint_${g}`)} flush>
            {!rows.length && <p className={cx(ui.hint, s.dropHere)}>{t("dropHere")}</p>}
            {rows.map((p, i) => (
              <QueueRow key={p.id} lib={lib} p={p} plan={plans.get(p.id)} pattern={patternOf(p)} canEdit={canEdit} flash={flash.has(p.id)}
                first={i === 0} last={i === rows.length - 1} over={over?.group === g && over.before === p.id}
                onDragStart={() => setDragging(p.id)} onDragEnd={() => {
                  setDragging(null);
                  setOver(null);
                }} onDragOver={dragTo(g, p.id)} onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  drop(g, p.id);
                }}
                onNudge={(by) => void run(() => nudge(p.id, by), undefined, { smooth: true })}
                onPlan={() => void run(() => changeStatus(p.id, "planned"), undefined, { smooth: true })} />
            ))}
            </Card>
          </div>
        );
      })}
      {done.length > 0 && (
        <div className={cx(s.group, s.groupDone)}>
          <Card title={t("group_done")} meta={String(done.length)} flush={showDone}
            actions={<button type="button" className={cx(ui.btn, ui.sm)} aria-expanded={showDone} onClick={() => setShowDone(!showDone)}>{showDone ? t("hideDone") : t("showDone")}</button>}>
            {showDone ? done.map((p) => <QueueRow key={p.id} lib={lib} p={p} plan={plans.get(p.id)} pattern={patternOf(p)} canEdit={false} flash={false} first last over={false} />) : null}
          </Card>
        </div>
      )}
    </div>
  );
}

function QueueRow({ lib, p, plan, pattern, canEdit, flash, first, last, over, onDragStart, onDragEnd, onDragOver, onDrop, onNudge, onPlan }: {
  lib: Library;
  p: Project;
  plan: ProjectPlan | undefined;
  pattern: PatternSummary | undefined;
  canEdit: boolean;
  flash: boolean;
  first: boolean;
  last: boolean;
  over: boolean;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  onDragOver?: (e: DragEvent) => void;
  onDrop?: (e: DragEvent) => void;
  onNudge?: (by: -1 | 1) => void;
  onPlan?: () => void;
}) {
  const t = useTranslations("projectsPage");
  const pic = useProjectPicture(lib, p, pattern);
  const movable = canEdit && p.status !== "done";
  const nudgeable = movable && p.status !== "wish";
  return (
    <div className={cx(s.qrow, flash && s.flash, over && s.dropBefore, p.status === "paused" && s.paused)} draggable={movable} onDragStart={(e) => {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", p.id);
      onDragStart?.();
    }} onDragEnd={onDragEnd} onDragOver={onDragOver} onDrop={onDrop} style={{ viewTransitionName: `q-${p.id.slice(8)}` }} data-testid="queue-row">
      {movable && <span className={s.handle} aria-hidden title={t("dragHint")}>⠿</span>}
      <span className={s.place}>{plan?.place ?? ""}</span>
      <Link href={projectHref(p)} className={s.qthumb} aria-label={t("openProject", { name: p.name })}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pic.src ? <img src={pic.src} alt="" className={pic.photo ? s.qphoto : undefined} /> : null}
      </Link>
      <span className={s.qtext}>
        <Link href={projectHref(p)} className={s.qname}>{p.name}</Link>
        <span className={home.cardSub}><ProjectChips p={p} plan={plan} inQueue /></span>
      </span>
      <span className={s.qactions}>
        {nudgeable && (
          <>
            <button type="button" className={ui.iconbtn} disabled={first} onClick={() => onNudge?.(-1)} aria-label={t("moveUp", { name: p.name })} title={t("moveUp", { name: p.name })}>↑</button>
            <button type="button" className={ui.iconbtn} disabled={last} onClick={() => onNudge?.(1)} aria-label={t("moveDown", { name: p.name })} title={t("moveDown", { name: p.name })}>↓</button>
          </>
        )}
        {movable && p.status === "wish" && <button type="button" className={cx(ui.btn, ui.sm)} onClick={onPlan} data-testid="queue-plan">{t("planIt")}</button>}
      </span>
    </div>
  );
}
