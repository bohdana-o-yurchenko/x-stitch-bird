"use client";

import { useConfirmFirst, type RowButton } from "./useConfirmFirst";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import { cutChoices, cutsFor, unitSize } from "@/core/stash/shop";
import { colourOrderRows, fabricOrderRows, type ColourOrderRow, type FabricOrderRow, type FabricStock, type Stock } from "@/core/stash/views";
import { WANT_STEP, type Want, type WantUnit } from "@/core/stash/wants";
import { useBuyStepper, type BuyStepper } from "../common/useBuyStepper";
import { useCopyText } from "../common/useCopyCode";
import type { IconName } from "../kit";
import { useAmounts } from "./useStockWords";
import { useOrders } from "./useOrders";

/*
 * The Ordering view (tables redesign): what's still to order and what's on its way, as ready rows. Layout:
 * OrderingView; which rows there are: core/stash/views.
 */

export interface OrderItem {
  id: string;
  code: string;
  name: string;
  hex: string | null;
  round?: boolean;
  /** A fabric: its sample is cloth. */
  cloth?: boolean;
  /** Said in the copied list and toasts ("DMC 310"). */
  label: string;
  /** The stash entries' note. */
  note?: string;
}

export interface OrderRowVM {
  key: string;
  section: "todo" | "way";
  item: OrderItem;
  dot: "miss" | "way" | "listed";
  line1: string;
  /** The quiet words under it: what needs it, what the order leaves over. */
  line2: string;
  stepper?: Omit<BuyStepper, "unit"> & { unit?: string };
  size?: { value: string; choices: string[]; onChange: (v: string) => void };
  /** Ordered / Received. */
  buttons: { order?: RowButton; receive?: RowButton };
  menu: { label: string; testId?: string; icon: IconName; danger?: boolean; onClick: () => void }[];
}

/** "needs 12 m for «Storks»": the parts that are there. */
const words = (...parts: string[]) => parts.filter(Boolean).join(" ");

/** An order's amount being changed. */
interface Change {
  title: string;
  unit: string;
  value: string;
  onValue: (v: string) => void;
  ok: boolean;
  save: () => Promise<unknown>;
  close: () => void;
}

export interface OrderingVM {
  rows: OrderRowVM[];
  todo: number;
  way: number;
  footTodo: string;
  footWay: string;
  copy: () => void;
  change: Change | null;
}

function useFor() {
  const t = useTranslations("stash");
  return (names: string[]) => (names.length ? t("forNames", { names: `«${names[0]}»` }) + (names.length > 1 ? ` +${names.length - 1}` : "") : "");
}

export function useColourOrdering(kind: "thread" | "bead", items: readonly OrderItem[], stocks: ReadonlyMap<string, Stock>, wants: ReadonlyMap<string, Want> | null): OrderingVM {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const buying = useBuyStepper();
  const orders = useOrders();
  const button = useConfirmFirst();
  const say = useAmounts();
  const forWhom = useFor();
  const copy = useCopyText();
  const [changing, setChanging] = useState<{ row: ColourOrderRow; unit: WantUnit; value: string; label: string } | null>(null);
  const byId = new Map(items.map((i) => [i.id, i]));
  const look = (ref: string) => libraryColor(ref) ?? undefined;
  const data = colourOrderRows(kind, items.map((i) => i.id), stocks, wants, look);
  const rows = data.map((r): OrderRowVM => {
    const item = byId.get(r.ref)!, { stock: s, unit } = r, label = item.label;
    if (r.section === "way") {
      const covers = s.need > 0 && s.have < s.need && s.have + s.coming >= s.need;
      const amount = say.ordered(kind, s);
      return {
        key: `way:${r.ref}`, section: "way", item, dot: "way", line1: t("wayLine", { a: amount }),
        line2: [forWhom(s.projects), covers ? t("covers", { a: say.measure(kind, s.need - s.have) }) : ""].filter(Boolean).join("; "),
        buttons: { receive: button(`way:${r.ref}`, () => orders.receive(s.orderIds, () => tp("receivedToast", { colour: label }))) },
        menu: [
          ...Object.entries(s.ordered).slice(0, 1).map(([u, n]) => ({ label: t("changeAmount"), testId: "ordered-change", icon: "edit" as const, onClick: () => setChanging({ row: r, unit: u as WantUnit, value: String(n), label }) })),
          { label: tp("cancelOrder"), testId: "ordered-cancel", icon: "x", danger: true, onClick: () => void orders.cancelAll(s.orderIds, () => tp("cancelledToast", { colour: label })) },
        ],
      };
    }
    const size = unitSize(unit, look(r.ref));
    const shopped = (n: number) => say.shop(unit, Math.ceil(n / size - 1e-9));
    const whole = unit === "skeins" || unit === "packs";
    const spare = !r.n || !size ? "" : r.spare > 0 ? t("orderSpare", { a: say.measure(kind, r.spare) }) : t("orderNone");
    const need = say.measure(kind, s.need);
    return {
      key: `todo:${r.ref}`, section: "todo", item, dot: r.byHand ? "listed" : "miss",
      line1: r.byHand ? t("onListLine") : whole && size ? t("missingEq", { a: say.measure(kind, r.missing), b: shopped(r.missing) }) : t("missingOne", { a: say.measure(kind, r.missing) }),
      line2: r.byHand ? t("byHand") : [words(t("needsLow", { a: need }), forWhom(s.projects), s.coming ? t("afterWay", { a: say.ordered(kind, s) }) : ""), spare].filter(Boolean).join(", "),
      // skeins, packs, beads are said in the row's words; grams only here
      stepper: { ...buying({ n: r.n, unit, step: WANT_STEP[unit], label, onChange: (n) => {
        if (n > 0) void orders.wantColour(r.ref, kind, unit, n, () => t("listedToast", { colour: label }));
        else if (r.listed) void orders.unwant(`want:${r.ref}`, () => t("unlistedToast", { colour: label }));
      } }), ...(unit === "grams" ? {} : { unit: undefined }) },
      buttons: { order: button(`todo:${r.ref}`, () => orders.getColour("order", r.ref, kind, { [unit]: r.n }, () => tp("orderedToast", { what: say.shop(unit, r.n), colour: label }))) },
      menu: r.byHand ? [{ label: t("removeFromList"), testId: "to-buy-unlist", icon: "unlist", onClick: () => void orders.unwant(`want:${r.ref}`, () => t("unlistedToast", { colour: label })) }] : [],
    };
  });
  const todo = data.filter((r) => r.section === "todo"), way = data.length - todo.length;
  const sums = new Map<WantUnit, number>();
  for (const r of todo) sums.set(r.unit, (sums.get(r.unit) ?? 0) + r.n);
  const n = Number((changing?.value ?? "").replace(",", "."));
  return {
    rows, todo: todo.length, way,
    footTodo: [t("footTodo", { n: todo.length }), ...[...sums].map(([u, x]) => say.shop(u, x))].join(", "),
    footWay: t("footWay", { n: way }),
    copy: () => copy(todo.map((r) => `${byId.get(r.ref)!.code} ×${r.n}`).join(", ")),
    change: changing && {
      title: t("changeTitle", { colour: changing.label }), unit: t(`unit_${changing.unit}`), value: changing.value, ok: Number.isFinite(n) && n > 0 && n <= 9999,
      onValue: (value) => setChanging({ ...changing, value }),
      save: () => orders.change(changing.row.ref, kind, changing.unit, n, () => tp("orderedToast", { what: say.shop(changing.unit, n), colour: changing.label })),
      close: () => setChanging(null),
    },
  };
}

