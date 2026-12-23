"use client";

import { useTranslations } from "next-intl";

import { useCommand, useEditor, useEditorState } from "../hooks/editor";
import { Section } from "./Section";
import { UnderlayPanel } from "./UnderlayPanel";
import s from "./side.module.css";
import { Button } from "../kit";
import { sideStyles } from "../common/sideStyles";

/**
 * References (SPEC §15.15, §11.1, §15.32): the photos of the paper chart — images in floating windows first, then
 * the image behind the chart. Both are added from here; the windows are listed, shown or hidden, removed.
 */
export function ReferencesPanel() {
  const t = useTranslations("references");
  const tu = useTranslations("underlay");
  const run = useCommand();
  const ed = useEditor();
  const windows = useEditorState((st) => st.references);
  return (
    <Section id="references" title={t("heading")} defaultOpen testId="references-panel">
      <div className={sideStyles.group} data-testid="ref-windows">
        <h4 className={sideStyles.groupTitle}>{t("windows")}</h4>
        {!windows.length && <p className={s.prowNote} style={{ margin: 0 }}>{t("windowsHint")}</p>}
        {windows.map((w) => (
          <div key={w.id} className={s.refRow}>
            <span className={s.refName}>{w.name}</span>
            <Button size="sm" aria-pressed={!w.min} onClick={() => ed.references.update(w.id, { min: !w.min })}>{w.min ? t("show") : t("hide")}</Button>
            <Button size="sm" aria-label={t("removeWindow", { name: w.name })} title={t("removeWindow", { name: w.name })} onClick={() => ed.references.remove(w.id)}>✕</Button>
          </div>
        ))}
        <Button size="sm" style={{ alignSelf: "flex-start" }} onClick={() => run("reference.pick")} testId="ref-window-add">{t("addWindow")}</Button>
      </div>
      <UnderlayPanel title={tu("heading")} />
    </Section>
  );
}
