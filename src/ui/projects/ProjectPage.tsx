"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cx } from "../common/widgets";
import { Async } from "../common/Async";
import { frame } from "../common/pageFrame";
import { HelpLink } from "../common/HelpLink";
import { ProgressSection } from "./ProgressSection";
import { ProjectHeadSection } from "./ProjectHeadSection";
import { MaterialsSection } from "./MaterialsSection";
import { ProjectFilesSection } from "./ProjectFilesSection";
import { Celebration } from "./Celebration";
import { DiarySection } from "./DiarySection";
import { useProjectContext } from "./useProjectContext";
import s from "./projectPage.module.css";
import { Placeholder, Tabs, Waiting } from "../kit";

type Tab = "progress" | "materials" | "diary" | "files";

/**
 * A project's own page (SPEC §15.71, §15.77): at the side the project itself (its picture, status, facts, prices),
 * beside it its name and the tabs — Progress (once it's started), Materials, Diary, Files (when there is one). What
 * belongs to a tab stands on their line, at the right.
 */
export default function ProjectPage({ id }: { id: string }) {
  const t = useTranslations("projectsPage");
  const { lib, allowed, projects, reloadProjects, needsFailed, retryNeeds, stash, patterns, canEdit, refreshPatterns, p, pp, ctx, pattern, pic, open, started, celebrating, setCelebrating, setStatus, photo, setNotice, toGet, arrived } = useProjectContext(id);
  const [picked, setPicked] = useState<Tab | null>(null);
  /** The diary's day a point of the chart showed. */
  const [lit, setLit] = useState<string | null>(null);
  /** The right end of the tabs' line: the open tab puts its buttons there. */
  const [end, setEnd] = useState<HTMLElement | null>(null);
  if (!allowed) return null;

  if (!p)
    return (
      <div className={frame.page}>
        <main className={frame.main}>
          <Link href="/projects" data-testid="project-back" className={s.back}>{t("backToProjects")}</Link>
          <Async data={projects.items} failed={projects.failed} offline onRetry={reloadProjects} errorTitle={t("unreachable")} size="md" waiting={<Waiting height={520} />}>
            {() => <Placeholder kind="notFound" title={t("projectGone")} />}
          </Async>
        </main>
      </div>
    );

  // the pattern is read (its needs worked out) after the page: its place keeps the table's shape until then. Never read
  // and nothing to read them from (its pattern gone, a finished one never read here): said, not waited for
  const gone = !p.needs && patterns !== null && (p.patternId ? !pattern : !p.file);
  const unread = gone || (!p.needs && !open);
  const readFailed = needsFailed.has(p.id);

  const tabs: Tab[] = [...(started ? ["progress" as const] : []), "materials", "diary", ...(p.file || pattern ? ["files" as const] : [])];
  const tab = picked && tabs.includes(picked) ? picked : tabs[0]!;
  const tabName = { progress: "tabProgress", materials: "materials", diary: "diaryTitle", files: "tabFiles" } as const;
  const help = { progress: "project#log-crosses", materials: "project#readiness", diary: "project#diary", files: "projects#project-menu" }[tab];
  const choose = (next: Tab) => {
    setLit(null);
    setPicked(next);
  };

  return (
    <div className={cx(frame.page, s.page)} data-testid="project-view">
      <ProjectHeadSection p={p} pp={pp} pattern={pattern} picture={pic} canEdit={canEdit} open={open} stash={stash.items} lib={lib} patterns={patterns}
        onNotice={setNotice} onPhoto={() => void photo()} onSetStatus={setStatus}>
        <div className={s.tabLine} data-testid="project-tabs">
          <Tabs look="page" label={t("tabsLabel")} value={tab} onChange={choose} options={tabs.map((v) => ({ value: v, label: t(tabName[v]), testId: `tab-${v}` }))}
            beside={<>
              {help && <HelpLink to={help} />}
              <div className={s.tabEnd} ref={setEnd} />
            </>} />
        </div>
        {tab === "progress" && <ProgressSection p={p} picture={pic} canEdit={canEdit} end={end} onPick={(day) => { setLit(day); setPicked("diary"); }} onDiary={() => choose("diary")} />}
        {tab === "materials" && (
          <Async data={unread ? ("unread" as const) : p.needs ? ctx : null} failed={projects.failed || readFailed} offline={!readFailed}
            onRetry={readFailed ? retryNeeds : reloadProjects} errorTitle={t(readFailed ? "patternUnread" : "unreachable")}
            isEmpty={(d) => d === "unread"} empty={<Placeholder size="sm" art={gone ? "gone" : "failed"} title={t(gone ? "patternGone" : "materialsUnknown")} />}
            waiting={<Waiting height={536} label={t("readingPattern")} />}>
            {(d) => d !== "unread" && (
                <MaterialsSection ctx={d} end={end}
                  onKitted={arrived ? () => setStatus("gathered") : undefined}
                  onStart={!toGet && open && !started && canEdit && p.status !== "kitting" ? () => setStatus("active") : undefined} />
            )}
          </Async>
        )}
        {tab === "diary" && <DiarySection p={p} canEdit={canEdit} end={end} lit={lit} />}
        {tab === "files" && <ProjectFilesSection p={p} lib={lib} pattern={pattern} canEdit={canEdit} onPatterns={refreshPatterns} onNotice={setNotice} />}
      </ProjectHeadSection>
      {celebrating && <Celebration p={p} plan={celebrating.plan} picture={pic} onClose={() => setCelebrating(null)} />}
    </div>
  );
}
