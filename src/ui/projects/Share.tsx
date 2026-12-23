"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import { projectPhotoUrl } from "@/editor/projects";
import type { PatternSummary } from "@/editor/types";
import { downloadFile } from "@/platform/files";
import { drawShare } from "@/render/share/drawShare";
import { shareColours } from "@/render/share/palette";
import { SIZES, type Pic, type ShareDrawData, type ShareParts, type ShareSize, type ShareTexts } from "@/render/share/types";
import { Modal, ui } from "../common/widgets";
import { today } from "@/core/projects/progress";
import { percent } from "./progressFormat";
import { monthName, monthWeeks } from "./StatsMonth";
import s from "./projects.module.css";
import { AsyncView, ButtonGroup, Checkbox, Field, GroupItem, Skeleton, cx, formatDate, formatNumber } from "../kit";

/*
 * Pictures to share (SPEC §15.76): *My year in stitching*, *My month in stitching* (its calendar, a picture a day) and a
 * project's progress (or *Finished!*), drawn on a canvas (render/share) in the app's colours, light — story-sized or
 * square. Each line can be left out. Saved as PNG, or handed to the phone's share sheet. Nothing is published; only what
 * the picture shows leaves the app.
 *
 * A part that doesn't fit is left out — its checkbox then says so. A part there's nothing for yet (no forecast, no
 * dates, too few days for a history) can't be ticked, and says why.
 */

/** What is drawn, and where its pictures come from. */
export type ShareData = ShareDrawData & (
  | { kind: "year"; projects: Project[]; lib: Library; patterns: PatternSummary[] | null }
  | { kind: "month"; projects: Project[]; lib: Library; patterns: PatternSummary[] | null }
  | { kind: "project"; picture: string | null; photo: boolean }
);

/** The parts that can be shown, in their order, and those there's nothing for yet (with why). */
function partsOf(d: ShareData): { keys: string[]; missing: Record<string, string> } {
  if (d.kind === "year") {
    const months = d.stats.months.filter((m) => [...m.byProject.values()].some((v) => v > 0)).length;
    return { keys: ["crosses", "days", "pace", "months", "pictures", "colours", "date"], missing: { ...(months < 2 && { months: "shareNoMonths" }), ...(!d.stats.perDay && { pace: "shareNoPace" }), ...(!d.stats.colours.length && { colours: "shareNoColours" }), ...(!d.stats.finished.length && { pictures: "shareNoPictures" }) } };
  }
  if (d.kind === "month") return { keys: ["crosses", "days", "calendar", "date"], missing: { ...(!d.stats.daysStitched && { days: "shareNoPace" }) } };
  const done = d.project.status === "done";
  return {
    keys: done ? ["crosses", "dates", "history", "date"] : ["crosses", "forecast", "history", "date"],
    missing: { ...(done ? !d.days && { dates: "shareNoDates" } : !d.forecast && { forecast: "shareNoForecast" }), ...(d.history.length < 2 && { history: "shareNoHistory" }) },
  };
}

/** Loads a picture for the canvas without tainting it (a data:, blob: or same-origin link; others are left out). */
async function bitmap(src: string | null): Promise<ImageBitmap | null> {
  if (!src) return null;
  try {
    const res = await fetch(src);
    return await createImageBitmap(await res.blob());
  } catch {
    // a picture that can't be read is left out of the share picture
    return null;
  }
}

/** The finished projects' pictures (at most eight): the kits' photos, or the patterns' previews. */
async function finishedPictures(d: Extract<ShareData, { kind: "year" }>): Promise<Pic[]> {
  const out: Pic[] = [];
  for (const p of d.stats.finished.slice(0, 8)) {
    const pattern = p.patternId ? d.patterns?.find((x) => x.id === p.patternId) : undefined;
    const photo = !!p.image;
    const src = p.image ? await projectPhotoUrl(p.image) : pattern ? await d.lib.previewUrl(pattern) : null;
    const b = await bitmap(src);
    if (b) out.push({ b, photo });
  }
  return out;
}

/** A project's picture: the kit's photo, or the pattern's preview. */
async function pictureOf(p: Project, lib: Library, patterns: PatternSummary[] | null): Promise<Pic | null> {
  const pattern = p.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined;
  const src = p.image ? await projectPhotoUrl(p.image) : pattern ? await lib.previewUrl(pattern) : null;
  const b = await bitmap(src);
  return b ? { b, photo: !!p.image, id: p.id } : null;
}

/** The month's projects' pictures (each day shows its first): those stitched most, and the finished. */
async function monthPictures(d: Extract<ShareData, { kind: "month" }>): Promise<Pic[]> {
  const ids = new Set<string>();
  const list = [...d.stats.projects.map((x) => x.project), ...d.stats.finished].filter((p) => !ids.has(p.id) && ids.add(p.id)).slice(0, 24);
  return (await Promise.all(list.map((p) => pictureOf(p, d.lib, d.patterns)))).filter((x): x is Pic => !!x);
}

