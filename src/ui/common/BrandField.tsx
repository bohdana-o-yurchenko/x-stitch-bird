"use client";

import { useTranslations } from "next-intl";
import { Combobox } from "../kit";

/**
 * The one brand field (B48, B64): pick a brand from the list or type a new one — "Add brand «…»" says so. Used by
 * every form that names a brand or a maker (a thread of one's own, the key's thread form, a fabric's maker).
 */
export function BrandField({ value, onChange, brands, what = "brand", label, placeholder, id, invalid, describedBy, required, autoFocus, size, testId }: {
  value: string;
  onChange: (brand: string) => void;
  brands: readonly string[];
  /** What a new one is called in "Add … «…»": a brand, or a kit's manufacturer. */
  what?: "brand" | "maker";
  /** The name screen readers say, when no <label> points at it (`id`). */
  label?: string;
  placeholder?: string;
  id?: string;
  invalid?: boolean;
  describedBy?: string;
  required?: boolean;
  autoFocus?: boolean;
  size?: "sm" | "md";
  testId?: string;
}) {
  const t = useTranslations("threadForm");
  return (
    <Combobox
      id={id}
      value={value}
      onChange={onChange}
      options={brands}
      createLabel={(name) => t(what === "maker" ? "createMaker" : "createBrand", { name })}
      label={label}
      placeholder={placeholder}
      error={invalid}
      aria-describedby={describedBy}
      aria-required={required || undefined}
      autoFocus={autoFocus}
      size={size}
      testId={testId}
    />
  );
}
