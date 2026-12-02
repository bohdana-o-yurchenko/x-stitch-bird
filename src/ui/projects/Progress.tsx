"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { dayAtPace, forecast as forecastOf, history, pace as paceOf, paceToFinishBy, pausedSpans, today, totalOf, type HistoryDay, type ProgressEntry } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { deleteProgress, progressStore, putProgress, replaceProgress, type ProgressState } from "@/editor/progress";
import { projectsStore, snapshot } from "@/editor/projects";
import { pickProgress } from "./progressFile";
import { useFeature } from "../account/useFeature";
import { useSession } from "../account/useSession";
import { Bars, ProgressLine } from "../charts/Charts";
import { DeleteButton, Modal, cx, ui } from "../common/widgets";
import { Icon } from "../common/Icon";
import { Card } from "./Card";
import { useChange } from "./changes";
import { ShareDialog } from "./Share";
import s from "./projects.module.css";

/*
 * A project's progress (SPEC §15.74): the summary under its title, logging a day, and its history — the chart with
 * the forecast, and the days, each editable and removable.
 */

const NONE: ProgressState = { byProject: null, failed: false };

/** Every project's logged days (behind the projects feature). */
export function useProgress(): ProgressState {
  const level = useFeature("projects");
  const { data } = useSession();
  const user = level === "none" ? null : (data?.user?.id ?? null);
  useEffect(() => progressStore.load(user), [user]);
  const st = useSyncExternalStore(progressStore.subscribe, progressStore.get, () => NONE);
  return user ? st : NONE;
}

/** Everything worked out from a project's days: the history, the pace, the forecast. */
export function useProgressOf(p: Project) {
  const { byProject } = useProgress();
  const entries = byProject?.get(p.id) ?? [];
  const total = totalOf(p);
  const days = history(entries, total);
  const until = today();
  const paused = pausedSpans(p.events, until);
  const done = days.length ? days[days.length - 1]!.total : 0;
  const pace = paceOf(days, paused, until);
  const left = total ? Math.max(0, total - done) : 0;
  const fc = p.status === "active" && total ? forecastOf(left, pace, until) : null;
  return { loaded: !!byProject, entries, days, total, done, share: days.length ? days[days.length - 1]!.done : null, pace, left, forecast: fc, paused, until };
}

const nf = (locale: string) => (n: number) => n.toLocaleString(locale);
/** The percent with as many decimals as it takes to show it moving (3 %, 0.3 %, 0.07 %). */
export function percent(share: number, locale: string): string {
  const v = share * 100, digits = v === 0 || v >= 10 ? 0 : v >= 1 ? 1 : v >= 0.1 ? 2 : 3;
  return `${v.toLocaleString(locale, { maximumFractionDigits: digits, minimumFractionDigits: v && v < 10 ? Math.min(digits, 1) : 0 })} %`;
}

/**
 * A started project's progress, first on its page (SPEC §15.77): the bar, how far, the forecast; while it's being
 * stitched, today's crosses typed right there; *Поділитися…*.
 */
export function ProgressCard({ p, canEdit, picture }: { p: Project; canEdit: boolean; picture: { src: string | null; photo: boolean } }) {
  const t = useTranslations("projectsPage");
  const importProgress = useImportProgress();
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <Card title={t("progressTitle")} testId="progress-card"
      actions={canEdit ? <button type="button" className={cx(ui.btn, ui.sm)} title={t("progressFromFileTitle")} onClick={() => void importProgress(p, setFailed)} data-testid="import-progress">{t("progressFromFile")}</button> : null}>
      {failed && <p className={ui.warn} role="alert">{failed}</p>}
      <ProgressSummary p={p} picture={picture} big extra={canEdit && p.status === "active" ? <QuickLog p={p} /> : null} />
    </Card>
  );
}

