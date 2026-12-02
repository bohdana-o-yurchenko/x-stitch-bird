"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { projectOrder, type ProjectPlan } from "@/core/projects/plan";
import { inFocus, inQueue, MAX_FOCUS, type Needs, type Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import { projectsStore } from "@/editor/projects";
import type { PatternSummary } from "@/editor/types";
import { Link, useRouter } from "@/i18n/navigation";
import { Dropdown, cx, ui } from "../common/widgets";
import { Card } from "./Card";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import { useChoice } from "../threads/useChoice";
import { NewProjectDialog } from "./NewProjectDialog";
import { QueueIntro } from "./QueueIntro";
import { AddFinishedDialog } from "./StatsPage";
import { ProjectGroups } from "./ProjectGroups";
import { lacksOf, projectHref, StarButton, useProjectPicture } from "./parts";
import { percent, QuickLog, useProgress, useProgressOf } from "./Progress";
import { putManyProgress } from "@/editor/progress";
import { useProjectsPage } from "./useProjectsPage";
import s from "./projects.module.css";

/**
 * Projects (SPEC §15.71, §15.77): on top the ones in focus (★, up to three being stitched) as big cards, today's
 * crosses typed right on them; what's missing over all of them in one line (→ the shopping list); then every project
 * in groups — by status in the queue's order (moved within a group, dragged to another status) or by manufacturer —
 * as cards or rows. + New project ▾ where My patterns has + New ▾.
 */
export default function ProjectsApp() {
  const t = useTranslations("projectsPage");
  const router = useRouter();
  const { lib, allowed, projects, stash, plan, patterns, canEdit } = useProjectsPage();
  const { byProject } = useProgress();
  const [view, setView] = useChoice("stitchwork.projectsView", ["list", "gallery"] as const, "list");
  const [by, setBy] = useChoice("stitchwork.projectsBy", ["status", "maker"] as const, "status");
  const [adding, setAdding] = useState<{ pattern?: PatternSummary } | null>(null);
  const [addingDone, setAddingDone] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // started from a pattern (My patterns, the editor): /projects?new=<pattern id>
  useEffect(() => {
    if (!patterns) return;
    const id = new URLSearchParams(window.location.search).get("new");
    if (!id) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAdding({ pattern: patterns.find((p) => p.id === id) });
    window.history.replaceState(null, "", window.location.pathname);
  }, [patterns]);

  if (!allowed) return null;
  const list = projects.items ? [...projects.items.values()].sort(projectOrder) : null;
  const plans = new Map(plan?.projects.map((p) => [p.project.id, p]) ?? []);
  const patternOf = (p: Project) => (p.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined);
  const stashList = [...(stash.items?.values() ?? [])];
  // in focus: the starred ones; none starred — the ones being stitched, last logged first
  const lastDay = (p: Project) => (byProject?.get(p.id) ?? []).reduce((a, e) => (e.day > a ? e.day : a), "");
  const starred = (list ?? []).filter(inFocus);
  const focus = (starred.length ? starred : (list ?? []).filter((p) => p.status === "active").sort((a, b) => lastDay(b).localeCompare(lastDay(a)))).slice(0, MAX_FOCUS);
  const missing = plan ? plan.toBuy.threads.length + plan.toBuy.beads.length + plan.toBuy.fabrics.length : 0;
  const openCount = (list ?? []).filter((p) => inQueue(p.status)).length;
  const create = async (p: Project, needs: Needs | null, days?: { day: string; stitches: number }[]) => {
    const made = { ...p, needs: needs ?? (p.patternId ? await lib.needsOf(p.patternId) : null) };
    const at = p.patternId ? patterns?.find((x) => x.id === p.patternId)?.updatedAt : undefined;
    if (!(await projectsStore.put({ ...made, ...(at && made.needs ? { needsAt: at } : {}) }))) return false;
    // another app's progress (SPEC §15.81): its days, logged
    if (days?.length) await putManyProgress(days.map((d) => ({ project: made.id, day: d.day, stitches: d.stitches })));
    router.push(`/projects/${made.id.slice("project:".length)}`);
    return true;
  };
  const newMenu = canEdit && (
    <Dropdown className={cx(ui.btn, ui.primary)} label={t("add")} items={[
      { label: t("newProjectMenu"), onClick: () => setAdding({}) },
      "-",
      { label: t("finishedBeforeMenu"), onClick: () => setAddingDone(true) },
    ]} />
  );

  return (
    <div className={home.page}>
      <main className={home.main} data-testid="projects-page">
        <header className={s.pageHead}>
          <h1>{t("pageTitle")}</h1>
          <span className={s.pageActions}>
            <Link href="/projects/stats" className={ui.btn} data-testid="projects-stats">{t("statsLink")}</Link>
            <span data-testid="project-add">{newMenu}</span>
          </span>
        </header>

        {notice && (
          <div className={home.banner} role="status">
            <p>{notice}</p>
            <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => setNotice(null)}>{t("ok")}</button>
          </div>
        )}

        {focus.length > 0 && (
          <section className={s.focus} data-testid="focus">
            {focus.map((p) => <FocusCard key={p.id} lib={lib} p={p} pattern={patternOf(p)} plan={plans.get(p.id)} canEdit={canEdit} onNotice={setNotice} />)}
          </section>
        )}

        {missing > 0 && (
          <Card title={t("toBuyTab")} testId="projects-missing" meta={t("missingSummary", { colours: plan!.toBuy.threads.length + plan!.toBuy.beads.length, fabrics: plan!.toBuy.fabrics.length, projects: openCount })}
            actions={<Link href="/projects/buy" className={cx(ui.btn, ui.sm)} data-testid="projects-to-buy">{t("shoppingList")}</Link>} />
        )}

        <QueueIntro />

        {list && !list.length ? (
          <section className={home.empty} data-testid="projects-empty">
            <h1>{t("emptyTitle")}</h1>
            <p className={ui.hint}>{t("emptyHint")}</p>
            {canEdit && (
              <div className={home.emptyButtons}>
                <button type="button" className={cx(ui.btn, ui.primary)} onClick={() => setAdding({})} data-testid="project-add">{t("add")}</button>
              </div>
            )}
          </section>
        ) : (
          <section>
            <div className={home.listHead}>
              <h2>{t("all")}</h2>
              <span className={s.groupBy}>
                <span className={ui.hint}>{t("groupBy")}</span>
                <div className={ui.seg} role="radiogroup" aria-label={t("groupBy")}>
                  {(["status", "maker"] as const).map((b) => (
                    <button key={b} type="button" role="radio" aria-checked={by === b} className={cx(by === b && ui.on)} onClick={() => setBy(b)} data-testid={`group-by-${b}`}>{t(`groupBy_${b}`)}</button>
                  ))}
                </div>
              </span>
              <span className={home.spacer} />
              <div className={cx(ui.seg, home.viewSwitch)} role="group" aria-label={t("view")}>
                {(["list", "gallery"] as const).map((v) => (
                  <button key={v} type="button" className={cx(view === v && ui.on)} aria-pressed={view === v} onClick={() => setView(v)} data-testid={`projects-view-${v}`}>{t(`view_${v}`)}</button>
                ))}
              </div>
            </div>
            {!list ? <p className={ui.hint}>{projects.failed ? t("unreachable") : t("loading")}</p>
              : <ProjectGroups lib={lib} list={list} plans={plans} patternOf={patternOf} patterns={patterns} stash={stashList} view={view} by={by} canEdit={canEdit} onNotice={setNotice} />}
          </section>
        )}
        {projects.failed && list && <p className={ui.warn} role="alert">{t("notSaved")}</p>}
      </main>
      <HomeFooter />
      {addingDone && <AddFinishedDialog onClose={() => setAddingDone(false)} />}
      {adding && patterns && <NewProjectDialog lib={lib} patterns={patterns} pattern={adding.pattern} onClose={() => setAdding(null)} onCreate={create} />}
    </div>
  );
}

