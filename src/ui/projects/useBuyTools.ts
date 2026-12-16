"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ToBuy } from "@/core/projects/plan";
import type { StashItem } from "@/core/stash/stash";
import { onItsWay } from "@/editor/orders";
import { copyText, downloadFile } from "@/platform/files";

/** Copy and CSV of what's to buy (not yet ordered). */
export function useBuyTools(toBuy: ToBuy | null, stash: ReadonlyMap<string, StashItem> | null, fileName: string) {
  const t = useTranslations("projectsPage");
  const [copied, setCopied] = useState(false);
  const coming = new Set(onItsWay(stash).map((i) => i.ref));
  const lines = [
    ...(toBuy?.threads ?? []).filter((x) => !coming.has(x.need.ref)).map((x) => [`${x.need.brand} ${x.need.code}`, x.need.name, t("skeinsN", { n: x.skeins }), t("shortM", { n: x.metres })]),
    ...(toBuy?.beads ?? []).filter((x) => !coming.has(x.need.ref)).map((x) => [`${x.need.brand} ${x.need.code}`, x.need.name, x.packs ? t("packsN", { n: x.packs }) : t("beadsN", { n: x.beads }), ""]),
    ...(toBuy?.fabrics ?? []).map((x) => [x.need.name ?? t("fabric"), "", t("fabricCut", { w: Math.ceil(x.need.w), h: Math.ceil(x.need.h), count: x.need.count }), ""]),
    ...(toBuy?.extras ?? []).map((x) => [x.extra.text || t("fabric"), "", t(x.extra.state === "ordered" ? "checkOrdered" : "toGetTitle"), ""]),
  ];
  const text = lines.map((l) => l.filter(Boolean).join(" — ")).join("\n");
  const csv = lines.map((l) => l.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
  return {
    empty: !lines.length,
    copied,
    copy: () => void copyText(text).then(setCopied),
    download: () => downloadFile(`${fileName}.csv`, new Blob([csv], { type: "text/csv" })),
  };
}
