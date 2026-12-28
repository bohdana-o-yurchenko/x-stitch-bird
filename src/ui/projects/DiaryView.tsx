"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { today, type HistoryDay } from "@/core/projects/progress";
import type { Status } from "@/core/projects/projects";
import { DeleteButton } from "../common/widgets";
import { DateField } from "../common/DateField";
import { StatusSign } from "../common/StatusSign";
import s from "./diary.module.css";
import { Button, buttonClass, Card, formatDate, Icon, IconButton, Menu } from "../kit";
import { DayRow, weekdayOf } from "./DayRow";
import type { DiaryRow } from "./useDiary";

/**
 * A project's diary (SPEC §15.91): when it was made, every change of its status (kitting, kitted, started, paused,
 * resumed, finished…) and every day stitched, newest first, under their months. A status change's day can be put right
 * or the change taken out — any of them, even the last (its start and finish follow; the status stays); the day it was
 * made can't be changed; a day changed or taken out; *Add*, on the tabs' line (`end`): one day, or several at once.
 * `recent`: the last three days stitched instead, on the Progress tab.
 */
export function DiaryView({ canEdit, total, daysCount, rows, dating, labelOf, keyOf, dialogs, end, lit, recent, onDating, onRedate, onEdit, onDeleteDay, onRemoveEvent, onRemoveStart, onAddOne, onAddSeveral }: {
  canEdit: boolean;
  /** All its crosses, where known. */
  total: number | null | undefined;
  /** Days stitched. */
  daysCount: number;
  rows: DiaryRow[];
  /** The row whose date is being put right (its key). */
  dating: string | null;
  labelOf: (r: { day: string; status: string }) => string;
  keyOf: (r: DiaryRow) => string;
  /** The dialogs, while one is open. */
  dialogs: ReactNode;
  end: HTMLElement | null;
  /** The day a point of the chart showed. */
  lit: string | null;
  recent?: () => void;
  onDating: (key: string | null) => void;
  onRedate: (r: DiaryRow, day: string) => void;
  onEdit: (d: HistoryDay) => void;
  onDeleteDay: (d: HistoryDay) => void;
  onRemoveEvent: (index: number) => void;
  onRemoveStart: () => void;
  onAddOne: () => void;
  onAddSeveral: () => void;
}) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const date = (d: string) => formatDate(d, "weekday", locale, { year: d.slice(0, 4) !== today().slice(0, 4) });
  const day = (r: Extract<DiaryRow, { kind: "day" }>) => (
    <DayRow key={r.d.entry.id} d={r.d} total={total} short={!!recent} lit={lit === r.day}
      onEdit={canEdit ? () => onEdit(r.d) : undefined} onDelete={canEdit ? () => onDeleteDay(r.d) : undefined} />
  );

  if (recent) {
    const last = rows.filter((r) => r.kind === "day").slice(0, 3);
    return (
      <>
        {last.length > 0 && (
          <Card section icon="note" title={t("recentDays")} testId="recent-days" actions={<Button onClick={recent} testId="whole-diary">{t("wholeDiary")}</Button>}>
            <ul className={s.days}>{last.map(day)}</ul>
          </Card>
        )}
        {dialogs}
      </>
    );
  }

  const months = new Map<string, DiaryRow[]>();
  for (const r of rows) months.set(r.day.slice(0, 7), [...(months.get(r.day.slice(0, 7)) ?? []), r]);
  return (
    <div className={s.diary} data-testid="diary">
      {end && createPortal(<>
        {daysCount ? <span className={s.count}>{t("daysStitched", { n: daysCount })}</span> : null}
        {canEdit && <Menu className={buttonClass()} label={<><Icon name="plus" />{t("diaryAdd")}</>} name={t("diaryAdd")} testId="diary-add" items={[
          { label: t("diaryAddDay"), icon: "dayplus", onClick: onAddOne, testId: "add-day" },
          { label: t("diaryAddDays"), icon: "cal", onClick: onAddSeveral, testId: "add-days" },
        ]} />}
      </>, end)}
      {[...months].map(([month, list]) => (
        <Card key={month} section title={<span className={s.month}>{formatDate(month, "month", locale).replace(/\s*р\.$/, "")}</span>}>
          <ul className={s.days}>
            {list.map((r) => {
              if (r.kind === "day") return day(r);
              const label = r.kind === "created" ? t("event_created") : labelOf(r);
              const status = r.kind === "created" ? "created" : r.status;
              return (
                <li key={`${r.kind}-${r.day}-${status}`} className={s.event} data-testid="diary-event" data-status={status}>
                  {dating === keyOf(r) ? (
                    <DateField className={s.eventDate} value={r.day} max={today()} label={t("changeDate")} defaultOpen testId="event-date-field"
                      onClose={() => onDating(null)}
                      onChange={(v) => v !== r.day && v <= today() && onRedate(r, v)} />
                  ) : <span className={s.dayDate} title={date(r.day)}><b>{Number(r.day.slice(8))}</b> {weekdayOf(r.day, locale)}</span>}
                  <span className={s.eventName}>{r.kind !== "created" && <StatusSign status={r.status as Status} />}{label}</span>
                  {/* the day it was made stays as it was; a status change can be put right or taken out (switching to try
                      things out leaves many); a start known only by its time too; a finish only put right (My stats) */}
                  {canEdit && r.kind !== "created" && (
                    <span className={s.dayActions}>
                      <IconButton icon="edit" size="sm" label={t("changeDate")} onClick={() => onDating(keyOf(r))} testId="event-date" />
                      {r.kind === "event" && <DeleteButton label={t("removeFromDiary")} testId="event-remove" onClick={() => onRemoveEvent(r.index)} />}
                      {r.kind === "known" && r.status === "active" && <DeleteButton label={t("removeFromDiary")} testId="event-remove"
                        onClick={onRemoveStart} />}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      ))}
      {dialogs}
    </div>
  );
}
