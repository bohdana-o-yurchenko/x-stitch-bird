"use client";

import { useTranslations } from "next-intl";
import { Modal, ui } from "../../common/widgets";
import { Field, NumberField } from "../../kit";
import { useExtendCanvas } from "./useSimpleDialogs";

export function ExtendCanvasDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations("dialogs");
  const { m, set, extend } = useExtendCanvas();
  return (
    <Modal icon="fit" title={t("extendTitle")} help="start#size" onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("extend"), primary: true, onClick: extend }]}>
      <div className={ui.grid2}>
        {(["left", "right", "top", "bottom"] as const).map((side) => (
          <Field label={t(side)} key={side}><NumberField min={0} max={200} value={m[side]} onChange={(v) => set({ ...m, [side]: Math.max(0, Number(v) || 0) })} /></Field>
        ))}
      </div>
    </Modal>
  );
}