/** Today's crosses, typed and added (to today's, when there already is one) — no dialog. */
export function QuickLog({ p, compact }: { p: Project; compact?: boolean }) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  const { entries, total, done, days } = useProgressOf(p);
  const [v, setV] = useState("");
  // crosses added today, or (with a total) how far it is now, in percent (SPEC §15.82)
  const [pct, setPct] = useState(false);
  const byPct = pct && !!total;
  const value = Number(v.replace(/[\s\u00a0%]/g, "").replace(",", ".")) || 0;
  const day = today(), was = entries.find((e) => e.day === day);
  const todays = days.find((d) => d.entry.day === day)?.stitches ?? 0;
  // the percent: today's crosses are what takes it from yesterday's to there
  const n = byPct ? Math.round((Math.min(100, value) / 100) * total!) - (done - todays) - todays : Math.round(value);
  const ok = byPct ? value > 0 && value <= 100 && n > 0 : n > 0;
  const add = async () => {
    if (!ok) return;
    const done = await run(() => putProgress({ project: p.id, day, ...(was?.minutes ? { minutes: was.minutes } : {}), ...(was?.note ? { note: was.note } : {}), stitches: (was?.stitches ?? 0) + n }, was), () => t("loggedToast", { n: String(n), day: t("todayWord") }));
    if (done) setV("");
  };
  return (
    <form className={cx(s.quickLog, compact && s.quickLogCompact)} onSubmit={(e) => {
      e.preventDefault();
      void add();
    }}>
      <label htmlFor={`today-${p.id}`}>{t(byPct ? "nowAt" : "todayPlus")}</label>
      <input id={`today-${p.id}`} className={cx(ui.input, s.quickInput)} inputMode="decimal" placeholder={t(byPct ? "percentPlaceholder" : "crossesPlaceholder")} value={v} onChange={(e) => setV(e.target.value)} data-testid="quick-log" />
      {!!total && !compact && (
        <span className={cx(ui.seg, s.quickUnit)} role="radiogroup" aria-label={t("logHow")}>
          <button type="button" role="radio" aria-checked={!pct} className={cx(!pct && ui.on)} onClick={() => setPct(false)} data-testid="quick-crosses">{t("unitCrosses")}</button>
          <button type="button" role="radio" aria-checked={pct} className={cx(pct && ui.on)} onClick={() => setPct(true)} data-testid="quick-percent">%</button>
        </span>
      )}
      <button type="submit" className={cx(ui.btn, ui.primary, s.quickAdd)} disabled={!ok} data-testid="quick-log-add">{t("addIt")}</button>
      {byPct && value > 0 && <small className={ui.hint}>{n > 0 ? t("logMeans", { n }) : t("logNotMore")}</small>}
    </form>
  );
}

/** How far it is, the bar, today's crosses, when it'd be done; *Поділитися…*. */
export function ProgressSummary({ p, picture, big, extra }: { p: Project; canEdit?: boolean; picture: { src: string | null; photo: boolean }; big?: boolean; extra?: ReactNode }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const n = nf(locale);
  const g = useProgressOf(p);
  const [sharing, setSharing] = useState(false);
  const todays = g.days.find((d) => d.entry.day === g.until);
  // finished is all of it, logged or not (a project from before the app has no days)
  const finished = p.status === "done" && !!g.total;
  const done = finished ? g.total! : g.done, share = finished ? 1 : g.share;
  return (
    <div className={cx(s.progress, big && s.progressBig)} data-testid="progress">
      {share !== null && <div className={s.progressBar} aria-hidden><span style={{ width: `${Math.min(100, share * 100)}%` }} /></div>}
      <p className={s.progressText}>
        {g.total ? <b>{t("doneOf", { done: n(done), total: n(g.total) })}</b> : g.done ? <b>{t("doneN", { done: n(g.done) })}</b> : <span className={ui.hint}>{t("notStarted")}</span>}
        {share !== null && <span> · {percent(share, locale)}</span>}
        {todays && <span className={s.today}> · {t("plusToday", { n: n(todays.stitches) })}</span>}
      </p>
      {/* the forecast, always said — and when there's none, why (SPEC §15.82) */}
      {p.status !== "done" && (
        <p className={s.forecast} data-testid="forecast">
          <span className={s.forecastLabel}>{t("forecastLabel")}</span>
          {g.forecast ? t("forecastLine", { date: longDate(g.forecast.day, locale), range: monthOf(g.forecast.early, locale) !== monthOf(g.forecast.late, locale) ? t("forecastRange", { from: monthOf(g.forecast.early, locale), to: monthOf(g.forecast.late, locale) }) : "" })
            : <span className={ui.hint}>{t(p.status === "paused" ? "forecastPaused" : !g.total ? "forecastNoTotal" : !g.days.length ? "forecastNoDays" : "tooLittle")}</span>}
        </p>
      )}
      <span className={cx(s.progressButtons, extra ? s.progressRow : undefined)}>
        {extra}
        {extra ? <span className={s.spacerFlex} /> : null}
        {(g.done > 0 || p.status === "done") && <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => setSharing(true)} data-testid="share-project">{t("share")}</button>}
      </span>
      {sharing && <ShareDialog kind="project" project={p} picture={picture.src} photo={picture.photo} done={done} total={g.total} share={share} forecast={g.forecast?.day ?? null}
        days={p.started && p.finished ? Math.max(1, Math.round((p.finished - p.started) / 86_400_000)) : 0} onClose={() => setSharing(false)} />}
    </div>
  );
}

