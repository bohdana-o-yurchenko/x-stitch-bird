"use client";

import { Fragment, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import type { Plan, ProjectPlan, ToBuy } from "@/core/projects/plan";
import { beadUnit, type BeadStash, type StashItem, type ThreadStash } from "@/core/stash/stash";
import { cancelOrderOf, changeOrder, getFabric, onItsWay, receiveOrders, unwant } from "@/editor/orders";
import type { ColourWant, FabricWant } from "@/core/stash/wants";
import { useWants } from "../stash/useWants";
import { cutsFor, GetButtons, needIn, ToBuyButtons, ToBuyStepper } from "../stash/ShopControls";
import { copyText, downloadFile } from "@/platform/files";
import { useRole } from "../account/useRole";
import { Link } from "@/i18n/navigation";
import type { Project } from "@/core/projects/projects";
import { projectHref } from "./parts";
import { CopyButton } from "../common/CopyButton";
import { ColourTable, type ColourRow } from "../common/ColourTable";
import { cx, ui } from "../common/widgets";
import { Icon } from "../common/Icon";
import { useChange, useFlash } from "./changes";
import { colourNameIn, fabricTitle, lookHex } from "@/core/fabrics/fabrics";
import { fabricById, ownFabrics } from "@/editor/fabrics";
import type { FabricStash } from "@/core/stash/stash";
import { FoldCard } from "./Card";
import { ExtraBuyButtons, ExtraBuyMenu } from "./Extras";
import type { Extra } from "@/core/projects/extras";
import s from "./projects.module.css";
import { Button, Menu, Select, Table, iconButtonClass, formatNumber } from "../kit";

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
  /** Put on the shopping list by hand (BACKLOG B61). */
  want?: ColourWant;
}

/** The projects' names, each leading to its project. */
function ProjectLinks({ of }: { of: readonly Project[] }) {
  return of.map((p, n) => <Fragment key={p.id}>{n > 0 && ", "}<Link href={projectHref(p)} className={s.buyProject}>{p.name}</Link></Fragment>);
}

/** The copy button and the row's own, side by side: each always in its place. */
const withCopy = (code: string | null, action: ReactNode) => <span className={s.buyAction}>{code && <CopyButton text={code} />}<span className={s.buyActionMain}>{action}</span></span>;

interface FabricRow {
  project: ProjectPlan | null;
  /** Put on the list by hand (no project). */
  want?: FabricWant;
  /** The piece ordered for it (on its way, or just come); null: to buy. */
  piece: FabricStash | null;
  /** A plastic or wooden blank got for this project alone: its to get → ordered → got it. */
  blank?: Extra;
}

/**
 * Copy and CSV of what's to buy (not yet ordered): in the list's bar, or a page's head (Shopping).
 * Always there (disabled while loading or with nothing to buy): the head doesn't move (B65).
 */
