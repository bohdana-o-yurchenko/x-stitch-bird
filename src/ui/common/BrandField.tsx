"use client";

import type { InputHTMLAttributes } from "react";
import { useTranslations } from "next-intl";
import { PickField } from "../kit";

/**
 * The one brand field (B48, B64): pick a brand from the list or type a new one — "Add brand «…»" says so. Used by
 * every form that names a brand or a maker (a thread of one's own, the key's thread form, a fabric's maker), and the
 * same for what's grouped under one: a brand's series, a maker's fabric (SPEC §15.103).
 */
const CREATE = { brand: "createBrand", maker: "createMaker", series: "createSeries", line: "createLine", rename: "renameTo" } as const;

export function BrandField({ value, onChange, onPick, brands, what = "brand", label, placeholder, id, invalid, describedBy, required, autoFocus, size, testId, ...rest }: {
  value: string;
  onChange: (brand: string) => void;
  /** Picked from the list: a field that saves on it. */
  onPick?: (brand: string) => void;
  brands: readonly string[];
  /** What a new one is called in "Add … «…»": a brand, a kit's manufacturer, a brand's series, a maker's fabric; rename: "Rename to «…»". */
  what?: "brand" | "maker" | "series" | "line" | "rename";
  /** The name screen readers say, when no <label> points at it (`id`). */
  label?: string;
  placeholder?: string;
  id?: string;
  invalid?: boolean;
  describedBy?: string;
  required?: boolean;
  autoFocus?: boolean;
  size?: "sm" | "md" | "lg";
  testId?: string;
} & Pick<InputHTMLAttributes<HTMLInputElement>, "onBlur" | "onKeyDown" | "maxLength" | "className">) {
  const t = useTranslations("threadForm");
  return (
    <PickField
      id={id}
      value={value}
      onChange={onChange}
      onPick={onPick}
      options={brands}
      createLabel={(name) => t(CREATE[what], { name })}
      plainCreate={what === "rename"}
      label={label}
      placeholder={placeholder}
      error={invalid}
      aria-describedby={describedBy}
      aria-required={required || undefined}
      autoFocus={autoFocus}
      size={size}
      testId={testId}
      {...rest}
    />
  );
}
