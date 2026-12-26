"use client";

import { useTranslations } from "next-intl";
import { BASE_IDS } from "@/core/calculator/fabric";
import { FABRIC_COUNTS, LEGACY_FABRIC_COUNTS, perInch } from "@/core/pattern/createPattern";
import type { BaseId } from "@/core/pattern/types";

import { Select, Tabs } from "../../kit";

/*
 * What a pattern or a project is stitched on (SPEC §15.67, §15.88): the base — fabric, a plastic canvas, a wooden blank —
 * its count and thickness. Shared by This pattern uses (New dialog, side panel), Fabric & size and a project's Other base.
 */

/** Counts with names of their own ("14 ct", "28 ct over 1"); any other is just "N ct". */
const NAMED = new Set([...FABRIC_COUNTS, ...LEGACY_FABRIC_COUNTS, 14.01, 16.01]);

/** A count's name — the same on every base. */
export function useCountLabel() {
  const t = useTranslations("fabric");
  return (count: number) => (NAMED.has(count) ? t(count === 14.01 ? "ct28o2" : count === 16.01 ? "ct32o2" : `ct${count}`) : t("ctPlain", { count: perInch(count) }));
}

/** Fabric · Plastic · Wood, as one row of buttons. */
export function BaseSwitch({ value, onChange, only }: {
  value: BaseId; onChange: (b: BaseId) => void;
  /** The bases offered (a project's Other base: only the blanks); absent, all. */
  only?: readonly BaseId[];
}) {
  const t = useTranslations("fabric");
  return (
    <Tabs label={t("base")} testId="base" value={value} onChange={onChange}
      options={(only ?? BASE_IDS).map((b) => ({ value: b, label: t(`base_${b}`), data: { "data-base": b } }))} />
  );
}

/** The counts — one list for fabric, plastic and wood; the pattern's, when it's one no longer offered, too. */
export function CountSelect({ value, onChange }: { value: number; onChange: (c: number) => void }) {
  const t = useTranslations("fabric"), label = useCountLabel();
  const counts = FABRIC_COUNTS;
  return (
    <Select label={t("count")} testId="fabric-count" value={String(value)} onChange={(v) => onChange(Number(v))}>
      {(counts.includes(value) ? counts : [...counts, value]).map((c) => <option key={c} value={String(c)}>{label(c)}</option>)}
    </Select>
  );
}