export function BuyTools({ toBuy, stash, fileName }: { toBuy: ToBuy | null; stash: ReadonlyMap<string, StashItem> | null; fileName: string }) {
  const t = useTranslations("projectsPage");
  const [copied, setCopied] = useState(false);
  const coming = new Set(onItsWay(stash).map((i) => i.ref));
  const lines = [
    ...(toBuy?.threads ?? []).filter((x) => !coming.has(x.need.ref)).map((x) => [`${x.need.brand} ${x.need.code}`, x.need.name, t("skeinsN", { n: x.skeins }), t("shortM", { n: x.metres })]),
    ...(toBuy?.beads ?? []).filter((x) => !coming.has(x.need.ref)).map((x) => [`${x.need.brand} ${x.need.code}`, x.need.name, x.packs ? t("packsN", { n: x.packs }) : t("beadsN", { n: x.beads }), ""]),
    ...(toBuy?.fabrics ?? []).map((x) => [x.need.name ?? t("fabric"), "", t("fabricCut", { w: Math.ceil(x.need.w), h: Math.ceil(x.need.h), count: x.need.count }), ""]),
    ...(toBuy?.extras ?? []).map((x) => [x.extra.text || t("fabric"), "", t(x.extra.state === "ordered" ? "checkOrdered" : "toGetTitle"), ""]),
  ];
  const text = lines.map((l) => l.filter(Boolean).join(" — ")).join("\n");
  const csv = lines.map((l) => l.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
  return (
    <>
      <Button size="sm" disabled={!lines.length} onClick={() => void copyText(text).then(setCopied)} testId="buy-copy">{copied ? t("copied") : t("copy")}</Button>
      <Button size="sm" disabled={!lines.length} onClick={() => downloadFile(`${fileName}.csv`, new Blob([csv], { type: "text/csv" }))} testId="buy-csv">{t("csv")}</Button>
    </>
  );
}

/**
 * What to buy (SPEC §15.72–15.73, §15.77): floss and beads as the Totals section's tables, each colour in one row that
 * changes in place — *Замовлено* (one click: the amount to buy goes on its way, ordered from one project's list it's
 * pinned to that project); then the amount with − / + and *Отримано* (into the stash); then ✓ in the stash, until the
 * page is left. Fabric pieces to cut; copy and CSV of what's to buy. Nothing to buy and nothing on its way: a win.
 */
/** Nothing left to buy: a green line with what it means, and what to do next. */
export function AllSet({ title, hint, action, testId }: { title: string; hint: string; action?: ReactNode; testId?: string }) {
  return (
    <div className={s.allSet} data-testid={testId}>
      <span className={s.allSetMark}><Icon name="check" size={14} /></span>
      <div>
        <h3>{title}</h3>
        <p className={ui.hint}>{hint}</p>
      </div>
      {action}
    </div>
  );
}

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
  const t = useTranslations("projectsPage"), tf = useTranslations("fabric");
  const locale = useLocale();
  const run = useChange();
  // without Pro the list is only looked at: nothing is ordered or received
  const canEdit = useRole("stitch") === "use";
  const flash = useFlash();
  // a wished-for project's list is what it would lack: nothing is set aside for it yet
  const wish = project?.project.status === "wish";
  // received here: shown green until the page is left
  const [received, setReceived] = useState<Item[]>([]);
  const [receivedFabric, setReceivedFabric] = useState<ReadonlySet<string>>(new Set());
  /** Things to get (a blank, a checklist item) got here: shown ticked until the page is left. */
  const [gotExtras, setGotExtras] = useState<ReadonlyMap<string, { project: Project; extra: Extra }>>(new Map());
  const keyOf = (q: Project, e: Extra) => `${q.id}|${e.id}`;
  const gotHere = (q: Project, e: Extra) => () => setGotExtras((m) => new Map(m).set(keyOf(q, e), { project: q, extra: { ...e, state: "got" } }));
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
  // what's on the list by hand: on the all-projects list (a project's own list is what it lacks)
  const wants = useWants();
  const listed = project ? [] : [...(wants.items?.values() ?? [])];
  for (const w of listed) {
    if (w.what === "fabric") continue;
    const had = items.get(w.ref);
    if (had) had.want = w;
    else {
      const e = libraryColor(w.ref);
      items.set(w.ref, { ref: w.ref, kind: w.what, hex: e?.hex ?? "#CCCCCC", label: e ? `${e.brand} ${e.code}` : w.ref, name: e?.name ?? "", short: 0, units: w.n, projects: [], want: w });
    }
  }
  for (const r of received) if (!items.has(r.ref)) items.set(r.ref, { ...r, coming: undefined, want: undefined, short: -1 });
  const sorted = [...items.values()].sort((a, b) => (place.get(a.ref) ?? 1e9) - (place.get(b.ref) ?? 1e9) || a.label.localeCompare(b.label));
  const floss = sorted.filter((i) => i.kind === "thread"), beads = sorted.filter((i) => i.kind === "bead");

  const unitOf = (i: Item): Unit => (i.kind === "thread" ? "skeins" : (() => {
    const e = libraryColor(i.ref), u = e ? beadUnit(e) : "pack";
    return u === "weight" ? "grams" : u === "piece" ? "loose" : "packs";
  })());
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
    // a blank got for this project alone: its row here, as the fabric is (not under To get)
    const base = pp.extras.find((e) => e.kind === "base");
    if (f.source === "own" && base) {
      const got = gotExtras.get(keyOf(pp.project, base));
      if (f.short || got) fabrics.push({ project: pp, piece: null, blank: got?.extra ?? base });
      continue;
    }
    if (f.short) fabrics.push({ project: pp, piece: null });
    else if (f.piece && (f.piece.ordered || receivedFabric.has(f.piece.id))) fabrics.push({ project: pp, piece: f.piece });
  }
  for (const w of listed) if (w.what === "fabric") fabrics.push({ project: null, want: w, piece: null });
  // pieces ordered by hand (for no project): on their way, or just come
  const forProjects = new Set(fabrics.map((f) => f.piece?.id));
  if (!project)
    for (const i of stash?.values() ?? [])
      if (i.what === "fabric" && !forProjects.has(i.id) && !plan.pieces.has(i.id) && (i.ordered || receivedFabric.has(i.id))) fabrics.push({ project: null, piece: i });
  const receiveFabric = (row: FabricRow, label: string) => {
    const id = row.piece!.id;
    setReceivedFabric((r) => new Set(r).add(id));
    void run(() => receiveOrders([id]), () => t("receivedToast", { colour: label })).then((ok) => {
      if (!ok) setReceivedFabric((r) => new Set([...r].filter((x) => x !== id)));
    });
  };
  const fabricRow = ({ project: pp, piece, want, blank }: FabricRow): ColourRow => {
    if (!pp) return handFabricRow(piece, want);
    if (blank) return blankRow(pp, blank);
    const n = pp.fabric!.need, known = n.ref ? fabricById(n.ref, ownFabrics.peek() ?? []) : undefined, label = n.name ?? t(`base_${n.base}`);
    const cuts = cutsFor(n.w, n.h), size = sizes[pp.project.id] ?? cuts[0]!;
    const got = !!piece && !piece.ordered;
    const getIt = (how: "order" | "buy") => {
      const [w, h] = size.split("x").map(Number) as [number, number];
      void run(() => getFabric(how, pp.project.id, n.ref!, w, h), () => t(how === "order" ? "orderedToast" : "boughtToast", { what: `${w} × ${h} ${t("cm")}`, colour: label })).then((ok) => {
        if (!ok || how !== "buy") return;
        const p = [...(stash?.values() ?? [])].find((x) => x.what === "fabric" && x.ref === n.ref && x.w === w && x.h === h && !x.ordered);
        if (p) setReceivedFabric((r) => new Set(r).add(p.id));
      });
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
          : piece ? <Button size="sm" className={s.rowAction} onClick={() => receiveFabric({ project: pp, piece }, label)} testId="fabric-received">{t("received")}</Button>
          : <GetButtons onBuy={() => getIt("buy")} onOrder={() => getIt("order")} />),
        piece?.ordered && canEdit ? <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name: label })} label="⋯" items={[{ label: t("cancelOrder"), onClick: () => void run(() => cancelOrderOf(piece.id), () => t("cancelledToast", { colour: label })) }]} /> : null,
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
        withCopy(null, canEdit ? <ExtraBuyButtons p={q} extra={e} onGot={gotHere(q, e)} /> : null),
        canEdit && !got ? <ExtraBuyMenu p={q} extra={e} name={label} /> : null,
      ],
    };
  }

  /** A piece put on the list by hand, or ordered for no project: as a project's, without the project. */
  function handFabricRow(piece: FabricStash | null, want: FabricWant | undefined): ColourRow {
    const ref = (want ?? piece)!.ref, known = fabricById(ref, ownFabrics.peek() ?? []), label = known ? fabricTitle(known) : t("fabric");
    const w = (want ?? piece)!.w, h = (want ?? piece)!.h, got = !!piece && !piece.ordered;
    const getIt = (how: "order" | "buy") => void run(() => getFabric(how, null, ref, w, h, want!.id), () => t(how === "order" ? "orderedToast" : "boughtToast", { what: `${w} × ${h} ${t("cm")}`, colour: label }));
    return {
      key: (want ?? piece)!.id, hex: (known && lookHex(known.look)) ?? "var(--surface2)", label, name: known && known.colourName !== known.code ? colourNameIn(known, locale) : undefined,
      note: want ? <span className={ui.hint}>{t("onYourList")}</span> : undefined,
      className: cx(got && s.rowGot),
      cells: [
        got ? <span className={cx(s.word, s.wordGot)}><Icon name="check" size={12} />{t("inStashNow")}</span>
          : piece ? <span className={cx(s.word, s.wordComing)}><Icon name="truck" size={13} />{t("onItsWayWord")}</span> : "",
        <b key="size">{`${w} × ${h} ${t("cm")}`}</b>,
        withCopy(label, got || !canEdit ? null
          : piece ? <Button size="sm" className={s.rowAction} onClick={() => {
            setReceivedFabric((r) => new Set(r).add(piece.id));
            void run(() => receiveOrders([piece.id]), () => t("receivedToast", { colour: label }));
          }} testId="fabric-received">{t("received")}</Button>
          : <GetButtons onBuy={() => getIt("buy")} onOrder={() => getIt("order")} />),
        canEdit && (want || piece?.ordered) ? <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name: label })} label="⋯" items={[want
          ? { label: t("removeFromList"), onClick: () => void run(() => unwant(want.id), () => t("unlistedToast", { colour: label })) }
          : { label: t("cancelOrder"), onClick: () => void run(() => cancelOrderOf(piece!.id), () => t("cancelledToast", { colour: label })) }]} /> : null,
      ],
    };
  }

  const toBuyNow = sorted.filter((i) => (i.short > 0 || i.want) && !i.coming);
  const nothing = !toBuyNow.length && !toBuy.fabrics.length && !toBuy.extras.length && !listed.length;
  const flashed = (ref: string) => [...flash].some((k) => k.endsWith(`|${ref}`));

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
    const units: ReactNode = got || !i.coming ? (got ? "" : <ToBuyStepper refId={i.ref} kind={i.kind} need={need} canEdit={canEdit} bare />) : (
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
      : <ToBuyButtons refId={i.ref} kind={i.kind} need={need} forProject={project ? { id: project.project.id, short: lineOf(i.ref)?.short ?? i.short } : undefined}
        onGot={(how, ok) => ok && how === "buy" && setReceived((r) => [...r.filter((x) => x.ref !== i.ref), i])} />;
    const menu: ReactNode = !canEdit || got ? null
      : i.coming ? <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name: i.label })} label="⋯" items={[{ label: t("cancelOrder"), onClick: () => cancel(i) }]} />
      : i.want ? <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name: i.label })} label="⋯" items={[{ label: t("removeFromList"), onClick: () => void run(() => unwant(i.want!.id), () => t("unlistedToast", { colour: i.label })) }]} />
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

  // what a project has to get besides: its one-off base and checklist, under the project (ticked from here too)
  // (a blank is a row of Fabric); one got here stays, ticked, until the page is left
  const extraRows = plan.projects.flatMap((pp) => {
    const list = toBuy.extras.filter((x) => x.project === pp.project.id && x.extra.kind === "item").map((x) => x.extra);
    const got = [...gotExtras.values()].filter((g) => g.project.id === pp.project.id && g.extra.kind === "item" && !list.some((e) => e.id === g.extra.id)).map((g) => g.extra);
    return [...list, ...got].map((extra) => ({ pp, extra }));
  });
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
        <td>{withCopy(null, canEdit ? <ExtraBuyButtons p={pp.project} extra={e} onGot={gotHere(pp.project, e)} /> : null)}</td>
        <td className={s.rowMenu}>{canEdit && !got ? <ExtraBuyMenu p={pp.project} extra={e} name={e.text} /> : null}</td>
      </tr>
    );
  };

  if (nothing && !floss.length && !beads.length && !fabrics.length && !extraRows.length)
    return (
      <AllSet title={project ? t("allSetTitle") : t("allSetAllTitle")} hint={t("allSetHint")} testId="to-buy"
        action={onStart && <Button variant="primary" size="sm" onClick={onStart} testId="start-stitching">{t("startStitching")}</Button>} />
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

