"use client";

import { SIZES, type ShareSize } from "@/render/share/types";
import { Modal, ui } from "../common/widgets";
import { AsyncView, ButtonGroup, Checkbox, Field, GroupItem, Skeleton, cx } from "../kit";
import s from "./share.module.css";
import type { ShareVM } from "./useShare";

export function ShareView({ help, onClose, t, size, setSize, keys, missing, asked, setParts, parts, dropped, pictures, canvas, canShare, save, share }: ShareVM & { /** The question about it: a project's picture, or the stats'. */ help: string; onClose: () => void }) {
  return (
    <Modal title={t("shareTitle")} help={help} wide onClose={onClose} buttons={[{ label: t("close") }, ...(canShare ? [{ label: t("shareButton"), onClick: share }] : []), { label: t("saveImage"), primary: true, onClick: save }]}>
      <div className={s.shareBox} data-testid="share-dialog">
        {/* the picture on a fixed stage: switching the shape doesn't move anything around it */}
        <div className={s.shareStage}>
          <AsyncView data={pictures} skeleton={<Skeleton className={cx(s.shareWait, size === "square" && s.shareWaitSquare)} />}>{() => <canvas ref={canvas} className={s.shareCanvas} />}</AsyncView>
        </div>
        <div className={s.shareSide}>
          <Field label={t("shareSize")} size="md" group>
            {() => (
              <ButtonGroup look="card" label={t("shareSize")} className={s.shareSizes}>
                {(Object.keys(SIZES) as ShareSize[]).map((x) => (
                  <GroupItem key={x} on={size === x} onClick={() => setSize(x)} testId={`share-size-${x}`}>
                    <span className={s.shareSizeOpt}>
                      <span className={cx(s.shareGlyph, x === "square" && s.shareGlyphSquare)} aria-hidden="true" />
                      <span>{t(`shareSize_${x}`)}</span>
                      <small>{x === "story" ? "9 : 16" : "1 : 1"}</small>
                    </span>
                  </GroupItem>
                ))}
              </ButtonGroup>
            )}
          </Field>
          <Field label={t("shareShow")} size="md" group>
            {() => (
              <div className={s.shareParts}>
                {keys.map((k) => (
                  <Checkbox onChange={(v) => setParts({ ...asked, [k]: v })} checked={parts[k]!} disabled={!!missing[k]} hint={missing[k] ? t(missing[k]) : undefined} key={k} testId={`share-part-${k}`}>
                    {t(`sharePart_${k}`)}
                    {/* asked for, but no room in this shape: said on the same line, so nothing moves */}
                    {dropped.includes(k) && <span className={s.shareNoRoom}> · {t("shareNoRoom")}</span>}
                  </Checkbox>
                ))}
              </div>
            )}
          </Field>
          <p className={ui.hint}>{t("shareHint")}</p>
        </div>
      </div>
    </Modal>
  );
}
