"use client";

import { useTranslations } from "next-intl";
import s from "./stage.module.css";
import { useChartCanvas } from "./useChartCanvas";

/** The chart: draws through ChartRenderer and turns pointer/wheel events into editor calls. */
export function ChartCanvas() {
  const { ref } = useChartCanvas();
  const t = useTranslations("app");

  return <canvas ref={ref} className={s.canvas} data-testid="chart" role="img" aria-label={t("chart")} />;
}
