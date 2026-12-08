"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { fabricTitle, type Fabric } from "@/core/fabrics/fabrics";
import { getFabric } from "@/editor/orders";
import { useChange } from "../projects/changes";
import { showToast } from "../common/PageToast";
import { cx, ui } from "../common/widgets";
import s from "./quickPiece.module.css";

/**
 * *+ Piece* at the top of My fabrics (BACKLOG B61): the fabric (typed — its name and colour — or the one picked), the
 * size, Enter — a piece in the stash, with Undo; the size fields clear for the next one. No dialog per piece.
 */
export function QuickPiece({ all, picked }: { all: readonly Fabric[]; picked: Fabric | null }) {
  const t = useTranslations("stash");
  const run = useChange();
  const [name, setName] = useState("");
  const [w, setW] = useState("");
  const [h, setH] = useState("");
  const width = useRef<HTMLInputElement>(null);
  const shown = name || (picked ? fabricTitle(picked) : "");
  const fabric = all.find((f) => fabricTitle(f).toLowerCase() === shown.trim().toLowerCase());
  const W = Number(w.replace(",", ".")), H = Number(h.replace(",", "."));
  const ok = !!fabric && W > 0 && H > 0 && W <= 1000 && H <= 1000;
  const add = () => {
    if (!fabric) return showToast(t("pieceWhich"));
    if (!ok) return showToast(t("pieceSize"));
    const label = fabricTitle(fabric);
    void run(() => getFabric("buy", null, fabric.id, W, H), () => t("pieceAdded", { what: `${W} × ${H} ${t("cm")}`, fabric: label }));
    setW("");
    setH("");
    width.current?.focus();
  };
  const enter = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    add();
  };
  return (
    <form className={s.row} onSubmit={(e) => {
      e.preventDefault();
      add();
    }} data-testid="quick-piece">
      <span className={s.plus} aria-hidden>+</span>
      <input className={cx(ui.input, s.name)} list="quick-piece-fabrics" value={shown} placeholder={t("pieceFabric")} aria-label={t("pieceFabric")}
        onChange={(e) => setName(e.target.value)} onFocus={(e) => e.currentTarget.select()} onKeyDown={enter} data-testid="quick-piece-fabric" />
      <datalist id="quick-piece-fabrics">
        {all.map((f) => <option key={f.id} value={fabricTitle(f)}>{f.colourName !== f.code ? f.colourName : undefined}</option>)}
      </datalist>
      <input ref={width} className={cx(ui.input, s.cm)} inputMode="decimal" value={w} placeholder={t("width")} aria-label={t("width")} onChange={(e) => setW(e.target.value)} onKeyDown={enter} data-testid="quick-piece-w" />
      <span className={s.times}>×</span>
      <input className={cx(ui.input, s.cm)} inputMode="decimal" value={h} placeholder={t("height")} aria-label={t("height")} onChange={(e) => setH(e.target.value)} onKeyDown={enter} enterKeyHint="done" data-testid="quick-piece-h" />
      <span className={s.unit}>{t("cm")}</span>
      <button type="submit" className={cx(ui.btn, ui.sm)} disabled={!ok}>{t("add")}</button>
    </form>
  );
}
