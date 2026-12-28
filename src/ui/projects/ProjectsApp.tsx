"use client";

import { useTranslations } from "next-intl";
import { makerChoices } from "@/core/projects/projects";
import { cx, ui } from "../common/widgets";
import { ListHead, listOrderClass, listSearchClass, ViewSwitch } from "../common/ListHead";
import { frame } from "../common/pageFrame";
import { TopCards } from "../common/Tiles";
import { NewProjectDialog } from "./NewProjectDialog";
import { ProjectGroupsSection } from "./ProjectGroupsSection";
import { FocusCardSection } from "./FocusCardSection";
import { useProjectsList } from "./useProjectsList";
import s from "./list.module.css";
import { Button, Placeholder, Select, Waiting } from "../kit";
import { SearchField } from "../common/SearchField";
import { Async } from "../common/Async";

/**
 * Projects (SPEC §15.71, §15.77): on top the ones in focus (★, up to three being stitched) as big cards, today's
 * crosses added from them; then every project in groups — by status in the queue's order (moved within a group,
 * dragged to another status), by readiness or by manufacturer — as cards or rows. + New project in the list's head.
 */
export default function ProjectsApp() {
  const t = useTranslations("projectsPage");
  const tc = useTranslations("common");
  const { lib, allowed, projects, patterns, canEdit, view, setView, by, setBy, adding, setAdding, query, setQuery, q, ready, list, shown, plans, patternOf, stashList, focus, create, reloadProjects, setNotice, patternsFailed, retryPatterns } = useProjectsList();
  if (!allowed) return null;
  // one way in, whatever it is — finished before the app too (SPEC §15.81)
  const newMenu = canEdit && <Button variant="primary" icon="plus" onClick={() => setAdding({})}>{t("add")}</Button>;

  return (
    <div className={frame.page}>
      <main className={s.main} data-testid="projects-page">
        {!canEdit && <p className={cx(ui.hint, s.readOnly)} data-testid="read-only">{t("readOnly")}</p>}

        {!ready ? (
          <div aria-busy="true" data-testid="projects-loading"><Waiting /></div>
        ) : (<>
        {focus.length > 0 && (
          <TopCards testId="focus">
            {focus.map((p, i) => <FocusCardSection key={p.id} lib={lib} p={p} first={!i} pattern={patternOf(p)} patterns={patterns} plan={plans.get(p.id)} canEdit={canEdit} onNotice={setNotice} />)}
          </TopCards>
        )}

        {list && !list.length ? (
          <Placeholder testId="projects-empty" title={t("emptyTitle")} hint={t("emptyHint")}>
            {canEdit && (
              <div className={frame.emptyButtons}>
                <Button variant="primary" icon="plus" onClick={() => setAdding({})} testId="project-add">{t("add")}</Button>
              </div>
            )}
          </Placeholder>
        ) : (
          <section className={s.all}>
            {/* as My designs' head: the title and how many, search, the order, the view, what's beside, + New */}
            <ListHead title={t("all")} help="projects#queue" count={shown?.length ?? null}>
              <SearchField label={tc("searchFor.projects")} title={t("searchProjects")} className={listSearchClass} value={query} onChange={(v) => setQuery(v)} disabled={!list} testId="projects-search" />
              <Select className={listOrderClass} label={t("groupBy")} value={by} onChange={(v) => setBy(v as typeof by)} disabled={!list} testId="projects-group-by">
                <option value="status">{t("orderStatus")}</option>
                <option value="readiness">{t("orderReadiness")}</option>
                <option value="maker">{t("orderMaker")}</option>
              </Select>
              <ViewSwitch value={view} onChange={setView} label={t("view")} labels={{ gallery: t("view_gallery"), list: t("view_list") }} disabled={!list} testId="projects-view" />
              {newMenu && <span data-testid="project-add">{newMenu}</span>}
            </ListHead>
            <Async data={list && shown} failed={projects.failed} onRetry={reloadProjects} errorTitle={t("unreachableTitle")} errorHint={t("unreachableHint")} size="md">
              {(shown) => (q && !shown.length
                ? <Placeholder size="sm" className={s.none} testId="projects-none" title={t("noMatch")} hint={t("noMatchHint")}><Button onClick={() => setQuery("")}>{t("clearFilters")}</Button></Placeholder>
                : <ProjectGroupsSection lib={lib} list={shown} plans={plans} patternOf={patternOf} patterns={patterns} stash={stashList} view={view} by={by} canEdit={canEdit} searching={!!q} onNotice={setNotice} />)}
            </Async>
          </section>
        )}
        </>)}
      </main>
      {adding && <NewProjectDialog lib={lib} patterns={patterns} patternsFailed={patternsFailed} onRetryPatterns={retryPatterns} makers={makerChoices([...(list ?? []).map((p) => p.maker), ...(patterns ?? []).map((p) => p.designer)])} pattern={adding.pattern} status={adding.status} onClose={() => setAdding(null)} onCreate={create} />}
    </div>
  );
}
