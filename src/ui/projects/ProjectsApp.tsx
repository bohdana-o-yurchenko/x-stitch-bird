"use client";

import { useTranslations } from "next-intl";
import { makerChoices, type Status } from "@/core/projects/projects";
import type { GroupBy } from "@/core/projects/queueGroups";
import { ui } from "../common/widgets";
import { FiltersButton } from "../common/FiltersButton";
import { ListHead, listOrderClass, listSearchClass, ViewSwitch } from "../common/ListHead";
import { ListNav } from "../common/ListNav";
import { ListPage } from "../common/ListPage";
import { frame } from "../common/pageFrame";
import { PanelPart, PanelTitle } from "../common/SidePanel";
import { StatusSign } from "../common/StatusSign";
import { ProjectsGuide } from "../guide/ProjectsGuide";
import { NewProjectDialog } from "./NewProjectDialog";
import { ProjectFiltersView } from "./ProjectFiltersView";
import { ProjectGroupsSection } from "./ProjectGroupsSection";
import { FocusCardSection } from "./FocusCardSection";
import { useProjectFilters } from "./useProjectFilters";
import { useProjectGroups } from "./useProjectGroups";
import { useProjectsList } from "./useProjectsList";
import { Button, Placeholder, Select, Waiting } from "../kit";
import { SearchField } from "../common/SearchField";
import { Async } from "../common/Async";

/**
 * Projects (SPEC §15.71, §15.77): the statuses at the left — the way to a group, and where a project is dropped; in another order what narrows the list; every project in
 * groups — by status in the queue's order, by readiness or by manufacturer — as cards or rows; at the right the ones in focus
 * (★, up to three being stitched), today's crosses added from them. + New project in the list's head. Nothing yet, or the
 * list can't be read: only that is said.
 */
export default function ProjectsApp() {
  const t = useTranslations("projectsPage");
  const tc = useTranslations("common");
  const { lib, allowed, projects, patterns, canEdit, view, setView, by, setBy, adding, setAdding, query, setQuery, q, ready, list, shown: found, plans, patternOf, stashList, focus, create, reloadProjects, setNotice, patternsFailed, retryPatterns } = useProjectsList();
  const filters = useProjectFilters({ all: list ?? [], list: found, plans, by, setBy, ready }), { shown } = filters;
  const groups = useProjectGroups({ all: list ?? [], list: shown ?? [], plans, stash: stashList, by, tiles: view === "gallery", canEdit, searching: !!q || !!filters.status });
  if (!allowed) return null;
  const dialog = adding && <NewProjectDialog lib={lib} patterns={patterns} patternsFailed={patternsFailed} onRetryPatterns={retryPatterns} makers={makerChoices([...(list ?? []).map((p) => p.maker), ...(patterns ?? []).map((p) => p.designer)])} pattern={adding.pattern} onClose={() => setAdding(null)} onCreate={create} />;

  if (ready && !list?.length)
    return (
      <div className={frame.page}>
        <main className={frame.main} data-testid="projects-page">
          <Async data={list} failed={projects.failed} offline onRetry={reloadProjects} errorTitle={t("unreachableTitle")} errorHint={t("unreachableHint")} size="md">
            {() => (
              <Placeholder testId="projects-empty" title={t("emptyTitle")} hint={t("emptyHint")}>
                {canEdit && <div className={frame.emptyButtons}><Button variant="primary" icon="plus" onClick={() => setAdding({})} testId="project-add">{t("add")}</Button></div>}
              </Placeholder>
            )}
          </Async>
        </main>
        {dialog}
        <ProjectsGuide ready={!!list} />
      </div>
    );

  /** The group is ready to be gone to; false: nothing of this status in the list. */
  const pick = (key: string) => {
    if (!shown?.some((p) => p.status === (key as Status))) return false;
    if (!groups.open(key)) groups.setOpen(key, true);
    return true;
  };
  return (<>
    <ListPage testId="projects-page" navLabel={t(filters.on ? "filters" : "statuses")} filters={filters.on} asideLabel={t("starred")} asideTestId="focus" asideHeight={210}
      nav={filters.on ? <ProjectFiltersView {...filters} /> : <ListNav first={filters.first} label={t("statuses")} testId="status-nav" dragging={!!groups.dragging} list={ready && shown?.length ? groups.groups.map((g) => g.key).join() : null} onPick={pick}
        names={groups.names.map((n) => ({ ...n, count: ready ? n.count : undefined, sign: <StatusSign status={n.key} /> }))} />}
      head={
        <ListHead page title={filters.title ?? t("all")} help="projects#queue" count={ready ? (shown?.length ?? null) : null} under={<>
          {filters.on && <FiltersButton label={t("filters")} chosen={filters.chosen}><ProjectFiltersView {...filters} sheet /></FiltersButton>}
          <SearchField label={tc("searchFor.projects")} title={t("searchProjects")} className={listSearchClass} value={query} onChange={(v) => setQuery(v)} disabled={!ready} testId="projects-search" />
          <Select className={listOrderClass} label={t("groupBy")} value={by} onChange={(v) => filters.change(v as GroupBy)} disabled={!ready} testId="projects-group-by">
            <option value="status">{t("orderStatus")}</option>
            <option value="readiness">{t("orderReadiness")}</option>
            <option value="maker">{t("orderMaker")}</option>
          </Select>
        </>}>
          <ViewSwitch value={view} onChange={setView} label={t("view")} labels={{ gallery: t("view_gallery"), list: t("view_list") }} disabled={!ready} testId="projects-view" />
          {/* one way in, whatever it is — finished before the app too (SPEC §15.81) */}
          {canEdit && <span data-testid="project-add"><Button variant="primary" icon="plus" testId="project-add-button" disabled={!ready} onClick={() => setAdding({})}>{t("add")}</Button></span>}
        </ListHead>
      }
      note={!canEdit && <p className={ui.hint} data-testid="read-only">{t("readOnly")}</p>}
      aside={ready && focus.length ? focus.map((p, i) => (
        <PanelPart key={p.id}>
          {!i && <PanelTitle icon="star">{t("starred")}</PanelTitle>}
          <FocusCardSection lib={lib} p={p} first={!i} pattern={patternOf(p)} patterns={patterns} plan={plans.get(p.id)} canEdit={canEdit} onNotice={setNotice} />
        </PanelPart>
      )) : <PanelPart><PanelTitle icon="star">{t("starred")}</PanelTitle>{ready && <Placeholder size="sm" art="choose" title={t("focusEmptyTitle")} hint={t("focusEmpty")} testId="focus-empty" />}</PanelPart>}>
      {!ready || !shown ? <div aria-busy="true" data-testid="projects-loading"><Waiting /></div>
        : !shown.length ? <Placeholder art="noMatch" testId="projects-none" title={t("noMatch")} hint={q ? t("noMatchHint") : undefined}><Button testId="clear-filters" onClick={() => { setQuery(""); filters.clear(); }}>{t("clearFilters")}</Button></Placeholder>
        : <ProjectGroupsSection lib={lib} q={groups} list={shown} plans={plans} patternOf={patternOf} patterns={patterns} view={view} by={by} only={!!filters.title} canEdit={canEdit} onNotice={setNotice} />}
    </ListPage>
    {dialog}
    <ProjectsGuide ready={ready && !!list} />
  </>);
}
