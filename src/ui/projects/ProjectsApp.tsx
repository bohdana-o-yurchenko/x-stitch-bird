"use client";

import { useTranslations } from "next-intl";
import { makerChoices } from "@/core/projects/projects";
import { ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { EmptyState } from "../common/EmptyState";
import { ListHead, listSearchClass, ViewSwitch } from "../common/ListHead";
import { frame } from "../common/pageFrame";
import { TopCards } from "../common/Tiles";
import { NewProjectDialog } from "./NewProjectDialog";
import { QueueIntroSection } from "./QueueIntroSection";
import { ProjectGroupsSection } from "./ProjectGroupsSection";
import { FocusCardSection } from "./FocusCardSection";
import { useProjectsList } from "./useProjectsList";
import { Button, RowsSkeleton, Select, TileGridSkeleton } from "../kit";
import { SearchField } from "../common/SearchField";
import { Async } from "../common/Async";

/**
 * Projects (SPEC §15.71, §15.77): on top the ones in focus (★, up to three being stitched) as big cards, today's
 * crosses typed right on them; then every project in groups — by status in the queue's order (moved within a group, dragged to another status) or by manufacturer —
 * as cards or rows. + New project ▾ where My patterns has + New ▾.
 */
export default function ProjectsApp() {
  const t = useTranslations("projectsPage");
  const tc = useTranslations("common");
  const { lib, allowed, projects, patterns, canEdit, view, setView, by, setBy, adding, setAdding, query, setQuery, q, ready, list, shown, plans, patternOf, stashList, focus, create, reloadProjects, setNotice } = useProjectsList();
  if (!allowed) return null;
  // one way in, whatever it is — finished before the app too (SPEC §15.81)
  const newMenu = canEdit && <Button variant="primary" onClick={() => setAdding({})}>{t("add")}</Button>;

  return (
    <div className={frame.page}>
      <main className={frame.main} data-testid="projects-page">
        {!canEdit && <p className={ui.hint} data-testid="read-only">{t("readOnly")}</p>}

        {!ready ? (
          <div aria-busy="true" data-testid="projects-loading">{view === "gallery" ? <TileGridSkeleton /> : <RowsSkeleton thumb={52} height={68} />}</div>
        ) : (<>
        {focus.length > 0 && (
          <TopCards testId="focus">
            {focus.map((p) => <FocusCardSection key={p.id} lib={lib} p={p} pattern={patternOf(p)} plan={plans.get(p.id)} canEdit={canEdit} onNotice={setNotice} />)}
          </TopCards>
        )}

        <QueueIntroSection />

        {list && !list.length ? (
          <EmptyState testId="projects-empty" title={t("emptyTitle")} hint={t("emptyHint")}>
            {canEdit && (
              <div className={frame.emptyButtons}>
                <Button variant="primary" onClick={() => setAdding({})} testId="project-add">{t("add")}</Button>
              </div>
            )}
          </EmptyState>
        ) : (
          <section>
            {/* as My designs' head: the title and how many, search, the order, the view, what's beside, + New */}
            <ListHead title={t("all")} help="projects#queue" count={shown?.length ?? null}>
              <SearchField label={tc("searchFor.projects")} title={t("searchProjects")} className={listSearchClass} value={query} onChange={(v) => setQuery(v)} disabled={!list} testId="projects-search" />
              <Select label={t("groupBy")} value={by} onChange={(v) => setBy(v as typeof by)} disabled={!list} testId="projects-group-by">
                <option value="status">{t("orderStatus")}</option>
                <option value="readiness">{t("orderReadiness")}</option>
                <option value="maker">{t("orderMaker")}</option>
              </Select>
              <ViewSwitch value={view} onChange={setView} label={t("view")} labels={{ gallery: t("view_gallery"), list: t("view_list") }} testId="projects-view" />
              {newMenu && <span data-testid="project-add">{newMenu}</span>}
            </ListHead>
            <Async data={list && shown} failed={projects.failed} onRetry={reloadProjects} errorTitle={t("unreachable")}
              skeleton={view === "gallery" ? <TileGridSkeleton /> : <RowsSkeleton thumb={52} height={68} />}>
              {(shown) => (q && !shown.length ? <EmptyState title={t("noMatch")} />
                : <ProjectGroupsSection lib={lib} list={shown} plans={plans} patternOf={patternOf} patterns={patterns} stash={stashList} view={view} by={by} canEdit={canEdit} onNotice={setNotice} />)}
            </Async>
          </section>
        )}
        </>)}
      </main>
      <HomeFooter />
      {adding && patterns && <NewProjectDialog lib={lib} patterns={patterns} makers={makerChoices([...(list ?? []).map((p) => p.maker), ...patterns.map((p) => p.designer)])} pattern={adding.pattern} status={adding.status} onClose={() => setAdding(null)} onCreate={create} />}
    </div>
  );
}
