"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { parsePattern } from "@/core/formats/json/parse";
import type { PatternFile } from "@/core/formats/json/serialize";
import { buildPalette } from "@/core/pattern/palette";
import type { Pattern } from "@/core/pattern/types";
import { renderChartImage } from "@/render/exportChart";
import { Modal, ui } from "../common/widgets";
import { useEditor, useEditorState } from "../hooks/editor";
import { Button, Card, Preview } from "../kit";
import s from "./liveConflict.module.css";

const PREVIEW = 200;

/** A small colour picture of a pattern, or null. */
function preview(p: Pattern | null, theme: Parameters<typeof renderChartImage>[3]): string | null {
  if (!p) return null;
  try {
    const cell = Math.max(1, Math.floor(PREVIEW / Math.max(p.w, p.h)));
    return renderChartImage(p, buildPalette(p), "color", theme, { heading: "", key: [] }, cell).toDataURL("image/png");
  } catch {
    return null;
  }
}

/**
 * Changed here and elsewhere since the same revision (SPEC §15.34): go on with one; the other is kept in Versions.
 * Nothing closes it but a choice — a change can't be left half-settled.
 */
export function LiveConflictDialog({ theirs }: { theirs: { rev: number; doc: PatternFile } }) {
  const t = useTranslations("live");
  const ed = useEditor();
  const mine = useEditorState((st) => st.doc);
  const symbols = useEditorState((st) => st.symbols);
  const other = useMemo(() => {
    try {
      return parsePattern(theirs.doc, symbols).pattern;
    } catch {
      return null;
    }
  }, [theirs, symbols]);
  const pics = useMemo(() => ({ mine: preview(mine, ed.theme), other: preview(other, ed.theme) }), [mine, other, ed]);
  const card = (pic: string | null, title: string, size: string, label: string, onClick: () => void, testId: string) => (
    <Card className={s.choice}>
      <b>{title}</b>
      <Preview src={pic} pixelated style={{ width: PREVIEW, height: PREVIEW, background: "var(--stage)" }} />
      <span className={ui.hint}>{size}</span>
      <Button variant="primary" onClick={onClick} testId={testId}>{label}</Button>
    </Card>
  );
  // nothing closes it but a choice
  return (
    <Modal wide title={t("conflictTitle")} onClose={() => {}} locked foot={false} testId="live-conflict">
      <p className={ui.hint}>{t("conflictBody")}</p>
      <div className={s.choices}>
        {card(pics.mine, t("mine"), t("size", { w: mine.w, h: mine.h }), t("keepMine"), () => void ed.live.keepMine(theirs), "live-keep-mine")}
        {card(pics.other, t("theirs"), other ? t("size", { w: other.w, h: other.h }) : "", t("useTheirs"), () => void ed.live.useTheirs(theirs), "live-use-theirs")}
      </div>
    </Modal>
  );
}
