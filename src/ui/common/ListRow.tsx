"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cx, Icon, iconsInRowClass, Meter, Roll } from "../kit";
import { ItemPicture, type PictureSrc } from "./ItemPicture";
import { percent } from "./progressFormat";
import s from "./listRow.module.css";

type Href = React.ComponentProps<typeof Link>["href"];

/** A column of a wide row; a list shows the same ones in every row, so an empty fact keeps its place. */
export interface RowCell {
  /** need: what is missing · size, colours, crosses, changed: a design's. */
  of: "need" | "size" | "colours" | "crosses" | "changed";
  value: ReactNode;
}

/**
 * A row of a main page's list, the same for a design and a project: a project's `place`, the picture, the name, a line of
 * facts, ⋯. All of it opens it. In a wide list (its own width, not the window's) the facts stand in columns: `who` stays
 * under the name, `cells`, how much is stitched (`share`) and the `days` beside it.
 */
export function ListRow({ href, onOpen, name, label, src, photo, place, line, who, cells, share, days, grip, actions, size, on, moving, held, className, testId, ...rest }: {
  href: Href;
  /** Clicked on its link: may stop the opening (`preventDefault`) and open it later, or not at all. */
  onOpen?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  name: string;
  /** The link's name for screen readers ("Open …"). */
  label: string;
  src: PictureSrc;
  /** A photo (a kit's): smooth, not pixelated. */
  photo?: boolean;
  /** Its place in the queue; null: it has none, the others do. */
  place?: number | null;
  /** All its facts in one line (`ProjectLine`). */
  line: ReactNode;
  who?: ReactNode;
  cells?: readonly RowCell[];
  /** 0–1; null: nothing to say, its place kept; undefined: the list has no such column. */
  share?: number | null;
  /** "≈ 24 days"; on a row with `share`. */
  days?: ReactNode;
  /** It can be dragged: the sign that says so (the hint), when pointed at. On touch the moves are in ⋯. */
  grip?: string;
  actions?: ReactNode;
  /** lg: a touch row — the line only, 48 px buttons. */
  size?: "md" | "lg";
  /** The one open beside the list. */
  on?: boolean;
  /** In the hand: it floats. */
  moving?: boolean;
  /** A picture of it is in the hand: it stays in its place, paler. */
  held?: boolean;
  className?: string;
  testId?: string;
} & Omit<HTMLAttributes<HTMLDivElement>, "className" | "children">) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const wide = !!cells;
  return (
    <div className={cx(s.item, held && s.held, className)} data-testid={testId} {...rest}>
      <div className={cx(s.row, iconsInRowClass, size === "lg" && s.lg, wide && s.wide, share === undefined && s.plain, place !== undefined && s.placed, on && s.on, moving && s.moving)}>
        {place !== undefined && <span className={s.place}>{place}</span>}
        <ItemPicture src={src} photo={photo} small className={s.picture} />
        <span className={s.text}>
          <Link href={href} className={s.name} draggable={false} aria-label={label} title={wide ? name : undefined} onClick={onOpen}>{name}</Link>
          <span className={s.line}>{line}</span>
          {wide && who && <span className={s.who}>{who}</span>}
        </span>
        {cells?.map((c) => <span key={c.of} className={cx(s.cell, s[c.of])}>{c.value}{c.of === "need" && days && <span className={s.under}>{days}</span>}</span>)}
        {share !== undefined && (<>
          <span className={s.bar}>{!!share && <Meter label={t("progressTitle")} value={Math.round(share * 100)} />}</span>
          <span className={cx(s.percent, !share && s.none)}>{share !== null && <Roll text={percent(share, locale)} />}</span>
          <span className={cx(s.cell, s.days)}>{days}</span>
        </>)}
        {grip && <span className={s.grip} title={grip} aria-hidden><Icon name="grip" /></span>}
        {actions && <span className={s.actions}>{actions}</span>}
      </div>
    </div>
  );
}

/** A project being stitched, in the statistics: its picture, name, a wide bar, the percent. In a <li>. */
export function NowRow({ href, name, label, src, photo, share, testId }: { href: Href; name: string; label: string; src: PictureSrc; photo?: boolean; share: number | null; testId?: string }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  return (
    <div className={s.now} data-testid={testId}>
      <ItemPicture src={src} photo={photo} small className={s.picture} />
      <Link href={href} className={s.nowName} aria-label={label}>{name}</Link>
      <span className={s.nowBar}><Meter label={t("progressTitle")} value={Math.round((share ?? 0) * 100)} /></span>
      <span className={cx(s.nowPercent, !share && s.none)}>{share !== null ? percent(share, locale) : "—"}</span>
    </div>
  );
}
