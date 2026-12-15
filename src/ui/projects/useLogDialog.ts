"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { today, type HistoryDay, type ProgressEntry } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { type KeyName, local } from "@/core/storageKey";
import { putProgress } from "@/editor/progress";
import { useChange } from "./changes";

export type LogMode = "today" | "total" | "percent";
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
export function useLogDialog({ p, total, doneBefore, entry }: { p: Project; total: number | null; doneBefore: number; entry?: HistoryDay }) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  const [mode, setMode] = useState<LogMode>(() => (entry ? "today" : ((read(MODE_KEY) as LogMode | null) ?? "today")));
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
  return { mode, setMode, day, setDay, value, setValue, withTime, setWithTime, minutes, setMinutes, note, setNote, v, stitches, ok, save };
}