const longDate = (d: string, locale: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
const monthOf = (d: string, locale: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(locale, { month: "long", year: "numeric" });

type Mode = "today" | "total" | "percent";
const MODE_KEY = "stitchwork.progressMode", TIME_KEY = "stitchwork.logTime";
const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {}
};

/**
 * Logging a day (or changing one): crosses that day (*+ сьогодні*), crosses done altogether, or a percent — the
 * choice remembered; with a total each turns into the day's crosses. Time and a note, optionally.
 */
export function LogDialog({ p, total, doneBefore, entry, onClose }: { p: Project; total: number | null; doneBefore: number; entry?: HistoryDay; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  const [mode, setMode] = useState<Mode>(() => (entry ? "today" : ((read(MODE_KEY) as Mode | null) ?? "today")));
  const [day, setDay] = useState(entry?.entry.day ?? today());
  const [value, setValue] = useState(entry ? String(entry.stitches || "") : "");
  const [withTime, setWithTime] = useState(() => read(TIME_KEY) === "1");
  const [minutes, setMinutes] = useState(entry?.entry.minutes ? String(entry.entry.minutes) : "");
  const [note, setNote] = useState(entry?.entry.note ?? "");
  const v = Number(value.replace(",", ".")) || 0;
  // before this day: what's logged earlier (when changing a day, without it)
  const before = entry ? doneBefore - entry.stitches : doneBefore;
  const stitches = mode === "today" ? v : mode === "total" ? v - before : total ? Math.round((v / 100) * total) - before : 0;
  const share = mode === "percent" && !total ? v / 100 : undefined;
  const ok = (mode === "percent" ? v > 0 && v <= 100 : v > 0) && (stitches > 0 || share !== undefined) && !!day;
  const save = async () => {
    if (!ok) return false;
    write(MODE_KEY, mode);
    write(TIME_KEY, withTime ? "1" : "");
    const m = Number(minutes) || 0;
    const e: Omit<ProgressEntry, "id"> = { project: p.id, day, ...(share !== undefined ? { done: share } : { stitches }), ...(withTime && m ? { minutes: m } : {}), ...(note.trim() ? { note: note.trim() } : {}) };
    await run(() => putProgress(e, entry?.entry), () => t("loggedToast", { n: share !== undefined ? `${v} %` : String(stitches), day: day === today() ? t("todayWord") : day }));
  };
  return (
    <Modal title={entry ? t("editDay") : t("logTitle")} onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, disabled: !ok, onClick: save }]}>
      <div className={s.form} data-testid="log-dialog">
        {!entry && (
          <div className={ui.seg} role="radiogroup" aria-label={t("logHow")}>
            {(["today", "total", "percent"] as const).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} className={cx(mode === m && ui.on)} onClick={() => setMode(m)} data-testid={`log-mode-${m}`}>{t(`logMode_${m}`)}</button>
            ))}
          </div>
        )}
        <label className={ui.field}>
          {t(`logField_${mode}`)}
          <input className={ui.input} inputMode="decimal" autoFocus value={value} onChange={(e) => setValue(e.target.value)} data-testid="log-value" />
        </label>
        {mode !== "today" && v > 0 && (total || mode === "total") && <p className={ui.hint}>{stitches > 0 ? t("logMeans", { n: stitches }) : t("logNotMore")}</p>}
        {mode === "percent" && !total && <p className={ui.hint}>{t("logNoTotal")}</p>}
        <label className={ui.field}>
          {t("logDay")}
          <input className={ui.input} type="date" value={day} max={today()} onChange={(e) => setDay(e.target.value)} />
        </label>
        <label className={ui.chk}>
          <input type="checkbox" checked={withTime} onChange={(e) => setWithTime(e.target.checked)} />
          {t("logTime")}
        </label>
        {withTime && (
          <label className={ui.field}>
            {t("logMinutes")}
            <input className={ui.input} type="number" min={0} max={1440} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
          </label>
        )}
        <label className={ui.field}>
          {t("logNote")}
          <input className={ui.input} maxLength={200} placeholder={t("logNoteExample")} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      </div>
    </Modal>
  );
}

