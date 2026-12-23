"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { FabricLine, Line, Plan, ProjectPlan } from "@/core/projects/plan";
import type { BeadNeed, ThreadNeed } from "@/core/projects/projects";
import { FABRIC_CUTS, type BeadStash, type FabricStash, type PreciosaSize, PRECIOSA_SIZES, type StashItem } from "@/core/stash/stash";
import { libraryColor } from "@/core/catalog/catalog";
import { NOTE } from "@/core/text/limits";
import { Link } from "@/i18n/navigation";
import { Async } from "../common/Async";
import { Icon } from "../common/Icon";
import { cx, ui } from "../common/widgets";
import s from "./stash.module.css";
import c from "./stashControls.module.css";
import { Button, controlClass, RowsSkeleton, Select, TextArea } from "../kit";
import { Capsule, type CapsuleOption } from "./StashControlsView";
import type { useFabricPieces } from "./useStashSection";
import { panelStyles } from "../common/materialsStyles";

/**
 * "My stash" in a colour's or fabric's panel (SPEC §15.70): the frame; what's in it (`body`, `booked`, `buy`) comes in.
 */
export function StashSectionView({ canEdit, items, failed, onRetry, body, note, booked, buy }: { canEdit: boolean; items: unknown; failed: boolean; onRetry: () => void; body: ReactNode; /** The colour's or fabric's note. */ note: ReactNode; booked: ReactNode; buy: ReactNode }) {
  const t = useTranslations("stash");
  return (
    <section className={cx(panelStyles.section, s.section)} data-testid="stash-section">
      <h3>{t("title")}</h3>
      <Async data={items} failed={failed} onRetry={onRetry} errorTitle={t("unreachable")} skeleton={<RowsSkeleton rows={2} lines={1} height={36} />}>
        {() => body}
      </Async>
      {booked}
      {buy}
      {note}
      {!canEdit && <p className={ui.hint} data-testid="stash-read-only">{t("readOnly")}</p>}
    </section>
  );
}

/** A colour's or fabric's note (core/notes): read when it can't be changed, nothing when there's none. */
export function NoteFieldView({ note, ready, canEdit, onSave }: { note: string; /** The notes are read: else the field waits. */ ready: boolean; canEdit: boolean; onSave: (v: string) => void }) {
  const t = useTranslations("stash");
  const [draft, setDraft] = useState<string | null>(null);
  if (!canEdit) return note ? <p className={s.note} data-testid="stash-note-text">{note}</p> : null;
  const commit = () => {
    if (draft !== null && draft.trim() !== note) onSave(draft);
    setDraft(null);
  };
  return (
    <TextArea className={s.noteField} maxLength={NOTE} disabled={!ready} aria-label={t("note")} placeholder={t("note")} value={draft ?? note} testId="stash-note-input"
      onChange={setDraft} onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.blur();
        else if (e.key === "Escape" && draft !== null) {
          e.stopPropagation();
          setDraft(null);
        }
      }} />
  );
}

export function StepsView({ some, said, label, canEdit, take, add, onRemoveAll }: { some: boolean; said: string; label?: string; canEdit: boolean; take: CapsuleOption[]; add: CapsuleOption[]; onRemoveAll: () => void }) {
  const t = useTranslations("stash");
  return (
    <div className={c.card}>
      <p key={said} className={cx(c.cardAmount, c.amount, !some && c.cardNone)} data-testid="stash-amount">{label && <span className={c.cardSize}>{label} </span>}{said}</p>
      {canEdit ? (
        <div className={c.cardButtons}>
          {some && <Capsule sign="−" options={take} />}
          <Capsule sign="+" options={add} />
        </div>
      ) : some && <div><Button variant="ghost" size="sm" onClick={onRemoveAll}>{t("removeAll")}</Button></div>}
    </div>
  );
}

