"use client";

import { useTranslations } from "next-intl";
import { BASE_IDS, countsFor } from "@/core/calculator/fabric";
import { FABRIC_COUNTS, LEGACY_FABRIC_COUNTS, perInch } from "@/core/pattern/createPattern";
import type { BaseId } from "@/core/pattern/types";
import { cx, ui } from "../common/widgets";

/*
 * What a pattern is stitched on (SPEC §15.67): the base — fabric, a plastic canvas, a wooden blank — and its count.
 * Shared by This pattern uses (New dialog, side panel) and Fabric & size. Later a real fabric takes their place.
 */

/** Fabric counts with names of their own ("14 ct Aida", "28 ct over 1"); any other is just "N ct". */
const NAMED = new Set([...FABRIC_COUNTS, ...LEGACY_FABRIC_COUNTS, 14.01, 16.01]);

export function useCountLabel() {
  const t = useTranslations("fabric");
  return (base: BaseId, count: number) =>
    base === "fabric" && NAMED.has(count) ? t(count === 14.01 ? "ct28o2" : count === 16.01 ? "ct32o2" : `ct${count}`) : t("ctPlain", { count: perInch(count) });
}

/** Fabric · Plastic · Wood, as one row of buttons. */
export function BaseSwitch({ value, onChange, className }: { value: BaseId; onChange: (b: BaseId) => void; className?: string }) {
  const t = useTranslations("fabric");
  return (
    <div className={cx(ui.seg, className)} role="radiogroup" aria-label={t("base")} data-testid="base">
      {BASE_IDS.map((b) => (
        <button key={b} type="button" role="radio" aria-checked={value === b} className={cx(value === b && ui.on)} data-base={b} onClick={() => onChange(b)}>
          {t(`base_${b}`)}
        </button>
      ))}
    </div>
  );
}

/** The counts for the base, its own first; the pattern's, when it's one no longer offered, too. */
export function CountSelect({ base, value, onChange, className }: { base: BaseId; value: number; onChange: (c: number) => void; className?: string }) {
  const t = useTranslations("fabric"), label = useCountLabel();
  const counts = countsFor(base);
  return (
    <select className={cx(ui.input, className)} aria-label={t("count")} data-testid="fabric-count" value={String(value)} onChange={(e) => onChange(Number(e.target.value))}>
      {(counts.includes(value) ? counts : [...counts, value]).map((c) => <option key={c} value={String(c)}>{label(base, c)}</option>)}
    </select>
  );
}
