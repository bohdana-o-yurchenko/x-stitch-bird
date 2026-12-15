"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import { amountParts, beadUnit, DEFAULT_PRECIOSA_SIZE, emptyBead, emptyThread, FABRIC_CUTS, newPieceId, PRECIOSA_SIZES, type BeadStash, type FabricStash, type PreciosaSize, type StashItem, type ThreadStash } from "@/core/stash/stash";
import { stashOf, stashStore } from "@/editor/stash";
import { Async } from "../common/Async";
import { cx, ui } from "../common/widgets";
import panel from "../threads/colourPanel.module.css";
import s from "./stash.module.css";
import c from "./stashControls.module.css";
import { Capsule, useStashSteps } from "./StashControls";
import { useStash } from "./useStash";
import { BuyActions } from "./StashManager";
import { FabricToBuy } from "./ShopControls";
import { usePlan } from "../projects/useProjects";
import { useProjectPicture } from "../projects/parts";
import type { FabricLine, Line, ProjectPlan } from "@/core/projects/plan";
import type { BeadNeed, ThreadNeed } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import type { Plan } from "@/core/projects/plan";
import { Icon } from "../common/Icon";
import { libraryColor } from "@/core/catalog/catalog";
import { Link } from "@/i18n/navigation";
import { Button, controlClass, RowsSkeleton, Select } from "../kit";

/** "2 skeins · 1 m" — an entry's amount in words. */
export function useAmount() {
  const t = useTranslations("stash");
  return (item: StashItem) => (item.what === "fabric" ? t("piece", { w: item.w, h: item.h }) : amountParts(item).map(([k, n]) => t(`amount_${k}`, { n })).join(" · ") || t("none"));
}

/** How much of a colour or fabric is in the stash, short ("2 skeins · 1.5 m", "2 pieces"); null when none. */
export function useStashShort() {
  const t = useTranslations("stash");
  const amount = useAmount();
  const piecesHere = (n: number) => (n ? t("badgePieces", { n }) : null);
  return (entries: StashItem[]) => (!entries.length ? null : entries[0]!.what === "fabric" ? piecesHere(entries.filter((i) => !i.ordered).length) : entries.map(amount).join(" · "));
}

/**
 * "My stash" in a colour's or fabric's panel (SPEC §15.70): how much is there, and one-tap steps to add or take —
 * floss: skein, 1 m, 0.5 m; seed beads: pack, 30 beads; big beads: piece, pack; Preciosa: 5 g, 10 g, 30 beads,
 * per size; fabric: pieces, by the usual cuts or one's own size. Read-only without the stitching role (§15.79).
 */
export function StashSection({ refId, entry, kind, label = "" }: { refId: string; entry?: ColorEntry; kind: "thread" | "bead" | "fabric"; /** A fabric's name, for the toasts. */ label?: string }) {
  const t = useTranslations("stash");
  // (changes that haven't reached the account yet are the sync status's to say — B68 §13.2)
  const { items, level, failed } = useStash();
  const amount = useAmount();
  const plan = usePlan();
  if (level === "none") return null;
  const canEdit = level === "use";
  const mine = stashOf(items, refId);
  return (
    <section className={cx(panel.section, s.section)} data-testid="stash-section">
      <h3>{t("title")}</h3>
      <Async data={items} failed={failed} onRetry={stashStore.reload} errorTitle={t("unreachable")} skeleton={<RowsSkeleton rows={2} lines={1} height={36} />}>
        {() => kind === "fabric" ? <FabricPieces refId={refId} label={label} pieces={mine as FabricStash[]} canEdit={canEdit} plan={plan} />
          : kind === "bead" && entry && beadUnit(entry) === "weight" ? <PreciosaSizes refId={refId} entry={entry} entries={mine as BeadStash[]} canEdit={canEdit} />
          : <Steps item={(mine[0] as ThreadStash | BeadStash | undefined) ?? (kind === "thread" ? emptyThread(refId) : emptyBead(refId))} entry={entry} canEdit={canEdit} amount={amount} />}
      </Async>
      {kind !== "fabric" && <Booked refId={refId} kind={kind} />}
      {kind !== "fabric" && canEdit && entry && <BuyActions entry={entry} kind={kind} />}
      {!canEdit && <p className={ui.hint} data-testid="stash-read-only">{t("readOnly")}</p>}
    </section>
  );
}

