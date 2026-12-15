"use client";

import { Fragment, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { colourNameIn, fabricTitle, lookHex } from "@/core/fabrics/fabrics";
import type { Extra } from "@/core/projects/extras";
import type { Project } from "@/core/projects/projects";
import type { Plan, ProjectPlan } from "@/core/projects/plan";
import type { FabricStash } from "@/core/stash/stash";
import type { FabricWant } from "@/core/stash/wants";
import { CopyButton } from "../common/CopyButton";
import { ColourTable, type ColourRow } from "../common/ColourTable";
import { cx, ui } from "../common/widgets";
import { Icon } from "../common/Icon";
import { GetButtonsView as GetButtons } from "../stash/ShopControlsView";
import { cutsFor, needIn } from "../stash/shopMath";
import { FoldCard } from "./Card";
import s from "./projects.module.css";
import { Button, Menu, Select, Table, iconButtonClass, formatNumber } from "../kit";
import { AllSetView } from "./AllSetView";
import { ProjectLinksView as ProjectLinks } from "./ProjectLinksView";
import { STEP, type FabricRow, type Item, type Kind } from "./buyList";
import type { useBuyList } from "./useBuyList";

export interface BuyListParts {
  ToBuyStepper: (p: { refId: string; kind: "thread" | "bead"; need: number; canEdit: boolean; bare?: boolean }) => ReactNode;
  ToBuyButtons: (p: { refId: string; kind: "thread" | "bead"; need: number; forProject?: { id: string; short: number }; onGot?: (how: "buy" | "order", ok: boolean) => void }) => ReactNode;
  ExtraBuyButtons: (p: { p: Project; extra: Extra; onGot: () => void }) => ReactNode;
  ExtraBuyMenu: (p: { p: Project; extra: Extra; name: string }) => ReactNode;
}

const one = (n: number) => Math.round(n * 10) / 10;

/** The copy button and the row's own, side by side: each always in its place. */
const withCopy = (code: string | null, action: ReactNode) => <span className={s.buyAction}>{code && <CopyButton text={code} />}<span className={s.buyActionMain}>{action}</span></span>;

/**
 * What to buy (SPEC §15.72–15.73, §15.77): floss and beads as the Totals section's tables, each colour in one row that
 * changes in place — *Замовлено* (one click: the amount to buy goes on its way, ordered from one project's list it's
 * pinned to that project); then the amount with − / + and *Отримано* (into the stash); then ✓ in the stash, until the
 * page is left. Fabric pieces to cut; copy and CSV of what's to buy. Nothing to buy and nothing on its way: a win.
 * What it shows and does comes in `b` (useBuyList).
 */
export function BuyListsView({ b, plan, project, names, tools, parts, hint = true, onStart, bar = true }: {
  b: ReturnType<typeof useBuyList>;
  plan: Plan;
  /** The list is this project's. */
  project?: ProjectPlan;
  names?: ReadonlyMap<string, string>;
  /** Copy and CSV (connected part). */
  tools: ReactNode;
  /** The connected parts a row uses: the amount to buy and its buttons, a thing to get's buttons and menu. */
  parts: BuyListParts;
  /** Say what ordering and receiving do (the page says it itself otherwise). */
  hint?: boolean;
  /** Nothing to buy for a project not started: start stitching it. */
  onStart?: () => void;
  /** Its own bar (the hint, Copy, CSV); off where the page has them in its head (`BuyTools`). */
  bar?: boolean;
}) {
  const t = useTranslations("projectsPage"), tf = useTranslations("fabric");
  const locale = useLocale();
  const { canEdit, flash, wish, sorted, floss, beads, fabrics, extraRows, nothing, sizes, setSizes, whose, lineOf, unitOf, setAmount, cancel, receive, receiveFabric, getFabricFor, getHandFabric, receiveHandPiece, cancelPiece, unlist, markReceived, keyOf, gotHere, flashed, fabricOf } = b;
  void sorted;
  const fabricRow = ({ project: pp, piece, want, blank }: FabricRow): ColourRow => {
    if (!pp) return handFabricRow(piece, want);
    if (blank) return blankRow(pp, blank);
    const n = pp.fabric!.need, known = n.ref ? fabricOf(n.ref) : undefined, label = n.name ?? t(`base_${n.base}`);
    const cuts = cutsFor(n.w, n.h), size = sizes[pp.project.id] ?? cuts[0]!;
    const got = !!piece && !piece.ordered;
    const getIt = (how: "order" | "buy") => {
      getFabricFor(pp, n.ref!, size, how, label);
    };
    return {
      key: pp.project.id, hex: (known && lookHex(known.look)) ?? "var(--surface2)", label: known ? fabricTitle(known) : label,
      name: known && known.colourName !== known.code ? colourNameIn(known, locale) : undefined,
      note: names ? <ProjectLinks of={[pp.project]} /> : undefined,
      className: cx(got && s.rowGot),
      cells: [
        got ? <span className={cx(s.word, s.wordGot)}><Icon name="check" size={12} />{t("inStashNow")}</span>
          : piece ? <span className={cx(s.word, s.wordComing)}><Icon name="truck" size={13} />{t("onItsWayWord")}</span>
          : <span title={t("fabricCut", { w: Math.ceil(n.w), h: Math.ceil(n.h), count: n.count })}>{`${Math.ceil(n.w)} × ${Math.ceil(n.h)} ${t("cm")}`}</span>,
        piece ? <b>{`${piece.w} × ${piece.h} ${t("cm")}`}</b>
          : !n.ref ? <small className={ui.hint}>{t("orderNoFabric")}</small>
          : canEdit ? <Select className={s.cutPick} label={t("pieceSize")} value={size} onChange={(v) => setSizes({ ...sizes, [pp.project.id]: v })}>{cuts.map((c) => <option key={c} value={c}>{c.replace("x", " × ")} {t("cm")}</option>)}</Select> : "",
        withCopy(known ? fabricTitle(known) : null, got || !canEdit || (!piece && !n.ref) ? null
          : piece ? <Button size="sm" className={s.rowAction} onClick={() => receiveFabric(piece.id, label)} testId="fabric-received">{t("received")}</Button>
          : <GetButtons onBuy={() => getIt("buy")} onOrder={() => getIt("order")} />),
        piece?.ordered && canEdit ? <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name: label })} label="⋯" items={[{ label: t("cancelOrder"), onClick: () => cancelPiece(piece.id, label) }]} /> : null,
      ],
    };
  };

  /** A plastic or wooden blank: its size, then Bought / Ordered — or on its way and Received — as a piece of fabric. */
  function blankRow(pp: ProjectPlan, e: Extra): ColourRow {
    const n = pp.fabric!.need, q = pp.project, kind = t("baseCount", { base: tf(`base_${n.base}`), count: n.count });
    const label = e.text || kind, got = e.state === "got";
    return {
      key: q.id, hex: "var(--surface2)", label, name: e.text ? kind : undefined,
      note: names ? <ProjectLinks of={[q]} /> : undefined,
      className: cx(got && s.rowGot),
      cells: [
        got ? <span className={cx(s.word, s.wordGot)}><Icon name="check" size={12} />{t("checkGot")}</span>
          : e.state === "ordered" ? <span className={cx(s.word, s.wordComing)}><Icon name="truck" size={13} />{t("onItsWayWord")}</span>
          : <span title={t("blank", { w: n.w, h: n.h })}>{`${n.w} × ${n.h} ${t("cm")}`}</span>,
        <small key="what" className={ui.hint}>{t("blankWord")}</small>,
        withCopy(null, canEdit ? <parts.ExtraBuyButtons p={q} extra={e} onGot={gotHere(q, e)} /> : null),
        canEdit && !got ? <parts.ExtraBuyMenu p={q} extra={e} name={label} /> : null,
      ],
    };
  }

  /** A piece put on the list by hand, or ordered for no project: as a project's, without the project. */
  function handFabricRow(piece: FabricStash | null, want: FabricWant | undefined): ColourRow {
    const ref = (want ?? piece)!.ref, known = fabricOf(ref), label = known ? fabricTitle(known) : t("fabric");
    const w = (want ?? piece)!.w, h = (want ?? piece)!.h, got = !!piece && !piece.ordered;
    const getIt = (how: "order" | "buy") => getHandFabric(how, ref, w, h, label, want!.id);
    return {
      key: (want ?? piece)!.id, hex: (known && lookHex(known.look)) ?? "var(--surface2)", label, name: known && known.colourName !== known.code ? colourNameIn(known, locale) : undefined,
      note: want ? <span className={ui.hint}>{t("onYourList")}</span> : undefined,
      className: cx(got && s.rowGot),
      cells: [
        got ? <span className={cx(s.word, s.wordGot)}><Icon name="check" size={12} />{t("inStashNow")}</span>
          : piece ? <span className={cx(s.word, s.wordComing)}><Icon name="truck" size={13} />{t("onItsWayWord")}</span> : "",
        <b key="size">{`${w} × ${h} ${t("cm")}`}</b>,
        withCopy(label, got || !canEdit ? null
          : piece ? <Button size="sm" className={s.rowAction} onClick={() => receiveHandPiece(piece.id, label)} testId="fabric-received">{t("received")}</Button>
          : <GetButtons onBuy={() => getIt("buy")} onOrder={() => getIt("order")} />),
        canEdit && (want || piece?.ordered) ? <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name: label })} label="⋯" items={[want
          ? { label: t("removeFromList"), onClick: () => unlist(want.id, label) }
          : { label: t("cancelOrder"), onClick: () => cancelPiece(piece!.id, label) }]} /> : null,
      ],
    };
  }

  const row = (i: Item): ColourRow => {
    const u = unitOf(i), got = i.short < 0 && !i.coming, ordered = i.coming ? ((i.coming.ordered as Record<string, number> | undefined)?.[u] ?? 0) : 0;
    const other = i.coming ? Object.entries(i.coming.ordered ?? {}).filter(([k, n]) => k !== u && n) : [];
    const pinned = i.coming ? plan.projects.filter((p) => (p.project.pins?.[i.ref] ?? 0) > 0).map((p) => p.project) : [];
    const showPins = pinned.length > 0 && (!project || pinned.some((q) => q.id !== project.project.id));
    const who = names ? whose(i.ref).filter((q) => !showPins || !pinned.some((x) => x.id === q.id)) : [];
    const note = showPins || who.length ? <>{showPins && <>📌 <ProjectLinks of={pinned} /></>}{showPins && who.length > 0 && " · "}<ProjectLinks of={who} /></> : undefined;
    const byHand = !!i.want && i.short <= 0;
    const amount: ReactNode = got ? <span className={cx(s.word, s.wordGot)}><Icon name="check" size={12} />{t("inStashNow")}</span>
      : i.coming ? <span className={cx(s.word, s.wordComing)}><Icon name="truck" size={13} />{t("onItsWayWord")}</span>
      : byHand ? <span className={ui.hint}>{t("onYourList")}</span>
      : i.kind === "thread" ? t("metresOnly", { n: one(i.short) }) : t("beadsN", { n: Math.ceil(i.short) });
    const need = byHand ? 0 : needIn(u, { skeins: i.units, packs: i.units, beads: Math.ceil(i.short) });
    const units: ReactNode = got || !i.coming ? (got ? "" : <parts.ToBuyStepper refId={i.ref} kind={i.kind} need={need} canEdit={canEdit} bare />) : (
      <span className={s.stepper} data-testid="order-stepper">
        {canEdit && <Button size="sm" className={s.stepBtn} onClick={() => (ordered > STEP[u] ? setAmount(i, u, ordered - STEP[u]) : other.length ? setAmount(i, u, 0) : cancel(i))} aria-label={ordered > STEP[u] ? t("less", { code: i.label }) : `${t("cancelOrder")}: ${i.label}`} title={ordered > STEP[u] ? undefined : t("cancelOrder")}>−</Button>}
        <b className={s.stepperN}>{t(`unit_${u}`, { n: ordered })}</b>
        {canEdit && <Button size="sm" className={s.stepBtn} onClick={() => setAmount(i, u, ordered + STEP[u])} aria-label={t("more", { code: i.label })}>+</Button>}
        {other.map(([k, n]) => <small key={k} className={ui.hint}>+ {t(`unit_${k}`, { n })}</small>)}
      </span>
    );
    // the button in one place whatever the state (Ordered → Received), the menu in a column of its own
    const action: ReactNode = got || !canEdit ? null : i.coming
      ? <Button size="sm" className={s.rowAction} onClick={() => receive([i])} testId="received">{t("received")}</Button>
      : <parts.ToBuyButtons refId={i.ref} kind={i.kind} need={need} forProject={project ? { id: project.project.id, short: lineOf(i.ref)?.short ?? i.short } : undefined}
        onGot={(how, ok) => ok && how === "buy" && markReceived(i)} />;
    const menu: ReactNode = !canEdit || got ? null
      : i.coming ? <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name: i.label })} label="⋯" items={[{ label: t("cancelOrder"), onClick: () => cancel(i) }]} />
      : i.want ? <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name: i.label })} label="⋯" items={[{ label: t("removeFromList"), onClick: () => unlist(i.want!.id, i.label) }]} />
      : null;
    return {
      key: i.ref, hex: i.hex, label: i.label, name: i.name !== i.label ? i.name : undefined, title: i.name, round: i.kind === "bead", note,
      className: cx(got && s.rowGot, flashed(i.ref) && s.flash),
      cells: [amount, units, withCopy(i.label, action), menu],
    };
  };
  const table = (list: Item[], kind: Kind) => {
    const coming = list.filter((i) => i.coming), buying = list.filter((i) => (i.short > 0 || i.want) && !i.coming);
    return (
      <FoldCard fold={kind === "thread" ? "buyFloss" : "buyBeads"} title={t(kind === "thread" ? "floss" : "beads")} meta={t("buyMeta", { buy: buying.length, coming: coming.length })} flush
        actions={canEdit && coming.length > 1 ? <Button size="sm" onClick={() => receive(coming)} testId="received-all">{t("receivedAll")}</Button> : null}>
        <ColourTable testId={kind === "thread" ? "buy-floss" : "buy-beads"} edge="card" className={s.buyRows} head={[t("colour"), t("lacking"), t(kind === "thread" ? "skeins" : "packs"), "", ""]}
          rows={list.map(row)}
          foot={kind === "thread" && list.length > 1 ? [t("together"), formatNumber(one(buying.reduce((a, x) => a + x.short, 0)), locale), <b key="s">{buying.reduce((a, x) => a + x.units, 0)}</b>, "", ""] : undefined} />
      </FoldCard>
    );
  };

  const extraRow = ({ pp, extra: e }: { pp: ProjectPlan; extra: Extra }) => {
    const got = e.state === "got";
    return (
      <tr key={keyOf(pp.project, e)} className={cx(got && s.rowGot, flash.has(keyOf(pp.project, e)) && s.flash)} data-testid="extra-row" data-state={e.state}>
        <td>
          <span className={s.extraName}>{e.text}</span>
          {names && <small className={cx(ui.hint, s.extraNote)}><ProjectLinks of={[pp.project]} /></small>}
        </td>
        <td>{got ? <span className={cx(s.word, s.wordGot)}><Icon name="check" size={12} />{t("checkGot")}</span>
          : e.state === "ordered" ? <span className={cx(s.word, s.wordComing)}><Icon name="truck" size={13} />{t("onItsWayWord")}</span> : null}</td>
        <td />
        <td>{withCopy(null, canEdit ? <parts.ExtraBuyButtons p={pp.project} extra={e} onGot={gotHere(pp.project, e)} /> : null)}</td>
        <td className={s.rowMenu}>{canEdit && !got ? <parts.ExtraBuyMenu p={pp.project} extra={e} name={e.text} /> : null}</td>
      </tr>
    );
  };

  if (nothing && !floss.length && !beads.length && !fabrics.length && !extraRows.length)
    return (
      <AllSetView title={project ? t("allSetTitle") : t("allSetAllTitle")} hint={t("allSetHint")} testId="to-buy"
        action={onStart && <Button variant="primary" size="sm" onClick={onStart} testId="start-stitching">{t("startStitching")}</Button>} />
    );

  return (
    <div className={s.buyLists} data-testid="to-buy">
      {wish && <p className={s.wishNote} data-testid="wish-note">{t("wishBuyHint")}</p>}
      {bar && (
        <div className={s.buyBar}>
          {hint && <span className={ui.hint}>{t("buyBarHint")}</span>}
          <span className={s.spacerFlex} />
          {!nothing && tools}
        </div>
      )}
      {fabrics.length > 0 && (
        <FoldCard fold="buyFabric" title={t("fabric")} meta={t("buyMeta", { buy: fabrics.filter((f) => (f.blank ? f.blank.state === "get" : !f.piece)).length, coming: fabrics.filter((f) => (f.blank ? f.blank.state === "ordered" : f.piece?.ordered)).length })} flush>
          <ColourTable testId="buy-fabric" edge="card" className={cx(s.buyRows, s.buyFabric)} head={[t("fabric"), t("lacking"), t("pieceSize"), "", ""]} rows={fabrics.map(fabricRow)} />
        </FoldCard>
      )}
      {floss.length > 0 && table(floss, "thread")}
      {beads.length > 0 && table(beads, "bead")}
      {extraRows.length > 0 && (
        <FoldCard fold="buyExtras" title={t("toGetTitle")} meta={t("buyMeta", { buy: extraRows.filter((x) => x.extra.state === "get").length, coming: extraRows.filter((x) => x.extra.state === "ordered").length })} flush testId="buy-extras">
          <Table density="sm" edge="card" className={s.buyRows} testId="buy-extras-table" columns={[{ label: t("toGetItem") }, { label: "" }, { label: "" }, {}, {}]}>
            {extraRows.map(extraRow)}
          </Table>
        </FoldCard>
      )}
    </div>
  );
}

