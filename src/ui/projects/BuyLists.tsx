"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import type { Plan, ProjectPlan, ToBuy } from "@/core/projects/plan";
import { beadUnit, DEFAULT_PRECIOSA_SIZE, PRECIOSA_SIZES, type BeadStash, type StashItem, type ThreadStash } from "@/core/stash/stash";
import { cancelOrderOf, onItsWay, orderColour, receiveOrders, type OrderAmount } from "@/editor/orders";
import { copyText, downloadFile } from "@/platform/files";
import { BuyTable } from "../common/BuyTable";
import { Dropdown, cx, ui } from "../common/widgets";
import home from "../home/home.module.css";
import { useChange, useFlash } from "./changes";
import { Card } from "./Card";
import s from "./projects.module.css";

const one = (n: number) => Math.round(n * 10) / 10;

/**
 * What to buy (SPEC §15.72–15.73) as the Totals section's tables — floss, beads, fabric — each colour with
 * *Замовлено…*: the amount ordered (preset to what's to buy) goes *on its way*; ordered from one project's list it's
 * pinned to that project. Then *On its way*: each with *Отримано* (into the stash), *Усе отримано*, ⋯ cancel. Copy and
 * CSV of what's to buy.
 */
export function BuyLists({ toBuy, plan, project, stash, names, fileName, hint = true }: {
  toBuy: ToBuy;
  plan: Plan;
  /** The list is this project's: orders are pinned to it, and only its colours show on their way. */
  project?: ProjectPlan;
  stash: ReadonlyMap<string, StashItem> | null;
  names?: ReadonlyMap<string, string>;
  fileName: string;
  /** Say what ordering and receiving do (the page says it itself otherwise). */
  hint?: boolean;
}) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  const flash = useFlash();
  const ts = useTranslations("stash");
  const WORD = { skeins: "skein", metres: "metre", packs: "pack", loose: "bead", grams: "grams" } as const;
  /** What's on its way, in words: "2 мотки", "1 пакет", "10 г". */
  const orderedText = (i: ThreadStash | BeadStash) => Object.entries(i.ordered ?? {}).filter(([, n]) => n).map(([k, n]) => ts(`amount_${WORD[k as keyof typeof WORD]}`, { n })).join(" · ");
  const [copied, setCopied] = useState(false);
  const [ordering, setOrdering] = useState<string | null>(null);
  const forWhom = (ids: string[]) => (names && names.size > 1 ? ids.map((id) => names.get(id)).filter(Boolean).join(", ") : undefined);
  const colourName = (ref: string) => {
    const e = libraryColor(ref);
    if (e) return { label: `${e.brand} ${e.code}`, hex: e.hex, name: e.name, round: e.kind === "bead" };
    for (const pp of plan.projects) for (const l of [...pp.threads, ...pp.beads]) if (l.need.ref === ref) return { label: `${l.need.brand} ${l.need.code}`, hex: l.need.hex, name: l.need.name, round: "beads" in l.need };
    return { label: ref, hex: "#CCCCCC", name: "", round: false };
  };
  const shortOf = (ref: string) => project ? ([...project.threads, ...project.beads].find((l) => l.need.ref === ref)?.short ?? 0) : 0;
  const order = (ref: string, kind: "thread" | "bead", a: OrderAmount, said: string) =>
    void run(() => orderColour(ref, kind, a, project ? { id: project.project.id, short: shortOf(ref) } : undefined),
      () => t("orderedToast", { what: said, colour: colourName(ref).label }), { smooth: true }).then(() => setOrdering(null));

  const projectRefs = project ? new Set([...project.threads, ...project.beads].map((l) => l.need.ref)) : null;
  const coming = onItsWay(stash).filter((i) => !projectRefs || projectRefs.has(i.ref));
  const pinnedTo = (ref: string) => plan.projects.filter((p) => (p.project.pins?.[ref] ?? 0) > 0).map((p) => p.project.name);
  const nothing = !toBuy.threads.length && !toBuy.beads.length && !toBuy.fabrics.length;

  const lines = [
    ...toBuy.threads.map((x) => [`${x.need.brand} ${x.need.code}`, x.need.name, t("skeinsN", { n: x.skeins }), t("shortM", { n: x.metres })]),
    ...toBuy.beads.map((x) => [`${x.need.brand} ${x.need.code}`, x.need.name, x.packs ? t("packsN", { n: x.packs }) : t("beadsN", { n: x.beads }), ""]),
    ...toBuy.fabrics.map((x) => [x.need.name ?? t("fabric"), "", t("fabricCut", { w: Math.ceil(x.need.w), h: Math.ceil(x.need.h), count: x.need.count }), ""]),
  ];
  const text = lines.map((l) => l.filter(Boolean).join(" — ")).join("\n");
  const csv = lines.map((l) => l.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
  const orderButton = (ref: string) => <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => setOrdering(ordering === ref ? null : ref)} data-testid="order">{t("ordered")}</button>;
  const flashed = (ref: string) => [...flash].some((k) => k.endsWith(`|${ref}`));

  return (
    <div className={s.buyLists} data-testid="to-buy">
      {nothing ? <p className={ui.hint}>{t("nothingToBuy")}</p> : (
        <>
          <div className={s.buyBar}>
            {hint && <span className={ui.hint}>{t("buyBarHint")}</span>}
            <span className={s.spacerFlex} />
            <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => void copyText(text).then(setCopied)}>{copied ? t("copied") : t("copy")}</button>
            <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => downloadFile(`${fileName}.csv`, new Blob([csv], { type: "text/csv" }))}>{t("csv")}</button>
          </div>
          {toBuy.threads.length > 0 && (
            <Card title={t("floss")} meta={t("coloursN", { n: toBuy.threads.length })} flush>
            <BuyTable testId="buy-floss" className={s.cardTable} head={[t("colour"), t("short_m"), t("skeins"), ""]}
              rows={toBuy.threads.map((x) => ({
                key: x.need.ref, hex: x.need.hex, label: `${x.need.brand} ${x.need.code}`, title: x.need.name, note: forWhom(x.projects), className: cx(flashed(x.need.ref) && s.flash),
                cells: [one(x.metres).toLocaleString(), <b key="s">{x.skeins}</b>, orderButton(x.need.ref)],
                after: ordering === x.need.ref && <OrderStepper kind="thread" preset={{ skeins: x.skeins, metres: Math.ceil(x.metres * 2) / 2 }} onCancel={() => setOrdering(null)} onOrder={(a, said) => order(x.need.ref, "thread", a, said)} />,
              }))}
              foot={[t("together"), one(toBuy.threads.reduce((a, x) => a + x.metres, 0)).toLocaleString(), <b key="s">{toBuy.threads.reduce((a, x) => a + x.skeins, 0)}</b>, ""]} />
            </Card>
          )}
          {toBuy.beads.length > 0 && (
            <Card title={t("beads")} meta={t("coloursN", { n: toBuy.beads.length })} flush>
            <BuyTable testId="buy-beads" className={s.cardTable} head={[t("colour"), t("beadsHead"), t("packs"), ""]}
              rows={toBuy.beads.map((x) => ({
                key: x.need.ref, hex: x.need.hex, label: `${x.need.brand} ${x.need.code}`, title: x.need.name, round: true, note: forWhom(x.projects), className: cx(flashed(x.need.ref) && s.flash),
                cells: [x.beads.toLocaleString(), x.packs ? <b key="p">{x.packs}</b> : "—", orderButton(x.need.ref)],
                after: ordering === x.need.ref && <OrderStepper kind="bead" unit={beadUnit({ brand: x.need.brand, pack: x.need.pack })} preset={{ packs: x.packs ?? 1, loose: x.beads, grams: Math.max(5, Math.ceil(x.beads / PRECIOSA_SIZES[DEFAULT_PRECIOSA_SIZE] / 5) * 5) }} onCancel={() => setOrdering(null)} onOrder={(a, said) => order(x.need.ref, "bead", a, said)} />,
              }))} />
            </Card>
          )}
          {toBuy.fabrics.length > 0 && (
            <Card title={t("fabric")} meta={t("piecesN", { n: toBuy.fabrics.length })} flush>
              <ul className={s.rows}>
                {toBuy.fabrics.map((x) => (
                  <li key={x.project}>
                    <span className={s.fabricWhat}><b>{x.need.name ?? t(`base_${x.need.base}`)}</b><span>{t("fabricCut", { w: Math.ceil(x.need.w), h: Math.ceil(x.need.h), count: x.need.count })}</span></span>
                    {names && names.size > 1 && <small className={ui.hint}>{names.get(x.project)}</small>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}

      {coming.length > 0 && (
        <Card title={t("onItsWay")} meta={t("coloursN", { n: coming.length })} flush testId="on-its-way"
          actions={coming.length > 1 ? <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => void run(() => receiveOrders(coming.map((i) => i.id)), () => t("receivedAllToast", { n: coming.length }), { smooth: true })} data-testid="received-all">{t("receivedAll")}</button> : null}>
          <BuyTable className={s.cardTable} head={[t("colour"), t("orderedHead"), ""]}
            rows={coming.map((i) => {
              const c = colourName(i.ref), pins = pinnedTo(i.ref);
              return {
                key: i.id, hex: c.hex, label: c.label, title: c.name, round: c.round, className: cx(flashed(i.ref) && s.flash),
                note: pins.length ? `📌 ${pins.map((n) => `«${n}»`).join(", ")}` : undefined,
                cells: [orderedText(i),
                  <span key="a" className={s.comingActions}>
                    <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => void run(() => receiveOrders([i.id]), () => t("receivedToast", { colour: c.label }), { smooth: true })} data-testid="received">{t("received")}</button>
                    <Dropdown className={home.more} title={t("moreFor", { name: c.label })} label="⋯" items={[{ label: t("cancelOrder"), onClick: () => void run(() => cancelOrderOf(i.id), () => t("cancelledToast", { colour: c.label }), { smooth: true }) }]} />
                  </span>],
              };
            })} />
        </Card>
      )}
    </div>
  );
}

/** How much was ordered, in the row: preset to what's to buy, − / +; floss in skeins or (rarely) metres. */
function OrderStepper({ kind, unit = "pack", preset, onOrder, onCancel }: {
  kind: "thread" | "bead";
  unit?: "pack" | "piece" | "weight";
  preset: { skeins?: number; metres?: number; packs?: number; loose?: number; grams?: number };
  onOrder: (a: OrderAmount, said: string) => void;
  onCancel: () => void;
}) {
  const t = useTranslations("projectsPage");
  const [inMetres, setInMetres] = useState(false);
  const field = kind === "thread" ? (inMetres ? "metres" : "skeins") : unit === "weight" ? "grams" : unit === "piece" ? "loose" : "packs";
  const step = field === "metres" ? 0.5 : field === "grams" ? 5 : field === "loose" ? 10 : 1;
  const [n, setN] = useState<number>(preset[field] ?? 1);
  const said = t(`unit_${field}`, { n });
  return (
    <div className={s.stepperRow} data-testid="order-stepper">
      <span>{t("orderedHow")}</span>
      <span className={s.stepper}>
        <button type="button" className={cx(ui.btn, ui.sm)} disabled={n <= step} onClick={() => setN(Math.max(step, Math.round((n - step) * 2) / 2))} aria-label={t("less", { code: "" })}>−</button>
        <input className={cx(ui.input, s.extra)} type="number" min={step} step={step} value={n} onChange={(e) => setN(Math.max(0, Number(e.target.value) || 0))} aria-label={t("orderedHow")} />
        <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => setN(Math.round((n + step) * 2) / 2)} aria-label={t("more", { code: "" })}>+</button>
        <span>{t(`unitShort_${field}`)}</span>
      </span>
      {kind === "thread" && (
        <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => {
          setInMetres(!inMetres);
          setN((inMetres ? preset.skeins : preset.metres) ?? 1);
        }}>{inMetres ? t("inSkeins") : t("inMetres")}</button>
      )}
      <span className={home.spacer} />
      <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={onCancel}>{t("cancel")}</button>
      <button type="button" className={cx(ui.btn, ui.sm, ui.primary)} disabled={!n} onClick={() => onOrder({ [field]: n } as OrderAmount, said)} data-testid="order-ok">OK</button>
    </div>
  );
}
