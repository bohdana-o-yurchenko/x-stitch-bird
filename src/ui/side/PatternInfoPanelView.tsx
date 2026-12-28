"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { META_FIELDS } from "@/core/pattern/meta";
import { Disclosure, Field, TextArea, TextField } from "../kit";
import { Group, Section } from "./Section";
import s from "./side.module.css";
import type { InfoFieldsVM } from "./usePatternInfoPanel";

export function PatternInfoPanelView({ children }: { children: ReactNode }) {
  return (
    <Section id="info" testId="info-panel">
      {children}
    </Section>
  );
}

export function InfoFieldsView({ meta, m, set, commit }: InfoFieldsVM) {
  const t = useTranslations();
  const field = (f: (typeof META_FIELDS)[number]) => (
    <Field label={t(`meta.${f.id}`)} key={f.id}>
      {f.multiline ? (
        <TextArea maxLength={f.max} value={m[f.id] ?? ""} onChange={(v) => set({ ...m, [f.id]: v })} onBlur={() => commit(m)} />
      ) : (
        <TextField maxLength={f.max} value={m[f.id] ?? ""} onChange={(v) => set({ ...m, [f.id]: v })} onBlur={() => commit(m)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
      )}
    </Field>
  );
  const own = META_FIELDS.filter((f) => !f.oxs);
  return (
    <>
      <Group title={t("dialogs.infoOxs")}>
        <p className={s.note}>{t("dialogs.infoOxsHint")}</p>
        {META_FIELDS.filter((f) => f.oxs).map(field)}
      </Group>
      <Group>
        {/* the app's own fields, folded unless something's in them */}
        <Disclosure look="bold" label={t("dialogs.infoOwn")} defaultOpen={own.some((f) => !!meta[f.id])}>
          <div className={s.group}>
            <p className={s.note}>{t("dialogs.infoOwnHint")}</p>
            {own.map(field)}
          </div>
        </Disclosure>
      </Group>
    </>
  );
}
