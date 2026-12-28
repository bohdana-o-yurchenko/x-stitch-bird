"use client";

import { useTranslations } from "next-intl";
import type { MirrorFromCentre } from "@/core/transform/wholeChart";
import { Modal } from "../../common/widgets";
import { Check, Notice } from "../../kit";
import s from "./simple.module.css";

const MIRRORS: [MirrorFromCentre, string][] = [["leftToRight", "mirrorLeftToRight"], ["rightToLeft", "mirrorRightToLeft"], ["topToBottom", "mirrorTopToBottom"], ["bottomToTop", "mirrorBottomToTop"], ["quad", "mirrorQuad"]];

/** What is kept (dark) and what it lands on: x, y, width, height on a 24 square. */
const KEPT: Record<MirrorFromCentre, [number, number, number, number]> = {
  leftToRight: [0, 0, 12, 24], rightToLeft: [12, 0, 12, 24], topToBottom: [0, 0, 24, 12], bottomToTop: [0, 12, 24, 12], quad: [0, 0, 12, 12],
};

function Sign({ dir }: { dir: MirrorFromCentre }) {
  const [x, y, width, height] = KEPT[dir];
  return (
    <svg className={s.sign} viewBox="0 0 24 24" aria-hidden>
      <rect className={s.rest} width="24" height="24" />
      <rect className={s.kept} x={x} y={y} width={width} height={height} />
      {width < 24 && <line className={s.axis} x1="12" y1="0" x2="12" y2="24" />}
      {height < 24 && <line className={s.axis} x1="0" y1="12" x2="24" y2="12" />}
    </svg>
  );
}

export function MirrorFromView({ dir, setDir, targetFull, mirror, onClose }: {
  dir: MirrorFromCentre;
  setDir: (d: MirrorFromCentre) => void;
  /** Where it lands already has stitches. */
  targetFull: boolean;
  mirror: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("dialogs");
  return (
    <Modal icon="mirror" title={t("mirrorTitle")} help="draw#mirror-from-centre" onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("mirror"), primary: true, onClick: mirror }]}>
      <div className={s.choices}>
        {MIRRORS.map(([d, k]) => (
          <Check kind="radio" tile key={d} name="mirror" checked={dir === d} onChange={() => setDir(d)} picture={<Sign dir={d} />}>{t(k)}</Check>
        ))}
      </div>
      {targetFull && <Notice size="sm">{t(dir === "quad" ? "mirrorRestFull" : "mirrorTargetFull")}</Notice>}
    </Modal>
  );
}
