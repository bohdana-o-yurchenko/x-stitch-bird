"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { libraryColor } from "@/core/catalog/catalog";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { Held } from "@/core/projects/plan";
import { beadUnit, DEFAULT_PRECIOSA_SIZE, emptyBead, emptyThread, type BeadStash, type FabricStash, type StashItem, type ThreadStash } from "@/core/stash/stash";
import { cx } from "../common/widgets";
import s from "./stashControls.module.css";

export interface CapsuleOption {
  id: string;
  label: string;
  /** Said whole: "Take from 310: 1 m". */
  title: string;
  disabled?: boolean;
  onClick: () => void;
}

/**
 * What can be taken (−) or added (+): the sign once, the amounts beside it, in line. `hidden`: its place
 * stays, so nothing moves when there's something to take.
 */
export function Capsule({ sign, options, hidden }: { sign: "−" | "+"; options: CapsuleOption[]; hidden?: boolean }) {
  return (
    <span className={cx(s.capsule, sign === "+" ? s.add : s.take, hidden && s.hidden)} role="group">
      <span className={s.sign} aria-hidden>{sign}</span>
      {options.map((o) => (
        <button key={o.id} type="button" className={s.option} disabled={o.disabled || hidden} title={o.title} aria-label={o.title} onClick={o.onClick} data-testid={`${sign === "+" ? "add" : "take"}-${o.id}`}>{o.label}</button>
      ))}
    </span>
  );
}

/**
 * How much there is; under it, when some is set aside for projects, a thin bar of how much (the words are its hint), and
 * what the open projects lack.
 */
function Value({ amount, empty, set, all, words, missing, field }: { amount: string; empty: boolean; set: number; all: number; words: string; missing?: string; field?: ReactNode }) {
  const split = all > 0 && set > 0;
  return (
    <span className={s.value} title={all > 0 && !field ? words : undefined}>
      {/* keyed by itself: a changed amount shows that it changed; typed into (the Stash view): the field */}
      {field ?? (!(empty && missing) && <b key={amount} className={cx(s.amount, empty && s.empty)} data-testid="row-amount">{empty ? "—" : amount}</b>)}
      {split && <span className={s.bar} role="img" aria-label={words} data-testid="row-bar"><span style={{ width: `${Math.min(100, (set / all) * 100)}%` }} /></span>}
      {missing && <small className={s.missing} data-testid="row-missing">{missing}</small>}
    </span>
  );
}

/** A row of the list: − on the left, the value in the middle, + on the right. */
function Line({ take, value, add, canEdit, none }: { take: CapsuleOption[]; value: ReactNode; add: CapsuleOption[]; canEdit: boolean; none: boolean }) {
  return (
    <div className={cx(s.line, !canEdit && s.readOnly)}>
      {canEdit && <span className={cx(s.side, s.left)}><Capsule sign="−" options={take} hidden={none} /></span>}
      {value}
      {canEdit && <span className={s.side}><Capsule sign="+" options={add} /></span>}
    </div>
  );
}

/** Floss or beads in a list's row. Preciosa: a line for each size there is. */
export function StashControlsView({ entry, kind, items, held, missing = 0, canEdit, amount, steps, renderField }: {
  entry: ColorEntry; kind: "thread" | "bead"; items: readonly StashItem[]; held: Held | undefined; missing?: number; canEdit: boolean;
  /** The words for what a row holds. */
  amount: (item: ThreadStash | BeadStash) => string;
  /** What − and + do for a row. */
  steps: (item: ThreadStash | BeadStash) => { take: CapsuleOption[]; add: CapsuleOption[] };
  /** The amount typed into (the Stash view). */
  renderField?: (item: ThreadStash | BeadStash, stored: StashItem | undefined, words: string) => ReactNode;
}) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const n = (v: number) => (kind === "thread" ? t("amount_metre", { n: Math.round(v * 10) / 10 }) : t("amount_bead", { n: Math.ceil(v) }));
  const weighed = kind === "bead" && beadUnit(libraryColor(entry.id) ?? entry) === "weight";
  const lines = (items.length ? items : [kind === "thread" ? emptyThread(entry.id) : emptyBead(entry.id, weighed ? DEFAULT_PRECIOSA_SIZE : undefined)]) as readonly (ThreadStash | BeadStash)[];
  const all = held ? held.have + held.coming : 0, set = held ? Math.min(held.booked, all) : 0;
  const words = `${set > 0 ? `${t("setAsideN", { n: n(set) })} · ` : ""}${t("freeN", { n: n(Math.max(0, all - set)) })}`;
  return (
    <div className={cx(s.controls, kind === "bead" && s.beads)} data-testid="row-stash">
      {lines.map((item, at) => {
        const last = at === lines.length - 1, size = item.what === "bead" && item.size && lines.length > 1 ? `${item.size}: ` : "";
        const field = renderField?.(item, items.find((x) => x.id === item.id), size + amount(item));
        return <Line key={item.id} {...steps(item)} canEdit={canEdit} none={!items.length} value={<Value amount={size + amount(item)} empty={!items.length} set={last ? set : 0} all={last ? all : 0} words={words} missing={last && missing > 0 ? tp("shortN", { n: n(missing) }) : undefined} field={field} />} />;
      })}
    </div>
  );
}

/** Fabric in a list's row: − a piece there is (a free one first), + one of the usual cuts. */
export function FabricStashControlsView({ pieces, booked, missing = 0, canEdit, take, add }: { pieces: readonly FabricStash[]; booked: ReadonlyMap<string, string> | undefined; missing?: number; canEdit: boolean; take: CapsuleOption[]; add: CapsuleOption[] }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const set = pieces.filter((p) => booked?.has(p.id)).length;
  const words = `${set > 0 ? `${t("setAsideN", { n: set })} · ` : ""}${t("freeN", { n: pieces.length - set })}`;
  return (
    <div className={cx(s.controls, s.fabric)} data-testid="row-stash">
      <Line take={take} add={add} canEdit={canEdit} none={!pieces.length} value={<Value amount={t("badgePieces", { n: pieces.length })} empty={!pieces.length} set={set} all={pieces.length} words={words} missing={missing > 0 ? tp("shortN", { n: t("badgePieces", { n: missing }) }) : undefined} />} />
    </div>
  );
}
