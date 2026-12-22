"use client";

import { useTranslations } from "next-intl";
import { shortcutLabel } from "@/editor/shortcuts/keymap";
import { PARTIAL_KINDS } from "@/core/stitches/partialKinds";
import type { ToolId } from "@/editor/store/editorStore";
import { toolById } from "@/editor/tools/registry";
import { Icon } from "../common/Icon";
import { cx } from "../common/widgets";
import { useCommand, useEditor, useEditorState, useKeyNames } from "../hooks/editor";
import s from "./header.module.css";
import { ButtonGroup, groupClass, IconButton } from "../kit";
import { isEditingPhoto } from "@/core/underlay/underlay";

const MIRROR_LABEL = { off: "mirrorOff", vertical: "mirrorVertical", horizontal: "mirrorHorizontal", quad: "mirrorQuad" } as const;

/** The main drawing toolbar, in the header (SPEC §4.1): history, modes, brush tools + size, shapes, partials, look, select. */
export function ToolBar() {
  const t = useTranslations("tools");
  const keys = useKeyNames(), isMac = useEditor().isMac;
  const run = useCommand();
  const tool = useEditorState((st) => st.tool);
  // a tool held down (Alt: picker, Space: move) shows as the selected one while it's held
  const shown = useEditorState((st) => st.momentaryTool ?? st.tool);
  const brush = useEditorState((st) => st.brush);
  // a special stitch is the active entry: no brush size, a turn instead (SPEC §15.58)
  const special = useEditorState((st) => st.doc.key[st.activeEntry]?.t === "special");
  const turn = useEditorState((st) => st.specialTurn);
  const noPartials = useEditorState((st) => !!st.doc.noPartials);
  const override = useEditorState((st) => st.override);
  const mirror = useEditorState((st) => st.mirror);
  const partialKind = useEditorState((st) => st.partialKind);
  const canUndo = useEditorState((st) => st.canUndo || !!st.floating);
  const canRedo = useEditorState((st) => st.canRedo);
  const usesBrush = toolById(tool).usesBrush;
  const hide = useEditorState((st) => st.toolbarHide);
  // while the image behind the chart is edited, the pointer moves the image: no tool works
  const paused = useEditorState((st) => isEditingPhoto(st.underlay));
  const toolButton = (id: ToolId) => (
    <IconButton key={id} kind="tool" label={t(id, keys)} pressed={shown === id} data-guide={`tool-${id}`} onClick={() => run("tool.select", id)}>
      <Icon name={toolById(id).icon} size={18} />
    </IconButton>
  );
  // sizes and partial kinds stay in place; they are dimmed while the active tool doesn't use them, and picking
  // one switches to a tool that does
  const setBrush = (n: number) => run("draw.pickBrush", n);
  const setPartial = (k: string) => {
    run("draw.setPartialKind", k);
    if (tool !== "partial") run("tool.select", "partial");
  };
  return (
    <div className={cx(s.tools, paused && s.paused)} role="toolbar" aria-label={t("toolbar")} aria-disabled={paused} title={paused ? t("pausedForImage") : undefined} data-guide="toolbar" data-testid="toolbar">
      <IconButton kind="tool" label={t("undo", keys)} data-guide="undo" disabled={!canUndo} onClick={() => run("history.undo")}><Icon name="undo" size={18} /></IconButton>
      <IconButton kind="tool" label={t("redo", keys)} disabled={!canRedo} onClick={() => run("history.redo")}><Icon name="redo" size={18} /></IconButton>
      <span className={s.sep} />
      <IconButton kind="tool" label={t("override")} pressed={override} data-guide="override" onClick={() => run("draw.toggleOverride")}><Icon name="override" size={18} /></IconButton>
      <IconButton kind="tool" label={`${t("mirror")} — ${t(MIRROR_LABEL[mirror])}`} pressed={mirror !== "off"} data-guide="mirror" onClick={() => run("draw.cycleMirror")}><Icon name="mirror" size={18} /></IconButton>
      <span className={s.sep} />
      {toolButton("autofill")}
      <span className={s.sep} />
      {toolButton("pencil")}
      {toolButton("eraser")}
      {special ? (
        <div className={groupClass({ look: "bar" })} role="group" aria-label={t("turn")} data-guide="brush" data-testid="special-turn">
          <button type="button" title={t("turnBack", { key: shortcutLabel("draw.turnSpecial", -1, isMac) ?? "" })} aria-label={t("turnBack", { key: "" })} onClick={() => run("draw.turnSpecial", -1)}>↺</button>
          <span className={s.turnAngle} aria-live="polite" title={t("turned")}>{turn * 90}°</span>
          <button type="button" title={t("turnOn", { key: shortcutLabel("draw.turnSpecial", 1, isMac) ?? "" })} aria-label={t("turnOn", { key: "" })} onClick={() => run("draw.turnSpecial", 1)}>↻</button>
        </div>
      ) : (
        <ButtonGroup look="bar" mode="pressed" className={cx(!usesBrush && s.idle)} label={t("brushSize")} value={brush} onChange={setBrush}
          options={[1, 2, 3, 4, 5].map((n) => {
            const name = t("brushSizeN", { n, key: shortcutLabel("draw.pickBrush", n, isMac) ?? "" });
            return { value: n, label: String(n), title: name, name };
          })}
          data={{ "data-guide": "brush" }} />
      )}
      <span className={s.sep} />
      {!hide.shapes && (
        <>
          {(["line", "rect", "filledRect", "fill"] as const).map(toolButton)}
          <span className={s.sep} />
        </>
      )}
      {/* partial stitches: there when the pattern uses them (This pattern uses, SPEC §15.63) */}
      {!noPartials && (
        <>
          {toolButton("partial")}
          <ButtonGroup look="bar" mode="pressed" className={cx(tool !== "partial" && s.idle)} label={t("partial")} value={partialKind} onChange={setPartial}
            options={PARTIAL_KINDS.map((k) => ({ value: k.id, label: k.glyph, title: t(`partialKind.${k.id}`), name: t(`partialKind.${k.id}`) }))} />
          <span className={s.sep} />
        </>
      )}
      {(["picker", "pan"] as const).map(toolButton)}
      <span className={s.sep} />
      {(["select", "magicWand"] as const).map(toolButton)}
    </div>
  );
}
