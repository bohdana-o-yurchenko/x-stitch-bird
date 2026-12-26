"use client";

import { useTranslations } from "next-intl";
import type { Source } from "@/core/projects/projects";
import { Tabs } from "../kit";

/** Where a material comes from, the same in New project and by a project's materials: from the kit, from the stash. `own`: a base got for this project alone, in place of the stash. */
export function SourcePick<T extends Source | "own" = Source>({ what, value, own, onChange, disabled, size, testId }: {
  /** "Floss": the choice's name says it. */
  what: string;
  value: T;
  own?: boolean;
  onChange: (v: T) => void;
  disabled?: boolean;
  size?: "md" | "lg";
  /** Prefix: `<testId>-kit`, `<testId>-stash`. */
  testId: string;
}) {
  const t = useTranslations("projectsPage");
  return (
    <Tabs label={t("sourceOf", { what })} size={size} value={value} onChange={onChange} disabled={disabled}
      options={["kit", own ? "own" : "stash"].map((v) => ({ value: v as T, label: t(`src_${v as "kit" | "stash" | "own"}`), testId: `${testId}-${v}` }))} />
  );
}
