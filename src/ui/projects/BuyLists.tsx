"use client";

import { Fragment, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import type { Plan, ProjectPlan, ToBuy } from "@/core/projects/plan";
import { beadUnit, DEFAULT_PRECIOSA_SIZE, PRECIOSA_SIZES, type BeadStash, type StashItem, type ThreadStash } from "@/core/stash/stash";
import { cancelOrderOf, changeOrder, onItsWay, orderColour, orderFabric, receiveOrders, type OrderAmount } from "@/editor/orders";
import { copyText, downloadFile } from "@/platform/files";
import { useRole } from "../account/useRole";
import { Link } from "@/i18n/navigation";
import type { Project } from "@/core/projects/projects";
import { projectHref } from "./parts";
import { CopyButton } from "../common/CopyButton";
import { BuyTable, type BuyRow } from "../common/BuyTable";
import { Dropdown, cx, ui } from "../common/widgets";
import { Icon } from "../common/Icon";
import home from "../home/home.module.css";
import { useChange, useFlash } from "./changes";
import { fabricTitle, lookHex } from "@/core/fabrics/fabrics";
import { fabricById, ownFabrics } from "@/editor/fabrics";
import { FABRIC_CUTS, type FabricStash } from "@/core/stash/stash";
import { FoldCard } from "./Card";
import s from "./projects.module.css";

const one = (n: number) => Math.round(n * 10) / 10;
type Kind = "thread" | "bead";
type Unit = "skeins" | "packs" | "loose" | "grams";
const STEP: Record<Unit, number> = { skeins: 1, packs: 1, loose: 10, grams: 5 };

/** One colour of the list: what's to buy of it, what's on its way, or that it just came. */
interface Item {
  ref: string;
  kind: Kind;
  hex: string;
  label: string;
  name: string;
  /** To buy: metres (floss) or beads, and in shop units. */
  short: number;
  units: number;
  projects: string[];
  /** Its stash entry with something on its way. */
  coming?: ThreadStash | BeadStash;
}

/** The projects' names, each leading to its project. */
function ProjectLinks({ of }: { of: readonly Project[] }) {
  return of.map((p, n) => <Fragment key={p.id}>{n > 0 && ", "}<Link href={projectHref(p)} className={s.buyProject}>{p.name}</Link></Fragment>);
}

/** The copy button and the row's own, side by side: each always in its place. */
const withCopy = (code: string | null, action: ReactNode) => <span className={s.buyAction}>{code && <CopyButton text={code} />}<span className={s.buyActionMain}>{action}</span></span>;

interface FabricRow {
  project: ProjectPlan;
  /** The piece ordered for it (on its way, or just come); null: to buy. */
  piece: FabricStash | null;
}

/** The pieces to order for a need, the smallest first: the usual cuts it fits on (either way round), and its very size. */
function cutsFor(w: number, h: number): string[] {
  const a = Math.ceil(w), b = Math.ceil(h);
  const cuts = FABRIC_CUTS.filter(([x, y]) => (x >= a && y >= b) || (x >= b && y >= a)).map(([x, y]) => `${x}x${y}`);
  return [...new Set([...cuts, `${Math.max(1, a)}x${Math.max(1, b)}`])];
}

/** Copy and CSV of what's to buy (not yet ordered): in the list's bar, or a page's head (Shopping). */
export function BuyTools({ toBuy, stash, fileName }: { toBuy: ToBuy; stash: ReadonlyMap<string, StashItem> | null; fileName: string }) {
  const t = useTranslations("projectsPage");
  const [copied, setCopied] = useState(false);
  const coming = new Set(onItsWay(stash).map((i) => i.ref));
  const lines = [
    ...toBuy.threads.filter((x) => !coming.has(x.need.ref)).map((x) => [`${x.need.brand} ${x.need.code}`, x.need.name, t("skeinsN", { n: x.skeins }), t("shortM", { n: x.metres })]),
    ...toBuy.beads.filter((x) => !coming.has(x.need.ref)).map((x) => [`${x.need.brand} ${x.need.code}`, x.need.name, x.packs ? t("packsN", { n: x.packs }) : t("beadsN", { n: x.beads }), ""]),
    ...toBuy.fabrics.map((x) => [x.need.name ?? t("fabric"), "", t("fabricCut", { w: Math.ceil(x.need.w), h: Math.ceil(x.need.h), count: x.need.count }), ""]),
  ];
  if (!lines.length) return null;
  const text = lines.map((l) => l.filter(Boolean).join(" — ")).join("\n");
  const csv = lines.map((l) => l.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
  return (
    <>
      <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => void copyText(text).then(setCopied)} data-testid="buy-copy">{copied ? t("copied") : t("copy")}</button>
      <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => downloadFile(`${fileName}.csv`, new Blob([csv], { type: "text/csv" }))} data-testid="buy-csv">{t("csv")}</button>
    </>
  );
}

