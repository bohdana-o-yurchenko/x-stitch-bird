"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Link } from "@/i18n/navigation";
import { cx } from "../common/widgets";
import s from "./home.module.css";

type Href = React.ComponentProps<typeof Link>["href"];

/*
 * The pictures-first cards of the main pages (SPEC §15.36): My patterns' cards and its Continue card, the Projects
 * page's, the pattern picker's. A chart is shown whole and crisp; a photo (a kit's) fills its box.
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
  return src ? <img src={src} alt="" className={cx(photo && s.photo)} /> : null;
}

/** A card: its picture (opens it), a name, a line under it, a menu. `onPick` instead of a link: a choice (a picker). */
export function Tile({ href, onPick, picked, src, photo, overlay, title, sub, menu, label, testId, noDrag }: {
  href?: Href;
  onPick?: () => void;
  picked?: boolean;
  src: string | null;
  photo?: boolean;
  /** Shown over the picture while pointing at it (the size). */
  overlay?: ReactNode;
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
    </>
  );
  return (
    <div className={cx(s.card, picked && s.picked, href && s.linkCard)} data-testid={testId}>
      {href ? (
        <Link href={href} className={s.preview} tabIndex={-1} aria-hidden draggable={noDrag ? false : undefined}>{picture}</Link>
      ) : (
        <button type="button" className={s.preview} aria-label={label} aria-pressed={picked} onClick={onPick}>{picture}</button>
      )}
      <div className={s.cardFoot}>
        <div className={s.cardText}>
          {href ? <Link href={href} className={s.name} aria-label={label} draggable={noDrag ? false : undefined}>{title}</Link> : <button type="button" className={cx(s.name, s.nameButton)} onClick={onPick}>{title}</button>}
          {sub && <span className={s.cardSub}>{sub}</span>}
        </div>
        {menu}
      </div>
    </div>
  );
}

/** The big card at the top of a page: the picture, a kicker, the title, facts, buttons. */
export function Hero({ href, src, photo, kicker, title, label, children, actions, testId }: {
  href?: Href;
  src: string | null;
  photo?: boolean;
  kicker: ReactNode;
  title: string;
  label: string;
  /** The facts under the title. */
  children?: ReactNode;
  actions?: ReactNode;
  testId?: string;
}) {
  return (
    <section className={s.continue} data-testid={testId}>
      {href ? (
        <Link href={href} className={s.continuePreview} aria-label={label}><Picture src={src} photo={photo} /></Link>
      ) : (
        <div className={s.continuePreview} aria-label={label}><Picture src={src} photo={photo} /></div>
      )}
      <div className={s.continueText}>
        <span className={s.kicker}>{kicker}</span>
        <h1>{title}</h1>
        {children}
        {actions && <div className={s.continueButtons}>{actions}</div>}
      </div>
    </section>
  );
}
