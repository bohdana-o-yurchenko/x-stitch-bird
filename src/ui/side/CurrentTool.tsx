"use client";

import { useTranslations } from "next-intl";
import { HOLD_BINDINGS, shortcutLabel } from "@/editor/shortcuts/keymap";
import { resolveTool } from "@/editor/tools/registry";
import { Icon } from "../common/Icon";
import { cx } from "../common/widgets";
import { KeyIcon } from "../common/KeyIcon";
import { useCommand, useEditor, useEditorState, useKeyNames } from "../hooks/editor";
import { useEntryLabel } from "../i18n/labels";
import s from "./side.module.css";
import { HelpLink } from "../common/HelpLink";
import { Button } from "../kit";
import { sideStyles } from "../common/sideStyles";

/** Tools that put the active entry on the chart; for the others the entry is shown dimmed. */
const USES_ENTRY = new Set(["pencil", "line", "rect", "filledRect", "fill", "partial", "backstitch", "knot", "special"]);

/** What the pointer does right now: the effective tool and options, and the active key entry. */
export function useCurrentTool() {
  const tool = useEditorState((st) => st.tool);
  const momentary = useEditorState((st) => st.momentaryTool);
  const active = useEditorState((st) => st.activeEntry);
  const doc = useEditorState((st) => st.doc);
  useEditorState((st) => st.keyRevision);
  const effective = resolveTool({ tool, momentaryTool: momentary, activeEntry: active, doc });
  return { chosen: tool, effective, momentary, active, slot: useEditorState((st) => st.palette[active]) };
}

/** "Drawing with" card at the top of the side panel (SPEC §4.4). */
export function CurrentTool() {
  const t = useTranslations("current");
  const tt = useTranslations("tools");
  const tn = useTranslations("toolNames");
  const run = useCommand();
  const label = useEntryLabel();
  const { chosen, effective, momentary, active, slot } = useCurrentTool();
  const brush = useEditorState((st) => st.brush);
  const override = useEditorState((st) => st.override);
  const mirror = useEditorState((st) => st.mirror);
  const partialKind = useEditorState((st) => st.partialKind);
  const turn = useEditorState((st) => st.specialTurn);
  const isMac = useEditor().isMac, keys = useKeyNames();
  const shortcut = shortcutLabel("tool.select", chosen, isMac);
  const hold = momentary && HOLD_BINDINGS.find((h) => h.tool === momentary)?.hold;

  const notes: string[] = [];
  if (hold) notes.push(t("held", { key: hold === "Alt" ? keys.alt : t("space") }));
  if (effective.id !== (momentary ?? chosen)) notes.push(t(effective.id === "knot" ? "placesKnots" : effective.id === "special" ? "placesSpecials" : "placesBackstitch", { tool: tn(chosen) }));
  if (effective.id === "special" && turn) notes.push(t("turned", { deg: turn * 90 }));
  if (effective.usesBrush) notes.push(t("brush", { n: brush }));
  if (effective.id === "partial") notes.push(tt(`partialKind.${partialKind}`));
  if (USES_ENTRY.has(effective.id) && override) notes.push(t("override"));
  if (USES_ENTRY.has(effective.id) && mirror !== "off") notes.push(tt(`mirror${mirror[0]!.toUpperCase()}${mirror.slice(1)}`));

  const entry = active ? label(active) : null;
  return (
    <section className={s.current} aria-label={t("title")} data-testid="current-tool">
      <div className={s.currentHead}>
        <span>{t("title")}</span>
        <HelpLink to="draw#pencil" />
      </div>
      <div className={s.currentRow}>
        <span className={cx(s.toolBadge, hold && s.held)}><Icon name={effective.icon} size={20} /></span>
        <div className={sideStyles.text}>
          <div className={sideStyles.title} data-testid="current-tool-name">
            {tn(effective.id)}
            {!hold && shortcut && <kbd className={s.kbd}>{shortcut}</kbd>}
          </div>
          <div className={sideStyles.sub}>{notes.join(" · ") || " "}</div>
        </div>
      </div>
      <div className={cx(s.currentRow, !USES_ENTRY.has(effective.id) && s.dim)}>
        {slot ? <KeyIcon slot={slot} size={34} /> : <span className={s.toolBadge} style={{ background: "var(--line)" }} />}
        <div className={sideStyles.text}>
          <div className={sideStyles.title}>{entry ? entry.title : t("noEntry")}</div>
          <div className={sideStyles.sub}>{entry ? entry.sub : t("noEntryHint")}</div>
        </div>
        {active > 0 && <Button size="sm" onClick={() => run("key.edit", active)}>{t("edit")}</Button>}
      </div>
    </section>
  );
}