export function PreciosaSizesView({ entries, size, onSize, canEdit, add, renderSteps }: { entries: BeadStash[]; size: PreciosaSize; onSize: (v: PreciosaSize) => void; canEdit: boolean; add: CapsuleOption[]; renderSteps: (e: BeadStash) => ReactNode }) {
  const t = useTranslations("stash");
  const sizes = Object.keys(PRECIOSA_SIZES) as PreciosaSize[];
  const shown = entries.length ? entries : [];
  return (
    <>
      {shown.map(renderSteps)}
      {canEdit && !entries.some((e) => e.size === size) && (
        <div className={s.row}>
          <Select label={t("size")} value={size} onChange={(v) => onSize(v as PreciosaSize)}>
            {sizes.map((x) => <option key={x} value={x}>{x}</option>)}
          </Select>
          <Capsule sign="+" options={add} />
        </div>
      )}
      <p className={ui.hint}>{t("gramsHint")}</p>
    </>
  );
}

export function FabricPiecesView({ pieces, canEdit, plan, f, toBuy }: { pieces: FabricStash[]; canEdit: boolean; plan: Plan | null; f: ReturnType<typeof useFabricPieces>; toBuy: ReactNode }) {
  const t = useTranslations("stash");
  const { nameOf, lacking, own, setOwn, add, ok } = f;
  return (
    <div className={s.steps}>
      {pieces.length ? (
        <ul className={s.pieces}>
          {pieces.map((p) => (
            <li key={p.id} data-testid="stash-piece">
              <span>{t("piece", { w: p.w, h: p.h })}</span>
              {p.ordered && <span className={s.word}><Icon name="truck" size={13} />{t("comingWord")}</span>}
              {plan?.pieces.has(p.id) ? <span className={s.word}>{t("forName", { name: nameOf(plan.pieces.get(p.id)!) ?? "" })}</span> : plan ? <span className={cx(s.word, s.wordWould)}>{t("freeWord")}</span> : null}
              <Button variant="ghost" size="sm" onClick={() => f.remove(p.id)} aria-label={t("removePiece", { w: p.w, h: p.h })} title={t("removePiece", { w: p.w, h: p.h })}>✕</Button>
            </li>
          ))}
        </ul>
      ) : <p className={s.amount}>{t("none")}</p>}
      {lacking.length > 0 && <p className={s.lacking} data-testid="stash-lacking">{t("lackingFor", { names: lacking.map((n) => `«${n}»`).join(", ") })}</p>}
      {canEdit && (
        <div className={s.row}>
          <Capsule sign="+" options={FABRIC_CUTS.map(([w, h]) => ({ id: `${w}x${h}`, label: `${w}×${h}`, title: t("addTo", { what: `${w}×${h}`, code: "" }).trim(), onClick: () => add(w, h) }))} />
          {!own && <Button variant="ghost" size="sm" onClick={() => setOwn({ w: "", h: "" })}>{t("ownSize")}</Button>}
        </div>
      )}
      {/* a size, then on the list or Ordered — one row, as in the Shopping view */}
      {toBuy}
      {canEdit && own && (
        <div className={s.row}>
          <input className={cx(controlClass(), s.cm)} inputMode="decimal" aria-label={t("width")} placeholder={t("width")} value={own.w} onChange={(e) => setOwn({ ...own, w: e.target.value })} />
          <span>×</span>
          <input className={cx(controlClass(), s.cm)} inputMode="decimal" aria-label={t("height")} placeholder={t("height")} value={own.h} onChange={(e) => setOwn({ ...own, h: e.target.value })} />
          <span>{t("cm")}</span>
          <Button variant="primary" size="sm" disabled={!ok} onClick={() => {
            add(Number(own.w), Number(own.h));
            setOwn(null);
          }}>{t("add")}</Button>
        </div>
      )}
    </div>
  );
}

/**
 * The stash in a line, for designing (SPEC §15.79): "у запасах: 3 мотки · відкладено 16 м · вільно 8 м" — nothing when
 * there's none of it (and no stash at all signed out).
 */
