"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { today, type HistoryDay } from "@/core/projects/progress";
import { HelpLink } from "../common/HelpLink";
import { DeleteButton } from "../common/widgets";
import { Icon } from "../common/Icon";
import { DateField } from "../common/DateField";
import s from "./diary.module.css";
import { projectStyles as shared } from "../common/projectStyles";
import { buttonClass, Card, IconButton, Menu, formatDate, formatNumber } from "../kit";
import { percent } from "./progressFormat";
import type { DiaryRow } from "./useDiary";

/**
 * A project's diary (SPEC §15.91): when it was made, every change of its status (kitting, kitted, started, paused,
 * resumed, finished…) and every day stitched, newest first. A status change's day can be put right or the change
 * taken out — any of them, even the last (its start and finish follow; the status stays); the day it was made can't
 * be changed; a day changed or taken out; *+ Додати*: one day (with its time and note), or several at once.
 */
export function DiaryView({ canEdit, daysCount, rows, dating, labelOf, keyOf, dialogs, onDating, onRedate, onEdit, onDeleteDay, onRemoveEvent, onRemoveStart, onAddOne, onAddSeveral }: {
  canEdit: boolean;
  /** Days stitched. */
  daysCount: number;
  rows: DiaryRow[];
  /** The row whose date is being put right (its key). */
  dating: string | null;
  labelOf: (r: { day: string; status: string }) => string;
  keyOf: (r: DiaryRow) => string;
  /** The dialogs, while one is open. */
  dialogs: ReactNode;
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
  const n = (x: number) => formatNumber(x, locale);
  const date = (d: string) => formatDate(d, "weekday", locale, { year: d.slice(0, 4) !== today().slice(0, 4) });
  return (
    <Card title={<>{t("diaryTitle")}<HelpLink to="project#diary" /></>} meta={daysCount ? t("daysStitched", { n: daysCount }) : null} flush testId="diary"
      actions={canEdit ? <Menu className={buttonClass({ size: "sm" })} label={t("diaryAdd")} testId="diary-add" items={[
        { label: t("diaryAddDay"), onClick: onAddOne, testId: "add-day" },
        { label: t("diaryAddDays"), onClick: onAddSeveral, testId: "add-days" },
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
                    <IconButton label={t("editDay")} onClick={() => onEdit(r.d)}><Icon name="pencil" size={15} /></IconButton>
                    <DeleteButton label={t("deleteDay")} size={15} testId="delete-day" onClick={() => onDeleteDay(r.d)} />
                  </span>
                )}
              </li>
            );
          const label = r.kind === "created" ? t("event_created") : labelOf(r);
          const status = r.kind === "created" ? "created" : r.status;
          return (
            <li key={`${r.kind}-${r.day}-${status}`} className={s.event} data-testid="diary-event" data-status={status}>
              {dating === keyOf(r) ? (
                <DateField className={s.eventDate} value={r.day} max={today()} label={t("changeDate")} defaultOpen testId="event-date-field"
                  onClose={() => onDating(null)}
                  onChange={(v) => v !== r.day && v <= today() && onRedate(r, v)} />
              ) : <span className={s.dayDate}>{date(r.day)}</span>}
              <span className={s.eventName}><span className={shared.statusDot} data-status={status} aria-hidden />{label}</span>
              {/* the day it was made stays as it was; a status change can be put right or taken out (switching to try
                  things out leaves many); a start known only by its time too; a finish only put right (My stats) */}
              {canEdit && r.kind !== "created" && (
                <span className={s.dayActions}>
                  <IconButton label={t("changeDate")} onClick={() => onDating(keyOf(r))} testId="event-date"><Icon name="pencil" size={15} /></IconButton>
                  {r.kind === "event" && <DeleteButton label={t("removeFromDiary")} size={15} testId="event-remove" onClick={() => onRemoveEvent(r.index)} />}
                  {r.kind === "known" && r.status === "active" && <DeleteButton label={t("removeFromDiary")} size={15} testId="event-remove"
                    onClick={onRemoveStart} />}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {dialogs}
    </Card>
  );
}
