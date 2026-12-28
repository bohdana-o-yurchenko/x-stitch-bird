"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ORGANIZER } from "@/core/catalog/catalog";
import { checkOwnColour } from "@/core/catalog/ownColour";
import { BrandField } from "../common/BrandField";
import { dialogStyles } from "../common/materialsStyles";
import { cx } from "../common/widgets";
import { useBrandLabel } from "./brandLabel";
import s from "./threads.module.css";
import { Button, Card, Field, Notice, TextField } from "../kit";
import { CODE, NAME } from "@/core/text/limits";

export interface ThreadFields {
  brand: string;
  code: string;
  name: string;
  hex: string;
  /** Its series (SPEC §15.103): one of the brand's, or a new one; empty is none. */
  series: string;
}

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
    const taken = check?.(v);
    // the organizer's name is reserved: it's a mode, not a brand to type
    const bad = checkOwnColour(v, { reserved: fixedBrand ? [] : [ORGANIZER, label(ORGANIZER)], taken: !!taken });
    if (bad) return setError(bad === "codeTaken" ? taken! : t(bad === "noBrand" ? "needBrand" : bad === "noCode" ? "needCode" : bad));
    onSave(v);
  };
  return (
    <form
      data-testid="thread-form"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <Card block>
        {!organizer && <Field label={t("brand")} group={fixedBrand}>
          {fixedBrand ? (
            <span className={s.fixedBrand} data-testid="fixed-brand">{label(f.brand)}</span>
          ) : (
            <BrandField value={f.brand} onChange={(brand) => set({ ...f, brand })} brands={choices} autoFocus={!choices.length}
              placeholder={t(kind === "bead" ? "brandBeadExample" : "brandExample")} />
          )}
        </Field>}
        {!organizer && <Field label={t("series")}>
          <BrandField what="series" value={f.series} onChange={(series) => set({ ...f, series })} brands={seriesOf(f.brand)} placeholder={t("optional")} testId="thread-series" />
        </Field>}
        <div className={s.formRow}>
          <Field label={t(organizer ? "number" : "code")} style={{ flex: 1 }}>
            <TextField required autoFocus={choices.length > 0} maxLength={CODE} value={f.code} onChange={(v) => set({ ...f, code: v })} />
          </Field>
          <Field label={t("colour")} group>
            <span className={cx(dialogStyles.chip, kind === "bead" && dialogStyles.round)} style={{ background: f.hex }}>
              <input type="color" aria-label={t("colour")} value={f.hex} onChange={(e) => set({ ...f, hex: e.target.value.toUpperCase() })} />
            </span>
          </Field>
        </div>
        {!organizer && <Field label={t("name")}>
          <TextField placeholder={t("optional")} maxLength={NAME} value={f.name} onChange={(v) => set({ ...f, name: v })} />
        </Field>}
        {error && <Notice size="sm" alert>{error}</Notice>}
        <div className={s.formButtons}>
          <Button size="sm" onClick={onCancel}>{t("cancel")}</Button>
          <Button type="submit" variant="primary" size="sm">{saveLabel}</Button>
        </div>
      </Card>
    </form>
  );
}
