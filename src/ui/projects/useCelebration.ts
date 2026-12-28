"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { kitLeftovers } from "@/core/projects/leftovers";
import type { ProjectPlan } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";
import { calm, formatDate, formatNumber, useDevice } from "../kit";
import { confetti, drawTick } from "./confetti";
import { stitchPicture } from "./stitchPicture";
import { useProgress, useProgressOf, useProgressReady } from "./useProgress";
import type { ProjectPicture } from "./useProjectPicture";

export type CelebrationVM = ReturnType<typeof useCelebration>;

/**
 * The congratulations' logic: what went into the project, the picture stitched once more and the figures counting with
 * it, then the seal and the rain; and which dialog took their place.
 */
export function useCelebration(p: Project, plan: ProjectPlan | undefined, picture: ProjectPicture, onClose: () => void) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const touch = useDevice() !== "laptop";
  const g = useProgressOf(p);
  const { failed } = useProgress();
  const ready = useProgressReady() || failed;
  const cloth = useRef<HTMLCanvasElement>(null);
  const rain = useRef<HTMLCanvasElement>(null);
  const seal = useRef<HTMLSpanElement>(null);
  const [less] = useState(() => calm());
  const [ended, setEnded] = useState(less);
  const [at, setAt] = useState({ share: 0, day: 0 });
  const [sharing, setSharing] = useState(false);
  const [leftovers, setLeftovers] = useState(false);
  const fromKit = !!plan && kitLeftovers(plan).length > 0;
  const away = sharing || leftovers;
  // no picture: only the seal and the rain
  const done = ended || picture.src === null;

  // the diary's days as they are when the sewing starts
  const days = useRef<number[]>([]);
  useEffect(() => {
    days.current = g.days.map((d) => d.stitches);
  });
  useEffect(() => {
    if (done || away || !ready || !picture.src || !cloth.current) return;
    return stitchPicture(cloth.current, picture.src, picture.photo, days.current,
      (share, day) => setAt((was) => (was.share === share && was.day === day ? was : { share, day })), () => setEnded(true));
  }, [done, away, ready, picture.src, picture.photo]);

  // (the rain stops when a dialog takes the congratulations' place)
  useEffect(() => {
    if (!done || away) return;
    const tick = seal.current ? drawTick(seal.current) : undefined;
    const fall = rain.current ? confetti(rain.current, seal.current?.closest("[role=dialog]") ?? null, touch) : undefined;
    return () => {
      tick?.();
      fall?.();
    };
  }, [done, away, touch]);

  const n = (x: number) => formatNumber(x, locale);
  const date = (ms: number) => formatDate(ms, "dayLong", locale);
  const share = done ? 1 : at.share;
  const crosses = g.total ?? g.done;
  const hours = Math.round(g.entries.reduce((a, e) => a + (e.minutes ?? 0), 0) / 60);
  const worked = done ? g.days.length : at.day;
  const facts = [
    crosses ? { value: n(Math.round(crosses * share)), label: t("celebrateCrossesWord", { n: crosses }) } : null,
    g.days.length ? { value: n(worked), label: t("celebrateDaysWord", { n: g.days.length }) } : null,
    hours ? { value: n(Math.round(hours * share)), label: t("celebrateHoursWord", { n: hours }) } : null,
  ].filter((f) => f !== null);
  const span = p.started && p.finished ? t("celebrateSpan", { from: date(p.started), to: date(p.finished) }) : null;

  return { t, g, touch, cloth, rain, seal, done, raining: done && !less, hurry: () => setEnded(true), sharing, setSharing, leftovers, setLeftovers, fromKit, crosses, facts, span };
}