export function useFabricOrdering(items: readonly OrderItem[], stocks: ReadonlyMap<string, FabricStock>, wants: ReadonlyMap<string, Want> | null): OrderingVM {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const orders = useOrders();
  const button = useConfirmFirst();
  const forWhom = useFor();
  const copy = useCopyText();
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const byId = new Map(items.map((i) => [i.id, i]));
  const data = fabricOrderRows(items.map((i) => i.id), stocks, wants);
  const pieces = (n: number) => t("badgePieces", { n });
  const sizeOf = (r: Extract<FabricOrderRow, { section: "todo" }>) => {
    const first = r.want ?? r.stock.lacking[0]!;
    const fit = r.want ? `${r.want.w}x${r.want.h}` : cutsFor(first.w, first.h)[0]!;
    return { value: sizes[r.key] ?? fit, choices: cutChoices(fit) };
  };
  const rows = data.map((r): OrderRowVM => {
    const item = { ...byId.get(r.ref)!, cloth: true }, s = r.stock, label = item.label;
    if (r.section === "way") {
      const n = s.orderIds.length;
      return {
        key: r.key, section: "way", item, dot: "way", line1: t("wayLine", { a: pieces(n) }),
        line2: [forWhom(s.projects), s.coming && s.have < s.need && s.have + s.coming >= s.need ? t("covers", { a: pieces(s.need - s.have) }) : ""].filter(Boolean).join("; "),
        buttons: { receive: button(r.key, () => orders.receive(s.orderIds, () => tp("receivedToast", { colour: label }))) },
        menu: [{ label: tp("cancelOrder"), testId: "ordered-cancel", icon: "x", danger: true, onClick: () => void orders.cancelAll(s.orderIds, () => tp("cancelledToast", { colour: label })) }],
      };
    }
    const size = sizeOf(r);
    const [w, h] = size.value.split("x").map(Number) as [number, number];
    const first = r.stock.lacking[0];
    const what = `${w} × ${h} ${t("cm")}`;
    return {
      key: r.key, section: "todo", item, dot: r.want ? "listed" : "miss",
      line1: r.want ? t("onListLine") : t("missingOne", { a: pieces(s.lacking.length) }),
      line2: r.want ? t("byHand") : [words(t("needsLow", { a: t("piece", { w: Math.ceil(first!.w), h: Math.ceil(first!.h) }) }), forWhom(s.lacking.map((l) => l.name))), s.smallComing ? t("smallWay") : ""].filter(Boolean).join(", "),
      size: { ...size, onChange: (v) => setSizes((all) => ({ ...all, [r.key]: v })) },
      buttons: { order: button(r.key, () => orders.getFabric("order", r.want ? null : first!.project, r.ref, w, h, () => tp("orderedToast", { what, colour: label }), r.want?.id)) },
      menu: r.want ? [{ label: t("removeFromList"), testId: "to-buy-unlist", icon: "unlist", onClick: () => void orders.unwant(r.want!.id, () => t("unlistedToast", { colour: label })) }] : [],
    };
  });
  const todo = data.filter((r): r is Extract<FabricOrderRow, { section: "todo" }> => r.section === "todo");
  const total = todo.reduce((n, r) => n + (r.want ? 1 : r.stock.lacking.length), 0);
  return {
    rows, todo: todo.length, way: data.length - todo.length,
    footTodo: [t("footTodo", { n: todo.length }), pieces(total)].join(", "),
    footWay: t("footWay", { n: data.length - todo.length }),
    copy: () => copy(todo.map((r) => `${byId.get(r.ref)!.label} ${sizeOf(r).value.replace("x", "×")} ×${r.want ? 1 : r.stock.lacking.length}`).join(", ")),
    change: null,
  };
}
