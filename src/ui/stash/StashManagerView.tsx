"use client";

import type { RefObject } from "react";
import { useTranslations } from "next-intl";
import type { BeadStash, ThreadStash } from "@/core/stash/stash";
import type { WantUnit } from "@/core/stash/wants";
import { CODE } from "@/core/text/limits";
import { cx } from "../common/widgets";
import { Icon } from "../common/Icon";
import s from "./stashManager.module.css";
import { Button, controlClass, Tag } from "../kit";

/** Go to a code (the Stash view, by the sort): its amount focused, typed into at once. */
export function GoToView({ code, input, onCode, onGo }: { code: string; input: RefObject<HTMLInputElement | null>; onCode: (v: string) => void; onGo: () => void }) {
  const t = useTranslations("stash");
  return (
    <input ref={input} className={cx(controlClass(), s.goToInput)} maxLength={CODE} value={code} placeholder={t("goToPlaceholder")} aria-label={t("goTo")} title={t("goTo")} inputMode="text" enterKeyHint="go" autoComplete="off" spellCheck={false}
      onChange={(e) => onCode(e.target.value)} onFocus={(e) => e.currentTarget.select()}
      onKeyDown={(e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        onGo();
      }} data-testid="go-to" />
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
  return (
    <div className={s.actions} data-testid="buy-actions">
      {coming && (
        <span className={s.actionsLine}>
          <Tag tone="accent"><Icon name="truck" size={13} />{Object.entries(coming.ordered ?? {}).map(([k, v]) => tp(`unit_${k}`, { n: v })).join(" + ")}</Tag>
          <Button size="sm" onClick={onReceive}>{tp("received")}</Button>
          <Button variant="ghost" size="sm" onClick={onCancel}>{tp("cancelOrder")}</Button>
        </span>
      )}
      <span className={s.actionsLine}>
        {listed
          ? <Button variant="ghost" size="sm" onClick={onUnlist} testId="unlist"><Icon name="cart" size={13} />{t("removeFromList")}</Button>
          : <Button variant="ghost" size="sm" onClick={onList} testId="list"><Icon name="cart" size={13} />{t("addToList")}</Button>}
        <Button variant="ghost" size="sm" onClick={onOrderOne} testId="ordered-one"><Icon name="truck" size={13} />{t("orderedOne", { what: tp(`unit_${unit}`, { n: one }) })}</Button>
      </span>
    </div>
  );
}