/**
 * Another app's progress put on a project (SPEC §15.81): its days replace the project's entirely (as often as wanted);
 * a project not started yet is being stitched now, from the file's first day. Said with Undo.
 */
export function useImportProgress() {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const run = useChange();
  return async (p: Project, onError: (text: string) => void) => {
    const got = await pickProgress();
    if (!got) return;
    if (got === "failed") return onError(t("progressFailed"));
    const first = got.days[0]?.day;
    await run(async () => {
      const before = snapshot({ projects: [p.id] });
      const undo = await replaceProgress(p.id, got.days);
      if (!undo) return null;
      if (first) {
        const at = new Date(`${first}T12:00:00`).getTime();
        await projectsStore.update(p.id, (q) => {
          const started = Math.min(q.started ?? at, at);
          if (q.status === "active" || q.status === "paused" || q.status === "done") return { ...q, started };
          return { ...q, status: "active", started, events: [...(q.events ?? []).filter((e) => e.day !== first), { day: first, status: "active" as const }] };
        });
      }
      return async () => (await undo()) && (await before());
    }, () => t("progressReplaced", { app: got.app === "xrestyky" ? "Хрестики" : "Pattern Keeper", days: got.days.length, n: got.stitched.toLocaleString(locale) }));
  };
}

/** A project's history: the chart (crosses by day, the forecast, pauses) and the days, newest first, with its status changes. */
export function HistoryTab({ p, canEdit }: { p: Project; canEdit: boolean }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const n = nf(locale);
  const run = useChange();
  const g = useProgressOf(p);
  const [editing, setEditing] = useState<HistoryDay | "new" | null>(null);
  const [whatIf, setWhatIf] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const pick = (day: string) => {
    setPicked(day);
    document.getElementById(`day-${day}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const events = p.events ?? [];
  type Row = { day: string; kind: "day"; d: HistoryDay } | { day: string; kind: "event"; status: string };
  const rows: Row[] = [...g.days.map((d) => ({ day: d.entry.day, kind: "day" as const, d })), ...events.map((e) => ({ day: e.day, kind: "event" as const, status: e.status }))]
    .sort((a, b) => b.day.localeCompare(a.day) || (a.kind === "event" ? 1 : -1));
  const weeks = weekly(g.days, locale);
  // stitching again after a pause: resumed, not started
  const resumed = (r: { day: string; status: string }) => r.status === "active" && events.some((e) => e.day < r.day && e.status === "paused");
  const perDay = Number(whatIf) || 0;
  const stats = [
    g.pace.overall ? t("paceLine", { n: n(Math.round(g.pace.overall)) }) : null,
    t("daysStitched", { n: g.days.length }),
    g.days.length ? t("bestDay", { n: n(Math.max(...g.days.map((d) => d.stitches))) }) : null,
  ].filter(Boolean).join(" · ");
  return (
    <div className={s.history} data-testid="history">
      <Card title={t("byDayTitle")} meta={g.days.length ? stats : null}
        actions={canEdit ? <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => setEditing("new")} data-testid="add-day">{t("addDay")}</button> : null}>
        {g.days.length > 0 ? (
          <ProgressLine locale={locale} label={t("chartLabel", { name: p.name })} target={g.total} forecast={g.forecast} paused={g.paused} onPick={pick}
            points={g.days.map((d) => ({ day: d.entry.day, value: d.total, tip: <>{longDate(d.entry.day, locale)}<br /><b>+{n(d.stitches)}</b> · {n(d.total)}{d.done !== null ? ` · ${percent(d.done, locale)}` : ""}</> }))} />
        ) : <p className={ui.hint}>{t("noHistory")}</p>}
      </Card>
      {weeks.length > 1 && (
        <Card title={t("perWeek")}>
          <Bars label={t("perWeek")} bars={weeks} />
        </Card>
      )}
      {g.days.length > 0 && g.total && g.left > 0 && p.status !== "done" && (
        <Card title={t("whatIfTitle")} meta={t("whatIfYearEnd", { n: n(paceToFinishBy(g.left, `${g.until.slice(0, 4)}-12-31`, g.until) ?? 0) })}>
          <div className={s.whatIf}>
            <span>{t("whatIfAt")}</span>
            <input className={cx(ui.input, s.extra)} type="number" min={1} value={whatIf} placeholder={g.pace.recent ? String(Math.round(g.pace.recent)) : "500"} onChange={(e) => setWhatIf(e.target.value)} aria-label={t("whatIfAt")} />
            <span>{t("whatIfPerDay")}</span>
            {perDay > 0 && <b>{t("whatIfDone", { date: longDate(dayAtPace(g.left, perDay, g.until)!, locale) })}</b>}
          </div>
        </Card>
      )}
      {rows.length > 0 && (
        <Card title={t("daysTitle")} meta={t("daysStitched", { n: g.days.length })} flush>
          <ul className={s.days}>
            {rows.map((r) =>
              r.kind === "event" ? (
                <li key={`e-${r.day}-${r.status}`} className={s.event}>
                  <span className={s.dayDate}>{new Date(`${r.day}T12:00:00Z`).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "long" })}</span>
                  <span>{t(`event_${resumed(r) ? "resumed" : r.status}`)}</span>
                </li>
              ) : (
                <li key={r.d.entry.id} id={`day-${r.day}`} className={cx(s.day, picked === r.day && s.flash)} data-testid="history-day">
                  <span className={s.dayDate}>{new Date(`${r.day}T12:00:00Z`).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "long" })}</span>
                  <b className={s.dayPlus}>+{n(r.d.stitches)}</b>
                  <span className={s.dayTotal}>{n(r.d.total)}{r.d.done !== null ? ` · ${percent(r.d.done, locale)}` : ""}</span>
                  <span className={s.dayNote}>{[r.d.entry.minutes ? t("minutesN", { n: r.d.entry.minutes }) : null, r.d.entry.note ? `«${r.d.entry.note}»` : null].filter(Boolean).join(" · ")}</span>
                  {canEdit && (
                    <span className={s.dayActions}>
                      <button type="button" className={ui.iconbtn} onClick={() => setEditing(r.d)} aria-label={t("editDay")} title={t("editDay")}><Icon name="pencil" size={15} /></button>
                      <DeleteButton label={t("deleteDay")} size={15} testId="delete-day" onClick={() => void run(() => deleteProgress(r.d.entry), () => t("deletedDay", { day: longDate(r.day, locale) }))} />
                    </span>
                  )}
                </li>
              ),
            )}
          </ul>
        </Card>
      )}
      {editing && <LogDialog p={p} total={g.total} doneBefore={editing === "new" ? g.done : editing.total} entry={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

/** Crosses a week (Monday-started weeks), for the bars. */
function weekly(days: readonly HistoryDay[], locale: string) {
  const weeks = new Map<string, number>();
  for (const d of days) {
    const date = new Date(`${d.entry.day}T12:00:00Z`), monday = new Date(date.getTime() - ((date.getUTCDay() + 6) % 7) * 86_400_000).toISOString().slice(0, 10);
    weeks.set(monday, (weeks.get(monday) ?? 0) + d.stitches);
  }
  return [...weeks].sort(([a], [b]) => a.localeCompare(b)).map(([monday, value]) => {
    const label = new Date(`${monday}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short" });
    return { key: monday, label, parts: [{ series: "x", value }], tip: <>{label}: <b>{value.toLocaleString(locale)}</b></> };
  });
}
