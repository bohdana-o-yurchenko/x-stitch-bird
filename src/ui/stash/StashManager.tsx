"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { Held } from "@/core/projects/plan";
import type { BeadStash, StashItem, ThreadStash } from "@/core/stash/stash";
import { wantId, wantUnitOf, type WantUnit } from "@/core/stash/wants";
import { cancelOrderOf, getColour, receiveOrders, unwant, wantColour } from "@/editor/orders";
import { stashStore } from "@/editor/stash";
import { useChange } from "../projects/changes";
import { Dropdown, cx, ui } from "../common/widgets";
import { Icon } from "../common/Icon";
import { showToast } from "../common/PageToast";
import { StashControls } from "./StashControls";
import { forget, goTo, undoAll, useSitting } from "./sitting";
import { useWants } from "./useWants";
import s from "./stashManager.module.css";

/*
 * The Stash manager (BACKLOG B61): Floss' and Beads' list as one amount field per colour, for typing a whole stash in
 * one sitting — a number and Enter, the next row; "Go to" a number when the box isn't in order. Each field is saved
 * as typed (a ✓ on the row, no toasts); Ctrl+Z takes back the last one, and the sitting's changes can all go back.
 */

/** What's on its way of a colour, as a chip that opens Received · Cancel (read-only: just the chip). */
export function ComingChip({ coming, label, canEdit }: { coming: ThreadStash | BeadStash; label: string; canEdit: boolean }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const run = useChange();
  const what = Object.entries(coming.ordered ?? {}).map(([k, v]) => tp(`unit_${k}`, { n: v })).join(" + ");
  const chip = <span className={cx(s.chip, s.chipComing)}><Icon name="truck" size={13} />{what}</span>;
  if (!canEdit) return chip;
  return (
    <Dropdown className={s.chipMenu} title={t("comingTitle", { colour: label })} testId="coming-chip" label={chip}
      items={[
        { label: tp("received"), onClick: () => void run(() => receiveOrders([coming.id]), () => tp("receivedToast", { colour: label })) },
        { label: tp("cancelOrder"), onClick: () => void run(() => cancelOrderOf(coming.id), () => tp("cancelledToast", { colour: label })) },
      ]} />
  );
}

/** A colour's row in the Stash view: its − and +, the amount between them typed into, and what's on its way. */
export function ManagerRow({ entry, kind, items, held, missing = 0, canEdit }: { entry: ColorEntry; kind: "thread" | "bead"; items: readonly StashItem[]; held: Held | undefined; missing?: number; canEdit: boolean }) {
  const coming = items.find((i) => i.what !== "fabric" && i.ordered) as ThreadStash | BeadStash | undefined;
  return (
    <div className={s.row} data-testid="manager-row">
      <StashControls entry={entry} kind={kind} items={items} held={held} missing={missing} canEdit={canEdit} typed />
      {coming && <span className={s.chips}><ComingChip coming={coming} label={`${entry.brand} ${entry.code}`} canEdit={canEdit} /></span>}
    </div>
  );
}

/**
 * Above the list: Go to (a number, Enter: into its field), how to type, and the sitting's changes with Undo all.
 * `codes`: the list's colours, to find a number in.
 */
export function ManagerBar({ kind, shown, onMissing }: { kind: "thread" | "bead"; shown: readonly { entry: ColorEntry }[]; onMissing?: (code: string) => void }) {
  const t = useTranslations("stash");
  const changed = useSitting();
  const [code, setCode] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    goTo.input = input.current;
    return () => {
      goTo.input = null;
      forget();
    };
  }, [kind]);
  const go = () => {
    const q = code.trim().toLowerCase();
    if (!q) return;
    const hit = shown.find((i) => i.entry.code.toLowerCase() === q) ?? shown.find((i) => i.entry.code.toLowerCase().startsWith(q));
    if (!hit) {
      onMissing?.(code.trim());
      showToast(t("goToNone", { code: code.trim() }));
      return;
    }
    const field = document.querySelector<HTMLInputElement>(`input[data-ref="${CSS.escape(hit.entry.id)}"]`);
    if (!field) return;
    field.scrollIntoView({ block: "center" });
    goTo.from = field.dataset.amount ?? null;
    field.focus();
  };
  return (
    <div className={s.bar} data-testid="manager-bar">
      <label className={s.goTo}>
        <span>{t("goTo")}</span>
        <input ref={input} className={cx(ui.input, s.goToInput)} value={code} placeholder={t("goToPlaceholder")} inputMode="text" enterKeyHint="go" autoComplete="off" spellCheck={false}
          onChange={(e) => setCode(e.target.value)} onFocus={(e) => e.currentTarget.select()}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            go();
          }} data-testid="go-to" />
      </label>
      <span className={s.hint}>{t(kind === "thread" ? "managerHint" : "managerHintBeads")}</span>
      {changed > 0 && (
        <span className={s.sitting} data-testid="sitting">
          {t("sittingChanged", { n: changed })}
          <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => void undoAll().then((ok) => !ok && showToast(t("notSaved")))}>{t("undoAll")}</button>
        </span>
      )}
    </div>
  );
}

/**
 * Buying a colour, in its panel (BACKLOG B61): on the shopping list or off it, ordered; what's on its way — received
 * or cancelled.
 */
export function BuyActions({ entry, kind }: { entry: ColorEntry; kind: "thread" | "bead" }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const run = useChange();
  const wants = useWants();
  const items = useSyncExternalStore(stashStore.subscribe, stashStore.get, stashStore.get).items;
  const label = `${entry.brand} ${entry.code}`;
  const e = libraryColor(entry.id) ?? entry;
  const unit: WantUnit = wantUnitOf(kind, e);
  const one = unit === "loose" ? 10 : unit === "grams" ? 5 : 1;
  const listed = wants.items?.get(wantId(entry.id));
  const coming = [...(items?.values() ?? [])].find((i) => i.ref === entry.id && i.what === kind && i.ordered) as ThreadStash | BeadStash | undefined;
  return (
    <div className={s.actions} data-testid="buy-actions">
      {coming && (
        <span className={s.actionsLine}>
          <span className={cx(s.chip, s.chipComing)}><Icon name="truck" size={13} />{Object.entries(coming.ordered ?? {}).map(([k, v]) => tp(`unit_${k}`, { n: v })).join(" + ")}</span>
          <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => void run(() => receiveOrders([coming.id]), () => tp("receivedToast", { colour: label }))}>{tp("received")}</button>
          <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => void run(() => cancelOrderOf(coming.id), () => tp("cancelledToast", { colour: label }))}>{tp("cancelOrder")}</button>
        </span>
      )}
      <span className={s.actionsLine}>
        {listed
          ? <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => void run(() => unwant(listed.id), () => t("unlistedToast", { colour: label }))} data-testid="unlist"><Icon name="cart" size={13} />{t("removeFromList")}</button>
          : <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => void run(() => wantColour(entry.id, kind, unit, one), () => t("listedToast", { colour: label }))} data-testid="list"><Icon name="cart" size={13} />{t("addToList")}</button>}
        <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => void run(() => getColour("order", entry.id, kind, { [unit]: one }), () => tp("orderedToast", { what: tp(`unit_${unit}`, { n: one }), colour: label }))} data-testid="ordered-one"><Icon name="truck" size={13} />{t("orderedOne", { what: tp(`unit_${unit}`, { n: one }) })}</button>
      </span>
    </div>
  );
}