function Steps({ item, entry, canEdit, amount, label }: { item: ThreadStash | BeadStash; entry?: ColorEntry; canEdit: boolean; amount: (i: StashItem) => string; label?: string }) {
  const t = useTranslations("stash");
  const { take, add } = useStashSteps(entry?.code ?? "", entry)(item);
  const some = amountParts(item).length > 0, said = amount(item);
  return (
    <div className={c.card}>
      <p key={said} className={cx(c.cardAmount, c.amount, !some && c.cardNone)} data-testid="stash-amount">{label && <span className={c.cardSize}>{label} </span>}{said}</p>
      {canEdit ? (
        <div className={c.cardButtons}>
          {some && <Capsule sign="−" options={take} />}
          <Capsule sign="+" options={add} />
        </div>
      ) : some && <div><Button variant="ghost" size="sm" onClick={() => stashStore.remove(item.id)}>{t("removeAll")}</Button></div>}
    </div>
  );
}

function PreciosaSizes({ refId, entry, entries, canEdit }: { refId: string; entry: ColorEntry; entries: BeadStash[]; canEdit: boolean }) {
  const t = useTranslations("stash");
  const amount = useAmount();
  const [size, setSize] = useState<PreciosaSize>(DEFAULT_PRECIOSA_SIZE);
  const sizes = Object.keys(PRECIOSA_SIZES) as PreciosaSize[];
  const shown = entries.length ? entries : [];
  const steps = useStashSteps(entry.code, entry);
  const adding = entries.find((e) => e.size === size) ?? emptyBead(refId, size);
  return (
    <>
      {shown.map((e) => <Steps key={e.id} item={e} entry={entry} canEdit={canEdit} amount={amount} label={e.size} />)}
      {canEdit && !entries.some((e) => e.size === size) && (
        <div className={s.row}>
          <Select label={t("size")} value={size} onChange={(v) => setSize(v as PreciosaSize)}>
            {sizes.map((x) => <option key={x} value={x}>{x}</option>)}
          </Select>
          <Capsule sign="+" options={steps(adding).add} />
        </div>
      )}
      <p className={ui.hint}>{t("gramsHint")}</p>
    </>
  );
}

