"use client";

import { useTranslations } from "next-intl";
import { cx, IconButton, type ButtonSize } from "../kit";
import { OrderButton, type BuyAction } from "./OrderButton";
import s from "./buyButtons.module.css";

/** "Already ordered | bought": the two ways something to get is bought, one shape in two halves; onto the shopping list, before them. */
export function BuyButtons({ onBought, onOrdered, onList, what, size, wide, under, disabled, testIds }: {
  onBought: BuyAction;
  onOrdered: BuyAction;
  onList?: () => void;
  /** The thing's name, for screen readers. */
  what?: string;
  size?: ButtonSize;
  /** As wide as its place. */
  wide?: boolean;
  /** On touch, under a sample of 42: "Already" stands in the middle under it. */
  under?: boolean;
  disabled?: boolean;
  testIds?: { bought?: string; order?: string; list?: string };
}) {
  const t = useTranslations("projectsPage");
  const ts = useTranslations("stash");
  // while one runs the other waits
  const busy = [onBought, onOrdered].some((a) => typeof a !== "function" && (a.busy || a.done));
  const half = (step: "order" | "bought", a: BuyAction, testId?: string) =>
    <OrderButton half step={step} what={what} size={size} wide={wide} disabled={disabled || (busy && typeof a !== "function" && !a.done)} onPress={a} testId={testId} />;
  return (
    <span className={cx(s.buy, under && s.under, wide && s.wide)}>
      {onList && <IconButton icon="list" label={ts("listPiece")} size={size} onClick={onList} disabled={disabled} testId={testIds?.list ?? "fabric-list"} />}
      <span className={s.lead} aria-hidden>{t("already")}</span>
      <span className={s.pair}>{half("order", onOrdered, testIds?.order)}{half("bought", onBought, testIds?.bought)}</span>
    </span>
  );
}
