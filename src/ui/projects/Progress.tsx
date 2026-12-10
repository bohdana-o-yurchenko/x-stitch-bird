"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { dayAtPace, daysBetween, daysLeft, DEFAULT_PACE, forecast as forecastOf, history, pace as paceOf, paceToFinishBy, pausedSpans, today, totalOf, usualPace, type HistoryDay, type ProgressEntry } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { progressStore, putProgress, replaceProgress, type ProgressState } from "@/editor/progress";
import { projectsStore, snapshot } from "@/editor/projects";
import { pickProgress } from "./progressFile";
import { useRole } from "../account/useRole";
import { useAccountUser } from "../account/useAccountUser";
import { Bars, ProgressLine } from "../charts/Charts";
import { Modal, cx, ui } from "../common/widgets";
import { useChange } from "./changes";
import { ShareDialog } from "./Share";
import s from "./projects.module.css";
import { Button, ButtonGroup, Card, Checkbox, GroupItem, Menu, NumberField, controlClass, fieldClass, iconButtonClass } from "../kit";
import { DateField } from "../common/DateField";
import { showToast } from "../common/PageToast";
import { NOTE } from "@/core/text/limits";
import { type KeyName, local } from "@/core/storageKey";

/*
 * A project's progress (SPEC §15.74): the summary under its title, logging a day, and its history — the chart with
 * the forecast, and the days, each editable and removable.
 */

const NONE: ProgressState = { byProject: null, failed: false };

/** Every project's logged days (stitching's — SPEC §15.79). */
export function useProgress(): ProgressState {
  const level = useRole("stitch");
  // the person signed in — or, before the session is known or offline, the one here last time (W1)
  const account = useAccountUser();
  const user = level === "none" ? null : account;
  useEffect(() => progressStore.load(user), [user]);
  const st = useSyncExternalStore(progressStore.subscribe, progressStore.get, () => NONE);
  return user ? st : NONE;
}

/** The days are in (or there are none to wait for: signed out). */
export function useProgressReady(): boolean {
  const level = useRole("stitch");
  const account = useAccountUser();
  const { byProject } = useProgress();
  return level === "none" || !account || !!byProject;
}

/** One's usual pace over all projects (B53); null until the days are in, or with too little to go on. */
export function useUsualPace(): number | null {
  const { byProject } = useProgress();
  return byProject ? usualPace(byProject.values(), today()) : null;
}

/**
 * Without a forecast (not started, paused, too little logged): days of stitching left (B53) — at the project's own
 * pace when it has one, else one's usual, else DEFAULT_PACE. Null when the total isn't known or nothing's left.
 */
export function useGuess(p: Project, g: ReturnType<typeof useProgressOf>): { days: number; perDay: number; why: "own" | "usual" | "first" } | null {
  const usual = useUsualPace();
  if (g.forecast || p.status === "done" || !g.total || g.left <= 0) return null;
  const own = g.pace.recent || g.pace.overall;
  const [perDay, why] = own ? [own, "own" as const] : usual ? [usual, "usual" as const] : [DEFAULT_PACE, "first" as const];
  return { days: daysLeft(g.left, perDay), perDay: Math.round(perDay), why };
}

/**
 * *≈ N days* (B53) for any project not finished whose crosses are known — started or not: at its forecast's pace,
 * else the guess's; why, on hover. Its place is kept while the days load (nothing shifts). The lists' cards.
 */
export function DaysLeft({ p, className }: { p: Project; className?: string }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const g = useProgressOf(p);
  const guess = useGuess(p, g);
  if (p.status === "done" || !totalOf(p)) return null;
  const own = g.pace.recent || g.pace.overall;
  const at = g.forecast && own ? { days: daysLeft(g.left, own), perDay: Math.round(own), why: "own" as const } : guess;
  if (g.loaded && !at) return null;
  return (
    <span className={className} title={at ? t("forecastGuess", { days: at.days, n: at.perDay.toLocaleString(locale), why: at.why }) : undefined} data-testid="days-left">
      {at ? t("daysLeftShort", { days: at.days }) : "\u00a0"}
    </span>
  );
}

/**
 * A project's page, under its picture: all its crosses and how long they'd take at one's usual pace (all projects,
 * the last 12 weeks; DEFAULT_PACE without enough days) — the same for any status, so it's a target to beat; what
 * this project's own days say is the Progress card's forecast. Its place is kept while the days load.
 */
