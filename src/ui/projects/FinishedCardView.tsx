"use client";

import { useLocale } from "next-intl";
import { totalOf } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { Tile } from "../common/Tiles";
import { projectHref } from "./projectHref";
import { formatDate, formatNumber } from "../kit";

/** A finished project: its picture, the day and its crosses. */
export function FinishedCardView({ p, pic }: { p: Project; pic: { src: string | null; photo: boolean } }) {
  const locale = useLocale();
  const total = totalOf(p);
  return <Tile href={projectHref(p)} src={pic.src} photo={pic.photo} title={p.name} label={p.name}
    sub={[p.finished ? formatDate(p.finished, "day", locale) : null, total ? formatNumber(total, locale) : null].filter(Boolean).join(" · ")} />;
}
