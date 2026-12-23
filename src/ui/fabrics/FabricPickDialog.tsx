"use client";

import { useTranslations } from "next-intl";
import { FabricPicker } from "../common/FabricPicker";
import { Modal } from "../common/widgets";
import { useFabricPick, type PickedFabric } from "./useFabricPick";

/**
 * Pick the real fabric a pattern is meant for (SPEC §15.69): the makers' fabrics and your own, searched, by maker and
 * type; on evenweave and linen, over one thread or two. Fabrics of the pattern's count come first.
 */
export function FabricPickDialog({ count, current, onPick, onClose }: { count: number; current?: string; onPick: (p: PickedFabric) => void; onClose: () => void }) {
  const t = useTranslations("fabricsPage");
  const { pick, ...picker } = useFabricPick({ count, onPick });
  return (
    <Modal title={t("pickTitle")} wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("use"), primary: true, disabled: !picker.picked, onClick: pick }]}>
      <FabricPicker {...picker} current={current} />
    </Modal>
  );
}