export function StitchesPlan({ p, className }: { p: Project; className?: string }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const ready = useProgressReady();
  const usual = useUsualPace();
  const total = totalOf(p);
  if (!total) return null;
  const perDay = usual ?? DEFAULT_PACE;
  return (
    <span className={className} title={t("stitchesPlanTitle")} data-testid="stitches-plan">
      {ready ? t("stitchesPlan", { days: daysLeft(total, perDay), n: Math.round(perDay).toLocaleString(locale), why: usual ? "usual" : "first" }) : "\u00a0"}
    </span>
  );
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
 * A started project's progress, first on its page (SPEC §15.77, §15.92) — all of it in one card: the bar and how far;
 * the forecast, and beside it *what if* (at so many a day → done when); while it's being stitched, today's crosses
 * typed right there; then the chart, by day or by week, with the pace under it. *Поділитися…* and (⋯) another app's
 * progress in its head. A point of the chart shows its day in the diary.
 */
export function ProgressCard({ p, canEdit, picture }: { p: Project; canEdit: boolean; picture: { src: string | null; photo: boolean } }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const n = nf(locale);
  const importProgress = useImportProgress();
  const setFailed = (why: string | null) => why && showToast(why);
  const [sharing, setSharing] = useState(false);
  const [by, setBy] = useState<"day" | "week">("day");
  const [whatIf, setWhatIf] = useState("");
  const g = useProgressOf(p);
  const todays = g.days.find((d) => d.entry.day === g.until);
  // finished is all of it, logged or not (a project from before the app has no days)
  const finished = p.status === "done" && !!g.total;
  const done = finished ? g.total! : g.done, share = finished ? 1 : g.share;
  const perDay = Number(whatIf) || 0;
  const askWhatIf = p.status !== "done" && !!g.total && g.left > 0;
  const yearEnd = askWhatIf ? paceToFinishBy(g.left, `${g.until.slice(0, 4)}-12-31`, g.until) : null;
  const weeks = weekly(g.days, locale);
  const stats = [
    g.pace.overall ? t("paceLine", { n: n(Math.round(g.pace.overall)) }) : null,
    g.days.length ? t("daysStitched", { n: g.days.length }) : null,
    g.days.length ? t("bestDay", { n: n(Math.max(...g.days.map((d) => d.stitches))) }) : null,
  ].filter(Boolean).join(" · ");
  // a point of the chart: its day in the diary
  const pick = (day: string) => {
    const row = document.getElementById(`day-${day}`);
    row?.scrollIntoView({ behavior: "smooth", block: "center" });
    row?.animate([{ background: "color-mix(in srgb, var(--accent) 18%, transparent)" }, { background: "transparent" }], { duration: 1300, easing: "ease-out" });
  };

  return (
    <Card title={t("progressTitle")} testId="progress-card"
      actions={<>
        {(g.done > 0 || p.status === "done") && <Button size="sm" onClick={() => setSharing(true)} testId="share-project">{t("share")}</Button>}
        {canEdit && <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name: t("progressTitle") })} label="⋯" testId="progress-more"
          items={[{ label: t("progressFromFile"), hint: t("progressFromFileTitle"), onClick: () => void importProgress(p, setFailed), testId: "import-progress" }]} />}
      </>}>
      <div className={cx(s.progress, s.progressBig)} data-testid="progress">
        {share !== null && <div className={s.progressBar} aria-hidden><span style={{ width: `${Math.min(100, share * 100)}%` }} /></div>}
        <p className={s.progressText}>
          {g.total ? <b>{t("doneOf", { done: n(done), total: n(g.total) })}</b> : g.done ? <b>{t("doneN", { done: n(g.done) })}</b> : <span className={ui.hint}>{t("notStarted")}</span>}
          {share !== null && <span> · {percent(share, locale)}</span>}
          {todays && <span className={s.today}> · {t("plusToday", { n: n(todays.stitches) })}</span>}
        </p>
        {/* the forecast, always said — when there's none, days left at one's pace (B53), else why (SPEC §15.82); what
            if, beside it */}
        {p.status !== "done" && (
          <p className={s.forecast} data-testid="forecast">
            <span className={s.forecastLabel}>{t("forecastLabel")}</span>
            {g.forecast ? <span>{t("forecastLine", { date: longDate(g.forecast.day, locale), days: Math.max(1, daysBetween(g.until, g.forecast.day)), range: monthOf(g.forecast.early, locale) !== monthOf(g.forecast.late, locale) ? t("forecastRange", { from: monthOf(g.forecast.early, locale), to: monthOf(g.forecast.late, locale) }) : "" })}</span>
              : <span className={ui.hint}>{t(p.status === "paused" ? "forecastPaused" : !g.total ? "forecastNoTotal" : !g.days.length ? "forecastNoDays" : "tooLittle")}</span>}
            {askWhatIf && (
              <span className={s.whatIf} title={yearEnd ? t("whatIfYearEnd", { n: n(yearEnd) }) : undefined}>
                <span className={ui.hint}>·</span>
                <span>{t("whatIfAt")}</span>
                <NumberField className={s.whatIfInput} min={1} value={whatIf} placeholder={yearEnd ? String(yearEnd) : "500"} onChange={(v) => setWhatIf(v)} label={t("whatIfTitle")} testId="what-if" />
                <span>{t("whatIfPerDay")}</span>
                {perDay > 0 && <b>{t("whatIfDone", { date: longDate(dayAtPace(g.left, perDay, g.until)!, locale) })}</b>}
              </span>
            )}
          </p>
        )}
        {canEdit && p.status === "active" && <div className={s.progressRow}><QuickLog p={p} /></div>}
      </div>

      {g.days.length > 0 && (
        <div className={s.progressChart}>
          {weeks.length > 1 && (
            <ButtonGroup className={s.chartSeg} label={t("progressTitle")}>
              {(["day", "week"] as const).map((v) => (
                <GroupItem key={v} on={by === v} onClick={() => setBy(v)} testId={`chart-${v}`}>{t(v === "day" ? "byDayTitle" : "byWeek")}</GroupItem>
              ))}
            </ButtonGroup>
          )}
          {by === "week" && weeks.length > 1 ? <Bars label={t("perWeek")} bars={weeks} /> : (
            <ProgressLine locale={locale} label={t("chartLabel", { name: p.name })} target={g.total} forecast={g.forecast} paused={g.paused} onPick={pick}
              points={g.days.map((d) => ({ day: d.entry.day, value: d.total, tip: <>{longDate(d.entry.day, locale)}<br /><b>+{n(d.stitches)}</b> · {n(d.total)}{d.done !== null ? ` · ${percent(d.done, locale)}` : ""}</> }))} />
          )}
          {stats && <p className={ui.hint}>{stats}</p>}
        </div>
      )}

      {sharing && <ShareDialog kind="project" project={p} picture={picture.src} photo={picture.photo} done={done} total={g.total} share={share} forecast={g.forecast?.day ?? null} history={g.days.map((d) => ({ day: d.entry.day, total: d.total }))} best={g.days.reduce((a, d) => Math.max(a, d.stitches), 0)}
        days={p.started && p.finished ? Math.max(1, Math.round((p.finished - p.started) / 86_400_000)) : 0} onClose={() => setSharing(false)} />}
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
      <input id={`today-${p.id}`} className={cx(controlClass(), s.quickInput)} inputMode="decimal" placeholder={t(byPct ? "percentPlaceholder" : "crossesPlaceholder")} value={v} onChange={(e) => setV(e.target.value)} data-testid="quick-log" />
      {!!total && !compact && (
        <ButtonGroup className={s.quickUnit} label={t("logHow")}>
          <GroupItem on={!pct} onClick={() => setPct(false)} testId="quick-crosses">{t("unitCrosses")}</GroupItem>
          <GroupItem on={pct} onClick={() => setPct(true)} testId="quick-percent">%</GroupItem>
        </ButtonGroup>
      )}
      <Button type="submit" variant="primary" className={s.quickAdd} disabled={!ok} testId="quick-log-add">{t("addIt")}</Button>
      {byPct && value > 0 && <small className={ui.hint}>{n > 0 ? t("logMeans", { n }) : t("logNotMore")}</small>}
    </form>
  );
}