export function StashNoteView({ refId, kind, mine, plan, amount, note }: { refId: string; kind: "thread" | "bead" | "fabric"; mine: StashItem[]; plan: Plan | null; amount: (i: StashItem) => string; /** The thing's note. */ note: string }) {
  const t = useTranslations("stash");
  if (!mine.some((i) => i.what !== "fabric" || !i.ordered)) return null;
  const parts: string[] = [];
  if (kind === "fabric") {
    const here = mine.filter((p) => !p.ordered), set = here.filter((p) => plan?.pieces.has(p.id)).length;
    parts.push(t("badgePieces", { n: here.length }));
    if (set) parts.push(t("setAsideN", { n: set }));
  } else {
    parts.push(mine.map(amount).join(" · "));
    const h = plan?.held.get(refId);
    const n = (v: number) => (kind === "thread" ? t("amount_metre", { n: Math.round(v * 10) / 10 }) : t("amount_bead", { n: Math.ceil(v) }));
    if (h && h.booked > 0) parts.push(t("setAsideN", { n: n(Math.min(h.booked, h.have + h.coming)) }), t("freeN", { n: n(Math.max(0, h.have + h.coming - h.booked)) }));
  }
  return (
    <p className={s.note} data-testid="stash-note">
      {t("noteIn", { what: parts.join(" · ") })}
      {note && <span className={s.noteOwn}>{note}</span>}
    </p>
  );
}

/**
 * Where the stash of a colour goes (SPEC §15.73, §15.78): a bar — set aside, free — then what's on its way; and, when an
 * open project lacks it, who (lowering the amount below what's set aside shows here at once).
 */
export function BookedView({ refId, kind, plan }: { refId: string; kind: "thread" | "bead"; plan: Plan | null }) {
  const t = useTranslations("stash");
  const h = plan?.held.get(refId);
  const n = (v: number) => (kind === "thread" ? t("amount_metre", { n: Math.round(v * 10) / 10 }) : t("amount_bead", { n: Math.ceil(v) }));
  const lacking = (plan?.projects ?? []).filter((pp) => [...pp.threads, ...pp.beads].some((l) => (l.sub ?? l.need.ref) === refId && l.short > 0 && !l.would));
  if (!h || (!h.have && !h.coming && !h.booked)) return lacking.length ? <p className={s.lacking} data-testid="stash-lacking">{t("lackingFor", { names: lacking.map((x) => `«${x.project.name}»`).join(", ") })}</p> : null;
  const total = Math.max(h.have + h.coming, h.booked), set = Math.min(h.booked, h.have + h.coming), free = Math.max(0, h.have + h.coming - h.booked);
  return (
    <div className={s.booked} data-testid="stash-booked">
      <div className={s.bar} aria-hidden>
        <span className={s.barSet} style={{ width: `${(set / total) * 100}%` }} />
        <span className={s.barFree} style={{ width: `${(free / total) * 100}%` }} />
      </div>
      <p className={s.barText}>
        {[set > 0 ? t("setAsideN", { n: n(set) }) : null, t("freeN", { n: n(free) })].filter(Boolean).join(" · ")}
        {h.coming > 0 && <span className={s.coming}><Icon name="truck" size={13} />{t("comingN", { n: n(h.coming) })}</span>}
      </p>
      {lacking.length > 0 && <p className={s.lacking} data-testid="stash-lacking">{t("lackingFor", { names: lacking.map((x) => `«${x.project.name}»`).join(", ") })}</p>}
    </div>
  );
}

