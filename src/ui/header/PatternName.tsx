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
  return (
    <div className={s.nameBox} data-min={124}>
      <span className={s.nameFit} data-value={value}>
        <input className={s.name} size={1} title={name} maxLength={NAME} aria-label={t("patternName")} value={value} onChange={(e) => setValue(e.target.value)} onBlur={rename} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
      </span>
    </div>
  );
}
