"use client";

import type { ReactNode } from "react";
import { cx, Icon, Tag, unknownSwatchClass, useDevice, type IconName } from "../kit";
import s from "./materialTile.module.css";

/** Where it is: in the stash · set aside or covered · on its way · missing. */
export type TileSign = "spool" | "check" | "truck" | "alert";

/**
 * A colour, a bead, a fabric or a stitch in a gallery: its sample, its code and name; one press chooses it. On a phone a
 * colour shows its number alone (its name is where it opens, and still said).
 */
export function MaterialTile({ hex, round, cloth, unknown, picture, code, title, sign, tag, on, onPick, onOpen, name, testId, data }: {
  hex?: string;
  /** A bead. */
  round?: boolean;
  /** A fabric. */
  cloth?: boolean;
  /** Its colour isn't known. */
  unknown?: boolean;
  /** A stitch's drawing, instead of a colour. */
  picture?: ReactNode;
  code: string;
  title?: string;
  sign?: { icon: TileSign & IconName; label: string } | null;
  /** A word beside its name ("yours", "Discontinued"). */
  tag?: { text: string; testId?: string } | null;
  on: boolean;
  onPick: () => void;
  /** A double click: taken at once (a picker). */
  onOpen?: () => void;
  /** Its name for screen readers, else its words. */
  name?: string;
  testId?: string;
  data?: Record<`data-${string}`, string | undefined>;
}) {
  const short = useDevice() === "phone" && !picture && !cloth;
  const word = tag && <span data-testid={tag.testId}><Tag>{tag.text}</Tag></span>;
  return (
    <button type="button" className={cx(s.tile, !!picture && s.stitch)} aria-pressed={on} aria-label={name ?? (short ? [code, title].filter(Boolean).join(", ") : undefined)} onClick={onPick} onDoubleClick={onOpen} data-testid={testId} {...data}>
      {picture ? <span className={s.picture}>{picture}</span> : <span className={cx(s.sample, round && s.round, unknown && unknownSwatchClass)} style={unknown ? undefined : { backgroundColor: hex }} />}
      {!short && <span className={s.name}><b title={code}>{code}</b>{word}</span>}
      <span className={cx(s.under, sign?.icon === "alert" && s.missing)}>
        {short ? <b>{code}</b> : <span className={s.title}>{title}</span>}
        {sign && <span className={s.sign} role="img" aria-label={sign.label} title={sign.label} data-testid="stash-mark"><Icon name={sign.icon} /></span>}
      </span>
    </button>
  );
}
