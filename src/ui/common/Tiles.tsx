"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Link } from "@/i18n/navigation";
import { cx, Meter, Roll } from "../kit";
import { ItemPicture, type PictureSrc } from "./ItemPicture";
import { percent } from "./progressFormat";
import s from "./tiles.module.css";

type Href = React.ComponentProps<typeof Link>["href"];

/** A pattern's picture: the account's, or drawn here from this browser's copy; undefined while it comes. */
export function usePreview(lib: Library, p: PatternSummary | null | undefined): PictureSrc {
  const [got, setGot] = useState<{ of: string; src: string | null } | null>(null);
  useEffect(() => {
    if (!p) return;
    let live = true;
    void lib.previewUrl(p).then((src) => live && setGot({ of: p.id, src }));
    return () => {
      live = false;
    };
  }, [lib, p]);
  return !p ? null : got?.of === p.id ? got.src : undefined;
}

/**
 * A tile: the picture, how much is stitched, the name, a line under it; ⋯ beside the name. All of it opens it, or with
 * `onPick` chooses it. They stand in `Tiles`: on a phone two in a row, and the last of an odd number takes the row.
 * Beside a graph (My stats): `mark` its colour there, with `square` before the name too; `onPoint` says it is pointed at, by the mouse or the
 * keyboard; `pointed` how it looks then; `stitched` a bar with its percent under the words.
 */
export function Tile({ href, onOpen, onPick, picked, disabled, src, photo, share, stitched, mark, square, pointed, onPoint, hint, title, sub, menu, label, testId, noDrag }: {
  href?: Href;
  /** Clicked on its link: may stop the opening (`preventDefault`) and open it later, or not at all. */
  onOpen?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  onPick?: () => void;
  picked?: boolean;
  disabled?: boolean;
  src: PictureSrc;
  photo?: boolean;
  /** How far (0–1): a thin bar under the picture, only its place at 0; undefined: none in this list. */
  share?: number | null;
  /** How far (0–1), under the words with its percent; null, undefined: none. */
  stitched?: number | null;
  /** Its colour in the graph (a CSS colour). */
  mark?: string;
  square?: boolean;
  /** With the graph: `ring` this one is pointed at, `pale` another one is. */
  pointed?: "ring" | "pale";
  /** True: it is pointed at; false: the keyboard has left it (the mouse leaves all of them: `Tiles`' `onLeave`). */
  onPoint?: (on: boolean) => void;
  /** Said when the picture is pointed at. */
  hint?: string;
  title: string;
  /** The second line: words, or a `ProjectLine`. */
  sub?: ReactNode;
  menu?: ReactNode;
  /** What opening it says (screen readers). */
  label: string;
  testId?: string;
  /** In something dragged itself: its links aren't. */
  noDrag?: boolean;
}) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  return (
    <div className={cx(s.tile, picked && s.picked, disabled && s.off, square && s.marked, pointed && s[pointed])} style={mark ? ({ "--mark": mark } as React.CSSProperties) : undefined} data-pointed={pointed} data-testid={testId}
      onPointerEnter={onPoint && ((e) => { if (e.pointerType === "mouse") onPoint(true); })} onFocus={onPoint && ((e) => { if (e.target.matches(":focus-visible")) onPoint(true); })} onBlur={onPoint && (() => onPoint(false))}>
      <ItemPicture src={src} photo={photo} className={s.picture} />
      {share != null && (<>
        <span className={s.bar}>{share > 0 && <Meter size="thin" label={t("progressTitle")} value={Math.round(share * 100)} testId="tile-bar" />}</span>
        <span className={cx(s.percent, !share && s.none)} aria-hidden><Roll text={percent(share, locale)} /></span>
      </>)}
      <div className={s.about}>
        <div>
          {href
            ? <Link href={href} className={s.name} aria-label={label} title={hint} draggable={noDrag ? false : undefined} onClick={onOpen}>{title}</Link>
            : <button type="button" className={s.name} aria-label={label} aria-pressed={picked} title={hint} disabled={disabled} onClick={onPick}>{title}</button>}
          {sub && <span className={s.sub}>{sub}</span>}
          {stitched != null && <span className={s.stitched}><Meter size="thin" label={t("progressTitle")} value={Math.round(stitched * 100)} testId="tile-stitched" /><b>{percent(stitched, locale)}</b></span>}
        </div>
        {menu && <span className={s.menu}>{menu}</span>}
      </div>
    </div>
  );
}

