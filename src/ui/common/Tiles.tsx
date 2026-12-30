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
 */
export function Tile({ href, onOpen, onPick, picked, disabled, src, photo, share, hint, title, sub, menu, label, testId, noDrag }: {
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
    <div className={cx(s.tile, picked && s.picked, disabled && s.off)} data-testid={testId}>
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
        </div>
        {menu && <span className={s.menu}>{menu}</span>}
      </div>
    </div>
  );
}

/** Where tiles stand: four or five in a row on the laptop, two on a phone (how wide their place is decides). */
export function Tiles({ children, className, testId }: { children: ReactNode; className?: string; testId?: string }) {
  return <div className={s.holder}><div className={cx(s.tiles, className)} data-testid={testId}>{children}</div></div>;
}

/**
 * The card on top of My designs and Projects, one look for both; the picture is its only object. A project: `line` (what
 * is missing, the days left) and how much is stitched; a design: its `facts` one under another. At the bottom what is
 * done with it (`action`) and ⋯, so a long name never moves them. `tall`: the picture on top (three on a tablet).
 * `slim`: on the laptop, in the panel at the right (208 wide): a small picture beside the words, under them the bar, then the
 * button and ⋯; no ★.
 */
export function TopCard({ href, onOpen, src, photo, title, label, line, facts, share, done, corner, action, menu, tall, slim, size, testId }: {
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
  /** ★. */
  corner?: ReactNode;
  action?: ReactNode;
  menu?: ReactNode;
  tall?: boolean;
  slim?: boolean;
  /** lg: on touch. */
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
  if (slim)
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
    <article className={cx(s.top, tall && s.tall, size === "lg" && s.touch)} data-testid={testId}>
      <div className={s.card}>
        <ItemPicture src={src} photo={photo} className={s.cardPicture} />
        <div className={s.words}>
          <div className={s.head}>
            <h2><Link href={href} className={s.title} aria-label={label} title={title} onClick={onOpen}>{title}</Link></h2>
            {corner && <span className={s.corner}>{corner}</span>}
          </div>
          {facts?.map((f) => f && <p key={f} className={s.fact}>{f}</p>)}
          {line}
          {stitched}
          {(action || menu) && <div className={s.foot}>{action}{menu}</div>}
        </div>
      </div>
    </article>
  );
}

/** Three of them in a row, a short line between two. */
export function TopCards({ children, testId }: { children: ReactNode; testId?: string }) {
  return <section className={s.topCards} data-testid={testId}>{children}</section>;
}
