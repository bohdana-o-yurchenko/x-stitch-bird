"use client";

import { useState } from "react";
import { paceToFinishBy } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { showToast } from "../common/PageToast";
import { useImportProgress } from "./useImportProgress";
import { useProgressOf } from "./useProgress";

/**
 * A started project's progress card without its layout (SPEC §15.77, §15.92): how far it is (finished is all of it,
 * logged or not — a project from before the app has no days), the forecast and *what if* (at so many a day → done
 * when), the chart's unit, sharing, another app's progress.
 */
export function useProgressLog(p: Project) {
  const importProgress = useImportProgress();
  const [sharing, setSharing] = useState(false);
  const [by, setBy] = useState<"day" | "week">("day");
  const [whatIf, setWhatIf] = useState("");
  const g = useProgressOf(p);
  const todays = g.days.find((d) => d.entry.day === g.until);
  const finished = p.status === "done" && !!g.total;
  const done = finished ? g.total! : g.done, share = finished ? 1 : g.share;
  const perDay = Number(whatIf) || 0;
  const askWhatIf = p.status !== "done" && !!g.total && g.left > 0;
  const yearEnd = askWhatIf ? paceToFinishBy(g.left, `${g.until.slice(0, 4)}-12-31`, g.until) : null;
  return {
    g, todays, done, share, perDay, askWhatIf, yearEnd,
    whatIf, setWhatIf, by, setBy, sharing, setSharing,
    importFile: () => void importProgress(p, (why: string | null) => why && showToast(why)),
    /** What the share card is made of (while it's open). */
    shareData: sharing ? {
      done, total: g.total, share, forecast: g.forecast?.day ?? null,
      history: g.days.map((d) => ({ day: d.entry.day, total: d.total })),
      best: g.days.reduce((a, d) => Math.max(a, d.stitches), 0),
      days: p.started && p.finished ? Math.max(1, Math.round((p.finished - p.started) / 86_400_000)) : 0,
    } : null,
  };
}
