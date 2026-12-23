"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { META_FIELDS } from "@/core/pattern/meta";
import { sideStyles } from "../common/sideStyles";
import { Disclosure, fieldClass } from "../kit";
import { Section } from "./Section";
import s from "./side.module.css";
import type { InfoFieldsVM } from "./usePatternInfoPanel";

export function PatternInfoPanelView({ children }: { children: ReactNode }) {
  const t = useTranslations();
  return (
    <Section id="info" title={t("side.info")} defaultOpen testId="info-panel">
      {children}
    </Section>
  );
}

export function InfoFieldsView({ meta, m, set, commit }: InfoFieldsVM) {
  const t = useTranslations();
  const field = (f: (typeof META_FIELDS)[number]) => (
    <label key={f.id} className={fieldClass}>
      {t(`meta.${f.id}`)}
      {f.multiline ? (
        <textarea maxLength={f.max} value={m[f.id] ?? ""} onChange={(e) => set({ ...m, [f.id]: e.target.value })} onBlur={() => commit(m)} />
      ) : (
        <input maxLength={f.max} value={m[f.id] ?? ""} onChange={(e) => set({ ...m, [f.id]: e.target.value })} onBlur={() => commit(m)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
      )}
    </label>
  );
  const own = META_FIELDS.filter((f) => !f.oxs);
  return (
    <>
      <div className={sideStyles.group}>
        <h4 className={sideStyles.groupTitle}>{t("dialogs.infoOxs")}</h4>
        <p className={s.prowNote} style={{ margin: 0 }}>{t("dialogs.infoOxsHint")}</p>
        <div className={s.infoFields}>{META_FIELDS.filter((f) => f.oxs).map(field)}</div>
      </div>
      <div className={sideStyles.group}>
        {/* the app's own fields, folded unless something's in them */}
        <Disclosure summary={t("dialogs.infoOwn")} defaultOpen={own.some((f) => !!meta[f.id])}>
          <p className={s.prowNote} style={{ margin: "0 0 4px" }}>{t("dialogs.infoOwnHint")}</p>
          <div className={s.infoFields}>{own.map(field)}</div>
        </Disclosure>
      </div>
    </>
  );
}