const longDate = (d: string, locale: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
const monthOf = (d: string, locale: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(locale, { month: "long", year: "numeric" });

type Mode = "today" | "total" | "percent";
const MODE_KEY = "progressMode", TIME_KEY = "logTime";
const read = (k: KeyName) => {
  try {
    return local.get(k);
  } catch {
    return null;
  }
};
const write = (k: KeyName, v: string) => {
  try {
    local.set(k, v);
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
          <ButtonGroup  label={t("logHow")}>
            {(["today", "total", "percent"] as const).map((m) => (
              <GroupItem key={m} on={mode === m} onClick={() => setMode(m)} testId={`log-mode-${m}`}>{t(`logMode_${m}`)}</GroupItem>
            ))}
          </ButtonGroup>
        )}
        <label className={fieldClass}>
          {t(`logField_${mode}`)}
          <input className={controlClass()} inputMode="decimal" autoFocus value={value} onChange={(e) => setValue(e.target.value)} data-testid="log-value" />
        </label>
        {mode !== "today" && v > 0 && (total || mode === "total") && <p className={ui.hint}>{stitches > 0 ? t("logMeans", { n: stitches }) : t("logNotMore")}</p>}
        {mode === "percent" && !total && <p className={ui.hint}>{t("logNoTotal")}</p>}
        <label className={fieldClass}>
          {t("logDay")}
          <DateField value={day} max={today()} onChange={setDay} testId="log-day" />
        </label>
        <Checkbox onChange={(v) => setWithTime(v)} checked={withTime}>
          {t("logTime")}
        </Checkbox>
        {withTime && (
          <label className={fieldClass}>
            {t("logMinutes")}
            <NumberField min={0} max={1440} value={minutes} onChange={(v) => setMinutes(v)} />
          </label>
        )}
        <label className={fieldClass}>
          {t("logNote")}
          <input className={controlClass()} maxLength={NOTE} placeholder={t("logNoteExample")} value={note} onChange={(e) => setNote(e.target.value)} />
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