/** What the picture takes from the page's CSS: a light theme's colours, and the fonts. */
function pageLook() {
  const root = document.documentElement, style = getComputedStyle(root), body = getComputedStyle(document.body);
  return {
    colours: shareColours(root.dataset.theme, (name) => style.getPropertyValue(name)),
    fonts: { sans: body.fontFamily || "system-ui, sans-serif", serif: body.getPropertyValue("--font-serif").trim() || "Georgia, serif" },
  };
}

export function ShareDialog(props: ShareData & { onClose: () => void }) {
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
    const load = props.kind === "year" ? finishedPictures(props) : props.kind === "month" ? monthPictures(props) : bitmap(props.picture).then((b) => (b ? [{ b, photo: props.photo }] : []));
    void Promise.all([load, document.fonts?.ready]).then(([list]) => live && setPictures(list));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !pictures) return;
    const n = (v: number) => formatNumber(v, locale);
    const tx: ShareTexts = {
      title: props.kind === "year" ? (props.year === null ? t("shareAllTitle") : t("shareYearTitle", { year: props.year }))
        : props.kind === "month" ? t("shareMonthTitle", { month: `${monthName(props.stats.month, locale)} ${props.stats.month.slice(0, 4)}` }) : "",
      crossesLabel: t("shareCrosses"),
      finishedLabel: (k) => t("shareStatFinished", { n: k }),
      daysLabel: (k) => t("shareStatDays", { n: k }),
      streakLabel: (k) => t("shareStatStreak", { n: k }),
      paceLabel: t("shareStatPace"),
      picturesLabel: t("sharePicturesLabel"),
      coloursLabel: t("shareColoursLabel"),
      inProgress: t("shareInProgress"),
      finishedTitle: t("shareFinishedTitle"),
      crossesWord: (k) => t("shareStatCrosses", { n: k }),
      daysTakenLabel: (k) => t("shareStatDaysTaken", { n: k }),
      doneOf: props.kind === "project" ? (props.total ? t("shareDoneOf", { done: n(props.done), total: n(props.total) }) : t("shareDone", { done: n(props.done) })) : "",
      forecast: props.kind === "project" && props.forecast ? t("shareForecast", { date: formatDate(props.forecast, "dayLong", locale) }) : null,
      monthsLabel: t("shareMonthsLabel"),
      soFar: t("shareSoFar"),
      howItWent: t("shareHowItWent"),
      historyLine: props.kind === "project" ? t("shareHistoryLine", { days: props.history.length, best: n(props.best) }) : "",
      date: formatDate(Date.now(), "dayLong", locale),
      month: (m) => formatDate(m.slice(0, 7), "monthShort", locale).replace(/\.$/, ""),
      day: (d, year) => formatDate(d, "dayShort", locale, { year: !!year }),
      bestLabel: t("shareStatBest"),
      today: today(),
      brand: t("shareBrand"),
      footer: t("shareFooter"),
      n,
      percent: (share) => percent(share, locale),
      calendar: props.kind === "month" ? monthWeeks(props.stats.month, locale) : null,
    };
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
  return (
    <Modal title={t("shareTitle")} wide onClose={props.onClose} buttons={[{ label: t("close") }, ...(canShare ? [{ label: t("shareButton"), onClick: share }] : []), { label: t("saveImage"), primary: true, onClick: save }]}>
      <div className={s.shareBox} data-testid="share-dialog">
        {/* the picture on a fixed stage: switching the shape doesn't move anything around it */}
        <div className={s.shareStage}>
          <AsyncView data={pictures} skeleton={<Skeleton className={cx(s.shareWait, size === "square" && s.shareWaitSquare)} />}>{() => <canvas ref={canvas} className={s.shareCanvas} />}</AsyncView>
        </div>
        <div className={s.shareSide}>
          <Field label={t("shareSize")} size="md" group>
            {() => (
              <ButtonGroup look="card" label={t("shareSize")} className={s.shareSizes}>
                {(Object.keys(SIZES) as ShareSize[]).map((x) => (
                  <GroupItem key={x} on={size === x} onClick={() => setSize(x)} testId={`share-size-${x}`}>
                    <span className={s.shareSizeOpt}>
                      <span className={cx(s.shareGlyph, x === "square" && s.shareGlyphSquare)} aria-hidden="true" />
                      <span>{t(`shareSize_${x}`)}</span>
                      <small>{x === "story" ? "9 : 16" : "1 : 1"}</small>
                    </span>
                  </GroupItem>
                ))}
              </ButtonGroup>
            )}
          </Field>
          <Field label={t("shareShow")} size="md" group>
            {() => (
              <div className={s.shareParts}>
                {keys.map((k) => (
                  <Checkbox onChange={(v) => setParts({ ...asked, [k]: v })} checked={parts[k]!} disabled={!!missing[k]} hint={missing[k] ? t(missing[k]) : undefined} key={k} testId={`share-part-${k}`}>
                    {t(`sharePart_${k}`)}
                    {/* asked for, but no room in this shape: said on the same line, so nothing moves */}
                    {dropped.includes(k) && <span className={s.shareNoRoom}> · {t("shareNoRoom")}</span>}
                  </Checkbox>
                ))}
              </div>
            )}
          </Field>
          <p className={ui.hint}>{t("shareHint")}</p>
        </div>
      </div>
    </Modal>
  );
}
