"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CUSTOM_SERIES, ORGANIZER } from "@/core/catalog/catalog";
import { BrandField } from "../common/BrandField";
import { cx, ui } from "../common/widgets";
import { useBrandLabel } from "./brandLabel";
import s from "./threads.module.css";
import { Button, controlClass, fieldClass } from "../kit";
import { CODE, NAME } from "@/core/text/limits";

export interface ThreadFields {
  brand: string;
  code: string;
  name: string;
  hex: string;
  /** Its series (SPEC §15.103): one of the brand's, or a new one; empty is none. */
  series: string;
}

/** A colour's series as the form shows it: a bead's "Custom" is none. */
export const formSeries = (series: string | undefined) => (series && series !== CUSTOM_SERIES ? series : "");

/** The series to keep for what the form says: none for a thread; a bead with none is listed in "Custom". */
export const savedSeries = (kind: "thread" | "bead", f: Pick<ThreadFields, "brand" | "series">): string | undefined =>
  f.series.trim() || (kind === "bead" && f.brand !== ORGANIZER ? CUSTOM_SERIES : undefined);

/**
 * Your own thread or bead (SPEC §15.28) — brand, series (§15.103), code, name, colour. The same form in the key form's picker and on
 * the Threads page. The brand is picked from `brands` (the one in use comes first), or typed as a new one.
 */
export function ThreadForm({ kind, brands, seriesOf, initial, saveLabel, onSave, onCancel, fixedBrand = false, check }: {
  kind: "thread" | "bead";
  brands: readonly string[];
  /** A brand's series to pick from (`seriesChoices`). */
  seriesOf: (brand: string) => readonly string[];
  /** The pattern keeps to one brand: shown, not chosen. */
  fixedBrand?: boolean;
  /** A reason to refuse what's typed (a number the palette has), shown instead of saving. */
  check?: (f: ThreadFields) => string | null;
  initial: ThreadFields;
  saveLabel: string;
  onSave: (f: ThreadFields) => void;
  onCancel: () => void;
}) {
  const t = useTranslations("threadForm");
  const label = useBrandLabel();
  const [f, set] = useState(initial);
  const choices = [...new Set([initial.brand, ...brands].filter(Boolean))];
  const [error, setError] = useState<string | null>(null);
  // a numbered organizer's colour: a number and a colour, no brand to show, no name
  const organizer = fixedBrand && f.brand === ORGANIZER;
  const save = () => {
    const v = { brand: f.brand.trim(), code: f.code.trim(), name: organizer ? "" : f.name.trim(), hex: f.hex, series: organizer ? "" : f.series.trim() };
    if (!v.brand) return setError(t("needBrand"));
    if (!v.code) return setError(t("needCode"));
    // the organizer's name is reserved: it's a mode, not a brand to type
    if (!fixedBrand && [ORGANIZER, label(ORGANIZER)].some((r) => r.toLowerCase() === v.brand.toLowerCase())) return setError(t("reservedBrand"));
    const bad = check?.(v);
    if (bad) return setError(bad);
    onSave(v);
  };
  return (
    <form
      className={s.form}
      data-testid="thread-form"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      {!organizer && <label className={fieldClass}>
        {t("brand")}
        {fixedBrand ? (
          <span className={s.fixedBrand} data-testid="fixed-brand">{label(f.brand)}</span>
        ) : (
          <BrandField value={f.brand} onChange={(brand) => set({ ...f, brand })} brands={choices} autoFocus={!choices.length}
            placeholder={t(kind === "bead" ? "brandBeadExample" : "brandExample")} />
        )}
      </label>}
      {!organizer && <label className={fieldClass}>
        {t("series")}
        <BrandField what="series" value={f.series} onChange={(series) => set({ ...f, series })} brands={seriesOf(f.brand)} placeholder={t("optional")} testId="thread-series" />
      </label>}
      <div className={s.formRow}>
        <label className={fieldClass} style={{ flex: 1 }}>
          {t(organizer ? "number" : "code")}
          <input className={controlClass()} required autoFocus={choices.length > 0} maxLength={CODE} value={f.code} onChange={(e) => set({ ...f, code: e.target.value })} />
        </label>
        <label className={cx(fieldClass, s.colourField)}>
          {t("colour")}
          <input type="color" className={s.colour} value={f.hex} onChange={(e) => set({ ...f, hex: e.target.value.toUpperCase() })} />
        </label>
      </div>
      {!organizer && <label className={fieldClass}>
        {t("name")}
        <input className={controlClass()} placeholder={t("optional")} maxLength={NAME} value={f.name} onChange={(e) => set({ ...f, name: e.target.value })} />
      </label>}
      {error && <p className={ui.warn} role="alert">{error}</p>}
      <div className={s.formButtons}>
        <Button size="sm" onClick={onCancel}>{t("cancel")}</Button>
        <Button type="submit" variant="primary" size="sm">{saveLabel}</Button>
      </div>
    </form>
  );
}
