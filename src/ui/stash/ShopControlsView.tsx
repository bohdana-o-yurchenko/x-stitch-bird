"use client";

import { useTranslations } from "next-intl";
import { BuyButtons } from "../common/BuyButtons";
import { CutSelect } from "../common/CutSelect";
import s from "./shopControls.module.css";

/** A fabric to order: a size, then Ordered — or on the list. */
export function FabricToBuyView({ choices, size, onSize, list, onList, onOrder }: { choices: string[]; size: string; onSize: (v: string) => void; list: boolean; onList: () => void; onOrder: () => void }) {
  const t = useTranslations("stash");
  return (
    <span className={s.buy}>
      <CutSelect className={s.size} label={t("pieceToBuy")} value={size} choices={choices} onChange={onSize} testId="piece-size" />
      <BuyButtons look="get" onList={list ? onList : undefined} onOrdered={onOrder} />
    </span>
  );
}
