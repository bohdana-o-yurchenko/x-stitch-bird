"use client";

import { useState, type DragEvent, type HTMLAttributes, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { ProjectPlan } from "@/core/projects/plan";
import { QUEUE_ORDER, type Project, type Status } from "@/core/projects/projects";
import type { StashItem } from "@/core/stash/stash";
import type { Library } from "@/editor/library";
import { changeStatus, moveProject, nudge } from "@/editor/queue";
import type { PatternSummary } from "@/editor/types";
import { cx } from "../common/widgets";
import home from "../home/home.module.css";
import { Tile } from "../common/Tiles";
import { ListRow, listRowAboveClass } from "../common/ListRow";
import { useChange, useFlash } from "./changes";
import { FinishDialog } from "./FinishDialog";
import { DaysLeft, percent, useProgressOf } from "./Progress";
import { lacksOf } from "@/core/projects/plan";
import { NeedsDot, ProjectChips, projectHref, ProjectMenu, useProjectPicture } from "./parts";
import s from "./projects.module.css";
import { Button, Card, IconButton } from "../kit";

export type View = "gallery" | "list";
export type GroupBy = "status" | "maker" | "readiness";

/**
 * Every project in groups (SPEC §15.73, §15.77), as cards or rows. By status — in the queue's order (stitching,
 * paused, planned, gathered; wished-for; finished folded) — a project is dragged (or moved with ↑ ↓) within its
 * group. Above them a bar of every status, with its count, stays in view while scrolling (a click goes to the group);
 * dragging, its chips and the other groups are where a project can go — dropped there, it takes that status at the
 * end of its group, said with Undo (onto Finished: the Finish dialog). By manufacturer: the same order, nothing moves.
 * By readiness (B55): the ones with everything first, then those missing the fewest, then those whose materials
 * aren't known yet; finished last, folded. Nothing moves there either.
 */
export function ProjectGroups({ lib, list, plans, patternOf, patterns, stash, view, by, canEdit, onNotice }: {
  lib: Library;
  list: Project[];
  plans: ReadonlyMap<string, ProjectPlan>;
  patternOf: (p: Project) => PatternSummary | undefined;
  patterns: PatternSummary[] | null;
  stash: StashItem[];
  view: View;
  by: GroupBy;
  canEdit: boolean;
  onNotice: (t: string) => void;
}) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  const flash = useFlash();
  const [dragging, setDragging] = useState<Project | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [target, setTarget] = useState<Status | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [finishing, setFinishing] = useState<string | null>(null);

  const stop = () => {
    setDragging(null);
    setOver(null);
    setTarget(null);
  };
  const moveTo = (p: Project, st: Status) => {
    stop();
    if (st === p.status) return;
    if (st === "done") return setFinishing(p.id);
    void run(() => changeStatus(p.id, st), () => t("movedTo", { name: p.name, status: t(`status_${st}`) }), { smooth: true });
  };
  const dropBefore = (before: string | null) => {
    const p = dragging;
    stop();
    if (p && p.id !== before) void run(() => moveProject(p.id, before), undefined, { smooth: true });
  };
  // drag events: over an item of its own group (its place), or over another group / a status chip (a new status)
  const overItem = (q: Project) => (e: DragEvent) => {
    if (!dragging || dragging.status !== q.status) return;
    e.preventDefault();
    e.stopPropagation();
    if (over !== q.id) setOver(q.id);
    if (target) setTarget(null);
  };
  const overStatus = (st: Status) => (e: DragEvent) => {
    if (!dragging) return;
    e.preventDefault();
    e.stopPropagation();
    if (st === dragging.status) {
      if (target) setTarget(null);
      return;
    }
    if (target !== st) setTarget(st);
    if (over) setOver(null);
  };

  const groups: { key: string; title: string; meta?: ReactNode; status?: Status; items: Project[] }[] = by === "status"
    ? QUEUE_ORDER.map((st) => ({ key: st, title: t(`status_${st}`), meta: t(`groupHint_${st}`), status: st, items: list.filter((p) => p.status === st) }))
    : by === "readiness" ? readiness(list, plans).map((g) => ({ ...g, title: t(`ready_${g.key}`), meta: t(`readyHint_${g.key}`) }))
    : [...new Set(list.map((p) => p.maker?.trim() ?? ""))].sort((a, b) => (!a ? 1 : !b ? -1 : a.localeCompare(b))).map((m) => ({ key: `m:${m}`, title: m || t("noMaker"), items: list.filter((p) => (p.maker?.trim() ?? "") === m) }));

  const item = (p: Project, i: number, items: Project[], movable: boolean) => {
    const props = {
      lib, p, plan: plans.get(p.id), pattern: patternOf(p), patterns, stash, canEdit, onNotice,
      withStatus: by !== "status", flash: flash.has(p.id), over: over === p.id, movable,
      first: i === 0, last: i === items.length - 1,
      onNudge: (d: -1 | 1) => void run(() => nudge(p.id, d), undefined, { smooth: true }),
      drag: movable ? {
        draggable: true,
        onDragStart: (e: DragEvent) => {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", p.id);
          // the browser takes the picture of what's dragged first; the page changes a moment later
          setTimeout(() => setDragging(p), 0);
        },
        onDragEnd: stop,
        onDragOver: overItem(p),
        onDrop: (e: DragEvent) => {
          // onto a row of another status: that's the group's drop (a new status), not a place among these
          if (!dragging || dragging.status !== p.status) return;
          e.preventDefault();
          e.stopPropagation();
          dropBefore(p.id);
        },
      } : {},
    };
    return view === "list" ? <ProjectLine key={p.id} {...props} /> : <ProjectCard key={p.id} {...props} />;
  };

  return (
    <div className={s.queue} data-testid="queue" onDragOver={() => target && setTarget(null)}>
      {by === "status" && (
        // every status, always in view while scrolling: where each group is (a click goes there), and — dragging —
        // where a project can go
        <nav className={cx(s.rail, dragging && s.railDragging)} aria-label={t("status")} data-testid="status-rail">
          {QUEUE_ORDER.map((st) => {
            const n = list.filter((p) => p.status === st).length, own = dragging?.status === st;
            return (
              <button key={st} type="button" className={cx(s.railChip, own && s.railOwn, target === st && s.railTarget)} disabled={!n && !dragging}
                onClick={() => document.querySelector(`[data-testid="group-${st}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                onDragOver={dragging ? overStatus(st) : undefined}
                onDrop={dragging ? (e) => {
                  e.preventDefault();
                  if (own) stop();
                  else moveTo(dragging, st);
                } : undefined} data-testid={`rail-${st}`}>
                {t(`status_${st}`)}<span className={s.railN}>{n}</span>
              </button>
            );
          })}
        </nav>
      )}
      {groups.map((g) => {
        // an empty status isn't shown, not even while dragging (the page doesn’t move): its chip in the bar is where it’s dropped
        if (!g.items.length) return null;
        const own = !!dragging && g.status === dragging.status;
        const other = !!dragging && !!g.status && !own;
        const done = g.status === "done", open = !done || showDone;
        const movable = canEdit && by === "status" && !done;
        return (
          <div key={g.key} className={cx(s.group, other && s.groupOther, other && target === g.status && s.groupTarget)} data-testid={`group-${g.key}`}
            onDragOver={g.status && dragging ? overStatus(g.status) : undefined}
            onDrop={g.status && dragging ? (e) => {
              e.preventDefault();
              if (own) dropBefore(over);
              else moveTo(dragging, g.status!);
            } : undefined}>
            <Card title={g.title} meta={done ? String(g.items.length) : g.meta} flush={view === "list" && open && g.items.length > 0}
              actions={done ? <Button size="sm" aria-expanded={showDone} onClick={() => setShowDone(!showDone)}>{showDone ? t("hideDone") : t("showDone")}</Button> : null}>
              {!open ? null : view === "list" ? g.items.map((p, i) => item(p, i, g.items, movable))
                : <div className={cx(home.grid, s.groupGrid)}>{g.items.map((p, i) => item(p, i, g.items, movable))}</div>}
            </Card>
            {g.status && <span className={s.groupDrop} aria-hidden>→ {t(`status_${g.status}`)}</span>}
          </div>
        );
      })}

      {finishing && plans.get(finishing) && <FinishDialog plan={plans.get(finishing)!} stash={stash} onClose={() => setFinishing(null)} />}
    </div>
  );
}

/**
 * Projects by how ready they are (B55): all gathered, missing the fewest first (the queue's order among equals),
 * materials not known yet (its pattern not read, nothing listed), finished. Empty groups are left out by the caller.
 */
function readiness(list: readonly Project[], plans: ReadonlyMap<string, ProjectPlan>): { key: string; status?: Status; items: Project[] }[] {
  const open = list.filter((p) => p.status !== "done");
  const known = (p: Project) => !!plans.get(p.id)?.project.needs;
  const missing = open.filter((p) => known(p) && lacksOf(plans.get(p.id)) > 0);
  return [
    { key: "all", items: open.filter((p) => known(p) && !lacksOf(plans.get(p.id))) },
    // a stable sort: among equals, the order they came in (the queue's)
    { key: "missing", items: missing.sort((a, b) => lacksOf(plans.get(a.id)) - lacksOf(plans.get(b.id))) },
    { key: "unknown", items: open.filter((p) => !known(p)) },
    { key: "done", status: "done", items: list.filter((p) => p.status === "done") },
  ];
}

type ItemProps = {
  lib: Library;
  p: Project;
  plan: ProjectPlan | undefined;
  pattern: PatternSummary | undefined;
  patterns: PatternSummary[] | null;
  stash: StashItem[];
  canEdit: boolean;
  onNotice: (t: string) => void;
  withStatus: boolean;
  flash: boolean;
  over: boolean;
  movable: boolean;
  first: boolean;
  last: boolean;
  onNudge: (by: -1 | 1) => void;
  drag: Pick<HTMLAttributes<HTMLDivElement>, "draggable" | "onDragStart" | "onDragEnd" | "onDragOver" | "onDrop">;
};

function Nudge({ p, first, last, onNudge }: Pick<ItemProps, "p" | "first" | "last" | "onNudge">) {
  const t = useTranslations("projectsPage");
  if (first && last) return null;
  return (
    <span className={s.nudge}>
      <IconButton label={t("moveUp", { name: p.name })} disabled={first} onClick={() => onNudge(-1)}>↑</IconButton>
      <IconButton label={t("moveDown", { name: p.name })} disabled={last} onClick={() => onNudge(1)}>↓</IconButton>
    </span>
  );
}

/** List: a row in its group's card — the place, the picture, the name, the chips; ↑ ↓ and ⋯. All of it opens it. */
function ProjectLine({ lib, p, plan, pattern, patterns, canEdit, onNotice, withStatus, flash, over, movable, first, last, onNudge, drag }: ItemProps) {
  const t = useTranslations("projectsPage");
  const pic = useProjectPicture(lib, p, pattern);
  return (
    <ListRow className={cx(flash && s.flash, over && s.dropBefore, p.status === "paused" && s.paused)} {...drag} style={{ viewTransitionName: `q-${p.id.slice(8)}` }} testId="project-item"
      href={projectHref(p)} name={p.name} label={t("openProject", { name: p.name })} src={pic.src} photo={pic.photo}
      lead={<>
        {movable && <span className={cx(s.handle, listRowAboveClass)} aria-hidden title={t("dragHint")}>⠿</span>}
        <span className={s.place}>{plan?.place ?? ""}</span>
      </>}
      facts={<>
        {p.maker && !withStatus && <span className={s.makerChip}>{p.maker}</span>}
        <ProjectChips p={p} plan={plan} withStatus={withStatus} />
        <DaysLeft p={p} className={s.daysLeft} />
      </>}
      actions={<>
        {movable && <Nudge p={p} first={first} last={last} onNudge={onNudge} />}
        <ProjectMenu project={p} canEdit={canEdit} onNotice={onNotice} lib={lib} patterns={patterns} />
      </>} />
  );
}

/**
 * Gallery: the picture (a thin bar of how far, once anything is stitched), the name; under it what it lacks as a dot,
 * the maker (its status when not grouped by it) and the days left; ↑ ↓ on hover.
 */
function ProjectCard({ lib, p, plan, pattern, patterns, canEdit, onNotice, withStatus, flash, over, movable, first, last, onNudge, drag }: ItemProps) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const pic = useProjectPicture(lib, p, pattern);
  const { share } = useProgressOf(p);
  const stitched = share !== null && share > 0 && p.status !== "wish" ? share : null;
  const second = withStatus ? t(`status_${p.status}`) : p.maker;
  return (
    <div className={cx(s.tileWrap, flash && s.flash, over && s.dropBeforeTile)} {...drag} style={{ viewTransitionName: `q-${p.id.slice(8)}` }}>
      <Tile noDrag href={projectHref(p)} src={pic.src} photo={pic.photo} title={p.name} label={t("openProject", { name: p.name })} testId="project-item"
        bar={stitched} barLabel={stitched !== null ? `${t("progressTitle")}: ${percent(stitched, locale)}` : undefined}
        sub={<span className={s.tileChips}><NeedsDot p={p} plan={plan} />{second && <span className={s.tileMaker} title={second}>{second}</span>}<DaysLeft p={p} className={s.daysLeft} /></span>}
        menu={<>
          {movable && <Nudge p={p} first={first} last={last} onNudge={onNudge} />}
          <ProjectMenu project={p} canEdit={canEdit} onNotice={onNotice} lib={lib} patterns={patterns} />
        </>} />
    </div>
  );
}
