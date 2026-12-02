"use client";

import { useTranslations } from "next-intl";
import { cx } from "../common/widgets";
import type { Coverage } from "./useCoverage";
import s from "./stash.module.css";

/** "із запасів 18 з 23" — a pattern's colours the stash has free (SPEC §15.78); all of them: marked. */
export function CoverageChip({ c }: { c: Coverage }) {
  const t = useTranslations("stash");
  if (!c.all) return null;
  return <span className={cx(s.coverage, c.have === c.all && s.coverageAll)} title={t("coverageTitle")} data-testid="coverage">{t("coverage", { have: c.have, all: c.all })}</span>;
}
