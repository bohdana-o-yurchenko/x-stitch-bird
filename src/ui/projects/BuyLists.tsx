"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ToBuy } from "@/core/projects/plan";
import { copyText, downloadFile } from "@/platform/files";
import { BuyTable } from "../common/BuyTable";
import { cx, ui } from "../common/widgets";
import s from "./projects.module.css";

const one = (n: number) => Math.round(n * 10) / 10;

/**
 * What to buy (SPEC §15.72) as the Totals section's tables: floss (skeins to buy, metres short), beads (packs or
 * beads), fabric (what to cut). `names`: project names by id — each row says which projects it's for. Copy (text)
 * and CSV.
 */
export function BuyLists({ toBuy, names, fileName }: { toBuy: ToBuy; names?: ReadonlyMap<string, string>; fileName: string }) {
  const t = useTranslations("projectsPage");
  const [copied, setCopied] = useState(false);
  const forWhom = (ids: string[]) => (names && names.size > 1 ? ids.map((id) => names.get(id)).filter(Boolean).join(", ") : undefined);
  const nothing = !toBuy.threads.length && !toBuy.beads.length && !toBuy.fabrics.length;
  if (nothing) return <p className={ui.hint} data-testid="to-buy">{t("nothingToBuy")}</p>;

  const lines = [
    ...toBuy.threads.map((x) => [`${x.need.brand} ${x.need.code}`, x.need.name, t("skeinsN", { n: x.skeins }), t("shortM", { n: x.metres })]),
    ...toBuy.beads.map((x) => [`${x.need.brand} ${x.need.code}`, x.need.name, x.packs ? t("packsN", { n: x.packs }) : t("beadsN", { n: x.beads }), ""]),
    ...toBuy.fabrics.map((x) => [x.need.name ?? t("fabric"), "", t("fabricCut", { w: Math.ceil(x.need.w), h: Math.ceil(x.need.h), count: x.need.count }), ""]),
  ];
  const text = lines.map((l) => l.filter(Boolean).join(" — ")).join("\n");
  const csv = lines.map((l) => l.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");

  return (
    <div className={s.buyLists} data-testid="to-buy">
      {toBuy.threads.length > 0 && (
        <BuyTable testId="buy-floss" head={[t("floss"), t("short_m"), t("skeins")]}
          rows={toBuy.threads.map((x) => ({ key: x.need.ref, hex: x.need.hex, label: `${x.need.brand} ${x.need.code}`, title: x.need.name, note: forWhom(x.projects), cells: [one(x.metres).toLocaleString(), <b key="s">{x.skeins}</b>] }))}
          foot={[t("coloursN", { n: toBuy.threads.length }), one(toBuy.threads.reduce((a, x) => a + x.metres, 0)).toLocaleString(), <b key="s">{toBuy.threads.reduce((a, x) => a + x.skeins, 0)}</b>]} />
      )}
      {toBuy.beads.length > 0 && (
        <BuyTable testId="buy-beads" head={[t("beads"), t("beadsHead"), t("packs")]}
          rows={toBuy.beads.map((x) => ({ key: x.need.ref, hex: x.need.hex, label: `${x.need.brand} ${x.need.code}`, title: x.need.name, round: true, note: forWhom(x.projects), cells: [x.beads.toLocaleString(), x.packs ? <b key="p">{x.packs}</b> : "—"] }))} />
      )}
      {toBuy.fabrics.length > 0 && (
        <div className={s.buyFabrics}>
          <h3>{t("fabric")}</h3>
          <ul>
            {toBuy.fabrics.map((x) => (
              <li key={x.project}>
                <b>{x.need.name ?? t(`base_${x.need.base}`)}</b> · {t("fabricCut", { w: Math.ceil(x.need.w), h: Math.ceil(x.need.h), count: x.need.count })}
                {names && names.size > 1 && <small> · {names.get(x.project)}</small>}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className={s.buyActions}>
        <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => void copyText(text).then(setCopied)}>{copied ? t("copied") : t("copy")}</button>
        <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => downloadFile(`${fileName}.csv`, new Blob([csv], { type: "text/csv" }))}>{t("csv")}</button>
      </div>
    </div>
  );
}
