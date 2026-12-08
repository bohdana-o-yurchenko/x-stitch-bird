"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { today, totalOf } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { monthStats, yearStats } from "@/core/projects/stats";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Link } from "@/i18n/navigation";
import { Bars } from "../charts/Charts";
import { cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import { Tile } from "../common/Tiles";
import { projectHref, useProjectPicture } from "./parts";
import { percent, useProgress, useProgressOf } from "./Progress";
import { ShareDialog } from "./Share";
import { MonthCalendar, monthName } from "./StatsMonth";
import { useProjectsPage } from "./useProjectsPage";
import s from "./projects.module.css";
import { AsyncView, Button, IconButton, buttonClass, Card, CardSkeleton, groupClass, iconButtonClass, Skeleton, TileGridSkeleton } from "../kit";

/**
 * My stats (SPEC §15.75): a year of stitching, or all of it — the switch keeps it in the address. Headline numbers,
 * crosses a month by project, what was finished, colours and fabrics used, what's in progress; *Поділитися*; and
 * *Додати завершений проєкт* to fill in years before the app. Year | Month: a month ("/projects/stats/2026-12") is a
 * calendar, as reading apps keep one — each day the picture of what was stitched and its crosses.
 */
export default function StatsPage({ year: param }: { year: string | null }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const { lib, allowed, projects, patterns, canEdit } = useProjectsPage();
  const { byProject } = useProgress();
  const [sharing, setSharing] = useState(false);
  if (!allowed) return null;
  const list = projects.items ? [...projects.items.values()] : null;
  const now = today();
  const month = param && /^\d{4}-(0[1-9]|1[0-2])$/.test(param) && param <= now.slice(0, 7) ? param : null;
  const year = month ? Number(month.slice(0, 4)) : param === "all" ? null : Number(param) || Number(now.slice(0, 4));
  if (!list || !byProject)
    return (
      <div className={home.page}>
        <main className={home.main}>
          <AsyncView data={null} skeleton={
            <div className={s.statsSkeleton}>
              <Skeleton shape="line" width="30%" height={30} />
              <CardSkeleton height={120} />
              <CardSkeleton height={260} />
              <TileGridSkeleton count={4} />
            </div>
          }>{() => null}</AsyncView>
        </main>
      </div>
    );
  const y = yearStats(list, byProject, year, now);
  if (month) return <MonthView month={month} list={list} byProject={byProject} years={y.years} />;
  const years = y.years.length ? y.years : [Number(now.slice(0, 4))];
  const at = year === null ? -1 : years.indexOf(year);
  const n = (v: number) => v.toLocaleString(locale);
  // a project keeps its colour across years: the series in the order projects were made
  const order = [...list].sort((a, b) => a.created - b.created);
  const used = order.filter((p) => y.months.some((m) => m.byProject.get(p.id)));
  const monthLabel = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString(locale, { month: "short", ...(year === null ? { year: "2-digit" } : {}) });
  const active = list.filter((p) => p.status === "active");
  const patternOf = (p: Project) => (p.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined);

  return (
    <div className={home.page}>
      <main className={home.main} data-testid="stats-page">
        <header className={s.pageHead}>
          <h1>{year === null ? t("statsAll") : t("statsYear", { year })}</h1>
          <span className={s.pageActions}>
            <ViewSwitch month={null} year={year} now={now} />
            <nav className={s.yearSwitch} aria-label={t("statsYears")}>
              {year !== null && at < years.length - 1 && <Link href={`/projects/stats/${years[at + 1]}`} className={iconButtonClass({ kind: "pager" })} aria-label={t("prevYear")} title={t("prevYear")}>‹</Link>}
              <span className={groupClass()}>
                {years.slice(0, 6).map((x) => <Link key={x} href={`/projects/stats/${x}`} aria-current={x === year ? "page" : undefined}>{x}</Link>)}
                <Link href="/projects/stats/all" aria-current={year === null ? "page" : undefined}>{t("allTime")}</Link>
              </span>
              {year !== null && at > 0 && <Link href={`/projects/stats/${years[at - 1]}`} className={iconButtonClass({ kind: "pager" })} aria-label={t("nextYear")} title={t("nextYear")}>›</Link>}
            </nav>
            <Button onClick={() => setSharing(true)} testId="share-year">{t("share")}</Button>
          </span>
        </header>

        <div className={s.figures}>
          <Figure value={n(y.crosses)} label={t("figCrosses")} />
          <Figure value={n(y.finished.length)} label={t("figFinished")} />
          <Figure value={n(y.daysStitched)} label={t("figDays")} />
          <Figure value={n(y.longestStreak)} label={t("figStreak")} />
          {y.perDay !== null && <Figure value={n(y.perDay)} label={t("figPerDay")} />}
          {y.perHour !== null && <Figure value={n(y.perHour)} label={t("figPerHour")} />}
        </div>

        {y.months.length > 0 && (
          <Card title={t("crossesAMonth")}>
            <Bars label={t("crossesAMonth")} series={used.map((p) => ({ key: p.id, name: p.name }))}
              bars={y.months.map((m) => ({
                key: m.month, label: monthLabel(m.month),
                parts: used.map((p) => ({ series: p.id, value: m.byProject.get(p.id) ?? 0 })),
                tip: <>{monthLabel(m.month)}: <b>{n([...m.byProject.values()].reduce((a, b) => a + b, 0))}</b>{used.filter((p) => m.byProject.get(p.id)).map((p) => <div key={p.id}>{p.name}: {n(m.byProject.get(p.id)!)}</div>)}</>,
              }))} />
          </Card>
        )}

        {active.length > 0 && (year === null || year === Number(now.slice(0, 4))) && (
          <Card title={t("inProgressNow")} meta={String(active.length)} flush>
            <ul className={s.nowList}>{active.map((p) => <InProgress key={p.id} p={p} />)}</ul>
          </Card>
        )}

        <Card title={t("finishedIn", { n: y.finished.length })} meta={y.fastest ? t("fastest", { name: y.fastest.project.name, n: n(Math.round(y.fastest.perDay)) }) : null}
          actions={canEdit ? <Link href="/projects?new=done" className={buttonClass({ size: "sm" })} data-testid="add-finished">{t("addFinished")}</Link> : null}>
          {y.finished.length ? (
            <div className={cx(home.grid, s.cardGrid)}>{y.finished.map((p) => <FinishedCard key={p.id} lib={lib} p={p} pattern={patternOf(p)} />)}</div>
          ) : <p className={ui.hint}>{t("noneFinished")}</p>}
        </Card>

        {(y.colours.length > 0 || y.fabrics.length > 0) && (
          <div className={s.twoCards}>
            {y.colours.length > 0 && (
              <Card title={t("coloursUsed", { skeins: y.skeins })}>
                <div className={s.swatchRow}>
                  {y.colours.map((c) => <span key={c.ref} className={s.swatchItem} title={`${c.brand} ${c.code} ${c.name}`}><i style={{ background: c.hex }} /><small>{c.code}</small></span>)}
                </div>
              </Card>
            )}
            {y.fabrics.length > 0 && (
              <Card title={t("fabricsUsed")} flush>
                <ul className={s.rows}>{y.fabrics.map((f) => <li key={f.name}>{f.name}{f.n > 1 ? <small className={ui.hint}>× {f.n}</small> : null}</li>)}</ul>
              </Card>
            )}
          </div>
        )}
      </main>
      <HomeFooter />
      {sharing && <ShareDialog kind="year" stats={y} year={year} projects={list} lib={lib} patterns={patterns} onClose={() => setSharing(false)} />}
    </div>
  );
}

/** Year | Month: the month view opens on this month in this year, else on the year's last month. */
function ViewSwitch({ month, year, now }: { month: string | null; year: number | null; now: string }) {
  const t = useTranslations("projectsPage");
  const thisYear = Number(now.slice(0, 4));
  const monthHref = `/projects/stats/${year === null || year === thisYear ? now.slice(0, 7) : `${year}-12`}`;
  return (
    <nav className={groupClass()} aria-label={t("statsView")} data-testid="stats-view">
      <Link href={`/projects/stats/${month ? month.slice(0, 4) : year ?? "all"}`} aria-current={!month ? "page" : undefined} data-testid="stats-view-year">{t("statsViewYear")}</Link>
      <Link href={monthHref} aria-current={month ? "page" : undefined} data-testid="stats-view-month">{t("statsViewMonth")}</Link>
    </nav>
  );
}

const shiftMonth = (m: string, by: number) => {
  const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + by, 1));
  return d.toISOString().slice(0, 7);
};

