"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { beadShape } from "@/core/catalog/beadShapes";
import { ORGANIZER } from "@/core/catalog/catalog";
import { asHex, checkOwnColour, type OwnColourProblem } from "@/core/catalog/ownColour";
import { BrandField } from "../common/BrandField";
import { KeyIcon } from "../common/KeyIcon";
import { dialogStyles } from "../common/materialsStyles";
import { cx } from "../common/widgets";
import { useBrandLabel } from "./brandLabel";
import s from "./threadForm.module.css";
import { Button, Field, TextField } from "../kit";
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
  const [error, setError] = useState<{ at: "brand" | "code"; text: string } | null>(null);
  /** The colour's #hex while it is being typed: not a whole colour yet. */
  const [typed, setTyped] = useState<string | null>(null);
  // a numbered organizer's colour: a number and a colour, no brand to show, no name
  const organizer = fixedBrand && f.brand === ORGANIZER;
  const errorOf = (at: "brand" | "code") => (error?.at === at ? error.text : null);
  const typeHex = (v: string) => {
    setTyped(v);
    if (/^#?[0-9a-f]{6}$/i.test(v.trim())) set({ ...f, hex: asHex(v.trim()) });
  };
  const save = () => {
    const v = { brand: f.brand.trim(), code: f.code.trim(), name: organizer ? "" : f.name.trim(), hex: f.hex, series: organizer ? "" : f.series.trim() };
    const taken = check?.(v);
    // the organizer's name is reserved: it's a mode, not a brand to type
    const bad: OwnColourProblem | null = checkOwnColour(v, { reserved: fixedBrand ? [] : [ORGANIZER, label(ORGANIZER)], taken: !!taken });
    if (!bad) return onSave(v);
    const at = bad === "noBrand" || bad === "reservedBrand" ? "brand" : "code";
    setError({ at, text: bad === "codeTaken" ? taken! : t(bad === "noBrand" ? "needBrand" : bad === "noCode" ? "needCode" : bad) });
  };
  // what it will be, drawn as on the chart
  const bead = kind === "bead" ? { hex: f.hex, ink: "#000", shape: beadShape(f.series) } : undefined;
  return (
    <form
      className={s.form}
      data-testid="thread-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      {!organizer && <Field label={t("brand")} group={fixedBrand} error={errorOf("brand")}>
        {fixedBrand ? (
          <span className={s.fixed} data-testid="fixed-brand">{label(f.brand)}</span>
        ) : (
          <BrandField value={f.brand} testId="own-brand" onChange={(brand) => { setError(null); set({ ...f, brand }); }} brands={choices} autoFocus={!choices.length}
            placeholder={t(kind === "bead" ? "brandBeadExample" : "brandExample")} />
        )}
      </Field>}
      {!organizer && <Field label={t("series")} optional={t("optional")}>
        <BrandField what="series" value={f.series} onChange={(series) => set({ ...f, series })} brands={seriesOf(f.brand)} placeholder={t("seriesExample")} testId="thread-series" />
      </Field>}
      <div className={s.row}>
        <Field className={s.code} label={t(organizer ? "number" : "code")} error={errorOf("code")}>
          <TextField required testId="own-code" autoFocus={choices.length > 0} maxLength={CODE} value={f.code} onChange={(v) => { setError(null); set({ ...f, code: v }); }} />
        </Field>
        <Field label={t("colour")} group>
          <div className={s.colour}>
            <span className={cx(dialogStyles.chip, kind === "bead" && dialogStyles.round)} style={{ background: f.hex }}>
              <input type="color" data-testid="own-hex-pick" aria-label={t("colour")} value={f.hex} onChange={(e) => { setTyped(null); set({ ...f, hex: e.target.value.toUpperCase() }); }} />
            </span>
            <TextField className={s.hex} testId="own-hex" aria-label={t("hex")} maxLength={7} value={typed ?? f.hex} onChange={typeHex} onBlur={() => setTyped(null)} />
          </div>
        </Field>
      </div>
      {!organizer && <Field label={t("name")} optional={t("optional")}>
        <TextField maxLength={NAME} testId="own-name" value={f.name} onChange={(v) => set({ ...f, name: v })} />
      </Field>}
      <div className={s.foot}>
        <div className={s.preview} data-testid="own-preview">
          <KeyIcon slot={bead ? { hex: f.hex, ink: "#000", sym: "", t: "bead", st: "full", n: 1, bead } : { hex: f.hex, ink: "#fff", sym: "", t: "thread", st: "full", n: 2 }} size={44} view="both" />
          <span className={s.words}>
            <b>{organizer ? f.code.trim() : [label(f.brand), f.code.trim()].filter(Boolean).join(" ")}</b>
            {!organizer && f.name.trim() && <small>{f.name.trim()}</small>}
          </span>
        </div>
        <div className={s.buttons}>
          <Button testId="own-cancel" onClick={onCancel}>{t("cancel")}</Button>
          <Button type="submit" testId="own-save" variant="primary">{saveLabel}</Button>
        </div>
      </div>
    </form>
  );
}
