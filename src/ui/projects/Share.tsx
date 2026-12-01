"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import type { YearStats } from "@/core/projects/stats";
import type { Library } from "@/editor/library";
import { projectPhotoUrl } from "@/editor/projects";
import type { PatternSummary } from "@/editor/types";
import { downloadFile } from "@/platform/files";
import { Modal, cx, ui } from "../common/widgets";
import { percent } from "./Progress";
import s from "./projects.module.css";

/*
 * Pictures to share (SPEC §15.76): *My year in stitching* and a project's progress (or *Finished!*), drawn on a canvas
 * in the app's colours, light — story-sized or square. Each line can be left out. Saved as PNG, or handed to the
 * phone's share sheet. Nothing is published; only what the picture shows leaves the app.
 */

const SIZES = { story: [1080, 1920], square: [1080, 1080] } as const;
type Size = keyof typeof SIZES;
const PAPER = "#F7F4EC", INK = "#1D1A16", MUTED = "#7A7268", LINE = "#E4DDD0";

export type ShareData =
  | { kind: "year"; stats: YearStats; year: number | null; projects: Project[]; lib: Library; patterns: PatternSummary[] | null }
  | { kind: "project"; project: Project; picture: string | null; photo: boolean; done: number; total: number | null; share: number | null; forecast: string | null; days: number };

type Parts = Record<string, boolean>;

/** Loads a picture for the canvas without tainting it (a data:, blob: or same-origin link; others are left out). */
async function bitmap(src: string | null): Promise<ImageBitmap | null> {
  if (!src) return null;
  try {
    const res = await fetch(src);
    return await createImageBitmap(await res.blob());
  } catch {
    return null;
  }
}

/** The finished projects' pictures (at most six): pattern previews, or the kits' photos. */
async function finishedPictures(d: Extract<ShareData, { kind: "year" }>): Promise<ImageBitmap[]> {
  const out: ImageBitmap[] = [];
  for (const p of d.stats.finished.slice(0, 6)) {
    const pattern = p.patternId ? d.patterns?.find((x) => x.id === p.patternId) : undefined;
    const src = p.image ? await projectPhotoUrl(p.image) : pattern ? await d.lib.previewUrl(pattern) : null;
    const b = await bitmap(src);
    if (b) out.push(b);
  }
  return out;
}

function fonts() {
  const style = getComputedStyle(document.body);
  return { sans: style.fontFamily || "system-ui, sans-serif", serif: style.getPropertyValue("--font-serif").trim() || "Georgia, serif" };
}

