"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { today, type HistoryDay } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { deleteProgress } from "@/editor/progress";
import { moveDate, moveEvent } from "@/editor/projects";
import { formatDate } from "../kit";
import { useChange } from "./changes";
import { useProgressOf } from "./useProgress";

export const dayOf = (ms: number) => today(new Date(ms));

export type DiaryRow =
  | { day: string; kind: "created" }
  | { day: string; kind: "event"; status: string; index: number }
  /** A start or finish known only by its time (a project from before the diary). */
  | { day: string; kind: "known"; status: "active" | "done" }
  | { day: string; kind: "day"; d: HistoryDay };

/** On one day: the stitching after the changes (it was made, then kitted…, then stitched), newest first. */
const rank = (r: DiaryRow) => (r.kind === "day" ? 0 : r.kind === "created" ? 2 : 1);

/**
 * A project's diary without its layout (SPEC §15.91): when it was made, every change of its status and every day
 * stitched, newest first; a status change's day put right or taken out, a day changed or taken out, days added.
 */
export function useDiary(p: Project) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const run = useChange();
  const g = useProgressOf(p);
  const [editing, setEditing] = useState<HistoryDay | null>(null);
  /** The row whose date is being put right: `event:<index>`, `created`, `known:<status>`. */
  const [dating, setDating] = useState<string | null>(null);
  const [adding, setAdding] = useState<"one" | "several" | null>(null);
  const longDate = (d: string) => formatDate(d, "dayLong", locale);

  const events = p.events ?? [];
  const resumed = (day: string, status: string) => status === "active" && events.some((e) => e.day < day && e.status === "paused");
  const nameOf = (r: { day: string; status: string }) => t(`event_${resumed(r.day, r.status) ? "resumed" : r.status}`);
  const rows: DiaryRow[] = [
    { day: dayOf(p.created), kind: "created" as const },
    ...events.map((e, index) => ({ day: e.day, kind: "event" as const, status: e.status, index })),
    ...(p.started && !events.some((e) => e.status === "active") ? [{ day: dayOf(p.started), kind: "known" as const, status: "active" as const }] : []),
    ...(p.finished && !events.some((e) => e.status === "done") ? [{ day: dayOf(p.finished), kind: "known" as const, status: "done" as const }] : []),
    ...g.days.map((d) => ({ day: d.entry.day, kind: "day" as const, d })),
  ].sort((a, b) => b.day.localeCompare(a.day) || rank(a) - rank(b));

  const move = (index: number, day: string | null) => {
    const e = events[index]!;
    const what = nameOf(e);
    void run(() => moveEvent(p.id, index, day), () => (day ? t("eventMoved", { event: what, date: longDate(day) }) : t("eventRemoved", { event: what })));
  };
  /** Its date put right: a status change, the day it was made, a start or finish known by its time. */
  const redate = (r: DiaryRow, day: string) => {
    if (r.kind === "event") return move(r.index, day);
    if (r.kind !== "known") return;
    const what = r.status === "active" ? "started" : "finished";
    const name = t(`event_${r.status}`);
    void run(() => moveDate(p.id, what, day), () => t("eventMoved", { event: name, date: longDate(day) }));
  };
  return {
    g, rows, editing, setEditing, dating, setDating, adding, setAdding,
    /** How a status change is called (resumed after a pause…). */
    labelOf: (r: { day: string; status: string }) => nameOf(r),
    keyOf: (r: DiaryRow) => (r.kind === "event" ? `event:${r.index}` : r.kind === "known" ? `known:${r.status}` : "created"),
    redate,
    removeEvent: (index: number) => move(index, null),
    removeStart: () => void run(() => moveDate(p.id, "started", null), () => t("eventRemoved", { event: t("event_active") })),
    deleteDay: (d: HistoryDay) => void run(() => deleteProgress(d.entry), () => t("deletedDay", { day: longDate(d.entry.day) })),
  };
}
