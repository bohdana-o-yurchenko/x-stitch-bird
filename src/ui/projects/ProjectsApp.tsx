"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { projectOrder, type ProjectPlan } from "@/core/projects/plan";
import { inFocus, inQueue, makerChoices, MAX_FOCUS, type Needs, type Project, type Status } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import { projectsStore } from "@/editor/projects";
import type { PatternSummary } from "@/editor/types";
import { Link, useRouter } from "@/i18n/navigation";
import { cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { EmptyState } from "../common/EmptyState";
import { ListHead, listSearchClass, ViewSwitch } from "../common/ListHead";
import { showToast } from "../common/PageToast";
import home from "../home/home.module.css";
import { useChoice } from "../threads/useChoice";
import { TopCard, TopCards } from "../common/Tiles";
import { NewProjectDialog } from "./NewProjectDialog";
import { QueueIntro } from "./QueueIntro";
import { ProjectGroups } from "./ProjectGroups";
import { lacksOf, projectHref, StarButton, useProjectPicture } from "./parts";
import { percent, QuickLog, useGuess, useProgress, useProgressOf } from "./Progress";
import { replaceProgress } from "@/editor/progress";
import { useProjectsPage } from "./useProjectsPage";
import { useKeptScroll } from "./keptScroll";
import s from "./projects.module.css";
import { Button, buttonClass, Card, RowsSkeleton, SearchField, Select, TileGridSkeleton } from "../kit";
import { Async } from "../common/Async";

/**
 * Projects (SPEC §15.71, §15.77): on top the ones in focus (★, up to three being stitched) as big cards, today's
 * crosses typed right on them; what's missing over all of them in one line (→ the shopping list); then every project
 * in groups — by status in the queue's order (moved within a group, dragged to another status) or by manufacturer —
 * as cards or rows. + New project ▾ where My patterns has + New ▾.
 */
export default function ProjectsApp() {
  const t = useTranslations("projectsPage");
  const tc = useTranslations("common");
  const router = useRouter();
  const { lib, allowed, projects, stash, plan, patterns, canEdit } = useProjectsPage();
  const { byProject } = useProgress();
  const [view, setView] = useChoice("stitchwork.projectsView", ["list", "gallery"] as const, "list");
  const [by, setBy] = useChoice("stitchwork.projectsBy", ["status", "readiness", "maker"] as const, "status");
  const [adding, setAdding] = useState<{ pattern?: PatternSummary; status?: Status } | null>(null);
  const setNotice = (text: string) => showToast(text);
  const [query, setQuery] = useState("");
  // started from a pattern (My patterns, the editor): /projects?new=<pattern id>; a finished one (My stats): ?new=done
  useEffect(() => {
    if (!patterns || !canEdit) return;
    const id = new URLSearchParams(window.location.search).get("new");
    if (!id) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAdding(id === "done" ? { status: "done" } : { pattern: patterns.find((p) => p.id === id) });
    window.history.replaceState(null, "", window.location.pathname);
  }, [patterns, canEdit]);

  // what's on top (in focus, what's missing) comes from the list and the plan: until both are known, the page is one
  // skeleton — then all of it at once, nothing pushed down after (B65)
  const ready = !!projects.failed || (!!projects.items && (!!plan || !!stash.failed));
  // back from a project: where the list was scrolled (B40)
  useKeptScroll(allowed && ready, !!plan || !!projects.failed);

  if (!allowed) return null;
  const list = projects.items ? [...projects.items.values()].sort(projectOrder) : null;

  // search (as My designs): its name, manufacturer, pattern's name
  const q = query.trim().toLocaleLowerCase();
  const shown = list && (!q ? list : list.filter((p) => [p.name, p.maker, patterns?.find((x) => x.id === p.patternId)?.name].some((v) => v?.toLocaleLowerCase().includes(q))));
  const plans = new Map(plan?.projects.map((p) => [p.project.id, p]) ?? []);
  const patternOf = (p: Project) => (p.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined);
  const stashList = [...(stash.items?.values() ?? [])];
  // in focus: the starred ones, pinned; the places left go to others being stitched, last logged first
  const lastDay = (p: Project) => (byProject?.get(p.id) ?? []).reduce((a, e) => (e.day > a ? e.day : a), "");
  const starred = (list ?? []).filter(inFocus);
  const others = (list ?? []).filter((p) => p.status === "active" && !inFocus(p)).sort((a, b) => lastDay(b).localeCompare(lastDay(a)));
  const focus = [...starred, ...others].slice(0, MAX_FOCUS);
  const missing = plan ? plan.toBuy.threads.length + plan.toBuy.beads.length + plan.toBuy.fabrics.length : 0;
  const openCount = (list ?? []).filter((p) => inQueue(p.status)).length;
  const create = async (p: Project, needs: Needs | null, days?: { day: string; stitches: number }[]) => {
    const made = { ...p, needs: needs ?? (p.patternId ? await lib.needsOf(p.patternId, p.fabric) : null) };
    const at = p.patternId ? patterns?.find((x) => x.id === p.patternId)?.updatedAt : undefined;
    if (!(await projectsStore.put({ ...made, ...(at && made.needs ? { needsAt: at } : {}) }))) return false;
    // another app's progress (SPEC §15.81): its days, logged
    if (days?.length) await replaceProgress(made.id, days);
    router.push(`/projects/${made.id.slice("project:".length)}`);
    return true;
  };
  // one way in, whatever it is — finished before the app too (SPEC §15.81)
  const newMenu = canEdit && <Button variant="primary" onClick={() => setAdding({})}>{t("add")}</Button>;

  return (
    <div className={home.page}>
      <main className={home.main} data-testid="projects-page">
        {!canEdit && <p className={ui.hint} data-testid="read-only">{t("readOnly")}</p>}

        {!ready ? (
          <div aria-busy="true" data-testid="projects-loading">{view === "gallery" ? <TileGridSkeleton /> : <RowsSkeleton thumb={52} height={68} />}</div>
        ) : (<>
        {focus.length > 0 && (
          <TopCards testId="focus">
            {focus.map((p) => <FocusCard key={p.id} lib={lib} p={p} pattern={patternOf(p)} plan={plans.get(p.id)} canEdit={canEdit} onNotice={setNotice} />)}
          </TopCards>
        )}

        {missing > 0 && (
          <Card title={t("toBuyTab")} testId="projects-missing" meta={t("missingSummary", { colours: plan!.toBuy.threads.length + plan!.toBuy.beads.length, fabrics: plan!.toBuy.fabrics.length, projects: openCount })}
            actions={<Link href="/shopping" className={buttonClass({ size: "sm" })} data-testid="projects-to-buy">{t("shoppingList")}</Link>} />
        )}

        <QueueIntro />

        {list && !list.length ? (
          <EmptyState testId="projects-empty" title={t("emptyTitle")} hint={t("emptyHint")}>
            {canEdit && (
              <div className={home.emptyButtons}>
                <Button variant="primary" onClick={() => setAdding({})} testId="project-add">{t("add")}</Button>
              </div>
            )}
          </EmptyState>
        ) : (
          <section>
            {/* as My designs' head: the title and how many, search, the order, the view, what's beside, + New */}
            <ListHead title={t("all")} count={shown?.length ?? null}>
              <SearchField size="md" label={tc("searchFor.projects")} title={t("searchProjects")} className={listSearchClass} value={query} onChange={(v) => setQuery(v)} disabled={!list} testId="projects-search" />
              <Select size="md" label={t("groupBy")} value={by} onChange={(v) => setBy(v as typeof by)} disabled={!list} testId="projects-group-by">
                <option value="status">{t("orderStatus")}</option>
                <option value="readiness">{t("orderReadiness")}</option>
                <option value="maker">{t("orderMaker")}</option>
              </Select>
              <ViewSwitch value={view} onChange={setView} label={t("view")} labels={{ gallery: t("view_gallery"), list: t("view_list") }} testId="projects-view" />
              {newMenu && <span data-testid="project-add">{newMenu}</span>}
            </ListHead>
            <Async data={list && shown} failed={projects.failed} onRetry={projectsStore.reload} errorTitle={t("unreachable")}
              skeleton={view === "gallery" ? <TileGridSkeleton /> : <RowsSkeleton thumb={52} height={68} />}>
              {(shown) => (q && !shown.length ? <EmptyState title={t("noMatch")} />
                : <ProjectGroups lib={lib} list={shown} plans={plans} patternOf={patternOf} patterns={patterns} stash={stashList} view={view} by={by} canEdit={canEdit} onNotice={setNotice} />)}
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

/** A project in focus (the top card, as My designs' continue card): its name, manufacturer, the bar, the forecast, + today. */
function FocusCard({ lib, p, pattern, plan, canEdit, onNotice }: { lib: Library; p: Project; pattern: PatternSummary | undefined; plan: ProjectPlan | undefined; canEdit: boolean; onNotice: (t: string) => void }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const pic = useProjectPicture(lib, p, pattern);
  const g = useProgressOf(p);
  const guess = useGuess(p, g);
  const n = (x: number) => x.toLocaleString(locale);
  const date = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
  // the pace, then when it'd be done: short, each kept whole — a narrow card puts the date on a line of its own
  const line = [g.pace.recent ? t("paceShort", { n: n(Math.round(g.pace.recent)) }) : null, g.forecast ? t("forecastShort", { date: date(g.forecast.day) }) : guess ? t("daysLeftShort", { days: guess.days }) : null].filter(Boolean);
  return (
    <TopCard href={projectHref(p)} src={pic.src} photo={pic.photo} title={p.name} label={t("openProject", { name: p.name })} sub={p.maker} testId="focus-card"
      corner={<StarButton p={p} canEdit={canEdit} onNotice={onNotice} size={16} />}
      foot={canEdit ? <QuickLog p={p} compact /> : undefined}>
      {g.share !== null && <div className={s.progressBar} aria-hidden><span style={{ width: `${Math.min(100, g.share * 100)}%` }} /></div>}
      <p className={s.focusFigures}>
        {g.total ? <b>{t("doneOf", { done: n(g.done), total: n(g.total) })}</b> : g.done ? <b>{t("doneN", { done: n(g.done) })}</b> : <span className={ui.hint}>{t("notStarted")}</span>}
        {g.share !== null && ` · ${percent(g.share, locale)}`}
      </p>
      <p className={cx(ui.hint, s.focusLine)} title={g.pace.recent ? t("paceLine", { n: n(Math.round(g.pace.recent)) }) : undefined}>{line.length ? line.map((x) => <span key={x}>{x}</span>) : "\u00a0"}</p>
      {plan && plan.project.needs && lacksOf(plan) > 0 && <p className={s.focusLacks}>{t("lacksN", { n: lacksOf(plan) })}</p>}
    </TopCard>
  );
}
