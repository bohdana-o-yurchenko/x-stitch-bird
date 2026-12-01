"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import { amountParts, beadUnit, DEFAULT_PRECIOSA_SIZE, emptyBead, emptyThread, FABRIC_CUTS, newPieceId, PRECIOSA_SIZES, step, stepsFor, type BeadStash, type FabricStash, type PreciosaSize, type StashItem, type StashStep, type ThreadStash } from "@/core/stash/stash";
import { stashOf, stashStore } from "@/editor/stash";
import { cx, ui } from "../common/widgets";
import panel from "../threads/colourPanel.module.css";
import s from "./stash.module.css";
import { useStash } from "./useStash";
import { usePlan } from "../projects/useProjects";
import { Icon } from "../common/Icon";

/** "2 skeins · 1 m · leftovers" — an entry's amount in words. */
export function useAmount() {
  const t = useTranslations("stash");
  return (item: StashItem) => (item.what === "fabric" ? t("piece", { w: item.w, h: item.h }) : amountParts(item).map(([k, n]) => t(`amount_${k}`, { n })).join(" · ") || t("none"));
}

/** How much of a colour or fabric is in the stash, short ("2 skeins · 1.5 m", "2 pieces"); null when none. */
export function useStashShort() {
  const t = useTranslations("stash");
  const amount = useAmount();
  return (entries: StashItem[]) => (!entries.length ? null : entries[0]!.what === "fabric" ? t("badgePieces", { n: entries.length }) : entries.map(amount).join(" · "));
}

/**
 * "My stash" in a colour's or fabric's panel (SPEC §15.70): how much is there, and one-tap steps to add or take —
 * floss: skein, 1 m, leftovers; seed beads: pack, leftovers; big beads: piece, pack; Preciosa: 5 g, 10 g, leftovers,
 * per size; fabric: pieces, by the usual cuts or one's own size. Read-only when the feature has gone (§15.68).
 */
export function StashSection({ refId, entry, kind }: { refId: string; entry?: ColorEntry; kind: "thread" | "bead" | "fabric" }) {
  const t = useTranslations("stash");
  const { items, level, failed } = useStash();
  const amount = useAmount();
  if (level === "none") return null;
  const canEdit = level === "use";
  const mine = stashOf(items, refId);
  return (
    <section className={cx(panel.section, s.section)} data-testid="stash-section">
      <h3>{t("title")}</h3>
      {!items ? <p className={ui.hint}>{failed ? t("unreachable") : t("loading")}</p>
        : kind === "fabric" ? <FabricPieces refId={refId} pieces={mine as FabricStash[]} canEdit={canEdit} />
        : kind === "bead" && entry && beadUnit(entry) === "weight" ? <PreciosaSizes refId={refId} entry={entry} entries={mine as BeadStash[]} canEdit={canEdit} />
        : <Steps item={(mine[0] as ThreadStash | BeadStash | undefined) ?? (kind === "thread" ? emptyThread(refId) : emptyBead(refId))} entry={entry} canEdit={canEdit} amount={amount} />}
      {kind !== "fabric" && <Booked refId={refId} kind={kind} />}
      {failed && items && <p className={ui.warn}>{t("notSaved")}</p>}
    </section>
  );
}

function Steps({ item, entry, canEdit, amount, label }: { item: ThreadStash | BeadStash; entry?: ColorEntry; canEdit: boolean; amount: (i: StashItem) => string; label?: string }) {
  const t = useTranslations("stash");
  const steps = stepsFor(item, entry);
  const has = (k: StashStep) => amountParts(item).some(([p]) => p === k || (k === "half" && p === "metre") || (k === "piece" && p === "bead") || ((k === "grams5" || k === "grams10") && p === "grams"));
  return (
    <div className={s.steps}>
      <p className={s.amount} data-testid="stash-amount">{label && <b>{label} </b>}{amount(item)}</p>
      {canEdit && (
        <div className={s.row}>
          {steps.map((k) => (
            <span key={k} className={s.step}>
              <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => stashStore.put(step(item, k))} data-testid={`stash-add-${k}`}>+ {t(`step_${k}`)}</button>
              {has(k) && <button type="button" className={cx(ui.btn, ui.sm, s.minus)} onClick={() => stashStore.put(step(item, k, -1))} aria-label={t("takeOne", { what: t(`step_${k}`) })} title={t("takeOne", { what: t(`step_${k}`) })}>−</button>}
            </span>
          ))}
        </div>
      )}
      {!canEdit && amountParts(item).length > 0 && <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => stashStore.remove(item.id)}>{t("removeAll")}</button>}
    </div>
  );
}

