"use client";

import { useTranslations } from "next-intl";
import { PARTIAL_KINDS } from "@/core/stitches/partialKinds";
import { Icon } from "../common/Icon";
import { cx } from "../common/widgets";
import { ButtonGroup, groupClass, IconButton } from "../kit";
import s from "./header.module.css";
import type { ToolBarVM } from "./useToolBar";

const MIRROR_LABEL = { off: "mirrorOff", vertical: "mirrorVertical", horizontal: "mirrorHorizontal", quad: "mirrorQuad" } as const;

export function ToolBarView({ keys, tool, shown, brush, special, turn, noPartials, override, mirror, partialKind, canUndo, canRedo, usesBrush, hideShapes, wait, waits, icon, shortcut, select, setBrush, setPartial, turnBy, undo, redo, toggleOverride, cycleMirror }: ToolBarVM) {
  const t = useTranslations("tools");
  // greyed, the tools say why: on the bar itself, as a button that is off has no hint and no focus
  const why = wait === "image" ? t("pausedForImage") : wait === "window" ? t("pausedForWindow") : undefined;
  const toolButton = (id: Parameters<ToolBarVM["select"]>[0]) => (
    <IconButton key={id} kind="tool" label={t(id, keys)} pressed={shown === id} disabled={waits(id)} data-guide={`tool-${id}`} onClick={() => select(id)}>
      <Icon name={icon(id)} size={18} />
    </IconButton>
  );
  return (
    <div className={cx(s.tools, wait && s.waits, wait === "image" && s.paused)} role="toolbar" aria-label={t("toolbar")} aria-disabled={wait === "image"} title={why} data-guide="toolbar" data-testid="toolbar">
      <IconButton kind="tool" label={t("undo", keys)} data-guide="undo" disabled={waits() || !canUndo} onClick={undo}><Icon name="undo" size={18} /></IconButton>
      <IconButton kind="tool" label={t("redo", keys)} disabled={waits() || !canRedo} onClick={redo}><Icon name="redo" size={18} /></IconButton>
      <span className={s.sep} />
      <IconButton kind="tool" label={t("override")} pressed={override} disabled={waits()} data-guide="override" onClick={toggleOverride}><Icon name="override" size={18} /></IconButton>
      <IconButton kind="tool" label={`${t("mirror")} — ${t(MIRROR_LABEL[mirror])}`} pressed={mirror !== "off"} disabled={waits()} data-guide="mirror" onClick={cycleMirror}><Icon name="mirror" size={18} /></IconButton>
      <span className={s.sep} />
      {toolButton("autofill")}
      <span className={s.sep} />
      {toolButton("pencil")}
      {toolButton("eraser")}
      {special ? (
        <div className={groupClass({ look: "bar" })} role="group" aria-label={t("turn")} data-guide="brush" data-testid="special-turn">
          <button type="button" title={t("turnBack", { key: shortcut("draw.turnSpecial", -1) })} aria-label={t("turnBack", { key: "" })} disabled={waits()} onClick={() => turnBy(-1)}>↺</button>
          <span className={s.turnAngle} aria-live="polite" title={t("turned")}>{turn * 90}°</span>
          <button type="button" title={t("turnOn", { key: shortcut("draw.turnSpecial", 1) })} aria-label={t("turnOn", { key: "" })} disabled={waits()} onClick={() => turnBy(1)}>↻</button>
        </div>
      ) : (
        <ButtonGroup look="bar" mode="pressed" className={cx(!usesBrush && s.idle)} label={t("brushSize")} value={brush} onChange={setBrush}
          options={[1, 2, 3, 4, 5].map((n) => {
            const name = t("brushSizeN", { n, key: shortcut("draw.pickBrush", n) });
            return { value: n, label: String(n), title: name, name, disabled: waits() };
          })}
          data={{ "data-guide": "brush" }} />
      )}
      <span className={s.sep} />
      {!hideShapes && (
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
            options={PARTIAL_KINDS.map((k) => ({ value: k.id, label: k.glyph, title: t(`partialKind.${k.id}`), name: t(`partialKind.${k.id}`), disabled: waits("partial") }))} />
          <span className={s.sep} />
        </>
      )}
      {(["picker", "pan"] as const).map(toolButton)}
      <span className={s.sep} />
      {(["select", "magicWand"] as const).map(toolButton)}
    </div>
  );
}
