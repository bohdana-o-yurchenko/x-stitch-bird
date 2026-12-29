"use client";

import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cx, Icon, Preview, type IconName } from "../kit";
import s from "./linkRow.module.css";

type Words = { title: string; testId?: string; className?: string };
type Leads = Words & {
  icon: IconName;
  /** What is there now ("Synced, 14:20"). */
  sub?: ReactNode;
  /** Something is wrong there: `sub` in red. */
  bad?: boolean;
} & ({ href: string; onClick?: undefined } | { onClick: () => void; href?: undefined });

/** A row that leads somewhere: a sign, a name and what is there now, an arrow. In a list a thin line stands between two. */
export function LinkRow({ icon, title, sub, bad, href, onClick, testId, className }: Leads) {
  const inside = (
    <>
      <span className={s.sign}><Icon name={icon} /></span>
      <span className={s.words}>{title}{sub !== undefined && <small className={cx(bad && s.bad)}>{sub}</small>}</span>
      <span className={s.go}><Icon name="right" /></span>
    </>
  );
  const look = cx(s.row, s.leads, className);
  return href !== undefined ? <Link href={href} className={look} data-testid={testId}>{inside}</Link> : <button type="button" className={look} data-testid={testId} onClick={onClick}>{inside}</button>;
}

/** The same row for one of several to choose from: its picture, its name and the one button (`action`). */
export function PictureRow({ src, title, action, testId, className }: Words & { src: string | null; action: ReactNode }) {
  return (
    <div className={cx(s.row, s.pictured, className)} data-testid={testId}>
      <Preview src={src} ratio="1 / 1" grow className={s.picture} />
      <span className={s.words}>{title}</span>
      {action}
    </div>
  );
}
