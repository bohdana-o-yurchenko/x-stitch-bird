"use client";

import { useTranslations } from "next-intl";
import type { MirrorFromCentre } from "@/core/transform/wholeChart";
import { Modal, ui } from "../../common/widgets";
import { Check } from "../../kit";
import { useMirrorFromCentre } from "./useSimpleDialogs";

const MIRRORS: [MirrorFromCentre, string][] = [["leftToRight", "mirrorLeftToRight"], ["rightToLeft", "mirrorRightToLeft"], ["topToBottom", "mirrorTopToBottom"], ["bottomToTop", "mirrorBottomToTop"], ["quad", "mirrorQuad"]];

export function MirrorFromCentreDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations("dialogs");
  const { dir, setDir, targetFull, mirror } = useMirrorFromCentre();
  return (
    <Modal icon="mirror" title={t("mirrorTitle")} help="draw#mirror-from-centre" onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("mirror"), primary: true, onClick: mirror }]}>
      {MIRRORS.map(([d, k]) => (
        <Check kind="radio" key={d} name="mirror" checked={dir === d} onChange={() => setDir(d)}>{t(k)}</Check>
      ))}
      {targetFull && <div className={ui.warn}>{t("mirrorTargetFull")}</div>}
    </Modal>
  );
}
