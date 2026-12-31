"use client";

import { SIZES, type ShareSize } from "@/render/share/types";
import { Async } from "../common/Async";
import { Modal } from "../common/widgets";
import { Card, Check, cx, Tabs, Waiting } from "../kit";
import s from "./share.module.css";
import type { ShareVM } from "./useShare";

export function ShareView({ help, onClose, t, size, setSize, keys, missing, asked, setParts, parts, dropped, pictures, failed, retry, canvas, canShare, save, share }: ShareVM & { /** The question about it: a project's picture, or the stats'. */ help: string; onClose: () => void }) {
  return (
    <Modal icon="share" testId="share-picture" title={t("shareTitle")} help={help} wide onClose={onClose} buttons={[{ label: t("close") }, ...(canShare ? [{ label: t("shareButton"), testId: "share-send", onClick: share, disabled: failed }] : []), { label: t("saveImage"), primary: true, onClick: save, disabled: failed }]}>
      <div className={s.shareBox} data-testid="share-dialog">
        {/* the picture on a fixed stage: switching the shape doesn't move anything around it */}
        <div className={s.shareStage}>
          <Async data={pictures} failed={failed} onRetry={retry} errorTitle={t("shareFailed")} errorHint={t("shareFailedHint")} errorTestId="share-failed" waiting={<Waiting className={cx(s.shareWait, size === "square" && s.shareWaitSquare)} />}>{() => <canvas ref={canvas} className={s.shareCanvas} />}</Async>
        </div>
        <div className={s.shareSide}>
          <Card block icon="ruler" title={t("shareSize")}>
            <Tabs label={t("shareSize")} value={size} onChange={setSize}
              options={(Object.keys(SIZES) as ShareSize[]).map((x) => ({ value: x, label: `${t(`shareSize_${x}`)} ${x === "story" ? "9 : 16" : "1 : 1"}`, testId: `share-size-${x}` }))} />
          </Card>
          <Card block icon="eye" title={t("shareShow")}>
            <div className={s.shareParts}>
              {keys.map((k) => {
                // asked for, but no room in this shape: off, and said under it
                const noRoom = dropped.includes(k);
                return (
                  <Check onChange={(v) => setParts({ ...asked, [k]: v })} checked={parts[k]! && !noRoom} disabled={!!missing[k]}
                    hint={missing[k] ? t(missing[k]) : noRoom ? t("shareNoRoom") : undefined} key={k} testId={`share-part-${k}`}>
                    {t(`sharePart_${k}`)}
                  </Check>
                );
              })}
            </div>
          </Card>
          <p className={s.shareHint}>{t("shareHint")}</p>
        </div>
      </div>
    </Modal>
  );
}
