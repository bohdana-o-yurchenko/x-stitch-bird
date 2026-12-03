"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { libraryColor } from "@/core/catalog/catalog";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { Held } from "@/core/projects/plan";
import { beadUnit, canTake, DEFAULT_PRECIOSA_SIZE, emptyBead, emptyThread, FABRIC_CUTS, newPieceId, step, stepsFor, type BeadStash, type FabricStash, type StashItem, type ThreadStash } from "@/core/stash/stash";
import { stashStore } from "@/editor/stash";
import { cx } from "../common/widgets";
import { useAmount } from "./StashSection";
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
 * What can be taken (−) or added (+): the sign once, the amounts beside it, as one rounded thing. `hidden`: its place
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

/** A colour entry's − and +: the biggest amount next to the value, both ways. */
export function useStashSteps(code: string, entry: ColorEntry | undefined) {
  const t = useTranslations("stash");
  return (item: ThreadStash | BeadStash) => {
    const steps = stepsFor(item, entry);
    const option = (k: (typeof steps)[number], d: 1 | -1): CapsuleOption => {
      const what = t(`step_${k}`);
      return { id: k, label: what, title: t(d < 0 ? "takeFrom" : "addTo", { what, code }), disabled: d < 0 && !canTake(item, k, entry), onClick: () => stashStore.put(step(item, k, d, entry)) };
    };
    return { take: [...steps].reverse().map((k) => option(k, -1)), add: steps.map((k) => option(k, 1)) };
  };
}

/** How much there is, and under it what's set aside for projects and what's free: a bar, and the words. */
function Value({ amount, empty, set, all, words }: { amount: string; empty: boolean; set: number; all: number; words: ReactNode }) {
  return (
    <span className={s.value}>
      {/* keyed by itself: a changed amount shows that it changed */}
      <b key={amount} className={cx(s.amount, empty && s.empty)} data-testid="row-amount">{empty ? "—" : amount}</b>
      {all > 0 && set > 0 && <span className={s.bar} aria-hidden><span style={{ width: `${Math.min(100, (set / all) * 100)}%` }} /></span>}
      {all > 0 && <small className={s.split} data-testid="row-split">{words}</small>}
    </span>
  );
}

/** A row of the list: − on the left, the value in the middle, + on the right. */
function Line({ take, value, add, canEdit, none }: { take: CapsuleOption[]; value: ReactNode; add: CapsuleOption[]; canEdit: boolean; none: boolean }) {
  return (
    <div className={cx(s.line, !canEdit && s.readOnly, none && s.noneYet)}>
      {canEdit && <span className={cx(s.side, s.left)}><Capsule sign="−" options={take} hidden={none} /></span>}
      {value}
      {canEdit && <span className={s.side}><Capsule sign="+" options={add} /></span>}
    </div>
  );
}

/** Floss or beads in a list's row. Preciosa: a line for each size there is. */
export function StashControls({ entry, kind, items, held, canEdit }: { entry: ColorEntry; kind: "thread" | "bead"; items: readonly StashItem[]; held: Held | undefined; canEdit: boolean }) {
  const t = useTranslations("stash");
  const amount = useAmount();
  const steps = useStashSteps(entry.code, entry);
  const n = (v: number) => (kind === "thread" ? t("amount_metre", { n: Math.round(v * 10) / 10 }) : t("amount_bead", { n: Math.ceil(v) }));
  const weighed = kind === "bead" && beadUnit(libraryColor(entry.id) ?? entry) === "weight";
  const lines = (items.length ? items : [kind === "thread" ? emptyThread(entry.id) : emptyBead(entry.id, weighed ? DEFAULT_PRECIOSA_SIZE : undefined)]) as readonly (ThreadStash | BeadStash)[];
  const all = held ? held.have + held.coming : 0, set = held ? Math.min(held.booked, all) : 0;
  const words = [set > 0 ? t("setAsideN", { n: n(set) }) : null, t("freeN", { n: n(Math.max(0, all - set)) })].filter(Boolean).join(" · ");
  return (
    <div className={cx(s.controls, kind === "bead" && s.beads)} data-testid="row-stash">
      {lines.map((item, at) => {
        const last = at === lines.length - 1, size = item.what === "bead" && item.size && lines.length > 1 ? `${item.size}: ` : "";
        return <Line key={item.id} {...steps(item)} canEdit={canEdit} none={!items.length} value={<Value amount={size + amount(item)} empty={!items.length} set={last ? set : 0} all={last ? all : 0} words={words} />} />;
      })}
    </div>
  );
}

/** Fabric in a list's row: − a piece there is (a free one first), + one of the usual cuts. */
export function FabricStashControls({ refId, code, pieces, booked, canEdit }: { refId: string; code: string; pieces: readonly FabricStash[]; booked: ReadonlyMap<string, string> | undefined; canEdit: boolean }) {
  const t = useTranslations("stash");
  const set = pieces.filter((p) => booked?.has(p.id)).length;
  const sizes = new Map<string, FabricStash[]>();
  for (const p of pieces) sizes.set(`${p.w}×${p.h}`, [...(sizes.get(`${p.w}×${p.h}`) ?? []), p]);
  // three fit; the rest are in the fabric's panel
  const take = [...sizes].slice(0, 3).map(([size, list]): CapsuleOption => ({
    id: size, label: list.length > 1 ? `${size} (${list.length})` : size, title: t("takeFrom", { what: size, code }),
    onClick: () => stashStore.remove((list.find((p) => !booked?.has(p.id)) ?? list[0]!).id),
  }));
  const add = FABRIC_CUTS.map(([w, h]): CapsuleOption => ({ id: `${w}x${h}`, label: `${w}×${h}`, title: t("addTo", { what: `${w}×${h}`, code }), onClick: () => stashStore.put({ id: newPieceId(refId), what: "fabric", ref: refId, w, h }) }));
  const words = [set > 0 ? t("setAsideN", { n: set }) : null, t("freeN", { n: pieces.length - set })].filter(Boolean).join(" · ");
  return (
    <div className={cx(s.controls, s.fabric)} data-testid="row-stash">
      <Line take={take} add={add} canEdit={canEdit} none={!pieces.length} value={<Value amount={t("badgePieces", { n: pieces.length })} empty={!pieces.length} set={set} all={pieces.length} words={words} />} />
    </div>
  );
}