function ColourProjectsOf({ refId, kind, plan, renderUse }: { refId: string; kind: "thread" | "bead"; plan: Plan; renderUse: (pp: ProjectPlan, l: Line<ThreadNeed | BeadNeed>, n: (v: number) => string) => ReactNode }) {
  const t = useTranslations("stash");
  const n = (v: number) => (kind === "thread" ? t("amount_metre", { n: Math.round(v * 10) / 10 }) : t("amount_bead", { n: Math.ceil(v) }));
  const rows = plan.projects.flatMap((pp) => [...pp.threads, ...pp.beads].filter((l) => l.need.ref === refId || l.sub === refId).map((l) => ({ pp, l })));
  const open = rows.filter((r) => r.pp.project.status !== "done"), used = rows.filter((r) => r.pp.project.status === "done" && r.l.source === "stash");
  if (!rows.length) return <p className={ui.hint}>{t("inNoProject")}</p>;
  return (
    <>
      {open.length > 0 && (
        <ul className={panelStyles.patterns} data-testid="colour-projects">
          {open.map(({ pp, l }) => renderUse(pp, l, n))}
        </ul>
      )}
      {used.length > 0 && <p className={cx(ui.hint, s.used)} data-testid="colour-used">{t("usedIn", { list: used.map(({ pp, l }) => `«${pp.project.name}»${pp.project.finished ? ` (${new Date(pp.project.finished).getFullYear()})` : ""} — ${n("metres" in l.need ? l.need.metres : l.need.beads)}`).join(", ") })}</p>}
    </>
  );
}

function FabricProjectsOf({ refId, plan, renderUse }: { refId: string; plan: Plan; renderUse: (pp: ProjectPlan, l: FabricLine, size: string) => ReactNode }) {
  const t = useTranslations("stash");
  const rows = plan.projects.flatMap((pp) => (pp.fabric && (pp.fabric.need.ref === refId || pp.fabric.piece?.ref === refId) ? [{ pp, l: pp.fabric }] : []));
  const open = rows.filter((r) => r.pp.project.status !== "done"), used = rows.filter((r) => r.pp.project.status === "done" && r.l.source === "stash");
  if (!rows.length) return <p className={ui.hint}>{t("inNoProject")}</p>;
  const size = (l: FabricLine) => t("piece", { w: l.need.w, h: l.need.h });
  return (
    <>
      {open.length > 0 && (
        <ul className={panelStyles.patterns} data-testid="colour-projects">
          {open.map(({ pp, l }) => renderUse(pp, l, size(l)))}
        </ul>
      )}
      {used.length > 0 && <p className={cx(ui.hint, s.used)} data-testid="colour-used">{t("usedIn", { list: used.map(({ pp, l }) => `«${pp.project.name}»${pp.project.finished ? ` (${new Date(pp.project.finished).getFullYear()})` : ""} — ${size(l)}`).join(", ") })}</p>}
    </>
  );
}