export function ShareDialog(props: ShareData & { onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const [size, setSize] = useState<Size>("story");
  const [parts, setParts] = useState<Parts>(props.kind === "year" ? { crosses: true, days: true, pictures: true, colours: true, pace: true } : { crosses: true, forecast: true, dates: true });
  const [pictures, setPictures] = useState<ImageBitmap[] | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [canShare, setCanShare] = useState(false);
  // the pictures, once
  useEffect(() => {
    let live = true;
    const load = props.kind === "year" ? finishedPictures(props) : bitmap(props.picture).then((b) => (b ? [b] : []));
    void load.then((list) => live && setPictures(list));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !pictures) return;
    const [W, H] = SIZES[size];
    c.width = W;
    c.height = H;
    const n = (v: number) => v.toLocaleString(locale);
    const g = c.getContext("2d")!, f = fonts(), accent = getComputedStyle(document.body).getPropertyValue("--accent").trim() || "#B8452F";
    g.fillStyle = PAPER;
    g.fillRect(0, 0, W, H);
    const M = 90;
    let y = M;
    /** A line (wrapped to the width): `y` is the top of the next line. */
    const text = (str: string, size: number, o: { font?: "serif" | "sans"; color?: string; weight?: number; width?: number } = {}) => {
      g.font = `${o.weight ?? 400} ${size}px ${o.font === "serif" ? f.serif : f.sans}`;
      g.fillStyle = o.color ?? INK;
      const width = o.width ?? W - 2 * M;
      let line = "";
      const out: string[] = [];
      for (const word of str.split(" ")) {
        const next = line ? `${line} ${word}` : word;
        if (line && g.measureText(next).width > width) {
          out.push(line);
          line = word;
        } else line = next;
      }
      out.push(line);
      for (const l of out) {
        y += size;
        g.fillText(l, M, y);
        y += size * 0.3;
      }
    };
    if (props.kind === "year") {
      const st = props.stats;
      text(props.year === null ? t("shareAllTitle") : t("shareYearTitle", { year: props.year }), size === "story" ? 74 : 64, { font: "serif" });
      y += 30;
      if (parts.crosses) {
        text(n(st.crosses), size === "story" ? 190 : 150, { font: "serif", color: accent });
        text(t("shareCrosses"), 40, { color: MUTED });
        y += 20;
      }
      const facts = [t("shareFinished", { n: st.finished.length }), ...(parts.days ? [t("shareDays", { n: st.daysStitched }), t("shareStreak", { n: st.longestStreak })] : [])];
      text(facts.join(" · "), 40);
      if (parts.pace && st.perDay) text(t("sharePace", { n: n(st.perDay) }), 36, { color: MUTED });
      y += 30;
      if (parts.pictures && pictures.length) {
        const cols = 3, gap = 24, cell = (W - 2 * M - gap * (cols - 1)) / cols;
        const rows = size === "story" ? 2 : 1;
        pictures.slice(0, cols * rows).forEach((b, i) => {
          const x = M + (i % cols) * (cell + gap), yy = y + Math.floor(i / cols) * (cell + gap);
          g.fillStyle = "#FFFFFF";
          g.fillRect(x, yy, cell, cell);
          const k = Math.min(cell / b.width, cell / b.height) * 0.9, w = b.width * k, h = b.height * k;
          g.imageSmoothingEnabled = b.width < cell;
          g.drawImage(b, x + (cell - w) / 2, yy + (cell - h) / 2, w, h);
          g.strokeStyle = LINE;
          g.strokeRect(x, yy, cell, cell);
        });
        y += Math.ceil(Math.min(pictures.length, cols * rows) / cols) * (cell + gap) + 20;
      }
      if (parts.colours && st.colours.length && y < H - 260) {
        const k = Math.min(10, st.colours.length), sw = (W - 2 * M) / k;
        st.colours.slice(0, k).forEach((c, i) => {
          g.fillStyle = c.hex;
          g.fillRect(M + i * sw, y, sw - 8, 90);
          g.fillStyle = MUTED;
          g.font = `400 24px ${f.sans}`;
          g.fillText(c.code, M + i * sw, y + 124);
        });
        y += 160;
      }
    } else {
      const p = props;
      const pic = pictures[0];
      const box = size === "story" ? W - 2 * M : 520;
      if (pic) {
        const k = p.photo ? Math.max(box / pic.width, box / pic.height) : Math.min(box / pic.width, box / pic.height) * 0.92;
        const w = pic.width * k, h = pic.height * k;
        g.save();
        g.beginPath();
        g.rect(M, y, box, box);
        g.clip();
        g.fillStyle = "#FFFFFF";
        g.fillRect(M, y, box, box);
        g.imageSmoothingEnabled = !!p.photo;
        g.drawImage(pic, M + (box - w) / 2, y + (box - h) / 2, w, h);
        g.restore();
        if (size === "story") y += box + 70;
      }
      if (size === "square" && pic) {
        // the words beside the picture
        g.translate(box + 40, 0);
      }
      text(p.project.name, 64, { font: "serif" });
      y += 10;
      if (p.project.status === "done") {
        text(t("shareFinishedTitle"), 80, { font: "serif", color: accent });
        if (parts.crosses && p.total) text(t("shareCrossesN", { n: n(p.total) }), 40);
        if (parts.dates && p.days) text(t("shareDaysTaken", { n: p.days }), 36, { color: MUTED });
      } else {
        if (parts.crosses) text(p.total ? t("shareDoneOf", { done: n(p.done), total: n(p.total) }) : t("shareDone", { done: n(p.done) }), 44);
        if (p.share !== null) {
          text(percent(p.share, locale), 110, { font: "serif", color: accent });
          const bw = size === "story" || !pic ? W - 2 * M : W - 2 * M - box - 40;
          g.fillStyle = LINE;
          g.fillRect(M, y, bw, 16);
          g.fillStyle = accent;
          g.fillRect(M, y, Math.max(6, bw * p.share), 16);
          y += 60;
        }
        if (parts.forecast && p.forecast) text(t("shareForecast", { date: new Date(`${p.forecast}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }) }), 36, { color: MUTED });
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    g.font = `400 30px ${f.sans}`;
    g.fillStyle = MUTED;
    g.fillText(t("shareFooter"), M, H - M + 10);
  }, [size, parts, pictures, props, t, locale]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanShare(typeof navigator !== "undefined" && typeof navigator.canShare === "function");
  }, []);

  const name = props.kind === "year" ? (props.year === null ? t("shareFileAll") : t("shareFileYear", { year: props.year })) : props.project.name;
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
  const lines = Object.keys(parts);
  return (
    <Modal title={t("shareTitle")} wide onClose={props.onClose} buttons={[{ label: t("close") }, ...(canShare ? [{ label: t("shareButton"), onClick: share }] : []), { label: t("saveImage"), primary: true, onClick: save }]}>
      <div className={s.shareBox} data-testid="share-dialog">
        <div className={s.sharePreview}>{pictures ? <canvas ref={canvas} /> : <p className={ui.hint}>{t("loading")}</p>}</div>
        <div className={s.form}>
          <div className={ui.seg} role="radiogroup" aria-label={t("shareSize")}>
            {(Object.keys(SIZES) as Size[]).map((x) => <button key={x} type="button" role="radio" aria-checked={size === x} className={cx(size === x && ui.on)} onClick={() => setSize(x)}>{t(`shareSize_${x}`)}</button>)}
          </div>
          {lines.map((k) => (
            <label key={k} className={ui.chk}>
              <input type="checkbox" checked={parts[k]} onChange={(e) => setParts({ ...parts, [k]: e.target.checked })} />
              {t(`sharePart_${k}`)}
            </label>
          ))}
          <p className={ui.hint}>{t("shareHint")}</p>
        </div>
      </div>
    </Modal>
  );
}
