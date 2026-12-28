"use client";

import { useTranslations } from "next-intl";
import { NAME } from "@/core/text/limits";
import s from "./header.module.css";
import { useNameDraft, usePatternName } from "./usePatternMenu";

export function PatternName() {
  const name = usePatternName();
  return <PatternNameInput key={name} name={name} />;
}

function PatternNameInput({ name }: { name: string }) {
  const t = useTranslations("header");
  const { value, setValue, rename } = useNameDraft(name);
  return <input className={s.name} data-min={140} title={name} maxLength={NAME} aria-label={t("patternName")} value={value} onChange={(e) => setValue(e.target.value)} onBlur={rename} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />;
}