export function FabricProjectUseView({ pp, l, size, pic }: { pp: ProjectPlan; l: FabricLine; size: string; pic: { src: string | null; photo: boolean } }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const chips = [
    l.source === "kit" ? <span key="kit" className={s.word}>{tp("from_kit")}</span> : null,
    l.piece ? <span key="set" className={s.word}><Icon name="check" size={12} />{t("setAsideN", { n: t("piece", { w: l.piece.w, h: l.piece.h }) })}</span> : null,
    l.short ? <span key="short" className={cx(s.word, l.would ? s.wordWould : s.wordShort)}>{t("pieceToBuy")}</span> : null,
  ].filter(Boolean);
  return (
    <li key={pp.project.id}>
      <Link className={panelStyles.pattern} href={`/projects/${pp.project.id.slice("project:".length)}`}>
        {/* the pattern's preview or the kit's photo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pic.src ? <img className={cx(panelStyles.thumb, pic.photo && s.thumbPhoto)} src={pic.src} alt="" /> : <span className={panelStyles.thumb} />}
        <span className={panelStyles.patternText}>
          <b>{pp.project.name}</b>
          <small>{[tp(`status_${pp.project.status}`), size].join(" · ")}</small>
          {chips.length > 0 && <span className={s.useChips}>{chips}</span>}
        </span>
        <span className={panelStyles.go} aria-hidden>→</span>
      </Link>
    </li>
  );
}

export function ProjectUseView({ refId, pp, l, n, pic }: { refId: string; pp: ProjectPlan; l: Line<ThreadNeed | BeadNeed>; n: (v: number) => string; pic: { src: string | null; photo: boolean } }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const amount = "metres" in l.need ? l.need.metres : l.need.beads;
  const chips = [
    l.sub && l.need.ref === refId ? <span key="sub" className={s.word}>{t("stitchedWith", { colour: libraryLabel(l.sub) })}</span> : null,
    l.sub && l.need.ref !== refId ? <span key="sub" className={s.word}>{t("insteadOf", { colour: `${l.need.brand} ${l.need.code}` })}</span> : null,
    ...(l.source === "kit" && !l.want ? [<span key="kit" className={s.word}>{tp("from_kit")}</span>]
      : l.would ? [<span key="would" className={cx(s.word, s.wordWould)}>{l.short ? tp("wouldLack", { n: n(l.short) }) : tp("wouldHaveIt")}</span>]
      : [
        l.fromStash > 0 ? <span key="set" className={s.word}><Icon name="check" size={12} />{t("setAsideN", { n: n(l.fromStash) })}</span> : null,
        l.coming > 0 ? <span key="coming" className={s.word}><Icon name="truck" size={13} />{n(l.coming)}</span> : null,
        l.pinned > 0 ? <span key="pin" className={s.word}><Icon name="pin" size={12} />{n(l.pinned)}</span> : null,
        l.short > 0 ? <span key="short" className={cx(s.word, s.wordShort)}>{tp("shortN", { n: n(l.short) })}</span> : null,
      ]),
  ].filter(Boolean);
  return (
    <li key={pp.project.id}>
      <Link className={panelStyles.pattern} href={`/projects/${pp.project.id.slice("project:".length)}`}>
        {/* the pattern's preview or the kit's photo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pic.src ? <img className={cx(panelStyles.thumb, pic.photo && s.thumbPhoto)} src={pic.src} alt="" /> : <span className={panelStyles.thumb} />}
        <span className={panelStyles.patternText}>
          <b>{pp.project.name}</b>
          <small>{[tp(`status_${pp.project.status}`), n(amount)].join(" · ")}</small>
          {chips.length > 0 && <span className={s.useChips}>{chips}</span>}
        </span>
        <span className={panelStyles.go} aria-hidden>→</span>
      </Link>
    </li>
  );
}

const libraryLabel = (ref: string) => {
  const e = libraryColor(ref);
  return e ? `${e.brand} ${e.code}` : ref;
};

/** The projects a colour is in: waits for the plan (its place kept), says when it can't be read. */
export function ColourProjectsView({ plan, failed, onRetry, ...rest }: { refId: string; kind: "thread" | "bead"; plan: Plan | null; failed: boolean; onRetry: () => void; renderUse: (pp: ProjectPlan, l: Line<ThreadNeed | BeadNeed>, n: (v: number) => string) => ReactNode }) {
  const t = useTranslations("stash");
  return (
    <Async data={plan} failed={failed} onRetry={onRetry} errorTitle={t("unreachable")} skeleton={<RowsSkeleton rows={3} height={44} />}>
      {(plan) => <ColourProjectsOf {...rest} plan={plan} />}
    </Async>
  );
}

/** The projects a fabric is on: the same, for a fabric. */
export function FabricProjectsView({ plan, failed, onRetry, ...rest }: { refId: string; plan: Plan | null; failed: boolean; onRetry: () => void; renderUse: (pp: ProjectPlan, l: FabricLine, size: string) => ReactNode }) {
  const t = useTranslations("stash");
  return (
    <Async data={plan} failed={failed} onRetry={onRetry} errorTitle={t("unreachable")} skeleton={<RowsSkeleton rows={3} height={44} />}>
      {(plan) => <FabricProjectsOf {...rest} plan={plan} />}
    </Async>
  );
}
