"use client";

import { useTranslations } from "next-intl";
import { OrderButton } from "../common/OrderButton";
import { Button, IconButton, useDevice } from "../kit";
import { CutSelect } from "../common/CutSelect";
import s from "./shopControls.module.css";

/** A fabric to order: a size, then Ordered — or on the list. */
export function FabricToBuyView({ choices, size, onSize, list, onList, onOrder, stacked }: { choices: string[]; size: string; onSize: (v: string) => void; list: boolean; onList: () => void; onOrder: () => void; /** In a fabric's panel: one under another. */ stacked?: boolean }) {
  const t = useTranslations("stash");
  const device = useDevice() === "laptop" ? undefined : "lg";
  if (stacked) return (
    <div className={s.stack}>
      <CutSelect size={device} label={t("pieceToBuy")} value={size} choices={choices} onChange={onSize} testId="piece-size" />
      {list && <Button size={device} icon="list" wide onClick={onList} testId="fabric-list">{t("listPiece")}</Button>}
      <OrderButton size={device} wide amount={`${size.replace("x", " × ")} ${t("cm")}`} onPress={onOrder} />
    </div>
  );
  return (
    <span className={s.buy}>
      <CutSelect className={s.size} label={t("pieceToBuy")} value={size} choices={choices} onChange={onSize} testId="piece-size" />
      {list && <IconButton icon="list" size="sm" label={t("listPiece")} onClick={onList} testId="fabric-list" />}
      <OrderButton size="sm" onPress={onOrder} />
    </span>
  );
}
