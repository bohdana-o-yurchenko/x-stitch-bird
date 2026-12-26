"use client";

import { useState, type KeyboardEvent } from "react";
import { NAME } from "@/core/text/limits";
import { Button, TextField } from "../kit";
import { BrandField } from "./BrandField";

/**
 * A new name typed where it will stand (a brand, a set): Enter or leaving it with text keeps the name, Escape (not passed on) or
 * nothing typed gives it up. `add`: a button first ("+ New brand"), the field after it is pressed. `brands`: a brand's, the known ones offered.
 */
export function InlineName({ label, onDone, onCancel, add, brands, size = "sm", error, disabled, className, testId }: {
  label: string;
  onDone: (name: string) => void;
  onCancel?: () => void;
  add?: string;
  brands?: readonly string[];
  size?: "sm" | "md" | "lg";
  error?: boolean;
  disabled?: boolean;
  /** Layout only. */
  className?: string;
  testId?: string;
}) {
  const [open, setOpen] = useState(!add), [name, setName] = useState("");
  if (!open) return <Button size={size} disabled={disabled} className={className} onClick={() => setOpen(true)} testId={testId}>{add}</Button>;
  const shut = (kept?: string) => {
    setOpen(!add);
    setName("");
    if (kept?.trim()) onDone(kept);
    else onCancel?.();
  };
  const field = {
    className, size, disabled, testId, maxLength: NAME, autoFocus: true, placeholder: label, value: name, onChange: setName,
    onBlur: () => shut(name),
    onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        shut(name);
      } else if (e.key === "Escape") {
        e.stopPropagation();
        shut();
      }
    },
  };
  return brands ? <BrandField {...field} label={label} brands={brands} invalid={error} onPick={shut} /> : <TextField {...field} aria-label={label} error={error} />;
}
