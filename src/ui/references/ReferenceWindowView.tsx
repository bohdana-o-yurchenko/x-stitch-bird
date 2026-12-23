"use client";

import { useTranslations } from "next-intl";
import { NAME } from "@/core/text/limits";
import { Icon } from "../common/Icon";
import { ConfirmDelete, cx, ui } from "../common/widgets";
import { IconButton, Select } from "../kit";
import s from "./references.module.css";
import type { ReferenceWindowVM } from "./useReferenceWindow";

function Tb({ name, title, on, onClick, guide }: { name: string; title: string; on: boolean; onClick: () => void; guide?: string }) {
  return (
    <button type="button" title={title} aria-label={title} className={cx(on && s.on)} onClick={onClick} data-guide={guide}>
      <Icon name={name} size={16} />
    </button>
  );
}

/** A floating reference photo with a marker layer, stitch-grid overlay and "already stitched" shading (SPEC §11). */
export function ReferenceWindowView({ data, pos, z, front, dragHead, dragGrip, update, renaming, startRename, cancelRename, rename, showPage, canvas, body, info, leave, down, move, up, undoMark, fitPhoto, askClear, closeWindow, confirm, confirmed, cancelConfirm }: ReferenceWindowVM) {
  const t = useTranslations();
  return (
    <div className={s.win} style={{ left: pos.x, top: pos.y, width: pos.w, height: data.min ? undefined : pos.h, zIndex: z, opacity: data.op }} onPointerDownCapture={front} data-testid="reference-window" data-guide="ref-window">
      <div className={s.head} onPointerDown={dragHead}>
        <span style={{ opacity: 0.5 }}>⠿</span>
        {renaming ? (
          <input className={s.titleInput} autoFocus maxLength={NAME} defaultValue={data.name} onBlur={(e) => rename(e.target.value.trim() || t("references.default"))} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") cancelRename(); }} />
        ) : (
          <span className={s.title} title={t("references.rename")} onDoubleClick={startRename}>{data.name}</span>
        )}
        <input type="range" min={30} max={100} className={s.opacity} title={t("references.opacity")} value={Math.round(data.op * 100)} onChange={(e) => update({ op: Number(e.target.value) / 100 })} />
        <button type="button" className={s.hbtn} title={t("references.minimise")} onClick={() => update({ min: !data.min })}>—</button>
        <button type="button" className={s.hbtn} title={t("references.close")} aria-label={t("references.close")} onClick={closeWindow}>✕</button>
      </div>
      {!data.min && (
        <>
          {data.pdf && data.pdf.pages > 1 && (
            <div className={s.pages} data-testid="ref-pages">
              <IconButton kind="pager" label={t("references.prevPage")} disabled={data.pdf.page <= 1} onClick={() => showPage(data.pdf!.page - 1)}>‹</IconButton>
              <Select className={s.pageSelect} label={t("references.page")} value={data.pdf.page} onChange={(v) => showPage(Number(v))}>
                {Array.from({ length: data.pdf.pages }, (_, i) => <option key={i} value={i + 1}>{t("references.pageOf", { page: i + 1, pages: data.pdf!.pages })}</option>)}
              </Select>
              <IconButton kind="pager" label={t("references.nextPage")} disabled={data.pdf.page >= data.pdf.pages} onClick={() => showPage(data.pdf!.page + 1)}>›</IconButton>
            </div>
          )}
          <div className={s.bar}>
            <Tb name="pan" title={t("references.pan")} on={data.tool === "pan"} onClick={() => update({ tool: "pan" })} />
            <Tb name="marker" guide="ref-marker" title={t("references.marker")} on={data.tool === "marker"} onClick={() => update({ tool: "marker" })} />
            <Tb name="eraser" title={t("references.eraser")} on={data.tool === "eraser"} onClick={() => update({ tool: "eraser" })} />
            <input type="color" className={s.colour} title={t("references.colour")} value={data.color} onChange={(e) => update({ color: e.target.value })} />
            <Select className={s.size} title={t("references.size")} value={data.size} onChange={(v) => update({ size: Number(v) })}>
              {[4, 8, 14, 24, 40].map((n) => <option key={n} value={n}>{`${n}px`}</option>)}
            </Select>
            <Tb name="undo" title={t("references.undo")} on={false} onClick={undoMark} />
            <span className={s.sep} />
            <Tb name="grid" title={t("references.grid")} on={data.grid} onClick={() => update({ grid: !data.grid })} />
            <Tb name="done" guide="ref-done" title={t("references.done")} on={data.showSt} onClick={() => update({ showSt: !data.showSt })} />
            <Tb name="fit" title={t("references.fit")} on={false} onClick={fitPhoto} />
            <Tb name="trash" title={t("references.clear")} on={false} onClick={askClear} />
          </div>
          <div ref={body} className={s.body}>
            <canvas ref={canvas} style={{ cursor: data.tool === "pan" ? "grab" : "crosshair" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={leave} onContextMenu={(e) => e.preventDefault()} />
            {info && <div className={s.info}>{info}</div>}
          </div>
          <div className={s.grip} title={t("references.resize")} onPointerDown={dragGrip} />
        </>
      )}
      {confirm && (
        <ConfirmDelete
          title={confirm === "close" ? t("dialogs.closeRefTitle", { name: data.name }) : t("dialogs.clearMarksTitle", { name: data.name })}
          confirm={confirm === "close" ? t("dialogs.closeWindow") : t("dialogs.clear")}
          onConfirm={confirmed}
          onClose={cancelConfirm}
        >
          <p className={ui.hint}>{confirm === "close" ? t("dialogs.closeRefBody") : t("dialogs.clearMarksBody", { name: data.name })}</p>
        </ConfirmDelete>
      )}
    </div>
  );
}
