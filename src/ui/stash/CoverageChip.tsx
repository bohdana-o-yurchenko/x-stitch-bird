"use client";

import { useTranslations } from "next-intl";
import { Tag } from "../kit";
import type { Coverage } from "./useCoverage";

/** "із запасів 18 з 23" — a pattern's colours the stash has free (SPEC §15.78); all of them: marked. */
export function CoverageChip({ c }: { c: Coverage }) {
  const t = useTranslations("stash");
  if (!c.all) return null;
  return <Tag tone={c.have === c.all ? "success" : "default"} title={t("coverageTitle")} testId="coverage">{t("coverage", { have: c.have, all: c.all })}</Tag>;
}
