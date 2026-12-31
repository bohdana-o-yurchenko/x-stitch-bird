"use client";

import { useEffect, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { HistoryDay } from "@/core/projects/progress";
import { cx } from "../common/widgets";
import { splitDuration } from "@/core/time/workTime";
import { percent } from "../common/progressFormat";
import { formatDate, formatNumber, Icon, IconButton, Meter } from "../kit";
import s from "./diary.module.css";

export const weekdayOf = (day: string, locale: string) => formatDate(day, "dayFull", locale).split(/[\s,]+/)[0]!;

/**
 * A day stitched: its date, what was done and how far it got, the whole project as a bar with that day's part green,
 * the time and the note. `short`: among the last days, where no month stands over it. `lit`: shown by the chart.
 */
export function DayRow({ d, total, short, lit, onEdit, onDelete }: {
  d: HistoryDay;
  total: number | null | undefined;
  short?: boolean;
  lit?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const t = useTranslations("projectsPage");
  const tw = useTranslations("work");
  const locale = useLocale();
  const n = (x: number) => formatNumber(x, locale);
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (lit) ref.current?.scrollIntoView({ block: "center" });
  }, [lit]);
  const { day, minutes, note } = d.entry;
  const spent = splitDuration((minutes ?? 0) * 60_000);
  const month = () => formatDate(day, "dayMonth", locale).replace(/^\d+\s*/, "");
  return (
    <li ref={ref} className={cx(s.day, lit && s.lit)} data-testid="history-day">
      <span className={s.dayDate}><b>{Number(day.slice(8))}</b> {short ? `${month()}, ${formatDate(day, "weekdayShort", locale)}` : weekdayOf(day, locale)}</span>
      <b className={s.dayPlus}>+{n(d.stitches)}</b>
      <span className={s.dayTotal}>{n(d.total)}</span>
      <span className={s.dayBar}>{total && d.done !== null ? <Meter label={formatDate(day, "dayLong", locale)} value={d.done * 100} was={Math.max(0, ((d.total - d.stitches) / total) * 100)} /> : null}</span>
      <span className={s.dayShare}>{d.done !== null ? percent(d.done, locale) : ""}</span>
      <span className={s.dayTime}>{minutes ? <><Icon name="clock" size="sm" />{spent.h ? tw("hm", spent) : tw("m", spent)}</> : null}</span>
      <span className={s.dayActions}>
        {onEdit && <IconButton icon="edit" testId="edit-day" size="sm" label={t("editDay")} onClick={onEdit} />}
        {onDelete && <IconButton icon="trash" size="sm" label={t("deleteDay")} testId="delete-day" onClick={onDelete} />}
      </span>
      {note && <span className={s.dayNote}><Icon name="note" size="sm" />«{note}»</span>}
    </li>
  );
}
