"use client";

import { useTranslations } from "next-intl";
import { IconButton } from "../kit";
import s from "./projects.module.css";

/** ↑ ↓ of a project in its group (none when it's alone). */
export function NudgeView({ name, first, last, onNudge }: { name: string; first: boolean; last: boolean; onNudge: (by: -1 | 1) => void }) {
  const t = useTranslations("projectsPage");
  if (first && last) return null;
  return (
    <span className={s.nudge}>
      <IconButton label={t("moveUp", { name })} disabled={first} onClick={() => onNudge(-1)}>↑</IconButton>
      <IconButton label={t("moveDown", { name })} disabled={last} onClick={() => onNudge(1)}>↓</IconButton>
    </span>
  );
}