/** A month: its numbers, its calendar, what was finished in it; ‹ › to the months around it (none after this one). */
function MonthView({ month, list, byProject, years }: { month: string; list: Project[]; byProject: Parameters<typeof monthStats>[1]; years: number[] }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const { lib, patterns } = useProjectsPage();
  const [sharing, setSharing] = useState(false);
  const now = today();
  const m = monthStats(list, byProject, month, now);
  const n = (v: number) => v.toLocaleString(locale);
  const first = years.length ? `${Math.min(...years)}-01` : now.slice(0, 7);
  const prev = month > first ? shiftMonth(month, -1) : null;
  const next = month < now.slice(0, 7) ? shiftMonth(month, 1) : null;
  const name = monthName(month, locale);
  const title = t("statsMonth", { month: name, year: month.slice(0, 4) });
  const bestDay = m.best ? new Date(`${m.best.day}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" }) : null;
  const patternOf = (p: Project) => (p.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined);
  return (
    <div className={home.page}>
      <main className={home.main} data-testid="stats-page">
        <header className={s.pageHead}>
          <h1>{title.charAt(0).toLocaleUpperCase(locale) + title.slice(1)}</h1>
          <span className={s.pageActions}>
            <ViewSwitch month={month} year={Number(month.slice(0, 4))} now={now} />
            <nav className={s.yearSwitch} aria-label={t("statsMonths")}>
              {prev ? <Link href={`/projects/stats/${prev}`} className={iconButtonClass({ kind: "pager" })} aria-label={t("prevMonth")} title={t("prevMonth")} data-testid="stats-prev-month">‹</Link>
                : <IconButton kind="pager" label={t("prevMonth")} disabled>‹</IconButton>}
              {next ? <Link href={`/projects/stats/${next}`} className={iconButtonClass({ kind: "pager" })} aria-label={t("nextMonth")} title={t("nextMonth")} data-testid="stats-next-month">›</Link>
                : <IconButton kind="pager" label={t("nextMonth")} disabled>›</IconButton>}
            </nav>
            <Button onClick={() => setSharing(true)} testId="share-month">{t("share")}</Button>
          </span>
        </header>

        <div className={s.figures}>
          <Figure value={n(m.crosses)} label={t("figCrosses")} />
          <Figure value={n(m.daysStitched)} label={t("figDays")} />
          <Figure value={n(m.longestStreak)} label={t("figStreak")} />
          <Figure value={m.perDay !== null ? n(m.perDay) : "—"} label={t("figPerDay")} />
          <Figure value={m.best ? n(m.best.crosses) : "—"} label={bestDay ? t("figBestDay", { day: bestDay }) : t("figBest")} />
          <Figure value={n(m.finished.length)} label={t("figFinished")} />
        </div>

        <Card title={t("statsCalendar")} meta={m.projects.length ? t("statsMonthProjects", { n: m.projects.length }) : null}>
          <MonthCalendar stats={m} today={now} lib={lib} patterns={patterns} />
          {!m.crosses && <p className={ui.hint}>{t("statsMonthEmpty")}</p>}
        </Card>

        {m.finished.length > 0 && (
          <Card title={t("finishedIn", { n: m.finished.length })}>
            <div className={cx(home.grid, s.cardGrid)}>{m.finished.map((p) => <FinishedCard key={p.id} lib={lib} p={p} pattern={patternOf(p)} />)}</div>
          </Card>
        )}
      </main>
      <HomeFooter />
      {sharing && <ShareDialog kind="month" stats={m} projects={list} lib={lib} patterns={patterns} onClose={() => setSharing(false)} />}
    </div>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}

function InProgress({ p }: { p: Project }) {
  const locale = useLocale();
  const g = useProgressOf(p);
  return (
    <li>
      <Link href={projectHref(p)}>{p.name}</Link>
      <span className={s.progressBar}><span style={{ width: `${Math.min(100, (g.share ?? 0) * 100)}%` }} /></span>
      <span className={ui.hint}>{g.share !== null ? percent(g.share, locale) : "—"}</span>
    </li>
  );
}

function FinishedCard({ lib, p, pattern }: { lib: Library; p: Project; pattern: PatternSummary | undefined }) {
  const locale = useLocale();
  const pic = useProjectPicture(lib, p, pattern);
  const total = totalOf(p);
  return <Tile href={projectHref(p)} src={pic.src} photo={pic.photo} title={p.name} label={p.name}
    sub={[p.finished ? new Date(p.finished).toLocaleDateString(locale) : null, total ? total.toLocaleString(locale) : null].filter(Boolean).join(" · ")} />;
}