/**
 * What to buy (SPEC §15.72–15.73, §15.77): floss and beads as the Totals section's tables, each colour in one row that
 * changes in place — *Замовлено* (one click: the amount to buy goes on its way, ordered from one project's list it's
 * pinned to that project); then the amount with − / + and *Отримано* (into the stash); then ✓ in the stash, until the
 * page is left. Fabric pieces to cut; copy and CSV of what's to buy. Nothing to buy and nothing on its way: a win.
 */
export function BuyLists({ toBuy, plan, project, stash, names, fileName, hint = true, onStart, bar = true }: {
  toBuy: ToBuy;
  plan: Plan;
  /** The list is this project's: orders are pinned to it, and only its colours show on their way. */
  project?: ProjectPlan;
  stash: ReadonlyMap<string, StashItem> | null;
  names?: ReadonlyMap<string, string>;
  fileName: string;
  /** Say what ordering and receiving do (the page says it itself otherwise). */
  hint?: boolean;
  /** Nothing to buy for a project not started: start stitching it. */
  onStart?: () => void;
  /** Its own bar (the hint, Copy, CSV); off where the page has them in its head (`BuyTools`). */
  bar?: boolean;
}) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  // without Pro the list is only looked at: nothing is ordered or received
  const canEdit = useRole("stitch") === "use";
  const flash = useFlash();
  // a wished-for project's list is what it would lack: nothing is set aside for it yet
  const wish = project?.project.status === "wish";
  // received here: shown green until the page is left
  const [received, setReceived] = useState<Item[]>([]);
  const [receivedFabric, setReceivedFabric] = useState<ReadonlySet<string>>(new Set());
  /** The piece to order, by project ("35x50"). */
  const [sizes, setSizes] = useState<Record<string, string>>({});
  /** The projects a colour is bought for: those that lack it or wait for it — the same whatever the row's state. */
  const whose = (ref: string) => plan.projects.filter((p) => [...p.threads, ...p.beads].some((l) => (l.sub ?? l.need.ref) === ref && !l.would && (l.short > 0 || l.coming > 0))).map((p) => p.project);
  const lineOf = (ref: string) => (project ? [...project.threads, ...project.beads].find((l) => l.need.ref === ref) : undefined);

  // every colour once, in the order the projects list them (a row keeps its place while its state changes)
  const place = new Map<string, number>();
  for (const pp of project ? [project] : plan.projects) for (const l of [...pp.threads, ...pp.beads]) if (!place.has(l.need.ref)) place.set(l.need.ref, place.size);
  const items = new Map<string, Item>();
  for (const x of toBuy.threads) items.set(x.need.ref, { ref: x.need.ref, kind: "thread", hex: x.need.hex, label: `${x.need.brand} ${x.need.code}`, name: x.need.name, short: x.metres, units: x.skeins, projects: x.projects });
  for (const x of toBuy.beads) items.set(x.need.ref, { ref: x.need.ref, kind: "bead", hex: x.need.hex, label: `${x.need.brand} ${x.need.code}`, name: x.need.name, short: x.beads, units: x.packs ?? 0, projects: x.projects });
  for (const i of onItsWay(stash).filter((i) => !project || place.has(i.ref))) {
    const had = items.get(i.ref);
    if (had) had.coming = i;
    else {
      const e = libraryColor(i.ref), l = [...plan.projects.flatMap((p) => [...p.threads, ...p.beads])].find((x) => x.need.ref === i.ref);
      items.set(i.ref, { ref: i.ref, kind: i.what, hex: e?.hex ?? l?.need.hex ?? "#CCCCCC", label: e ? `${e.brand} ${e.code}` : l ? `${l.need.brand} ${l.need.code}` : i.ref, name: e?.name ?? l?.need.name ?? "", short: 0, units: 0, projects: [], coming: i });
    }
  }
  for (const r of received) if (!items.has(r.ref)) items.set(r.ref, { ...r, coming: undefined, short: -1 });
  const sorted = [...items.values()].sort((a, b) => (place.get(a.ref) ?? 1e9) - (place.get(b.ref) ?? 1e9) || a.label.localeCompare(b.label));
  const floss = sorted.filter((i) => i.kind === "thread"), beads = sorted.filter((i) => i.kind === "bead");

  const unitOf = (i: Item): Unit => (i.kind === "thread" ? "skeins" : (() => {
    const e = libraryColor(i.ref), u = e ? beadUnit(e) : "pack";
    return u === "weight" ? "grams" : u === "piece" ? "loose" : "packs";
  })());
  const preset = (i: Item, u: Unit) => u === "skeins" || u === "packs" ? Math.max(1, i.units) : u === "loose" ? Math.max(10, Math.ceil(i.short / 10) * 10) : Math.max(5, Math.ceil(i.short / PRECIOSA_SIZES[DEFAULT_PRECIOSA_SIZE] / 5) * 5);
  const order = (i: Item) => {
    const u = unitOf(i), n = preset(i, u);
    void run(() => orderColour(i.ref, i.kind, { [u]: n } as OrderAmount, project ? { id: project.project.id, short: lineOf(i.ref)?.short ?? i.short } : undefined),
      () => t("orderedToast", { what: t(`unit_${u}`, { n }), colour: i.label }));
  };
  const setAmount = (i: Item, u: Unit, n: number) => {
    const l = lineOf(i.ref);
    void changeOrder(i.ref, i.kind, u, n, project && l ? { id: project.project.id, want: l.want } : undefined);
  };
  const cancel = (i: Item) => void run(() => cancelOrderOf(i.coming!.id), () => t("cancelledToast", { colour: i.label }));
  const receive = (list: Item[]) => {
    const ids = list.map((i) => i.coming!.id), refs = new Set(list.map((i) => i.ref));
    // shown at once; not saved — not received
    setReceived((r) => [...r.filter((x) => !refs.has(x.ref)), ...list]);
    void run(() => receiveOrders(ids), () => (list.length === 1 ? t("receivedToast", { colour: list[0]!.label }) : t("receivedAllToast", { n: list.length }))).then((ok) => {
      if (!ok) setReceived((r) => r.filter((x) => !refs.has(x.ref)));
    });
  };

  // fabric: what's to buy, what's on its way, what just came
  const fabrics: FabricRow[] = [];
  for (const pp of project ? [project] : plan.projects) {
    const f = pp.fabric;
    if (!f) continue;
    if (f.short) fabrics.push({ project: pp, piece: null });
    else if (f.piece && (f.piece.ordered || receivedFabric.has(f.piece.id))) fabrics.push({ project: pp, piece: f.piece });
  }
  const receiveFabric = (row: FabricRow, label: string) => {
    const id = row.piece!.id;
    setReceivedFabric((r) => new Set(r).add(id));
    void run(() => receiveOrders([id]), () => t("receivedToast", { colour: label })).then((ok) => {
      if (!ok) setReceivedFabric((r) => new Set([...r].filter((x) => x !== id)));
    });
  };
  const fabricRow = ({ project: pp, piece }: FabricRow): BuyRow => {
    const n = pp.fabric!.need, known = n.ref ? fabricById(n.ref, ownFabrics.peek() ?? []) : undefined, label = n.name ?? t(`base_${n.base}`);
    const cuts = cutsFor(n.w, n.h), size = sizes[pp.project.id] ?? cuts[0]!;
    const got = !!piece && !piece.ordered;
    return {
      key: pp.project.id, hex: (known && lookHex(known.look)) ?? "var(--surface2)", label: known ? fabricTitle(known) : label,
      name: known && known.colourName !== known.code ? known.colourName : undefined,
      note: names ? <ProjectLinks of={[pp.project]} /> : undefined,
      className: cx(got && s.rowGot),
      cells: [
        got ? <span className={cx(s.word, s.wordGot)}><Icon name="check" size={12} />{t("inStashNow")}</span>
          : piece ? <span className={cx(s.word, s.wordComing)}><Icon name="truck" size={13} />{t("onItsWayWord")}</span>
          : <span title={t("fabricCut", { w: Math.ceil(n.w), h: Math.ceil(n.h), count: n.count })}>{`${Math.ceil(n.w)} × ${Math.ceil(n.h)} ${t("cm")}`}</span>,
        piece ? <b>{`${piece.w} × ${piece.h} ${t("cm")}`}</b>
          : !n.ref ? <small className={ui.hint}>{t("orderNoFabric")}</small>
          : canEdit ? <select className={cx(ui.input, s.cutPick)} aria-label={t("pieceSize")} value={size} onChange={(e) => setSizes({ ...sizes, [pp.project.id]: e.target.value })}>{cuts.map((c) => <option key={c} value={c}>{c.replace("x", " × ")} {t("cm")}</option>)}</select> : "",
        withCopy(known ? fabricTitle(known) : null, got || !canEdit || (!piece && !n.ref) ? null
          : piece ? <button type="button" className={cx(ui.btn, ui.sm, s.rowAction)} onClick={() => receiveFabric({ project: pp, piece }, label)} data-testid="fabric-received">{t("received")}</button>
          : <button type="button" className={cx(ui.btn, ui.sm, s.rowAction)} onClick={() => {
            const [w, h] = size.split("x").map(Number) as [number, number];
            void run(() => orderFabric(pp.project.id, n.ref!, w, h), () => t("orderedToast", { what: `${w} × ${h} ${t("cm")}`, colour: label }));
          }} data-testid="fabric-order">{t("orderIt")}</button>),
        piece?.ordered && canEdit ? <Dropdown className={home.more} title={t("moreFor", { name: label })} label="⋯" items={[{ label: t("cancelOrder"), onClick: () => void run(() => cancelOrderOf(piece.id), () => t("cancelledToast", { colour: label })) }]} /> : null,
      ],
    };
  };

  const toBuyNow = sorted.filter((i) => i.short > 0 && !i.coming);
  const nothing = !toBuyNow.length && !toBuy.fabrics.length;
  const flashed = (ref: string) => [...flash].some((k) => k.endsWith(`|${ref}`));

  const row = (i: Item): BuyRow => {
    const u = unitOf(i), got = i.short < 0 && !i.coming, ordered = i.coming ? ((i.coming.ordered as Record<string, number> | undefined)?.[u] ?? 0) : 0;
    const other = i.coming ? Object.entries(i.coming.ordered ?? {}).filter(([k, n]) => k !== u && n) : [];
    const pinned = i.coming ? plan.projects.filter((p) => (p.project.pins?.[i.ref] ?? 0) > 0).map((p) => p.project) : [];
    const showPins = pinned.length > 0 && (!project || pinned.some((q) => q.id !== project.project.id));
    const who = names ? whose(i.ref).filter((q) => !showPins || !pinned.some((x) => x.id === q.id)) : [];
    const note = showPins || who.length ? <>{showPins && <>📌 <ProjectLinks of={pinned} /></>}{showPins && who.length > 0 && " · "}<ProjectLinks of={who} /></> : undefined;
    const amount: ReactNode = got ? <span className={cx(s.word, s.wordGot)}><Icon name="check" size={12} />{t("inStashNow")}</span>
      : i.coming ? <span className={cx(s.word, s.wordComing)}><Icon name="truck" size={13} />{t("onItsWayWord")}</span>
      : i.kind === "thread" ? t("metresOnly", { n: one(i.short) }) : t("beadsN", { n: Math.ceil(i.short) });
    const units: ReactNode = got || !i.coming ? (got ? "" : <b>{i.kind === "thread" ? i.units : i.units || "—"}</b>) : (
      <span className={s.stepper} data-testid="order-stepper">
        {canEdit && <button type="button" className={cx(ui.btn, ui.sm, s.stepBtn)} onClick={() => (ordered > STEP[u] ? setAmount(i, u, ordered - STEP[u]) : other.length ? setAmount(i, u, 0) : cancel(i))} aria-label={ordered > STEP[u] ? t("less", { code: i.label }) : `${t("cancelOrder")}: ${i.label}`} title={ordered > STEP[u] ? undefined : t("cancelOrder")}>−</button>}
        <b className={s.stepperN}>{t(`unit_${u}`, { n: ordered })}</b>
        {canEdit && <button type="button" className={cx(ui.btn, ui.sm, s.stepBtn)} onClick={() => setAmount(i, u, ordered + STEP[u])} aria-label={t("more", { code: i.label })}>+</button>}
        {other.map(([k, n]) => <small key={k} className={ui.hint}>+ {t(`unit_${k}`, { n })}</small>)}
      </span>
    );
    // the button in one place whatever the state (Ordered → Received), the menu in a column of its own
    const action: ReactNode = got || !canEdit ? null : i.coming
      ? <button type="button" className={cx(ui.btn, ui.sm, s.rowAction)} onClick={() => receive([i])} data-testid="received">{t("received")}</button>
      : <button type="button" className={cx(ui.btn, ui.sm, s.rowAction)} onClick={() => order(i)} data-testid="order">{t("orderIt")}</button>;
    const menu: ReactNode = i.coming && canEdit ? <Dropdown className={home.more} title={t("moreFor", { name: i.label })} label="⋯" items={[{ label: t("cancelOrder"), onClick: () => cancel(i) }]} /> : null;
    return {
      key: i.ref, hex: i.hex, label: i.label, name: i.name !== i.label ? i.name : undefined, title: i.name, round: i.kind === "bead", note,
      className: cx(got && s.rowGot, flashed(i.ref) && s.flash),
      cells: [amount, units, withCopy(i.label, action), menu],
    };
  };
  const table = (list: Item[], kind: Kind) => {
    const coming = list.filter((i) => i.coming), buying = list.filter((i) => i.short > 0 && !i.coming);
    return (
      <FoldCard fold={kind === "thread" ? "buyFloss" : "buyBeads"} title={t(kind === "thread" ? "floss" : "beads")} meta={t("buyMeta", { buy: buying.length, coming: coming.length })} flush
        actions={canEdit && coming.length > 1 ? <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => receive(coming)} data-testid="received-all">{t("receivedAll")}</button> : null}>
        <BuyTable testId={kind === "thread" ? "buy-floss" : "buy-beads"} className={cx(s.cardTable, s.buyRows)} head={[t("colour"), t("lacking"), t(kind === "thread" ? "skeins" : "packs"), "", ""]}
          rows={list.map(row)}
          foot={kind === "thread" && list.length > 1 ? [t("together"), one(buying.reduce((a, x) => a + x.short, 0)).toLocaleString(), <b key="s">{buying.reduce((a, x) => a + x.units, 0)}</b>, "", ""] : undefined} />
      </FoldCard>
    );
  };

  if (nothing && !floss.length && !beads.length && !fabrics.length)
    return (
      <div className={s.allSet} data-testid="to-buy">
        <span className={s.allSetMark}><Icon name="check" size={14} /></span>
        <div>
          <h3>{project ? t("allSetTitle") : t("allSetAllTitle")}</h3>
          <p className={ui.hint}>{t("allSetHint")}</p>
        </div>
        {onStart && <button type="button" className={cx(ui.btn, ui.primary, ui.sm)} onClick={onStart} data-testid="start-stitching">{t("startStitching")}</button>}
      </div>
    );

  return (
    <div className={s.buyLists} data-testid="to-buy">
      {wish && <p className={s.wishNote} data-testid="wish-note">{t("wishBuyHint")}</p>}
      {bar && (
        <div className={s.buyBar}>
          {hint && <span className={ui.hint}>{t("buyBarHint")}</span>}
          <span className={s.spacerFlex} />
          {!nothing && <BuyTools toBuy={toBuy} stash={stash} fileName={fileName} />}
        </div>
      )}
      {fabrics.length > 0 && (
        <FoldCard fold="buyFabric" title={t("fabric")} meta={t("buyMeta", { buy: fabrics.filter((f) => !f.piece).length, coming: fabrics.filter((f) => f.piece?.ordered).length })} flush>
          <BuyTable testId="buy-fabric" className={cx(s.cardTable, s.buyRows)} head={[t("fabric"), t("lacking"), t("pieceSize"), "", ""]} rows={fabrics.map(fabricRow)} />
        </FoldCard>
      )}
      {floss.length > 0 && table(floss, "thread")}
      {beads.length > 0 && table(beads, "bead")}
    </div>
  );
}
