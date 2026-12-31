"use client";

import { useTranslations } from "next-intl";
import { USES_ENTRY } from "@/core/entryKinds/usesEntry";
import { HOLD_BINDINGS, shortcutLabel } from "@/editor/shortcuts/keymap";
import { resolveTool } from "@/editor/tools/registry";
import { useCommand, useEditor, useEditorState, useKeyNames } from "../hooks/editor";
import { useEntryLabel } from "../i18n/labels";
import type { IconName } from "../kit";

/** What the pointer does right now: the effective tool and options, and the active key entry. */
function useEffectiveTool() {
  const tool = useEditorState((st) => st.tool);
  const momentary = useEditorState((st) => st.momentaryTool);
  const active = useEditorState((st) => st.activeEntry);
  const doc = useEditorState((st) => st.doc);
  useEditorState((st) => st.keyRevision);
  const effective = resolveTool({ tool, momentaryTool: momentary, activeEntry: active, doc });
  return { chosen: tool, effective, momentary, active, slot: useEditorState((st) => st.palette[active]) };
}

/** The "Drawing with" card: the tool in hand, what there is to say about it, and the entry it draws with. */
export function useCurrentTool() {
  const t = useTranslations("current");
  const tt = useTranslations("tools");
  const tn = useTranslations("toolNames");
  const run = useCommand();
  const label = useEntryLabel();
  const { chosen, effective, momentary, active, slot } = useEffectiveTool();
  const brush = useEditorState((st) => st.brush);
  const override = useEditorState((st) => st.override);
  const mirror = useEditorState((st) => st.mirror);
  const partialKind = useEditorState((st) => st.partialKind);
  const turn = useEditorState((st) => st.specialTurn);
  const isMac = useEditor().isMac, keys = useKeyNames();
  const shortcut = shortcutLabel("tool.select", chosen, isMac);
  const hold = momentary && HOLD_BINDINGS.find((h) => h.tool === momentary)?.hold;

  const usesEntry = USES_ENTRY.has(effective.id);
  const notes: string[] = [];
  if (hold) notes.push(t("held", { key: hold === "Alt" ? keys.alt : t("space") }));
  if (effective.id !== (momentary ?? chosen)) notes.push(t(effective.id === "knot" ? "placesKnots" : effective.id === "special" ? "placesSpecials" : "placesBackstitch", { tool: tn(chosen) }));
  if (effective.id === "special" && turn) notes.push(t("turned", { deg: turn * 90 }));
  if (effective.usesBrush) notes.push(t("brush", { n: brush }));
  if (effective.id === "partial") notes.push(tt(`partialKind.${partialKind}`));
  if (usesEntry && override) notes.push(t("override"));
  if (usesEntry && mirror !== "off") notes.push(tt(`mirror${mirror[0]!.toUpperCase()}${mirror.slice(1)}`));

  return {
    icon: effective.icon as IconName, name: tn(effective.id), shortcut, hold: !!hold, notes, usesEntry,
    slot, entry: active ? label(active) : null,
    /** Opens the key form for the active entry; nothing with none. */
    edit: active > 0 ? () => run("key.edit", active) : null,
  };
}

export type CurrentToolVM = ReturnType<typeof useCurrentTool>;
