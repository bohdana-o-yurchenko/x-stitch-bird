"use client";

import { useLocale, useTranslations } from "next-intl";
import { Choice, Stepper } from "../../kit";

/**
 * A number of the pattern's (thickness, margins, ease, tails — SPEC §15.67) in a line: − and + by its step, or typed; left
 * empty, the default comes back (null). `name`: what it is for a screen reader, when the label and the unit don't say it all.
 */
export function NumberSetting({ label, name = label, unit, value, step, limits: [min, max], testId, className, onChange }: {
  label: string;
  name?: string;
  /** Short ("cm", "%"): it stands in the field. */
  unit?: string;
  value: number;
  step: number;
  limits: readonly [number, number];
  /** The field's; the whole of it: `…-stepper`. */
  testId?: string;
  /** Layout only. */
  className?: string;
  onChange: (v: number | null) => void;
}) {
  const t = useTranslations("common");
  const locale = useLocale();
  // 0.1 + 0.2 is 0.3
  const set = (v: number) => onChange(Math.round(v * 100) / 100);
  return (
    <Choice label={label} group className={className}>
      <Stepper size="sm" wide centred value={Math.round(value * 100) / 100} step={step} min={min} max={max} unit={unit} locale={locale} label={name}
        labels={{ dec: t("decrease"), inc: t("increase") }} testId={testId && `${testId}-stepper`} fieldTestId={testId}
        onStep={(d) => set(value + d)} onValue={set} onEmpty={() => onChange(null)} />
    </Choice>
  );
}