function PreciosaSizes({ refId, entry, entries, canEdit }: { refId: string; entry: ColorEntry; entries: BeadStash[]; canEdit: boolean }) {
  const t = useTranslations("stash");
  const amount = useAmount();
  const [size, setSize] = useState<PreciosaSize>(DEFAULT_PRECIOSA_SIZE);
  const sizes = Object.keys(PRECIOSA_SIZES) as PreciosaSize[];
  const shown = entries.length ? entries : [];
  const adding = entries.find((e) => e.size === size) ?? emptyBead(refId, size);
  return (
    <>
      {shown.map((e) => <Steps key={e.id} item={e} entry={entry} canEdit={canEdit} amount={amount} label={e.size} />)}
      {canEdit && !entries.some((e) => e.size === size) && (
        <div className={s.row}>
          <select className={ui.input} aria-label={t("size")} value={size} onChange={(ev) => setSize(ev.target.value as PreciosaSize)}>
            {sizes.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
          <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => stashStore.put(step(adding, "grams5"))}>+ {t("step_grams5")}</button>
          <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => stashStore.put(step(adding, "grams10"))}>+ {t("step_grams10")}</button>
        </div>
      )}
      <p className={ui.hint}>{t("gramsHint")}</p>
    </>
  );
}

function FabricPieces({ refId, pieces, canEdit }: { refId: string; pieces: FabricStash[]; canEdit: boolean }) {
  const t = useTranslations("stash");
  const [own, setOwn] = useState<{ w: string; h: string } | null>(null);
  const add = (w: number, h: number) => stashStore.put({ id: newPieceId(refId), what: "fabric", ref: refId, w, h });
  const ok = own && Number(own.w) > 0 && Number(own.h) > 0 && Number(own.w) <= 1000 && Number(own.h) <= 1000;
  return (
    <div className={s.steps}>
      {pieces.length ? (
        <ul className={s.pieces}>
          {pieces.map((p) => (
            <li key={p.id} data-testid="stash-piece">
              <span>{t("piece", { w: p.w, h: p.h })}</span>
              <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => stashStore.remove(p.id)} aria-label={t("removePiece", { w: p.w, h: p.h })} title={t("removePiece", { w: p.w, h: p.h })}>✕</button>
            </li>
          ))}
        </ul>
      ) : <p className={s.amount}>{t("none")}</p>}
      {canEdit && (
        <div className={s.row}>
          <span className={s.label}>{t("addPiece")}</span>
          {FABRIC_CUTS.map(([w, h]) => <button key={`${w}x${h}`} type="button" className={cx(ui.btn, ui.sm)} onClick={() => add(w, h)} data-testid={`stash-cut-${w}x${h}`}>{t("cut", { w, h })}</button>)}
          {!own && <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => setOwn({ w: "", h: "" })}>{t("ownSize")}</button>}
        </div>
      )}
      {canEdit && own && (
        <div className={s.row}>
          <input className={cx(ui.input, s.cm)} inputMode="decimal" aria-label={t("width")} placeholder={t("width")} value={own.w} onChange={(e) => setOwn({ ...own, w: e.target.value })} />
          <span>×</span>
          <input className={cx(ui.input, s.cm)} inputMode="decimal" aria-label={t("height")} placeholder={t("height")} value={own.h} onChange={(e) => setOwn({ ...own, h: e.target.value })} />
          <span>{t("cm")}</span>
          <button type="button" className={cx(ui.btn, ui.sm, ui.primary)} disabled={!ok} onClick={() => {
            add(Number(own.w), Number(own.h));
            setOwn(null);
          }}>{t("add")}</button>
        </div>
      )}
    </div>
  );
}

/**
 * Who this colour is for (SPEC §15.73): each project that got some — 📌 when ordered for it — what's free, and what's
 * on its way. Shown when there are projects.
 */
function Booked({ refId, kind }: { refId: string; kind: "thread" | "bead" }) {
  const t = useTranslations("stash");
  const plan = usePlan();
  const h = plan?.held.get(refId);
  if (!h || (!h.booked && !h.coming)) return null;
  const n = (v: number) => (kind === "thread" ? t("amount_metre", { n: Math.round(v * 10) / 10 }) : t("amount_bead", { n: Math.ceil(v) }));
  const name = (id: string) => plan!.projects.find((p) => p.project.id === id)?.project.name ?? "";
  const free = Math.max(0, h.have + h.coming - h.booked);
  return (
    <ul className={s.whoHas} data-testid="stash-booked">
      {h.by.map((x) => <li key={x.project}>{x.pinned && <Icon name="pin" size={12} />}{t("forProject", { n: n(x.amount), name: name(x.project) })}</li>)}
      <li className={s.free}>{t("freeN", { n: n(free) })}</li>
      {h.coming > 0 && <li><Icon name="truck" size={13} />{t("comingN", { n: n(h.coming) })}</li>}
    </ul>
  );
}
