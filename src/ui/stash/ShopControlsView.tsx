"use client";

import { useTranslations } from "next-intl";
import { OrderButton } from "../common/OrderButton";
import { IconButton } from "../kit";
import { CutSelect } from "../common/CutSelect";
import s from "./shopControls.module.css";

/** A fabric to order: a size, then Ordered — or on the list. */
export function FabricToBuyView({ choices, size, onSize, list, onList, onOrder }: { choices: string[]; size: string; onSize: (v: string) => void; list: boolean; onList: () => void; onOrder: () => void }) {
  const t = useTranslations("stash");
  return (
    <span className={s.buy}>
      <CutSelect className={s.size} label={t("pieceToBuy")} value={size} choices={choices} onChange={onSize} testId="piece-size" />
      {list && <IconButton icon="list" size="sm" label={t("listPiece")} onClick={onList} testId="fabric-list" />}
      <OrderButton size="sm" onPress={onOrder} />
    </span>
  );
}
