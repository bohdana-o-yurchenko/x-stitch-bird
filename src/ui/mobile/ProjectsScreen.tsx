"use client";

import { useLocale, useTranslations } from "next-intl";
import { QUEUE_ORDER, makerChoices, type Project } from "@/core/projects/projects";
import { daysBetween, totalOf } from "@/core/projects/progress";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Async } from "../common/Async";
import { EmptyState } from "../common/EmptyState";
import { ListRow, listRowsClass } from "../common/ListRow";
import { useFormFactor } from "../hooks/useFormFactor";
import { Disclosure, IconButton, RowsSkeleton, Tag } from "../kit";
import { SearchField } from "../common/SearchField";
import { NewProjectDialog } from "../projects/NewProjectDialog";
import { projectsStore } from "@/editor/projects";
import { projectHref } from "../projects/projectHref";
import { useProjectPicture } from "../projects/useProjectPicture";
import { percent, useGuess, useProgressOf } from "../projects/useProgress";
import { useProjectsList } from "../projects/useProjectsList";
import { BarAction } from "./BarAction";
import { ProjectView } from "./ProjectScreen";
import s from "./mobile.module.css";

/**
 * Projects on a phone or tablet (mobile plan 3.2): the groups as on a laptop — stitching, paused, planned, kitted, kitting,
 * wished-for, finished (folded) — each project a large row: its picture, name, how far and how many days are left. ＋
 * in the bar makes a new project (the same dialog, as a full-height sheet). A tablet has the open project beside the
 * list. Everything — the list, the plan, the dialog's saving — is what the laptop's page uses (`useProjectsList`).
 */
export function ProjectsScreen({ selected }: { selected?: string }) {
  const t = useTranslations("projectsPage");
  const tc = useTranslations("common");
  const tablet = useFormFactor() === "tablet";
  const { lib, allowed, projects, patterns, canEdit, adding, setAdding, query, setQuery, ready, list, shown, patternOf, create } = useProjectsList();
  if (!allowed) return null;
  const rows = (
    <section className={s.screen} data-testid="projects-page">
      {canEdit && <BarAction><IconButton icon="plus" variant="filled" label={t("add")} size="lg" onClick={() => setAdding({})} testId="project-add" /></BarAction>}
      <SearchField size="lg" label={tc("searchFor.projects")} title={t("searchProjects")} value={query} onChange={setQuery} disabled={!list} testId="projects-search" />
      <Async data={ready && shown ? shown : null} failed={projects.failed} onRetry={projectsStore.reload} errorTitle={t("unreachable")} skeleton={<RowsSkeleton rows={6} thumb={52} height={72} />}
        isEmpty={() => !list?.length} empty={<EmptyState testId="projects-empty" title={t("emptyTitle")} hint={t("emptyHint")} />}>
        {(shown) => (q(query) && !shown.length ? <EmptyState title={t("noMatch")} /> : <Groups lib={lib} list={shown} patternOf={patternOf} selected={selected} />)}
      </Async>
      {adding && patterns && (
        <NewProjectDialog lib={lib} patterns={patterns} makers={makerChoices([...(list ?? []).map((p) => p.maker), ...patterns.map((p) => p.designer)])}
          pattern={adding.pattern} status={adding.status} onClose={() => setAdding(null)} onCreate={create} />
      )}
    </section>
  );
  if (!tablet) return rows;
  return (
    <div className={s.split}>
      <div className={s.splitList}>{rows}</div>
      <div className={s.splitDetail}>{selected ? <ProjectView id={selected} embedded /> : <EmptyState title={t("pickProject")} />}</div>
    </div>
  );
}

const q = (v: string) => !!v.trim();

function Groups({ lib, list, patternOf, selected }: { lib: Library; list: Project[]; patternOf: (p: Project) => PatternSummary | undefined; selected?: string }) {
  const t = useTranslations("projectsPage");
  return (
    <div className={s.groups}>
      {QUEUE_ORDER.map((st) => {
        const items = list.filter((p) => p.status === st);
        if (!items.length) return null;
        const body = <div className={listRowsClass}>{items.map((p) => <ProjectRow key={p.id} lib={lib} p={p} pattern={patternOf(p)} selected={selected === p.id.slice("project:".length)} />)}</div>;
        const head = <>{t(`status_${st}`)} <Tag>{items.length}</Tag></>;
        // finished ones fold: they are the long tail
        return st === "done"
          ? <Disclosure key={st} look="section" summary={head} testId={`group-${st}`}>{body}</Disclosure>
          : <section key={st} data-testid={`group-${st}`}><h2 className={s.groupTitle}>{head}</h2>{body}</section>;
      })}
    </div>
  );
}

function ProjectRow({ lib, p, pattern, selected }: { lib: Library; p: Project; pattern: PatternSummary | undefined; selected: boolean }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const pic = useProjectPicture(lib, p, pattern);
  const g = useProgressOf(p);
  const guess = useGuess(p, g);
  const facts = [
    g.share !== null ? percent(g.share, locale) : totalOf(p) ? t("notStarted") : null,
    p.status !== "done" && g.forecast ? t("daysLeftShort", { days: Math.max(1, daysBetween(g.until, g.forecast.day)) }) : guess ? t("daysLeftShort", { days: guess.days }) : null,
    p.maker || null,
  ].filter(Boolean).join(" · ");
  return (
    <ListRow size="lg" href={projectHref(p)} name={p.name} label={t("openProject", { name: p.name })} src={pic.src} photo={pic.photo}
      facts={<span>{facts || " "}</span>} actions={null} className={selected ? s.rowOn : undefined} testId="project-row" />
  );
}
