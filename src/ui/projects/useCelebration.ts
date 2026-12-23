"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { kitLeftovers } from "@/core/projects/leftovers";
import type { ProjectPlan } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";
import { formatDate, formatNumber } from "../kit";
import { confetti } from "./confetti";
import { useProgressOf } from "./useProgress";

export type CelebrationVM = ReturnType<typeof useCelebration>;

/** The congratulations' logic: what went into the project, the confetti, and which dialog took their place. */
export function useCelebration(p: Project, plan: ProjectPlan | undefined, onClose: () => void) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const g = useProgressOf(p);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [sharing, setSharing] = useState(false);
  const [leftovers, setLeftovers] = useState(false);
  const fromKit = !!plan && kitLeftovers(plan).length > 0;
  const away = sharing || leftovers;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !away && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, away]);
  // (the confetti stops when a dialog takes the congratulations' place)
  useEffect(() => (canvas.current && !away ? confetti(canvas.current) : undefined), [away]);

  const n = (x: number) => formatNumber(x, locale);
  const date = (ms: number) => formatDate(ms, "dayLong", locale);
  const crosses = g.total ?? g.done;
  const minutes = g.entries.reduce((a, e) => a + (e.minutes ?? 0), 0);
  const facts = [
    crosses ? t("celebrateCrosses", { n: n(crosses) }) : null,
    g.days.length ? t("daysStitched", { n: g.days.length }) : null,
    p.started && p.finished ? t("celebrateSpan", { from: date(p.started), to: date(p.finished) }) : null,
    minutes >= 60 ? t("celebrateHours", { n: Math.round(minutes / 60) }) : null,
  ].filter(Boolean);

  return { t, g, canvas, sharing, setSharing, leftovers, setLeftovers, fromKit, crosses, facts };
}
