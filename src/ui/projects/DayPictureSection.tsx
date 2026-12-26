"use client";

import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { useProjectPicture } from "./useProjectPicture";
import s from "./stats.module.css";
import { Preview } from "../kit";

/** One project's picture in a day of the month's calendar (`MonthCalendar`). */
export function DayPictureSection({ lib, p, pattern, style }: { lib: Library; p: Project; pattern: PatternSummary | undefined; style: React.CSSProperties }) {
  const pic = useProjectPicture(lib, p, pattern);
  return <Preview className={s.mdayPic} style={style} alt={p.name} src={pic.src} fit={pic.photo ? "cover" : "contain"} grow pixelated={!pic.photo} loading={!pic.src && (!!p.image || !!pattern)}>{pic.src || p.image || pattern ? undefined : <span className={s.mdayInitial}>{p.name.slice(0, 1)}</span>}</Preview>;
}
