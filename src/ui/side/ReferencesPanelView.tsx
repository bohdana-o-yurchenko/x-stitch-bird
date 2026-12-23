"use client";

import { useTranslations } from "next-intl";
import { sideStyles } from "../common/sideStyles";
import { Button } from "../kit";
import { Section } from "./Section";
import s from "./side.module.css";
import { UnderlayPanel } from "./UnderlayPanel";
import type { ReferencesPanelVM } from "./useReferencesPanel";

export function ReferencesPanelView({ windows, toggle, remove, add }: ReferencesPanelVM) {
  const t = useTranslations("references");
  const tu = useTranslations("underlay");
  return (
    <Section id="references" title={t("heading")} defaultOpen testId="references-panel">
      <div className={sideStyles.group} data-testid="ref-windows">
        <h4 className={sideStyles.groupTitle}>{t("windows")}</h4>
        {!windows.length && <p className={s.prowNote} style={{ margin: 0 }}>{t("windowsHint")}</p>}
        {windows.map((w) => (
          <div key={w.id} className={s.refRow}>
            <span className={s.refName}>{w.name}</span>
            <Button size="sm" aria-pressed={!w.min} onClick={() => toggle(w)}>{w.min ? t("show") : t("hide")}</Button>
            <Button size="sm" aria-label={t("removeWindow", { name: w.name })} title={t("removeWindow", { name: w.name })} onClick={() => remove(w.id)}>✕</Button>
          </div>
        ))}
        <Button size="sm" style={{ alignSelf: "flex-start" }} onClick={add} testId="ref-window-add">{t("addWindow")}</Button>
      </div>
      <UnderlayPanel title={tu("heading")} />
    </Section>
  );
}
