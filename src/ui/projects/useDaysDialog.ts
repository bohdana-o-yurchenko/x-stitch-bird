"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { daysRun, MAX_RUN, today } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { addProgressDays } from "@/editor/progress";
import { startedBy } from "@/editor/projects";
import { changeStatus } from "@/editor/queue";
import type { Undo } from "@/editor/orders";
import { useChange } from "./changes";
import { dayOf } from "./useDiary";

const isStarted = (p: Project) => p.status === "active" || p.status === "paused" || p.status === "done";

/**
 * Days stitched before, said at once (SPEC §15.91): "from last Wednesday, 300 a day" — from, to (today by default), the
 * crosses each day or in all. Days already logged stay as they are. Before it started: it's being stitched from the
 * first of them (its start moves back to it).
 */
export function useDaysDialog(p: Project, logged: ReadonlySet<string>) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState(today());
  const [crosses, setCrosses] = useState("");
  const [spread, setSpread] = useState<"each" | "total">("each");
  const amount = Number(crosses.replace(/[\s ]/g, "")) || 0;
  const span = from && to && from <= to ? Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1 : 0;
  const days = daysRun(from, to, amount, spread, logged);
  // the days of these already logged: left as they are
  const skipped = span && span <= MAX_RUN ? [...logged].filter((d) => d >= from && d <= to).length : 0;
  const first = days[0]?.day;
  const moves = !!first && (!isStarted(p) || !p.started || dayOf(p.started) > first);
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
  return { from, setFrom, to, setTo, crosses, setCrosses, spread, setSpread, amount, span, days, skipped, first, moves, save };
}
