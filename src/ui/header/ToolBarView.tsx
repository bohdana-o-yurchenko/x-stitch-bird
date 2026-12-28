"use client";

import { useTranslations } from "next-intl";
import { PARTIAL_KINDS } from "@/core/stitches/partialKinds";
import { cx } from "../common/widgets";
import { IconButton, Tabs } from "../kit";
import s from "./header.module.css";
import type { ToolBarVM } from "./useToolBar";

const MIRROR_LABEL = { off: "mirrorOff", vertical: "mirrorVertical", horizontal: "mirrorHorizontal", quad: "mirrorQuad" } as const;

/** The parts of a cross as the bar names them. */
const PARTS: Record<string, string> = { quarter: "¼", threeQuarter: "¾", petite: "▫" };

export function ToolBarView({ keys, tool, shown, brush, special, turn, noPartials, override, mirror, partialKind, canUndo, canRedo, usesBrush, hideShapes, wait, waits, icon, shortcut, select, setBrush, setPartial, turnBy, undo, redo, toggleOverride, cycleMirror }: ToolBarVM) {
  const t = useTranslations("tools");
  // greyed, the tools say why: on the bar itself, as a button that is off has no hint and no focus
  const why = wait === "image" ? t("pausedForImage") : wait === "window" ? t("pausedForWindow") : undefined;
  const toolButton = (id: Parameters<ToolBarVM["select"]>[0]) => (
    <IconButton icon={icon(id)} key={id} label={t(id, keys)} pressed={shown === id} disabled={waits(id)} data-guide={`tool-${id}`} onClick={() => select(id)} />
  );
  return (
    <div className={cx(s.tools, wait && s.waits, wait === "image" && s.paused)} role="toolbar" aria-label={t("toolbar")} aria-disabled={wait === "image"} title={why} data-guide="toolbar" data-testid="toolbar">
      <IconButton icon="undo" label={t("undo", keys)} data-guide="undo" disabled={waits() || !canUndo} onClick={undo} />
      <IconButton icon="redo" label={t("redo", keys)} disabled={waits() || !canRedo} onClick={redo} />
      <span className={s.sep} data-tight={9} />
      <IconButton icon="override" label={t("override")} pressed={override} disabled={waits()} data-guide="override" onClick={toggleOverride} />
      <IconButton icon="mirror" label={`${t("mirror")} — ${t(MIRROR_LABEL[mirror])}`} pressed={mirror !== "off"} disabled={waits()} data-guide="mirror" onClick={cycleMirror} />
      <span className={s.sep} data-tight={9} />
      {toolButton("autofill")}
      <span className={s.sep} data-tight={9} />
      {toolButton("pencil")}
      {toolButton("eraser")}
      {/* the chosen tool's options, in one place of one width: nothing beside it moves */}
      <div className={s.slot} data-tight={124}>
        {special ? (
          <div className={s.turn} role="group" aria-label={t("turn")} data-guide="brush" data-testid="special-turn">
            <IconButton icon="rotl" size="sm" label={t("turnBack", { key: shortcut("draw.turnSpecial", -1) })} disabled={waits()} onClick={() => turnBy(-1)} />
            <span className={s.turnAngle} aria-live="polite" title={t("turned")}>{turn * 90}°</span>
            <IconButton icon="rotr" size="sm" label={t("turnOn", { key: shortcut("draw.turnSpecial", 1) })} disabled={waits()} onClick={() => turnBy(1)} />
          </div>
        ) : tool === "partial" && !noPartials ? (
          <Tabs still wide size="sm" mode="pressed" label={t("partial")} value={partialKind} onChange={setPartial}
            options={PARTIAL_KINDS.map((k) => ({ value: k.id, label: PARTS[k.id] ?? k.glyph, title: t(`partialKind.${k.id}`), name: t(`partialKind.${k.id}`), disabled: waits("partial") }))} />
        ) : (
          <Tabs still wide size="sm" mode="pressed" className={cx(!usesBrush && s.idle)} label={t("brushSize")} value={brush} onChange={setBrush}
            options={[1, 2, 3, 4, 5].map((n) => {
              const name = t("brushSizeN", { n, key: shortcut("draw.pickBrush", n) });
              return { value: n, label: String(n), title: name, name, disabled: waits() };
            })}
            data={{ "data-guide": "brush" }} />
        )}
      </div>
      <span className={s.sep} data-tight={9} />
      {!hideShapes && (
        <>
          {(["line", "rect", "filledRect", "fill"] as const).map(toolButton)}
          <span className={s.sep} data-tight={9} />
        </>
      )}
      {/* partial stitches: there when the pattern uses them (This pattern uses, SPEC §15.63) */}
      {!noPartials && (
        <>
          {toolButton("partial")}
          <span className={s.sep} data-tight={9} />
        </>
      )}
      {(["picker", "pan"] as const).map(toolButton)}
      <span className={s.sep} data-tight={9} />
      {(["select", "magicWand"] as const).map(toolButton)}
    </div>
  );
}
