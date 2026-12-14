"use client";

import { useTranslations } from "next-intl";
import { BASE_IDS, countsFor } from "@/core/calculator/fabric";
import { FABRIC_COUNTS, LEGACY_FABRIC_COUNTS, perInch } from "@/core/pattern/createPattern";
import type { BaseId } from "@/core/pattern/types";

import { ButtonGroup, GroupItem, Select } from "../../kit";

/*
 * What a pattern or a project is stitched on (SPEC §15.67, §15.88): the base — fabric, a plastic canvas, a wooden blank —
 * its count and thickness. Shared by This pattern uses (New dialog, side panel), Fabric & size and a project's Other base.
 */

/** Fabric counts with names of their own ("14 ct Aida", "28 ct over 1"); any other is just "N ct". */
const NAMED = new Set([...FABRIC_COUNTS, ...LEGACY_FABRIC_COUNTS, 14.01, 16.01]);

export function useCountLabel() {
  const t = useTranslations("fabric");
  return (base: BaseId, count: number) =>
    base === "fabric" && NAMED.has(count) ? t(count === 14.01 ? "ct28o2" : count === 16.01 ? "ct32o2" : `ct${count}`) : t("ctPlain", { count: perInch(count) });
}

/** Fabric · Plastic · Wood, as one row of buttons. */
export function BaseSwitch({ value, onChange, className, size }: { value: BaseId; onChange: (b: BaseId) => void; className?: string; size?: "sm" | "md" }) {
  const t = useTranslations("fabric");
  return (
    <ButtonGroup className={className} size={size} label={t("base")} testId="base">
      {BASE_IDS.map((b) => (
        <GroupItem key={b} on={value === b} data-base={b} onClick={() => onChange(b)}>
          {t(`base_${b}`)}
        </GroupItem>
      ))}
    </ButtonGroup>
  );
}

/** The counts for the base, its own first; the pattern's, when it's one no longer offered, too. */
export function CountSelect({ base, value, onChange, className, size }: { base: BaseId; value: number; onChange: (c: number) => void; className?: string; size?: "sm" | "md" }) {
  const t = useTranslations("fabric"), label = useCountLabel();
  const counts = countsFor(base);
  return (
    <Select className={className} size={size} label={t("count")} testId="fabric-count" value={String(value)} onChange={(v) => onChange(Number(v))}>
      {(counts.includes(value) ? counts : [...counts, value]).map((c) => <option key={c} value={String(c)}>{label(base, c)}</option>)}
    </Select>
  );
}
