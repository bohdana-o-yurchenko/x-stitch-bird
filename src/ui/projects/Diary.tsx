"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { daysRun, MAX_RUN, today, type HistoryDay } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { addProgressDays, deleteProgress } from "@/editor/progress";
import { moveDate, moveEvent, startedBy } from "@/editor/projects";
import { changeStatus } from "@/editor/queue";
import type { Undo } from "@/editor/orders";
import { DeleteButton, Dropdown, Modal, cx, ui } from "../common/widgets";
import { Icon } from "../common/Icon";
import { Card } from "./Card";
import { useChange } from "./changes";
import { LogDialog, percent, useProgressOf } from "./Progress";
import s from "./projects.module.css";

const dayOf = (ms: number) => today(new Date(ms));
const isStarted = (p: Project) => p.status === "active" || p.status === "paused" || p.status === "done";

type Row =
  | { day: string; kind: "created" }
  | { day: string; kind: "event"; status: string; index: number }
  /** A start or finish known only by its time (a project from before the diary). */
  | { day: string; kind: "known"; status: "active" | "done" }
  | { day: string; kind: "day"; d: HistoryDay };

/**
 * A project's diary (SPEC §15.91): when it was made, every change of its status (kitting, kitted, started, paused,
 * resumed, finished…) and every day stitched, newest first. A status change's day can be put right or the change
 * taken out — any of them, even the last (its start and finish follow; the status stays); the day it was made can't
 * be changed; a day changed or taken out; *+ Додати*: one day (with its time and note), or several at once.
 */
