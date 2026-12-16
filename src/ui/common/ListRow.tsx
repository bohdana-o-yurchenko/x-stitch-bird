"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cx } from "../kit";
import s from "./listRow.module.css";

type Href = React.ComponentProps<typeof Link>["href"];

/**
 * A row of a main page's list (SPEC §15.83), the same for a design and a project: what's before it (a project's handle
 * and place), the picture, the name, one line of what it is; its buttons on the right. All of the row opens it.
 */
export function ListRow({ href, onOpen, name, label, src, photo, lead, facts, actions, size, className, testId, ...rest }: {
  href: Href;
  /** Clicked on its link: may stop the opening (`preventDefault`) and open it later, or not at all. */
  onOpen?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  name: string;
  /** The link's name for screen readers ("Open …"). */
  label: string;
  src: string | null;
  /** A photo (a kit's): whole, not pixelated. */
  photo?: boolean;
  lead?: ReactNode;
  facts: ReactNode;
  actions: ReactNode;
  /** lg: a touch row — all of it is the link (phones and tablets). */
  size?: "md" | "lg";
  className?: string;
  testId?: string;
} & Omit<HTMLAttributes<HTMLDivElement>, "className" | "children">) {
  return (
    <div className={cx(s.row, size === "lg" && s.lg, className)} data-testid={testId} {...rest}>
      {lead}
      <span className={s.thumb}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src ? <img src={src} alt="" className={photo ? s.photo : undefined} /> : null}
      </span>
      <span className={s.text}>
        <Link href={href} className={s.name} draggable={false} aria-label={label} onClick={onOpen}>{name}</Link>
        <span className={s.facts}>{facts}</span>
      </span>
      <span className={s.actions}>{actions}</span>
    </div>
  );
}

/** The rows' card when they aren't in a group's (My designs, one list). */
export const listRowsClass = s.rows;
/** Over the row's link, clickable (a drag handle). */
export const listRowAboveClass = s.above;