function FabricPieces({ refId, label, pieces, canEdit, plan }: { refId: string; label: string; pieces: FabricStash[]; canEdit: boolean; plan: Plan | null }) {
  const t = useTranslations("stash");
  const nameOf = (id: string) => plan?.projects.find((x) => x.project.id === id)?.project.name;
  // the open projects that want this fabric and have no piece of it (to buy)
  const lacking = (plan?.toBuy.fabrics ?? []).filter((x) => x.need.ref === refId).map((x) => nameOf(x.project)).filter(Boolean);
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
              {p.ordered && <span className={s.word}><Icon name="truck" size={13} />{t("comingWord")}</span>}
              {plan?.pieces.has(p.id) ? <span className={s.word}>{t("forName", { name: nameOf(plan.pieces.get(p.id)!) ?? "" })}</span> : plan ? <span className={cx(s.word, s.wordWould)}>{t("freeWord")}</span> : null}
              <Button variant="ghost" size="sm" onClick={() => stashStore.remove(p.id)} aria-label={t("removePiece", { w: p.w, h: p.h })} title={t("removePiece", { w: p.w, h: p.h })}>✕</Button>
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
      <FabricToBuy refId={refId} label={label} canEdit={canEdit} />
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
export function StashNote({ refId, kind }: { refId: string; kind: "thread" | "bead" | "fabric" }) {
  const t = useTranslations("stash");
  const { items, level } = useStash();
  const plan = usePlan();
  const amount = useAmount();
  if (level === "none" || !items) return null;
  const mine = stashOf(items, refId);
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
  return <p className={s.note} data-testid="stash-note">{t("noteIn", { what: parts.join(" · ") })}</p>;
}

/**
 * Where the stash of a colour goes (SPEC §15.73, §15.78): a bar — set aside, free — then what's on its way; and, when an
 * open project lacks it, who (lowering the amount below what's set aside shows here at once).
 */
function Booked({ refId, kind }: { refId: string; kind: "thread" | "bead" }) {
  const t = useTranslations("stash");
  const plan = usePlan();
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

/**
 * The projects a colour is in (SPEC §15.78), stitching (§15.79) — drawn as the patterns a colour is in are while
 * designing: a row each, its picture, its name, then its status and how much it needs, and what it has of it (set
 * aside, on its way, ordered for it, missing, would lack, from its kit); → opens it. In the queue's order; what the
 * finished ones used, under them.
 */
export function ColourProjects(props: { refId: string; kind: "thread" | "bead"; lib: Library; patternOf: (id: string) => PatternSummary | undefined }) {
  const t = useTranslations("stash");
  const plan = usePlan();
  const { failed } = useStash();
  return (
    <Async data={plan} failed={failed} onRetry={stashStore.reload} errorTitle={t("unreachable")} skeleton={<RowsSkeleton rows={3} height={44} />}>
      {(plan) => <ColourProjectsOf {...props} plan={plan} />}
    </Async>
  );
}

function ColourProjectsOf({ refId, kind, lib, patternOf, plan }: { refId: string; kind: "thread" | "bead"; lib: Library; patternOf: (id: string) => PatternSummary | undefined; plan: NonNullable<ReturnType<typeof usePlan>> }) {
  const t = useTranslations("stash");
  const n = (v: number) => (kind === "thread" ? t("amount_metre", { n: Math.round(v * 10) / 10 }) : t("amount_bead", { n: Math.ceil(v) }));
  const rows = plan.projects.flatMap((pp) => [...pp.threads, ...pp.beads].filter((l) => l.need.ref === refId || l.sub === refId).map((l) => ({ pp, l })));
  const open = rows.filter((r) => r.pp.project.status !== "done"), used = rows.filter((r) => r.pp.project.status === "done" && r.l.source === "stash");
  if (!rows.length) return <p className={ui.hint}>{t("inNoProject")}</p>;
  return (
    <>
      {open.length > 0 && (
        <ul className={panel.patterns} data-testid="colour-projects">
          {open.map(({ pp, l }) => <ProjectUse key={pp.project.id} refId={refId} pp={pp} l={l} n={n} lib={lib} pattern={pp.project.patternId ? patternOf(pp.project.patternId) : undefined} />)}
        </ul>
      )}
      {used.length > 0 && <p className={cx(ui.hint, s.used)} data-testid="colour-used">{t("usedIn", { list: used.map(({ pp, l }) => `«${pp.project.name}»${pp.project.finished ? ` (${new Date(pp.project.finished).getFullYear()})` : ""} — ${n("metres" in l.need ? l.need.metres : l.need.beads)}`).join(", ") })}</p>}
    </>
  );
}

/** The projects a fabric is on (SPEC §15.78), stitching: the fabric's panel lists them as Floss and Beads do. */
export function FabricProjects(props: { refId: string; lib: Library; patternOf: (id: string) => PatternSummary | undefined }) {
  const t = useTranslations("stash");
  const plan = usePlan();
  const { failed } = useStash();
  return (
    <Async data={plan} failed={failed} onRetry={stashStore.reload} errorTitle={t("unreachable")} skeleton={<RowsSkeleton rows={3} height={44} />}>
      {(plan) => <FabricProjectsOf {...props} plan={plan} />}
    </Async>
  );
}

function FabricProjectsOf({ refId, lib, patternOf, plan }: { refId: string; lib: Library; patternOf: (id: string) => PatternSummary | undefined; plan: NonNullable<ReturnType<typeof usePlan>> }) {
  const t = useTranslations("stash");
  const rows = plan.projects.flatMap((pp) => (pp.fabric && (pp.fabric.need.ref === refId || pp.fabric.piece?.ref === refId) ? [{ pp, l: pp.fabric }] : []));
  const open = rows.filter((r) => r.pp.project.status !== "done"), used = rows.filter((r) => r.pp.project.status === "done" && r.l.source === "stash");
  if (!rows.length) return <p className={ui.hint}>{t("inNoProject")}</p>;
  const size = (l: FabricLine) => t("piece", { w: l.need.w, h: l.need.h });
  return (
    <>
      {open.length > 0 && (
        <ul className={panel.patterns} data-testid="colour-projects">
          {open.map(({ pp, l }) => <FabricProjectUse key={pp.project.id} pp={pp} l={l} size={size(l)} lib={lib} pattern={pp.project.patternId ? patternOf(pp.project.patternId) : undefined} />)}
        </ul>
      )}
      {used.length > 0 && <p className={cx(ui.hint, s.used)} data-testid="colour-used">{t("usedIn", { list: used.map(({ pp, l }) => `«${pp.project.name}»${pp.project.finished ? ` (${new Date(pp.project.finished).getFullYear()})` : ""} — ${size(l)}`).join(", ") })}</p>}
    </>
  );
}

function FabricProjectUse({ pp, l, size, lib, pattern }: { pp: ProjectPlan; l: FabricLine; size: string; lib: Library; pattern: PatternSummary | undefined }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const pic = useProjectPicture(lib, pp.project, pattern);
  const chips = [
    l.source === "kit" ? <span key="kit" className={s.word}>{tp("from_kit")}</span> : null,
    l.piece ? <span key="set" className={s.word}><Icon name="check" size={12} />{t("setAsideN", { n: t("piece", { w: l.piece.w, h: l.piece.h }) })}</span> : null,
    l.short ? <span key="short" className={cx(s.word, s.wordShort)}>{t("pieceToBuy")}</span> : null,
  ].filter(Boolean);
  return (
    <li>
      <Link className={panel.pattern} href={`/projects/${pp.project.id.slice("project:".length)}`}>
        {/* the pattern's preview or the kit's photo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pic.src ? <img className={cx(panel.thumb, pic.photo && s.thumbPhoto)} src={pic.src} alt="" /> : <span className={panel.thumb} />}
        <span className={panel.patternText}>
          <b>{pp.project.name}</b>
          <small>{[tp(`status_${pp.project.status}`), size].join(" · ")}</small>
          {chips.length > 0 && <span className={s.useChips}>{chips}</span>}
        </span>
        <span className={panel.go} aria-hidden>→</span>
      </Link>
    </li>
  );
}

function ProjectUse({ refId, pp, l, n, lib, pattern }: { refId: string; pp: ProjectPlan; l: Line<ThreadNeed | BeadNeed>; n: (v: number) => string; lib: Library; pattern: PatternSummary | undefined }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const pic = useProjectPicture(lib, pp.project, pattern);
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
    <li>
      <Link className={panel.pattern} href={`/projects/${pp.project.id.slice("project:".length)}`}>
        {/* the pattern's preview or the kit's photo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pic.src ? <img className={cx(panel.thumb, pic.photo && s.thumbPhoto)} src={pic.src} alt="" /> : <span className={panel.thumb} />}
        <span className={panel.patternText}>
          <b>{pp.project.name}</b>
          <small>{[tp(`status_${pp.project.status}`), n(amount)].join(" · ")}</small>
          {chips.length > 0 && <span className={s.useChips}>{chips}</span>}
        </span>
        <span className={panel.go} aria-hidden>→</span>
      </Link>
    </li>
  );
}

const libraryLabel = (ref: string) => {
  const e = libraryColor(ref);
  return e ? `${e.brand} ${e.code}` : ref;
};
