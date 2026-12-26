"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cx } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { Async } from "../common/Async";
import { frame } from "../common/pageFrame";
import { ProgressSection } from "./ProgressSection";
import { ProjectHeadSection } from "./ProjectHeadSection";
import { MaterialsSection } from "./MaterialsSection";
import { ProjectFilesSection } from "./ProjectFilesSection";
import { Celebration } from "./Celebration";
import { DiarySection } from "./DiarySection";
import { useProjectContext } from "./useProjectContext";
import s from "./projectPage.module.css";
import { CardSkeleton, Loading, Placeholder, Skeleton, TableSkeleton } from "../kit";

/**
 * A project's own page (SPEC §15.71, §15.77), like the print dialog: on the left the project itself — its picture,
 * its name and manufacturer (edited where they are), Open the pattern, ★ and ⋯, its status as the path it follows
 * (the current one says what it means). On the right what matters at its stage: before it's started, its materials
 * and what to buy; once started, its progress first (today's crosses typed right there, the chart, the days) and the
 * materials folded to one line; finished, its summary.
 */
export default function ProjectPage({ id }: { id: string }) {
  const t = useTranslations("projectsPage");
  const { lib, allowed, projects, reloadProjects, needsFailed, retryNeeds, stash, patterns, canEdit, refreshPatterns, p, pp, ctx, pattern, pic, open, started, showMaterials, setShowMaterials, celebrating, setCelebrating, setStatus, photo, setNotice, buyCount, toGet, arrived } = useProjectContext(id);
  if (!allowed) return null;

  const back = <Link href="/projects" className={s.back}>{t("backToProjects")}</Link>;
  if (!p)
    return (
      <div className={frame.page}>
        <main className={frame.main}>
          {back}
          <Async data={projects.items} failed={projects.failed} onRetry={reloadProjects} errorTitle={t("unreachable")} skeleton={<ProjectSkeleton />}>
            {() => <Placeholder kind="notFound" size="sm" title={t("projectGone")} />}
          </Async>
        </main>
        <HomeFooter />
      </div>
    );

  // the pattern is read (its needs worked out) after the page: its place keeps the table's shape until then. Never read
  // and nothing to read them from (its pattern gone, a finished one never read here): said, not waited for
  const gone = !p.needs && patterns !== null && (p.patternId ? !pattern : !p.file);
  const unread = gone || (!p.needs && !open);
  const readFailed = needsFailed.has(p.id);
  const materials = (
    <Async data={unread ? ("unread" as const) : p.needs ? ctx : null} failed={projects.failed || readFailed}
      onRetry={readFailed ? retryNeeds : reloadProjects} errorTitle={t(readFailed ? "patternUnread" : "unreachable")}
      isEmpty={(d) => d === "unread"} empty={<Placeholder kind="empty" size="sm" title={t(gone ? "patternGone" : "materialsUnknown")} />}
      skeleton={<><Loading>{t("readingPattern")}</Loading><Skeleton shape="box" height={66} /><TableSkeleton rows={8} cols={4} rowHeight={56} /></>}>
      {(d) => d !== "unread" && (
        <MaterialsSection ctx={d}
          onKitted={arrived ? () => setStatus("gathered") : undefined}
          onStart={!toGet && open && !started && canEdit && p.status !== "kitting" ? () => setStatus("active") : undefined} />
      )}
    </Async>
  );

  return (
    <div className={cx(frame.page, s.fixedPage)}>
      <main className={cx(frame.main, s.wideMain, s.fixedMain)} data-testid="project-view">
        {/* the way back: in the empty room left of the columns, else above the name */}
        <Link href="/projects" className={cx(s.back, s.backGutter)}>{t("backToProjects")}</Link>
        <div className={s.workspace}>
          {/* the project itself: like the print dialog's settings, a column of labelled groups — staying in view (with
              the way back) while the rest scrolls */}
          <ProjectHeadSection p={p} pp={pp} pattern={pattern} picture={pic} canEdit={canEdit} open={open} stash={stash.items} lib={lib} patterns={patterns}
            onNotice={setNotice} onPhoto={() => void photo()} onSetStatus={setStatus} />

          <section className={s.content}>
            <ProjectFilesSection p={p} lib={lib} pattern={pattern} canEdit={canEdit} onPatterns={refreshPatterns} onNotice={setNotice} />
            {started ? (
              <>
                <ProgressSection p={p} picture={pic} canEdit={canEdit} />
                <DiarySection p={p} canEdit={canEdit} />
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
                <DiarySection p={p} canEdit={canEdit} />
              </>
            )}
          </section>
        </div>
      </main>
      <HomeFooter />
      {celebrating && <Celebration p={p} plan={celebrating.plan} picture={pic} onClose={() => setCelebrating(null)} />}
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