/**
 * Where tiles stand: four or five in a row on the laptop, two on a phone (how wide their place is decides). `close`: beside a graph
 * they stand for (My stats), closer to one another; `onLeave`: the mouse has left all of them.
 */
export function Tiles({ children, close, onLeave, className, testId }: { children: ReactNode; close?: boolean; onLeave?: () => void; className?: string; testId?: string }) {
  return <div className={s.holder}><div className={cx(s.tiles, close && s.close, className)} onPointerLeave={onLeave && ((e) => { if (e.pointerType === "mouse") onLeave(); })} data-testid={testId}>{children}</div></div>;
}

/**
 * The card on top of My designs and Projects, one look for both; the picture is its only object. A project: `line` (what
 * is missing, the days left) and how much is stitched; a design: its `facts` one under another. At the bottom what is
 * done with it (`action`) and ⋯, so a long name never moves them.
 * On the laptop it stands in the panel at the right (208 wide): a small picture beside the words, under them the bar, then the
 * button and ⋯. `size` lg, on touch: a big picture beside them and ★ (`corner`); `tall`: the picture on top (three on a tablet).
 */
export function TopCard({ href, onOpen, src, photo, title, label, line, facts, share, done, corner, action, menu, tall, size, testId }: {
  href: Href;
  /** Clicked on its name or picture: may stop the opening, as a `Tile`'s. */
  onOpen?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  src: PictureSrc;
  photo?: boolean;
  title: string;
  label: string;
  line?: ReactNode;
  facts?: readonly (string | null | undefined | false)[];
  /** How much is stitched (0–1; null: not known) and in crosses ("3 900 of 4 100"). */
  share?: number | null;
  done?: ReactNode;
  /** ★, on touch. */
  corner?: ReactNode;
  action?: ReactNode;
  menu?: ReactNode;
  tall?: boolean;
  size?: "md" | "lg";
  testId?: string;
}) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const [number, sign] = share != null ? percent(share, locale).split(" %") : [""];
  const stitched = (share !== undefined || done) && (
    <div className={cx(s.progress, !share && s.none)}>
      <div><span>{done}</span>{share != null && <b><Roll text={number!} /><small>{sign === undefined ? "" : " %"}</small></b>}</div>
      <span className={s.bar}>{!!share && <Meter size="thin" label={t("progressTitle")} value={Math.round(share * 100)} />}</span>
    </div>
  );
  if (size !== "lg")
    return (
      <article className={s.slim} data-testid={testId}>
        <div className={s.slimAbout}>
          <ItemPicture src={src} photo={photo} small className={s.slimPicture} />
          <div>
            <h3><Link href={href} className={s.title} aria-label={label} title={title} onClick={onOpen}>{title}</Link></h3>
            {facts?.map((f) => f && <p key={f} className={s.fact}>{f}</p>)}
            {line}
          </div>
        </div>
        {stitched}
        {(action || menu) && <div className={s.slimFoot}>{action}{menu}</div>}
      </article>
    );
  return (
    <article className={cx(s.top, tall && s.tall)} data-testid={testId}>
      <div className={s.card}>
        <ItemPicture src={src} photo={photo} className={s.cardPicture} />
        <div className={s.words}>
          <div className={s.head}>
            <h2><Link href={href} className={s.title} aria-label={label} title={title} onClick={onOpen}>{title}</Link></h2>
            {corner && <span className={s.corner}>{corner}</span>}
          </div>
          {line}
          {stitched}
          {(action || menu) && <div className={s.foot}>{action}{menu}</div>}
        </div>
      </div>
    </article>
  );
}
