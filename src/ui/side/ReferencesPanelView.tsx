"use client";

import { useTranslations } from "next-intl";
import { NAME } from "@/core/text/limits";
import { Button, MoreMenu, TextField } from "../kit";
import { Group, Section } from "./Section";
import s from "./side.module.css";
import { UnderlayPanel } from "./UnderlayPanel";
import type { ReferencesPanelVM } from "./useReferencesPanel";

export function ReferencesPanelView({ windows, toggle, items, renaming, type, keepName, cancelName, add }: ReferencesPanelVM) {
  const t = useTranslations("references");
  const tu = useTranslations("underlay");
  return (
    <Section id="references" testId="references-panel">
      <Group title={t("windows")} testId="ref-windows">
        {!windows.length && <p className={s.note}>{t("windowsHint")}</p>}
        {!!windows.length && (
          <ul className={s.refs}>
            {windows.map((w) => (
              <li key={w.id} className={s.row}>
                {renaming?.id === w.id ? (
                  <TextField size="sm" className={s.grow} autoFocus maxLength={NAME} aria-label={t("name")} value={renaming.name} onChange={type} onBlur={keepName} onKeyDown={(e) => {
                    if (e.key === "Enter") keepName();
                    if (e.key !== "Escape") return;
                    e.stopPropagation(); // not the panel's too
                    cancelName();
                  }} />
                ) : (
                  <span className={s.refName} title={w.name}>{w.name}</span>
                )}
                <Button size="sm" onClick={() => toggle(w)}>{w.hidden ? t("show") : t("hide")}</Button>
                <MoreMenu label={t("more", { name: w.name })} of={w.name} items={items(w)} />
              </li>
            ))}
          </ul>
        )}
        <Button size="sm" className={s.selfStart} onClick={add} testId="ref-window-add">{t("addWindow")}</Button>
      </Group>
      <UnderlayPanel title={tu("heading")} />
    </Section>
  );
}
