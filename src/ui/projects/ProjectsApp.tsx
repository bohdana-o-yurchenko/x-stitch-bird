"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { ProjectPlan } from "@/core/projects/plan";
import { isOpen, STATUSES, type Needs, type Project, type Status } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import { projectsStore } from "@/editor/projects";
import type { PatternSummary } from "@/editor/types";
import { Link, useRouter } from "@/i18n/navigation";
import { Dropdown, cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import { Hero, Tile } from "../home/Tiles";
import { useChoice } from "../threads/useChoice";
import { NewProjectDialog } from "./NewProjectDialog";
import { lacksOf, ProjectMenu, useProjectPicture } from "./parts";
import { useProjectsPage } from "./useProjectsPage";
import s from "./projects.module.css";

type Filter = "all" | Status;

/**
 * Projects (SPEC §15.71), like My patterns: the project being stitched as the big card; what's missing over all of
 * them in one line (→ the shopping list); then every project as a card or a row — its picture, status, what it
 * lacks, its ⋯ — filtered by status; + New project ▾ where My patterns has + New ▾.
 */
export default function ProjectsApp() {
  const t = useTranslations("projectsPage");
  const router = useRouter();
  const { lib, allowed, projects, stash, plan, patterns, canEdit } = useProjectsPage();
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useChoice("stitchwork.projectsView", ["gallery", "list"] as const, "gallery");
  const [adding, setAdding] = useState<{ pattern?: PatternSummary } | null>(null);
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
  const list = projects.items ? [...projects.items.values()].sort((a, b) => (b.started ?? b.created) - (a.started ?? a.created)) : null;
  const plans = new Map(plan?.projects.map((p) => [p.project.id, p]) ?? []);
  const patternOf = (p: Project) => (p.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined);
  const current = list?.find((p) => p.status === "active");
  const shown = (list ?? []).filter((p) => filter === "all" || p.status === filter);
  const missing = plan ? plan.toBuy.threads.length + plan.toBuy.beads.length + plan.toBuy.fabrics.length : 0;
  const openCount = (list ?? []).filter((p) => isOpen(p.status)).length;
  const create = async (p: Project, needs: Needs | null) => {
    const made = { ...p, needs: needs ?? (p.patternId ? await lib.needsOf(p.patternId) : null) };
    const at = p.patternId ? patterns?.find((x) => x.id === p.patternId)?.updatedAt : undefined;
    if (!(await projectsStore.put({ ...made, ...(at && made.needs ? { needsAt: at } : {}) }))) return false;
    router.push(`/projects/${made.id.slice("project:".length)}`);
    return true;
  };
  const newMenu = canEdit && (
    <Dropdown className={cx(ui.btn, ui.primary)} label={t("add")} items={[
      { label: t("fromPatternMenu"), onClick: () => setAdding({}) },
      { label: t("withoutPatternMenu"), onClick: () => setAdding({}) },
    ]} />
  );

  return (
    <div className={home.page}>
      <main className={home.main} data-testid="projects-page">
        {current && (
          <CurrentProject lib={lib} patterns={patterns} p={current} pattern={patternOf(current)} plan={plans.get(current.id)} stash={[...(stash.items?.values() ?? [])]} canEdit={canEdit} onNotice={setNotice} />
        )}

        {notice && (
          <div className={home.banner} role="status">
            <p>{notice}</p>
            <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => setNotice(null)}>{t("ok")}</button>
          </div>
        )}
        {missing > 0 && (
          <div className={home.banner} data-testid="projects-missing">
            <p>{t("missingSummary", { colours: plan!.toBuy.threads.length + plan!.toBuy.beads.length, fabrics: plan!.toBuy.fabrics.length, projects: openCount })}</p>
            <Link href="/projects/buy" className={cx(ui.btn, ui.primary, ui.sm)} data-testid="projects-to-buy">{t("shoppingList")}</Link>
          </div>
        )}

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
              <div className={ui.seg} role="radiogroup" aria-label={t("status")}>
                {(["all", ...STATUSES] as Filter[]).map((f) => (
                  <button key={f} type="button" role="radio" aria-checked={filter === f} className={cx(filter === f && ui.on)} onClick={() => setFilter(f)}>{f === "all" ? t("filterAll") : t(`status_${f}`)}</button>
                ))}
              </div>
              <span className={home.spacer} />
              <div className={cx(ui.seg, home.viewSwitch)} role="group" aria-label={t("view")}>
                <button type="button" className={cx(view === "gallery" && ui.on)} aria-pressed={view === "gallery"} onClick={() => setView("gallery")}>{t("viewGallery")}</button>
                <button type="button" className={cx(view === "list" && ui.on)} aria-pressed={view === "list"} onClick={() => setView("list")}>{t("viewList")}</button>
              </div>
              <span data-testid="project-add">{newMenu}</span>
            </div>
            {!list ? (
              <p className={ui.hint}>{projects.failed ? t("unreachable") : t("loading")}</p>
            ) : !shown.length ? (
              <p className={ui.hint}>{t("noneWithStatus")}</p>
            ) : (
              <div className={view === "list" ? home.rows : home.grid}>
                {shown.map((p) => {
                  const Item = view === "list" ? ProjectRow : ProjectCard;
                  return <Item key={p.id} lib={lib} patterns={patterns} p={p} pattern={patternOf(p)} plan={plans.get(p.id)} stash={[...(stash.items?.values() ?? [])]} canEdit={canEdit} onNotice={setNotice} />;
                })}
              </div>
            )}
          </section>
        )}
        {projects.failed && list && <p className={ui.warn} role="alert">{t("notSaved")}</p>}
      </main>
      <HomeFooter />
      {adding && patterns && <NewProjectDialog lib={lib} patterns={patterns} pattern={adding.pattern} onClose={() => setAdding(null)} onCreate={create} />}
    </div>
  );
}

