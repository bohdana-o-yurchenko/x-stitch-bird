"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { today, totalOf } from "@/core/projects/progress";
import { emptyNeeds, newProject, type Project } from "@/core/projects/projects";
import { yearStats } from "@/core/projects/stats";
import type { Library } from "@/editor/library";
import { projectsStore } from "@/editor/projects";
import type { PatternSummary } from "@/editor/types";
import { Link } from "@/i18n/navigation";
import { Bars } from "../charts/Charts";
import { Modal, cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import { Tile } from "../home/Tiles";
import { pickProjectPhoto, projectHref, useProjectPicture } from "./parts";
import { percent, useProgress, useProgressOf } from "./Progress";
import { ShareDialog } from "./Share";
import { useProjectsPage } from "./useProjectsPage";
import s from "./projects.module.css";

/**
 * My stats (SPEC §15.75): a year of stitching, or all of it — the switch keeps it in the address. Headline numbers,
 * crosses a month by project, what was finished, colours and fabrics used, what's in progress; *Поділитися*; and
 * *Додати завершений проєкт* to fill in years before the app.
 */
export default function StatsPage({ year: param }: { year: string | null }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const { lib, allowed, projects, patterns, canEdit } = useProjectsPage();
  const { byProject } = useProgress();
  const [adding, setAdding] = useState(false);
  const [sharing, setSharing] = useState(false);
  if (!allowed) return null;
  const list = projects.items ? [...projects.items.values()] : null;
  const now = today();
  const year = param === "all" ? null : Number(param) || Number(now.slice(0, 4));
  if (!list || !byProject) return <div className={home.page}><main className={home.main}><p className={ui.hint}>{t("loading")}</p></main></div>;
  const y = yearStats(list, byProject, year, now);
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
        <Link href="/projects" className={s.back}>{t("backToProjects")}</Link>
        <div className={home.listHead}>
          <h2 className={s.pageTitle}>{year === null ? t("statsAll") : t("statsYear", { year })}</h2>
          <span className={home.spacer} />
          <nav className={s.yearSwitch} aria-label={t("statsYears")}>
            {year !== null && at < years.length - 1 && <Link href={`/projects/stats/${years[at + 1]}`} className={cx(ui.btn, ui.sm, ui.ghost, s.yearLink)} aria-label={t("prevYear")}>‹</Link>}
            {years.slice(0, 6).map((x) => <Link key={x} href={`/projects/stats/${x}`} className={cx(ui.btn, ui.sm, x === year ? ui.primary : ui.ghost, s.yearLink)} aria-current={x === year || undefined}>{x}</Link>)}
            {year !== null && at > 0 && <Link href={`/projects/stats/${years[at - 1]}`} className={cx(ui.btn, ui.sm, ui.ghost, s.yearLink)} aria-label={t("nextYear")}>›</Link>}
            <Link href="/projects/stats/all" className={cx(ui.btn, ui.sm, year === null ? ui.primary : ui.ghost, s.yearLink)} aria-current={year === null || undefined}>{t("allTime")}</Link>
          </nav>
          <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => setSharing(true)} data-testid="share-year">{t("share")}</button>
        </div>

        <div className={s.tiles}>
          <Figure value={n(y.crosses)} label={t("figCrosses")} />
          <Figure value={n(y.finished.length)} label={t("figFinished")} />
          <Figure value={n(y.daysStitched)} label={t("figDays")} />
          <Figure value={n(y.longestStreak)} label={t("figStreak")} />
          {y.perDay !== null && <Figure value={n(y.perDay)} label={t("figPerDay")} />}
          {y.perHour !== null && <Figure value={n(y.perHour)} label={t("figPerHour")} />}
        </div>

        {y.months.length > 0 && (
          <section className={s.block}>
            <h2>{t("crossesAMonth")}</h2>
            <Bars label={t("crossesAMonth")} series={used.map((p) => ({ key: p.id, name: p.name }))}
              bars={y.months.map((m) => ({
                key: m.month, label: monthLabel(m.month),
                parts: used.map((p) => ({ series: p.id, value: m.byProject.get(p.id) ?? 0 })),
                tip: <>{monthLabel(m.month)}: <b>{n([...m.byProject.values()].reduce((a, b) => a + b, 0))}</b>{used.filter((p) => m.byProject.get(p.id)).map((p) => <div key={p.id}>{p.name}: {n(m.byProject.get(p.id)!)}</div>)}</>,
              }))} />
          </section>
        )}

        {active.length > 0 && (year === null || year === Number(now.slice(0, 4))) && (
          <section className={s.block}>
            <h2>{t("inProgressNow")}</h2>
            <ul className={s.nowList}>{active.map((p) => <InProgress key={p.id} p={p} />)}</ul>
          </section>
        )}

        <section className={s.block}>
          <div className={s.blockHead}>
            <h2>{t("finishedIn", { n: y.finished.length })}</h2>
            <span className={s.spacerFlex} />
            {canEdit && <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => setAdding(true)} data-testid="add-finished">{t("addFinished")}</button>}
          </div>
          {y.finished.length ? (
            <div className={home.grid}>{y.finished.map((p) => <FinishedCard key={p.id} lib={lib} p={p} pattern={patternOf(p)} />)}</div>
          ) : <p className={ui.hint}>{t("noneFinished")}</p>}
          {y.fastest && <p className={ui.hint}>{t("fastest", { name: y.fastest.project.name, n: n(Math.round(y.fastest.perDay)) })}</p>}
        </section>

        {y.colours.length > 0 && (
          <section className={s.block}>
            <h2>{t("coloursUsed", { skeins: y.skeins })}</h2>
            <div className={s.swatchRow}>
              {y.colours.map((c) => <span key={c.ref} className={s.swatchItem} title={`${c.brand} ${c.code} ${c.name}`}><i style={{ background: c.hex }} /><small>{c.code}</small></span>)}
            </div>
          </section>
        )}
        {y.fabrics.length > 0 && (
          <section className={s.block}>
            <h2>{t("fabricsUsed")}</h2>
            <ul className={s.plainList}>{y.fabrics.map((f) => <li key={f.name}>{f.name}{f.n > 1 ? ` × ${f.n}` : ""}</li>)}</ul>
          </section>
        )}
      </main>
      <HomeFooter />
      {adding && <AddFinishedDialog onClose={() => setAdding(false)} />}
      {sharing && <ShareDialog kind="year" stats={y} year={year} projects={list} lib={lib} patterns={patterns} onClose={() => setSharing(false)} />}
    </div>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className={s.figure}>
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

