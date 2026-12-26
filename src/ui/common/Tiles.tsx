"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Link } from "@/i18n/navigation";
import { cx } from "./widgets";
import s from "./tiles.module.css";

type Href = React.ComponentProps<typeof Link>["href"];

/*
 * The pictures-first cards of the main pages (SPEC §15.36): My patterns' cards and its Continue card, the Projects
 * page's, the pattern picker's. A chart is shown whole and crisp; a photo (a kit's) whole and centred too.
 */

/** A pattern's picture: the account's, or drawn here from this browser's copy. */
export function usePreview(lib: Library, p: PatternSummary | null | undefined) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!p) return;
    let live = true;
    void lib.previewUrl(p).then((u) => live && setSrc(u));
    return () => {
      live = false;
    };
  }, [lib, p]);
  return p ? src : null;
}

function Picture({ src, photo }: { src: string | null; photo?: boolean }) {
  // a picture drawn here (data: URL) or a short-lived signed link: nothing for the image optimiser
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" loading="lazy" className={cx(photo && s.photo)} /> : null;
}

/** A card: its picture (opens it), a name, a line under it, a menu. `onPick` instead of a link: a choice (a picker). */
export function Tile({ href, onOpen, onPick, picked, src, photo, overlay, bar, barLabel, title, sub, menu, label, testId, noDrag }: {
  href?: Href;
  /** Clicked on its link: may stop the opening (`preventDefault`) and open it later, or not at all. */
  onOpen?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  onPick?: () => void;
  picked?: boolean;
  src: string | null;
  photo?: boolean;
  /** Shown over the picture while pointing at it (the size). */
  overlay?: ReactNode;
  /** How far (0–1), as a thin bar along the picture's foot; none: no bar. */
  bar?: number | null;
  barLabel?: string;
  title: string;
  sub?: ReactNode;
  menu?: ReactNode;
  /** What opening it says (screen readers). */
  label: string;
  testId?: string;
  /** In something dragged itself: its links aren't. */
  noDrag?: boolean;
}) {
  const picture = (
    <>
      <Picture src={src} photo={photo} />
      {overlay && <span className={s.size}>{overlay}</span>}
      {bar != null && <span className={s.bar} title={barLabel} data-testid="tile-bar"><span style={{ transform: `scaleX(${Math.min(1, Math.max(0, bar))})` }} /></span>}
    </>
  );
  return (
    <div className={cx(s.card, picked && s.picked, href && s.linkCard)} data-testid={testId}>
      {href ? (
        <Link href={href} className={s.preview} tabIndex={-1} aria-hidden draggable={noDrag ? false : undefined} onClick={onOpen}>{picture}</Link>
      ) : (
        <button type="button" className={s.preview} aria-label={label} aria-pressed={picked} onClick={onPick}>{picture}</button>
      )}
      <div className={s.cardFoot}>
        <div className={s.cardText}>
          {href ? <Link href={href} className={s.name} aria-label={label} draggable={noDrag ? false : undefined} onClick={onOpen}>{title}</Link> : <button type="button" className={cx(s.name, s.nameButton)} onClick={onPick}>{title}</button>}
          {sub && <span className={s.cardSub}>{sub}</span>}
        </div>
        {menu}
      </div>
    </div>
  );
}

/**
 * The card on top of My designs and Projects (SPEC §15.83), one look for both: the picture on the left (all of the card
 * opens it — its name stretched over it), the name, a line under it, what's said of it; something in the corner (★);
 * a row of what's done with it at the bottom (Continue, + today). `TopCards` lays them out, a third of the width each.
 */
export function TopCard({ href, onOpen, src, photo, title, label, sub, corner, children, foot, testId }: {
  href: Href;
  /** Clicked on its name or picture: may stop the opening, as a `Tile`'s. */
  onOpen?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  src: string | null;
  photo?: boolean;
  title: string;
  label: string;
  sub?: ReactNode;
  corner?: ReactNode;
  children?: ReactNode;
  foot?: ReactNode;
  testId?: string;
}) {
  return (
    <article className={s.topCard} data-testid={testId}>
      <span className={s.topPicture}><Picture src={src} photo={photo} /></span>
      <div className={s.topBody}>
        <div className={s.topHead}>
          <span className={s.topTitle}>
            <Link href={href} className={s.topName} aria-label={label} onClick={onOpen}>{title}</Link>
            {sub && <span className={s.topSub}>{sub}</span>}
          </span>
          {corner}
        </div>
        {children}
      </div>
      {foot && <div className={s.topFoot}>{foot}</div>}
    </article>
  );
}

export function TopCards({ children, testId }: { children: ReactNode; testId?: string }) {
  return <section className={s.topCards} data-testid={testId}>{children}</section>;
}

