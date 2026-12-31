"use client";

import type { RefObject } from "react";
import { useTranslations } from "next-intl";
import type { BeadStash, ThreadStash } from "@/core/stash/stash";
import type { WantUnit } from "@/core/stash/wants";
import { CODE } from "@/core/text/limits";
import s from "./stashManager.module.css";
import { OrderButton } from "../common/OrderButton";
import { StateCell } from "../common/StateCell";
import { Button, TextField, useDevice } from "../kit";

/** Go to a code (the Stash view, by the sort): its amount focused, typed into at once. */
export function GoToView({ code, input, onCode, onGo }: { code: string; input: RefObject<HTMLInputElement | null>; onCode: (v: string) => void; onGo: () => void }) {
  const t = useTranslations("stash");
  return (
    <TextField ref={input} className={s.goToInput} maxLength={CODE} value={code} placeholder={t("goToPlaceholder")} aria-label={t("goTo")} title={t("goTo")} inputMode="text" enterKeyHint="go" autoComplete="off" spellCheck={false}
      onChange={onCode} onFocus={(e) => e.currentTarget.select()}
      onKeyDown={(e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        onGo();
      }} testId="go-to" />
  );
}

/**
 * Buying a colour, in its panel (BACKLOG B61): on the shopping list or off it, ordered; what's on its way — received
 * or cancelled.
 */
export function BuyActionsView({ unit, one, listed, coming, onReceive, onCancel, onUnlist, onList, onOrderOne }: {
  unit: WantUnit; one: number; listed: boolean; coming: ThreadStash | BeadStash | undefined;
  onReceive: () => void; onCancel: () => void; onUnlist: () => void; onList: () => void; onOrderOne: () => void;
}) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const size = useDevice() === "laptop" ? undefined : "lg";
  return (
    <div className={s.actions} data-testid="buy-actions">
      {coming && (
        <>
          <div className={s.way}>
            <StateCell kind="way">{t("onItsWay", { what: Object.entries(coming.ordered ?? {}).map(([k, v]) => tp(`unit_${k}`, { n: v })).join(" + ") })}</StateCell>
            <OrderButton step="got" size={size} wide onPress={onReceive} />
          </div>
          <Button icon="x" testId="cancel-order" size={size} wide onClick={onCancel}>{tp("cancelOrder")}</Button>
        </>
      )}
      {listed
        ? <Button icon="unlist" size={size} wide onClick={onUnlist} testId="unlist">{t("removeFromList")}</Button>
        : <Button icon="list" size={size} wide onClick={onList} testId="list">{t("addToListShort")}</Button>}
      <OrderButton amount={tp(`unit_${unit}`, { n: one })} more={!!coming} size={size} wide onPress={onOrderOne} testId="ordered-one" />
    </div>
  );
}
