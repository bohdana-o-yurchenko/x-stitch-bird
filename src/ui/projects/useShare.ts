"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { downloadFile } from "@/platform/files";
import { drawShare } from "@/render/share/drawShare";
import { shareColours } from "@/render/share/palette";
import type { Pic, ShareParts, ShareSize } from "@/render/share/types";
import type { ShareData } from "./Share";
import { partsOf } from "./shareParts";
import { sharePictures } from "./sharePictures";
import { shareTexts } from "./shareTexts";

export type ShareVM = ReturnType<typeof useShare>;

/** What the picture takes from the page's CSS: a light theme's colours, and the fonts. */
function pageLook() {
  const root = document.documentElement, style = getComputedStyle(root), body = getComputedStyle(document.body);
  return {
    colours: shareColours(root.dataset.theme, (name) => style.getPropertyValue(name)),
    fonts: { sans: body.fontFamily || "system-ui, sans-serif", serif: body.getPropertyValue("--font-serif").trim() || "Georgia, serif" },
  };
}

/** The dialog's choices, the drawing, saving and handing on. */
export function useShare(props: ShareData & { onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const [size, setSize] = useState<ShareSize>("story");
  const { keys, missing } = partsOf(props);
  // everything on at first; what there's nothing for stays off (and can't be ticked)
  const [asked, setParts] = useState<ShareParts>(() => Object.fromEntries(keys.map((k) => [k, true])));
  const parts: ShareParts = Object.fromEntries(keys.map((k) => [k, !!asked[k] && !missing[k]]));
  const partsKey = JSON.stringify(parts);
  /** Parts asked for that didn't fit this size. */
  const [dropped, setDropped] = useState<string[]>([]);
  const [pictures, setPictures] = useState<Pic[] | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [canShare, setCanShare] = useState(false);
  // the pictures (and the fonts), once
  useEffect(() => {
    let live = true;
    void Promise.all([sharePictures(props), document.fonts?.ready]).then(([list]) => live && setPictures(list));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !pictures) return;
    const tx = shareTexts(props, t, locale);
    const out = drawShare(c, size, props, JSON.parse(partsKey) as ShareParts, pictures, tx, locale, pageLook());
    setDropped((was) => (was.join() === out.join() ? was : out));
  }, [size, partsKey, pictures, props, t, locale]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanShare(typeof navigator !== "undefined" && typeof navigator.canShare === "function");
  }, []);

  const name = props.kind === "year" ? (props.year === null ? t("shareFileAll") : t("shareFileYear", { year: props.year })) : props.kind === "month" ? t("shareFileMonth", { month: props.stats.month }) : props.project.name;
  const blob = () => new Promise<Blob | null>((done) => canvas.current?.toBlob(done, "image/png"));
  const save = async () => {
    const b = await blob();
    if (b) downloadFile(`${name}.png`, b);
    return false;
  };
  const share = async () => {
    const b = await blob();
    if (!b) return false;
    const file = new File([b], `${name}.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
    else downloadFile(`${name}.png`, b);
    return false;
  };

  return { t, size, setSize, keys, missing, asked, setParts, parts, dropped, pictures, canvas, canShare, save, share };
}
