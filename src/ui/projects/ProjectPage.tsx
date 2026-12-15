"use client";

import { useTranslations } from "next-intl";
import { toBuyFor } from "@/core/projects/plan";
import { projectsStore } from "@/editor/projects";
import { Link } from "@/i18n/navigation";
import { cx } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { Async } from "../common/Async";
import home from "../home/home.module.css";
import { AllSet, BuyLists } from "./BuyLists";
import { FinishDialog } from "./FinishDialog";
import { ProgressCard } from "./Progress";
import { ProjectHeadSection } from "./ProjectHeadSection";
import { MaterialsSection } from "./MaterialsSection";
import { ProjectFiles } from "./ProjectFiles";
import { Celebration } from "./Celebration";
import { Diary } from "./Diary";
import { useProjectPage } from "./useProjectPage";
import s from "./projects.module.css";
import { Button, CardSkeleton, Loading, Placeholder, Skeleton, TableSkeleton, Tabs } from "../kit";

/**
 * A project's own page (SPEC §15.71, §15.77), like the print dialog: on the left the project itself — its picture,
 * its name and manufacturer (edited where they are), Open the pattern, ★ and ⋯, its status as the path it follows
 * (the current one says what it means). On the right what matters at its stage: before it's started, its materials
 * and what to buy; once started, its progress first (today's crosses typed right there, the chart, the days) and the
 * materials folded to one line; finished, its summary.
 */
export default function ProjectPage({ id }: { id: string }) {
  const t = useTranslations("projectsPage");
  const { lib, allowed, projects, stash, plan, patterns, canEdit, refreshPatterns, p, pp, pattern, pic, stashList, open, started, edit, tab, setTab, showMaterials, setShowMaterials, finishing, setFinishing, celebrating, setCelebrating, setStatus, photo, setNotice, buyCount, toGet, arrived } = useProjectPage(id);
  if (!allowed) return null;

  const back = <Link href="/projects" className={s.back}>{t("backToProjects")}</Link>;
  if (!p)
    return (
      <div className={home.page}>
        <main className={home.main}>
          {back}
          <Async data={projects.items} failed={projects.failed} onRetry={projectsStore.reload} errorTitle={t("unreachable")} skeleton={<ProjectSkeleton />}>
            {() => <Placeholder kind="notFound" size="sm" title={t("projectGone")} />}
          </Async>
        </main>
        <HomeFooter />
      </div>
    );

  // the pattern is read (its needs worked out) after the page: its place keeps the table's shape until then
  const materials = (
    <Async data={p.needs && pp && plan ? { pp, plan } : null} failed={projects.failed} onRetry={projectsStore.reload} errorTitle={t("unreachable")}
      skeleton={<><Loading>{t("readingPattern")}</Loading><TableSkeleton rows={8} cols={4} rowHeight={46} /></>}>
      {({ pp, plan }) => (
    <div className={s.matStack}>
      {/* nothing to buy: no tab that opens on nothing — before it's started, the good news in its place */}
      {toGet ? (
        <Tabs className={s.tabs} value={tab} onChange={setTab} options={[
          { value: "materials" as const, label: t("materials"), testId: "tab-materials" },
          { value: "buy" as const, label: buyCount ? t("toBuyTabN", { n: buyCount }) : t("toBuyTab"), testId: "tab-buy" },
        ]} />
      ) : arrived ? (
        <AllSet title={t("kittedTitle")} hint={t("kittedHint")} testId="kitted-offer"
          action={<Button variant="primary" size="sm" onClick={() => setStatus("gathered")} testId="mark-kitted">{t("markKitted")}</Button>} />
      ) : open && !started ? (
        <AllSet title={t("allSetTitle")} hint={t("allSetHint")} testId="all-set"
          action={canEdit && p.status !== "kitting" ? <Button variant="primary" size="sm" onClick={() => setStatus("active")} testId="start-stitching">{t("startStitching")}</Button> : undefined} />
      ) : null}
      {tab === "buy" && toGet ? <BuyLists toBuy={toBuyFor(pp)} plan={plan} project={pp} stash={stash.items} fileName={p.name} onStart={canEdit && !started && p.status !== "kitting" ? () => setStatus("active") : undefined} />
        : <MaterialsSection lib={lib} pp={pp} all={plan} stash={stashList} canEdit={edit} onNotice={setNotice} patternCount={pattern?.header?.fabric.count} />}
    </div>
      )}
    </Async>
  );

  return (
    <div className={cx(home.page, s.fixedPage)}>
      <main className={cx(home.main, s.wideMain, s.fixedMain)} data-testid="project-view">
        {/* the way back: in the empty room left of the columns, else above the name */}
        <Link href="/projects" className={cx(s.back, s.backGutter)}>{t("backToProjects")}</Link>
        <div className={s.workspace}>
          {/* the project itself: like the print dialog's settings, a column of labelled groups — staying in view (with
              the way back) while the rest scrolls */}
          <ProjectHeadSection p={p} pp={pp} pattern={pattern} picture={pic} canEdit={canEdit} open={open} stash={stash.items} lib={lib} patterns={patterns}
            onNotice={setNotice} onPhoto={() => void photo()} onSetStatus={setStatus} />

          <section className={s.content}>
            <ProjectFiles p={p} lib={lib} pattern={pattern} canEdit={canEdit} onPatterns={refreshPatterns} onNotice={setNotice} />
            {started ? (
              <>
                <ProgressCard p={p} picture={pic} canEdit={canEdit} />
                <Diary p={p} canEdit={canEdit} />
                {/* the materials, folded to one line once it's started: it opens in place (SPEC §15.82) */}
                <section className={s.matFold} data-testid="materials-folded">
                  <button type="button" className={s.matHead} aria-expanded={showMaterials} onClick={() => setShowMaterials(showMaterials ? "closed" : "open")} data-testid="show-materials">
                    <span className={cx(s.matArrow, showMaterials && s.matArrowOn)} aria-hidden>▸</span>
                    {t("materials")}
                    {pp && p.needs && <span className={s.matMeta}>{open ? (buyCount ? t("lacksN", { n: buyCount }) : t("allThere")) : t("coloursN", { n: p.needs.threads.length + p.needs.beads.length })}</span>}
                  </button>
                  <div className={cx(s.matBody, showMaterials && s.matBodyOpen)} inert={!showMaterials}>
                    <div className={s.matInner}>{materials}</div>
                  </div>
                </section>
              </>
            ) : (
              <>
                {materials}
                {/* not stitched yet: what happened so far — made, kitting, kitted… (SPEC §15.91) */}
                <Diary p={p} canEdit={canEdit} />
              </>
            )}
          </section>
        </div>
      </main>
      <HomeFooter />
      {finishing && pp && <FinishDialog plan={pp} stash={stashList} onClose={() => setFinishing(false)} onFinished={() => setCelebrating(true)} />}
      {celebrating && <Celebration p={p} picture={pic} onClose={() => setCelebrating(false)} />}
    </div>
  );
}

/** A project's page while it comes: its head, the tabs, a card with rows (B65). */
function ProjectSkeleton() {
  return (
    <div className={s.projectSkeleton}>
      <Skeleton shape="line" width="40%" height={28} />
      <Skeleton shape="line" width="25%" />
      <CardSkeleton height={220} />
      <TableSkeleton rows={6} cols={4} rowHeight={46} />
    </div>
  );
}
