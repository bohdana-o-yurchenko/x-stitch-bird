"use client";

import { useTranslations } from "next-intl";
import { NAME } from "@/core/text/limits";
import { Async } from "../common/Async";
import { ConfirmDelete, ui } from "../common/widgets";
import { Icon, IconButton, Select, Waiting, type IconName } from "../kit";
import s from "./references.module.css";
import type { ReferenceWindowVM } from "./useReferenceWindow";

function Tb({ name, title, on, onClick, guide }: { name: IconName; title: string; on?: boolean; onClick: () => void; guide?: string }) {
  return <IconButton icon={name} label={title} size="sm" pressed={on} onClick={onClick} data-guide={guide} />;
}

/** A floating reference photo with a marker layer, stitch-grid overlay and "already stitched" shading (SPEC §11). */
export function ReferenceWindowView({ data, ready, failed, retry, pos, z, front, dragHead, dragGrip, update, renaming, startRename, cancelRename, rename, showPage, canvas, body, info, leave, down, move, up, undoMark, fitPhoto, askClear, closeWindow, confirm, confirmed, cancelConfirm }: ReferenceWindowVM) {
  const t = useTranslations();
  return (
    <div className={s.win} style={{ left: pos.x, top: pos.y, width: pos.w, height: data.min ? undefined : pos.h, zIndex: z, opacity: data.op }} onPointerDownCapture={front} data-testid="reference-window" data-guide="ref-window">
      <div className={s.head} onPointerDown={dragHead}>
        <Icon name="grip" size="sm" />
        {renaming ? (
          <input className={s.titleInput} autoFocus maxLength={NAME} defaultValue={data.name} onBlur={(e) => rename(e.target.value.trim() || t("references.default"))} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") cancelRename(); }} />
        ) : (
          <span className={s.title} title={t("references.rename")} onDoubleClick={startRename}>{data.name}</span>
        )}
        <input type="range" min={30} max={100} className={s.opacity} title={t("references.opacity")} value={Math.round(data.op * 100)} onChange={(e) => update({ op: Number(e.target.value) / 100 })} />
        <IconButton icon={data.min ? "plus" : "minus"} size="sm" variant="quiet" label={t("references.minimise")} onClick={() => update({ min: !data.min })} />
        <IconButton icon="x" size="sm" variant="quiet" label={t("references.close")} onClick={closeWindow} />
      </div>
      {!data.min && (
        <>
          {data.pdf && data.pdf.pages > 1 && (
            <div className={s.pages} data-testid="ref-pages">
              <IconButton icon="back" size="sm" label={t("references.prevPage")} disabled={data.pdf.page <= 1} onClick={() => showPage(data.pdf!.page - 1)} />
              <Select size="sm" className={s.pageSelect} label={t("references.page")} value={data.pdf.page} onChange={(v) => showPage(Number(v))}>
                {Array.from({ length: data.pdf.pages }, (_, i) => <option key={i} value={i + 1}>{t("references.pageOf", { page: i + 1, pages: data.pdf!.pages })}</option>)}
              </Select>
              <IconButton icon="right" size="sm" label={t("references.nextPage")} disabled={data.pdf.page >= data.pdf.pages} onClick={() => showPage(data.pdf!.page + 1)} />
            </div>
          )}
          <div className={s.bar}>
            <Tb name="pan" title={t("references.pan")} on={data.tool === "pan"} onClick={() => update({ tool: "pan" })} />
            <Tb name="edit" guide="ref-marker" title={t("references.marker")} on={data.tool === "marker"} onClick={() => update({ tool: "marker" })} />
            <Tb name="eraser" title={t("references.eraser")} on={data.tool === "eraser"} onClick={() => update({ tool: "eraser" })} />
            <input type="color" className={s.colour} title={t("references.colour")} value={data.color} onChange={(e) => update({ color: e.target.value })} />
            <Select size="sm" className={s.size} title={t("references.size")} value={data.size} onChange={(v) => update({ size: Number(v) })}>
              {[4, 8, 14, 24, 40].map((n) => <option key={n} value={n}>{`${n}px`}</option>)}
            </Select>
            <Tb name="undo" title={t("references.undo")} onClick={undoMark} />
            {/* what is about the whole photo stands apart, on the right */}
            <span className={s.gap} />
            <Tb name="grid" title={t("references.grid")} on={data.grid} onClick={() => update({ grid: !data.grid })} />
            <Tb name="check" guide="ref-done" title={t("references.done")} on={data.showSt} onClick={() => update({ showSt: !data.showSt })} />
            <Tb name="fit" title={t("references.fit")} onClick={fitPhoto} />
            <Tb name="trash" title={t("references.clear")} onClick={askClear} />
          </div>
          <div ref={body} className={s.body}>
            <canvas ref={canvas} style={{ cursor: data.tool === "pan" ? "grab" : "crosshair" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={leave} onContextMenu={(e) => e.preventDefault()} />
            {!ready && <Async<boolean> data={null} failed={failed} onRetry={retry} errorTitle={t("references.failed")} waiting={<Waiting className={s.waiting} />} className={s.cover}>{() => null}</Async>}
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
