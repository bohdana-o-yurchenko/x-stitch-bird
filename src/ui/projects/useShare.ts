"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { downloadFile } from "@/platform/files";
import { drawShare, fillEnd } from "@/render/share/drawShare";
import { shareColours, storkColours } from "@/render/share/palette";
import { FILL } from "@/render/share/sheet";
import type { Pic, ShareLook, ShareParts, ShareSize } from "@/render/share/types";
import { BIRDS } from "../kit/birds";
import { calm } from "../kit/motion";
import type { ShareData } from "./Share";
import { partsOf } from "./shareParts";
import { sharePictures } from "./sharePictures";
import { shareTexts } from "./shareTexts";

export type ShareVM = ReturnType<typeof useShare>;

/** What the picture takes from the page's CSS: a light theme's colours, and the font. */
function pageLook(): ShareLook {
  const root = document.documentElement, style = getComputedStyle(root);
  const read = (name: string) => style.getPropertyValue(name);
  return {
    colours: shareColours(root.dataset.theme, read),
    fonts: { sans: getComputedStyle(document.body).fontFamily || "system-ui, sans-serif" },
    stork: { rows: BIRDS.md.empty, colours: storkColours(root.dataset.theme, read) },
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
  /** They couldn't be read: said on the stage, with Try again. */
  const [failed, setFailed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [canShare, setCanShare] = useState(false);
  /** The pictures (and the fonts), being read: once. */
  const reading = useRef<Promise<Pic[]> | null>(null);
  const read = () => (reading.current ??= Promise.all([sharePictures(props), document.fonts?.ready]).then(([list]) => list));
  const live = useRef(false);
  const load = () => void read().then((list) => live.current && setPictures(list), () => {
    reading.current = null;
    if (live.current) setFailed(true);
  });
  const retry = () => {
    setFailed(false);
    load();
  };
  useEffect(() => {
    live.current = true;
    load();
    return () => {
      live.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draw = useCallback((c: HTMLCanvasElement, list: Pic[], elapsed?: number) => drawShare(c, size, props, JSON.parse(partsKey) as ShareParts, list, shareTexts(props, t, locale), pageLook(), elapsed),
    [size, partsKey, props, t, locale]);

  /** When the picture was first drawn: it fills from then, once — another size or tick goes on from where it is. */
  const began = useRef<number | null>(null);
  /** How far into its fill the picture is now. */
  const elapsedNow = useCallback(() => (calm() || began.current === null ? Infinity : performance.now() - began.current - FILL.delay), []);
  const end = fillEnd(props);
  useEffect(() => {
    const c = canvas.current;
    if (!c || !pictures) return;
    began.current ??= performance.now();
    let frame = 0;
    const paint = () => {
      const elapsed = elapsedNow();
      const out = draw(c, pictures, elapsed);
      setDropped((was) => (was.join() === out.join() ? was : out));
      if (elapsed < end) frame = requestAnimationFrame(paint);
    };
    paint();
    return () => cancelAnimationFrame(frame);
  }, [draw, pictures, elapsedNow, end]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanShare(typeof navigator !== "undefined" && typeof navigator.canShare === "function");
  }, []);

  const name = props.kind === "year" ? (props.year === null ? t("shareFileAll") : t("shareFileYear", { year: props.year })) : props.kind === "month" ? t("shareFileMonth", { month: props.stats.month }) : props.project.name;
  /**
   * The whole picture: never what has filled so far, nor before its pictures are read. Drawn on the page's own canvas
   * (words are smoothed as they are seen), which is put back before anyone sees it: toBlob takes its copy at once.
   */
  const blob = async () => {
    const list = await read();
    const c = canvas.current ?? document.createElement("canvas");
    draw(c, list, Infinity);
    const whole = new Promise<Blob | null>((done) => c.toBlob(done, "image/png"));
    const elapsed = elapsedNow();
    if (elapsed < end) draw(c, list, elapsed);
    return whole;
  };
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

  return { t, size, setSize, keys, missing, asked, setParts, parts, dropped, pictures, failed, retry, canvas, canShare, save, share };
}
