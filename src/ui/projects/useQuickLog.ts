"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { today } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { putProgress } from "@/editor/progress";
import { useChange } from "./changes";
import { useProgressOf } from "./useProgress";

/** Today's crosses, typed and added (to today's, when there already is one) — or, with a total, how far it is now in percent (SPEC §15.82). */
export function useQuickLog(p: Project, onDone?: () => void) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  const { entries, total, done, days } = useProgressOf(p);
  const [v, setV] = useState("");
  const [pct, setPct] = useState(false);
  const [busy, setBusy] = useState(false);
  const byPct = pct && !!total;
  const value = Number(v.replace(/[\s %]/g, "").replace(",", ".")) || 0;
  const day = today(), was = entries.find((e) => e.day === day);
  const todays = days.find((d) => d.entry.day === day)?.stitches ?? 0;
  // the percent: today's crosses are what takes it from yesterday's to there
  const n = byPct ? Math.round((Math.min(100, value) / 100) * total!) - (done - todays) - todays : Math.round(value);
  const ok = byPct ? value > 0 && value <= 100 && n > 0 : n > 0;
  const add = async () => {
    if (!ok || busy) return;
    setBusy(true);
    const done = await run(() => putProgress({ project: p.id, day, ...(was?.minutes ? { minutes: was.minutes } : {}), ...(was?.note ? { note: was.note } : {}), stitches: (was?.stitches ?? 0) + n }, was), () => t("loggedToast", { n: String(n), day: t("todayWord") }), { stays: true });
    setBusy(false);
    if (!done) return;
    setV("");
    onDone?.();
  };
  return {
    v, setV, busy, hasTotal: !!total, byPct, add,
    /** The crosses it comes to; 0: nothing to add. */
    n: ok ? n : 0,
    /** Another way to say it starts anew: 500 crosses aren't 500 %. */
    setBy: (by: "crosses" | "percent") => {
      setPct(by === "percent");
      setV("");
    },
  };
}