type ItemProps = { lib: Library; patterns: PatternSummary[] | null; p: Project; pattern: PatternSummary | undefined; plan: ProjectPlan | undefined; stash: Parameters<typeof ProjectMenu>[0]["stash"]; canEdit: boolean; onNotice: (t: string) => void };

export const projectHref = (p: Project) => `/projects/${p.id.slice("project:".length)}`;

/** Its status and what it lacks, as one line of chips. */
export function ProjectChips({ p, plan }: { p: Project; plan: ProjectPlan | undefined }) {
  const t = useTranslations("projectsPage");
  const lacks = lacksOf(plan);
  return (
    <>
      <span className={cx(s.chip, s[`chip_${p.status}`])}>{t(`status_${p.status}`)}</span>
      {isOpen(p.status) && plan && p.needs && (lacks ? <span className={cx(s.chip, s.chipLacks)}>{t("lacksN", { n: lacks })}</span> : <span className={s.chip}>{t("allThere")}</span>)}
    </>
  );
}

function ProjectCard({ lib, patterns, p, pattern, plan, stash, canEdit, onNotice }: ItemProps) {
  const t = useTranslations("projectsPage");
  const pic = useProjectPicture(lib, p, pattern);
  return (
    <Tile href={projectHref(p)} src={pic.src} photo={pic.photo} title={p.name} label={t("openProject", { name: p.name })} testId="project-item"
      sub={<ProjectChips p={p} plan={plan} />}
      menu={<ProjectMenu project={p} plan={plan} stash={stash} canEdit={canEdit} onNotice={onNotice} lib={lib} patterns={patterns} />} />
  );
}

function ProjectRow({ lib, patterns, p, pattern, plan, stash, canEdit, onNotice }: ItemProps) {
  const t = useTranslations("projectsPage");
  const pic = useProjectPicture(lib, p, pattern);
  return (
    <div className={home.row} data-testid="project-item">
      <Link href={projectHref(p)} className={home.rowPreview} aria-label={t("openProject", { name: p.name })}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pic.src ? <img src={pic.src} alt="" className={cx(pic.photo && home.photo)} /> : null}
      </Link>
      <div className={home.rowBody}>
        <div className={home.rowHead}>
          <div className={home.rowTitle}>
            <Link href={projectHref(p)} className={home.rowName}>{p.name}</Link>
            <span className={home.cardSub}><ProjectChips p={p} plan={plan} /></span>
          </div>
          <Link href={projectHref(p)} className={cx(ui.btn, ui.sm, home.openBtn)}>{t("openIt")}</Link>
          <ProjectMenu project={p} plan={plan} stash={stash} canEdit={canEdit} onNotice={onNotice} lib={lib} patterns={patterns} />
        </div>
        <ProjectFacts p={p} pattern={pattern} />
      </div>
    </div>
  );
}

/** What a project is, in one line: its pattern's size, its colours, its kit. */
export function ProjectFacts({ p, pattern }: { p: Project; pattern: PatternSummary | undefined }) {
  const t = useTranslations("projectsPage");
  const th = useTranslations("home");
  const locale = useLocale();
  const facts = [
    pattern ? th("size", { w: pattern.w, h: pattern.h }) : p.patternId ? t("patternGone") : t("noPattern"),
    p.needs ? t("coloursN", { n: p.needs.threads.length + p.needs.beads.length }) : null,
    p.kit ? t("kitNamed", { kit: p.kit }) : null,
    p.started ? t("startedOn", { date: new Date(p.started).toLocaleDateString(locale) }) : null,
  ].filter(Boolean);
  return <p className={ui.hint}>{facts.join(" · ")}</p>;
}

function CurrentProject({ lib, patterns, p, pattern, plan, stash, canEdit, onNotice }: ItemProps) {
  const t = useTranslations("projectsPage");
  const pic = useProjectPicture(lib, p, pattern);
  return (
    <Hero href={projectHref(p)} src={pic.src} photo={pic.photo} kicker={t("stitchingNow")} title={p.name} label={t("openProject", { name: p.name })} testId="projects-current"
      actions={<>
        <Link href={projectHref(p)} className={cx(ui.btn, ui.primary, home.go)}>{t("openProjectButton")}</Link>
        <ProjectMenu project={p} plan={plan} stash={stash} canEdit={canEdit} onNotice={onNotice} lib={lib} patterns={patterns} />
      </>}>
      <ProjectFacts p={p} pattern={pattern} />
      <p className={home.cardSub}><ProjectChips p={p} plan={plan} /></p>
    </Hero>
  );
}