/** A project in focus: big — its picture, name, manufacturer, the bar, the forecast, today's crosses typed right here. */
function FocusCard({ lib, p, pattern, plan, canEdit, onNotice }: { lib: Library; p: Project; pattern: PatternSummary | undefined; plan: ProjectPlan | undefined; canEdit: boolean; onNotice: (t: string) => void }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const pic = useProjectPicture(lib, p, pattern);
  const g = useProgressOf(p);
  const n = (x: number) => x.toLocaleString(locale);
  const date = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
  return (
    <article className={s.focusCard} data-testid="focus-card">
      <span className={s.focusPicture}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pic.src ? <img src={pic.src} alt="" className={cx(pic.photo && s.pictureFill)} /> : null}
      </span>
      <div className={s.focusBody}>
        <div className={s.focusHead}>
          <span className={s.focusTitle}>
            <Link href={projectHref(p)} className={s.focusName} aria-label={t("openProject", { name: p.name })}>{p.name}</Link>
            {p.maker && <span className={ui.hint}>{p.maker}</span>}
          </span>
          <StarButton p={p} canEdit={canEdit} onNotice={onNotice} size={16} />
        </div>
        {g.share !== null && <div className={s.progressBar} aria-hidden><span style={{ width: `${Math.min(100, g.share * 100)}%` }} /></div>}
        <p className={s.focusFigures}>
          {g.total ? <b>{t("doneOf", { done: n(g.done), total: n(g.total) })}</b> : g.done ? <b>{t("doneN", { done: n(g.done) })}</b> : <span className={ui.hint}>{t("notStarted")}</span>}
          {g.share !== null && ` · ${percent(g.share, locale)}`}
        </p>
        <p className={ui.hint}>{[g.pace.recent ? t("paceLine", { n: n(Math.round(g.pace.recent)) }) : null, g.forecast ? t("forecastShort", { date: date(g.forecast.day) }) : null].filter(Boolean).join(" · ") || "\u00a0"}</p>
        {plan && plan.project.needs && lacksOf(plan) > 0 && <p className={s.focusLacks}>{t("lacksN", { n: lacksOf(plan) })}</p>}
      </div>
      {canEdit && <QuickLog p={p} compact />}
    </article>
  );
}
