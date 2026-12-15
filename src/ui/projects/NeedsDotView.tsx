"use client";

import { useTranslations } from "next-intl";
import { lacksOf, type ProjectPlan } from "@/core/projects/plan";
import { isOpen, type Project } from "@/core/projects/projects";
import { cx } from "../common/widgets";
import s from "./projects.module.css";

/**
 * What it lacks, as a dot (the gallery's cards): green ✓ all there, yellow N missing, grey N it would lack (wished-for).
 * Nothing when it has no needs or isn't open. The words are its title and name.
 */
export function NeedsDotView({ p, plan }: { p: Project; plan: ProjectPlan | undefined }) {
  const t = useTranslations("projectsPage");
  if (!isOpen(p.status) || !plan || !p.needs) return null;
  const lacks = lacksOf(plan);
  const wish = p.status === "wish";
  const words = lacks ? t(wish ? "wouldLackN" : "lacksN", { n: lacks }) : t(wish ? "wouldHave" : "allThere");
  return (
    <span className={cx(s.needsDot, wish ? s.needsWish : lacks ? s.needsLack : s.needsAll)} title={words} role="img" aria-label={words} data-testid="needs-dot">
      {lacks ? lacks : "✓"}
    </span>
  );
}