/** A project from before the app, already finished: its name, photo, crosses and dates — so past years fill in. */
export function AddFinishedDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [name, setName] = useState("");
  const [stitches, setStitches] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState(today());
  const [image, setImage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const ok = !!name.trim() && !!to && (!from || from <= to);
  const save = async () => {
    if (!ok) return false;
    const at = (d: string) => Date.parse(`${d}T12:00:00`);
    const crosses = Math.round(Number(stitches.replace(/\s/g, "")));
    const p: Project = { ...newProject(undefined, name.trim()), status: "done", needs: emptyNeeds(), finished: at(to), ...(from ? { started: at(from) } : {}), ...(crosses > 0 ? { stitches: crosses } : {}), ...(image ? { image } : {}),
      events: [...(from ? [{ day: from, status: "active" as const }] : []), { day: to, status: "done" as const }] };
    if (!(await projectsStore.put(p))) return false;
  };
  return (
    <Modal title={t("addFinished")} onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("addIt"), primary: true, disabled: !ok, onClick: save }]}>
      <div className={s.form} data-testid="add-finished-dialog">
        <p className={ui.hint}>{t("addFinishedHint")}</p>
        <label className={ui.field}>{t("name")}<input className={ui.input} autoFocus value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className={ui.field}>{t("stitchesLabel")}<input className={ui.input} inputMode="numeric" placeholder={t("optional")} value={stitches} onChange={(e) => setStitches(e.target.value)} /></label>
        <div className={s.row}>
          <label className={ui.field}>{t("startedField")}<input className={ui.input} type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className={ui.field}>{t("finishedField")}<input className={ui.input} type="date" value={to} max={today()} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
        <button type="button" className={cx(ui.btn, ui.sm)} onClick={async () => {
          const id = await pickProjectPhoto(setNotice, t);
          if (id) setImage(id);
        }}>{image ? t("changePhoto") : t("addPhoto")}</button>
        {notice && <p className={ui.warn}>{notice}</p>}
      </div>
    </Modal>
  );
}
