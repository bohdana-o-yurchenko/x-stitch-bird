"use client";

import { SIZES, type ShareSize } from "@/render/share/types";
import { Modal, ui } from "../common/widgets";
import { AsyncView, Check, cx, Field, Skeleton, Tabs } from "../kit";
import s from "./share.module.css";
import type { ShareVM } from "./useShare";

export function ShareView({ help, onClose, t, size, setSize, keys, missing, asked, setParts, parts, dropped, pictures, canvas, canShare, save, share }: ShareVM & { /** The question about it: a project's picture, or the stats'. */ help: string; onClose: () => void }) {
  return (
    <Modal icon="share" title={t("shareTitle")} help={help} wide onClose={onClose} buttons={[{ label: t("close") }, ...(canShare ? [{ label: t("shareButton"), onClick: share }] : []), { label: t("saveImage"), primary: true, onClick: save }]}>
      <div className={s.shareBox} data-testid="share-dialog">
        {/* the picture on a fixed stage: switching the shape doesn't move anything around it */}
        <div className={s.shareStage}>
          <AsyncView data={pictures} skeleton={<Skeleton className={cx(s.shareWait, size === "square" && s.shareWaitSquare)} />}>{() => <canvas ref={canvas} className={s.shareCanvas} />}</AsyncView>
        </div>
        <div className={s.shareSide}>
          <Field label={t("shareSize")} group>
            <Tabs value={size} onChange={setSize}
              options={(Object.keys(SIZES) as ShareSize[]).map((x) => ({ value: x, label: `${t(`shareSize_${x}`)} ${x === "story" ? "9 : 16" : "1 : 1"}`, testId: `share-size-${x}` }))} />
          </Field>
          <Field label={t("shareShow")} group>
            <div className={s.shareParts}>
              {keys.map((k) => (
                <Check onChange={(v) => setParts({ ...asked, [k]: v })} checked={parts[k]!} disabled={!!missing[k]} hint={missing[k] ? t(missing[k]) : undefined} key={k} testId={`share-part-${k}`}>
                  {t(`sharePart_${k}`)}
                  {/* asked for, but no room in this shape: said on the same line, so nothing moves */}
                  {dropped.includes(k) && <span className={s.shareNoRoom}> · {t("shareNoRoom")}</span>}
                </Check>
              ))}
            </div>
          </Field>
          <p className={ui.hint}>{t("shareHint")}</p>
        </div>
      </div>
    </Modal>
  );
}
