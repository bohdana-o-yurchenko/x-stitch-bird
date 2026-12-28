"use client";

import { useTranslations } from "next-intl";
import { Button, IconButton } from "../kit";
import { Group, Section } from "./Section";
import s from "./side.module.css";
import { UnderlayPanel } from "./UnderlayPanel";
import type { ReferencesPanelVM } from "./useReferencesPanel";

export function ReferencesPanelView({ windows, toggle, remove, add }: ReferencesPanelVM) {
  const t = useTranslations("references");
  const tu = useTranslations("underlay");
  return (
    <Section id="references" testId="references-panel">
      <Group title={t("windows")} testId="ref-windows">
        {!windows.length && <p className={s.note}>{t("windowsHint")}</p>}
        {windows.map((w) => (
          <div key={w.id} className={s.row}>
            <span className={s.refName}>{w.name}</span>
            <Button size="sm" pressed={!w.min} onClick={() => toggle(w)}>{w.min ? t("show") : t("hide")}</Button>
            <IconButton icon="x" label={t("removeWindow", { name: w.name })} size="sm" onClick={() => remove(w.id)} />
          </div>
        ))}
        <Button size="sm" className={s.selfStart} onClick={add} testId="ref-window-add">{t("addWindow")}</Button>
      </Group>
      <UnderlayPanel title={tu("heading")} />
    </Section>
  );
}