export function Diary({ p, canEdit }: { p: Project; canEdit: boolean }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const run = useChange();
  const g = useProgressOf(p);
  const [editing, setEditing] = useState<HistoryDay | null>(null);
  /** The row whose date is being put right: `event:<index>`, `created`, `known:<status>`. */
  const [dating, setDating] = useState<string | null>(null);
  const [adding, setAdding] = useState<"one" | "several" | null>(null);
  const n = (x: number) => x.toLocaleString(locale);
  const date = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "long", year: d.slice(0, 4) === today().slice(0, 4) ? undefined : "numeric" });
  const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });

  const events = p.events ?? [];
  const resumed = (day: string, status: string) => status === "active" && events.some((e) => e.day < day && e.status === "paused");
  const nameOf = (r: { day: string; status: string }) => t(`event_${resumed(r.day, r.status) ? "resumed" : r.status}`);
  const rows: Row[] = [
    { day: dayOf(p.created), kind: "created" as const },
    ...events.map((e, index) => ({ day: e.day, kind: "event" as const, status: e.status, index })),
    ...(p.started && !events.some((e) => e.status === "active") ? [{ day: dayOf(p.started), kind: "known" as const, status: "active" as const }] : []),
    ...(p.finished && !events.some((e) => e.status === "done") ? [{ day: dayOf(p.finished), kind: "known" as const, status: "done" as const }] : []),
    ...g.days.map((d) => ({ day: d.entry.day, kind: "day" as const, d })),
  ].sort((a, b) => b.day.localeCompare(a.day) || rank(a) - rank(b));

  /** Its date put right: a status change, the day it was made, a start or finish known by its time. */
  const redate = (r: Row, day: string) => {
    if (r.kind === "event") return move(r.index, day);
    if (r.kind !== "known") return;
    const what = r.status === "active" ? "started" : "finished";
    const name = t(`event_${r.status}`);
    void run(() => moveDate(p.id, what, day), () => t("eventMoved", { event: name, date: longDate(day) }));
  };
  const keyOf = (r: Row) => (r.kind === "event" ? `event:${r.index}` : r.kind === "known" ? `known:${r.status}` : "created");
  const move = (index: number, day: string | null) => {
    const e = events[index]!;
    const what = nameOf(e);
    void run(() => moveEvent(p.id, index, day), () => (day ? t("eventMoved", { event: what, date: longDate(day) }) : t("eventRemoved", { event: what })));
  };

  return (
    <Card title={t("diaryTitle")} meta={g.days.length ? t("daysStitched", { n: g.days.length }) : null} flush testId="diary"
      actions={canEdit ? <Dropdown className={cx(ui.btn, ui.sm)} label={t("diaryAdd")} testId="diary-add" items={[
        { label: t("diaryAddDay"), onClick: () => setAdding("one"), testId: "add-day" },
        { label: t("diaryAddDays"), onClick: () => setAdding("several"), testId: "add-days" },
      ]} /> : null}>
      <ul className={s.days}>
        {rows.map((r) => {
          if (r.kind === "day")
            return (
              <li key={r.d.entry.id} id={`day-${r.day}`} className={s.day} data-testid="history-day">
                <span className={s.dayDate}>{date(r.day)}</span>
                <b className={s.dayPlus}>+{n(r.d.stitches)}</b>
                <span className={s.dayTotal}>{n(r.d.total)}{r.d.done !== null ? ` · ${percent(r.d.done, locale)}` : ""}</span>
                <span className={s.dayNote}>{[r.d.entry.minutes ? t("minutesN", { n: r.d.entry.minutes }) : null, r.d.entry.note ? `«${r.d.entry.note}»` : null].filter(Boolean).join(" · ")}</span>
                {canEdit && (
                  <span className={s.dayActions}>
                    <button type="button" className={ui.iconbtn} onClick={() => setEditing(r.d)} aria-label={t("editDay")} title={t("editDay")}><Icon name="pencil" size={15} /></button>
                    <DeleteButton label={t("deleteDay")} size={15} testId="delete-day" onClick={() => void run(() => deleteProgress(r.d.entry), () => t("deletedDay", { day: longDate(r.day) }))} />
                  </span>
                )}
              </li>
            );
          const label = r.kind === "created" ? t("event_created") : nameOf(r);
          const status = r.kind === "created" ? "created" : r.status;
          return (
            <li key={`${r.kind}-${r.day}-${status}`} className={s.event} data-testid="diary-event" data-status={status}>
              {dating === keyOf(r) ? (
                <input className={cx(ui.input, s.eventDate)} type="date" autoFocus defaultValue={r.day} max={today()} aria-label={t("changeDate")}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setDating(null);
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                  onBlur={(e) => {
                    const v = e.currentTarget.value;
                    setDating(null);
                    if (v && v !== r.day && v <= today()) redate(r, v);
                  }} />
              ) : <span className={s.dayDate}>{date(r.day)}</span>}
              <span className={s.eventName}><span className={s.statusDot} data-status={status} aria-hidden />{label}</span>
              {/* the day it was made stays as it was; a status change can be put right or taken out (switching to try
                  things out leaves many); a start known only by its time too; a finish only put right (My stats) */}
              {canEdit && r.kind !== "created" && (
                <span className={s.dayActions}>
                  <button type="button" className={ui.iconbtn} onClick={() => setDating(keyOf(r))} aria-label={t("changeDate")} title={t("changeDate")} data-testid="event-date"><Icon name="pencil" size={15} /></button>
                  {r.kind === "event" && <DeleteButton label={t("removeFromDiary")} size={15} testId="event-remove" onClick={() => move(r.index, null)} />}
                  {r.kind === "known" && r.status === "active" && <DeleteButton label={t("removeFromDiary")} size={15} testId="event-remove"
                    onClick={() => void run(() => moveDate(p.id, "started", null), () => t("eventRemoved", { event: t("event_active") }))} />}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {editing && <LogDialog p={p} total={g.total} doneBefore={editing.total} entry={editing} onClose={() => setEditing(null)} />}
      {adding === "one" && <LogDialog p={p} total={g.total} doneBefore={g.done} onClose={() => setAdding(null)} />}
      {adding === "several" && <DaysDialog p={p} logged={new Set(g.days.map((d) => d.entry.day))} onClose={() => setAdding(null)} />}
    </Card>
  );
}

/** On one day: the stitching after the changes (it was made, then kitted…, then stitched), newest first. */
const rank = (r: Row) => (r.kind === "day" ? 0 : r.kind === "created" ? 2 : 1);

/**
 * Days stitched before, said at once (SPEC §15.91): "from last Wednesday, 300 a day" — from, to (today by default), the
 * crosses each day or in all. Days already logged stay as they are. Before it started: it's being stitched from the
 * first of them (its start moves back to it).
 */
function DaysDialog({ p, logged, onClose }: { p: Project; logged: ReadonlySet<string>; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const run = useChange();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState(today());
  const [crosses, setCrosses] = useState("");
  const [spread, setSpread] = useState<"each" | "total">("each");
  const amount = Number(crosses.replace(/[\s ]/g, "")) || 0;
  const span = from && to && from <= to ? Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1 : 0;
  const days = daysRun(from, to, amount, spread, logged);
  // the days of these already logged: left as they are
  const skipped = span && span <= MAX_RUN ? [...logged].filter((d) => d >= from && d <= to).length : 0;
  const first = days[0]?.day;
  const moves = !!first && (!isStarted(p) || !p.started || dayOf(p.started) > first);
  const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
  const save = async () => {
    if (!days.length) return false;
    await run(async () => {
      const undos: Undo[] = [];
      // not being stitched yet: it is now (and since the first of these days)
      if (!isStarted(p)) {
        const u = await changeStatus(p.id, "active");
        if (u) undos.push(u);
      }
      const added = await addProgressDays(p.id, days);
      if (!added) {
        for (const u of undos.reverse()) await u();
        return null;
      }
      undos.push(added);
      const s = await startedBy(p.id, first!);
      if (s) undos.push(s);
      return async () => {
        let ok = true;
        for (const u of [...undos].reverse()) ok = (await u()) && ok;
        return ok;
      };
    }, () => t("bulkAdded", { days: days.length }));
  };
  return (
    <Modal title={t("bulkTitle")} onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("addIt"), primary: true, disabled: !days.length, onClick: save }]}>
      <div className={s.form} data-testid="days-dialog">
        <div className={s.npPair}>
          <label className={ui.field}>{t("bulkFrom")}<input className={ui.input} type="date" autoFocus value={from} max={to || today()} onChange={(e) => setFrom(e.target.value)} data-testid="days-from" /></label>
          <label className={ui.field}>{t("bulkTo")}<input className={ui.input} type="date" value={to} min={from} max={today()} onChange={(e) => setTo(e.target.value)} data-testid="days-to" /></label>
        </div>
        <div className={s.bulkCrosses}>
          <label className={ui.field}>{t("bulkCrosses")}<input className={ui.input} inputMode="numeric" value={crosses} onChange={(e) => setCrosses(e.target.value)} data-testid="days-crosses" /></label>
          <div className={ui.seg} role="radiogroup" aria-label={t("bulkCrosses")}>
            {(["each", "total"] as const).map((v) => (
              <button key={v} type="button" role="radio" aria-checked={spread === v} className={cx(spread === v && ui.on)} onClick={() => setSpread(v)} data-testid={`days-${v}`}>{t(v === "each" ? "bulkEach" : "bulkTotal")}</button>
            ))}
          </div>
        </div>
        {span > MAX_RUN ? <p className={ui.warn}>{t("bulkTooMany", { n: MAX_RUN })}</p>
          : days.length ? (
            <p className={ui.hint} data-testid="days-summary">
              <b>{t("bulkSummary", { days: days.length, n: days.reduce((a, d) => a + d.stitches, 0).toLocaleString(locale) })}</b>
              {skipped > 0 && <> · {t("bulkSkipped", { n: skipped })}</>}
              {moves && <> {t("bulkStarts", { date: longDate(first!) })}</>}
            </p>
          ) : span && amount > 0 ? <p className={ui.hint}>{t("bulkNone")}</p> : null}
      </div>
    </Modal>
  );
}
