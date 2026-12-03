"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { skeinMetres } from "@/core/calculator/skeins";
import { catalogueFabric } from "@/core/fabrics/fabrics";
import { piecesFor, toBuyFor, type Line, type Plan, type ProjectPlan } from "@/core/projects/plan";
import { isOpen, keepNeeded, STATUSES, type BeadNeed, type Category, type Needs, type Project, type Source, type Status, type ThreadNeed } from "@/core/projects/projects";
import type { StashItem } from "@/core/stash/stash";
import { projectsStore } from "@/editor/projects";
import { EDITOR, Link, useRouter } from "@/i18n/navigation";
import { Dropdown, Modal, cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import { BuyLists } from "./BuyLists";
import { FinishDialog } from "./FinishDialog";
import { ManualColours } from "./ManualColours";
import { Card } from "./Card";
import { lacksOf, pickProjectPhoto, ProjectFacts, projectHref, ProjectMenu, useProjectPicture } from "./parts";
import { useChange, useFlash } from "./changes";
import { libraryColor } from "@/core/catalog/catalog";
import { BEAD_CATALOGUES, closeness, inOtherBrands, similar, SIMILAR, THREAD_CATALOGUES } from "@/core/catalog/colourInfo";
import { stashOf } from "@/editor/stash";
import { useStash } from "../stash/useStash";
import { useStashShort } from "../stash/StashSection";
import { HistoryTab, ProgressCard } from "./Progress";
import { StarButton } from "./parts";
import { ColourCell } from "../common/ColourCell";
import { Icon } from "../common/Icon";
import { changeStatus } from "@/editor/queue";
import { unpin } from "@/editor/orders";
import { useProjectsPage } from "./useProjectsPage";
import { useChoice } from "../threads/useChoice";
import { useStitchOnly } from "../account/mode";
import s from "./projects.module.css";

const one = (n: number) => Math.round(n * 10) / 10;
const skeinsOf = (metres: number, brand: string) => (metres > 0 ? Math.ceil(metres / skeinMetres({ brand }) - 1e-9) : 0);

/**
 * A project's own page (SPEC §15.71, §15.77), like the print dialog: on the left the project itself — its picture,
 * its name and manufacturer (edited where they are), Open the pattern, ★ and ⋯, its status as the path it follows
 * (the current one says what it means). On the right what matters at its stage: before it's started, its materials
 * and what to buy; once started, its progress first (today's crosses typed right there, the chart, the days) and the
 * materials folded to one line; finished, its summary.
 */
export default function ProjectPage({ id }: { id: string }) {
  const t = useTranslations("projectsPage");
  const tr = useTranslations("roles");
  const router = useRouter();
  const locale = useLocale();
  // stitching only (SPEC §15.80): the pattern isn't opened in the editor — said plainly
  const stitchOnly = !!useStitchOnly();
  const { lib, allowed, projects, stash, plan, patterns, canEdit } = useProjectsPage();
  const [tab, setTab] = useState<"materials" | "buy">("materials");
  const [materialsOpen, setShowMaterials] = useChoice("stitchwork.projectMaterials", ["closed", "open"] as const, "closed");
  const showMaterials = materialsOpen === "open";
  const [notice, setNotice] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const run = useChange();
  const p = projects.items?.get(`project:${id}`) ?? null;
  const pattern = p?.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined;
  const pic = useProjectPicture(lib, p ?? ({} as Project), pattern);
  if (!allowed) return null;

  const back = <Link href="/projects" className={s.back}>{t("backToProjects")}</Link>;
  if (!p)
    return (
      <div className={home.page}>
        <main className={home.main}>
          {back}
          <p className={ui.hint}>{projects.items ? t("projectGone") : projects.failed ? t("unreachable") : t("loading")}</p>
        </main>
        <HomeFooter />
      </div>
    );

  const pp = plan?.projects.find((x) => x.project.id === p.id);
  const stashList = [...(stash.items?.values() ?? [])];
  const open = isOpen(p.status);
  const started = isStarted(p.status);
  const setStatus = (st: Status) => (st === "done" ? setFinishing(true) : void run(() => changeStatus(p.id, st), undefined, { smooth: true }));
  const photo = async () => {
    const image = await pickProjectPhoto(setNotice, t);
    if (image) await projectsStore.update(p.id, { image });
  };
  const buyCount = pp ? lacksOf(pp) : 0;
  const edit = canEdit && open;

  // everything gathered: kitting is over
  const arrived = p.status === "kitting" && edit && !!pp && !!p.needs && lacksOf(pp) === 0 && ![...pp.threads, ...pp.beads].some((l) => l.coming > 0) && !pp.fabric?.piece?.ordered;
  const materials = !p.needs || !pp || !plan ? <p className={ui.hint}>{t("readingPattern")}</p> : (
    <>
      {arrived && (
        <div className={s.allSet} data-testid="kitted-offer">
          <span className={s.allSetMark}><Icon name="check" size={28} /></span>
          <div>
            <h3>{t("kittedTitle")}</h3>
            <p className={ui.hint}>{t("kittedHint")}</p>
          </div>
          <button type="button" className={cx(ui.btn, ui.primary)} onClick={() => setStatus("gathered")} data-testid="mark-kitted">{t("markKitted")}</button>
        </div>
      )}
      <div className={cx(ui.seg, s.tabs)} role="tablist">
        <button type="button" role="tab" aria-selected={tab === "materials"} className={cx(tab === "materials" && ui.on)} onClick={() => setTab("materials")} data-testid="tab-materials">{t("materials")}</button>
        {open && <button type="button" role="tab" aria-selected={tab === "buy"} className={cx(tab === "buy" && ui.on)} onClick={() => setTab("buy")} data-testid="tab-buy">{buyCount ? t("toBuyTabN", { n: buyCount }) : t("toBuyTab")}</button>}
      </div>
      {tab === "buy" && open ? <BuyLists toBuy={toBuyFor(pp)} plan={plan} project={pp} stash={stash.items} fileName={p.name} onStart={canEdit && !started && p.status !== "kitting" ? () => setStatus("active") : undefined} />
        : <Materials pp={pp} all={plan} stash={stashList} canEdit={edit} />}
    </>
  );

  return (
    <div className={cx(home.page, s.fixedPage)}>
      <main className={cx(home.main, s.wideMain, s.fixedMain)} data-testid="project-view">
        <div className={s.workspace}>
          {/* the project itself: like the print dialog's settings, a column of labelled groups — staying in view (with
              the way back) while the rest scrolls */}
          <aside className={s.side}>
            <div className={s.picture}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {pic.src ? <img src={pic.src} alt="" className={cx(pic.photo && s.pictureFill)} /> : !p.patternId && canEdit ? <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => void photo()}>{t("addPhoto")}</button> : null}
            </div>
            <div className={s.titleBlock}>
              {/* the way back, above the name: the two columns start level */}
              {back}
              <h1 className={s.projectName}>
                <InlineText value={p.name} label={t("name")} canEdit={canEdit} required testId="project-name" onSave={(name) => projectsStore.update(p.id, { name })} />
              </h1>
              <p className={s.maker}>
                <InlineText value={p.maker ?? ""} label={t("maker")} placeholder={t("addMaker")} canEdit={canEdit} testId="project-maker" onSave={(maker) => projectsStore.update(p.id, { maker: maker || undefined })} />
              </p>
              <ProjectFacts p={p} pattern={pattern} />
              {!p.patternId && (
                <p className={s.factLine}>
                  <span>{t("stitchesLabel")}:</span>
                  <InlineText value={p.stitches ? p.stitches.toLocaleString(locale) : ""} label={t("stitchesLabel")} placeholder={t("addStitches")} numeric canEdit={canEdit} testId="project-stitches"
                    onSave={(v) => projectsStore.update(p.id, { stitches: Math.round(Number(v.replace(/[\s\u00a0]/g, ""))) > 0 ? Math.round(Number(v.replace(/[\s\u00a0]/g, ""))) : undefined })} />
                </p>
              )}
            </div>
            {/* its status, one button (as StoryGraph's): the menu has all six, each with what it means */}
            <div className={s.statusPick}>
              {canEdit ? (
                <Dropdown className={cx(ui.btn, s.statusBtn)} title={t("status")} testId="project-status"
                  label={<><span className={s.statusDot} data-status={p.status} aria-hidden /><span>{t(`status_${p.status}`)}</span><span className={s.statusCaret} aria-hidden>▾</span></>}
                  items={STATUSES.map((st) => ({ label: t(`status_${st}`), checked: p.status === st, testId: `status-${st}`, onClick: () => p.status !== st && setStatus(st) }))} />
              ) : (
                <span className={cx(ui.btn, s.statusBtn)} data-testid="project-status"><span className={s.statusDot} data-status={p.status} aria-hidden /><span>{t(`status_${p.status}`)}</span></span>
              )}
              <p className={s.statusHint} data-testid="status-hint">{pp?.place ? <b>{t("placeTitle", { n: pp.place })}. </b> : null}{t(`statusHint_${p.status}`)}</p>
            </div>
            {!canEdit && <p className={ui.hint} data-testid="read-only">{t("readOnly")}</p>}
            <div className={s.sideActions}>
              {pattern && !stitchOnly && <Link href={{ pathname: EDITOR, query: { open: pattern.id } }} className={cx(ui.btn, ui.primary, s.mainAction)} data-testid="project-open-pattern">{t("openPatternButton")}</Link>}
              {!p.patternId && canEdit && p.image && <button type="button" className={cx(ui.btn, s.mainAction)} onClick={() => void photo()}>{t("changePhoto")}</button>}
              <StarButton p={p} canEdit={canEdit} onNotice={setNotice} />
              <ProjectMenu project={p} canEdit={canEdit} onNotice={setNotice} onDeleted={() => router.replace("/projects")} lib={lib} patterns={patterns} />
            </div>

            {pattern && stitchOnly && <p className={cx(ui.hint, s.roleNote)} data-testid="pattern-not-editable">{tr("patternNote")}</p>}

          </aside>

          <section className={s.content}>
            {notice && (
              <div className={home.banner} role="status">
                <p>{notice}</p>
                <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => setNotice(null)}>{t("ok")}</button>
              </div>
            )}
            {started ? (
              <>
                <ProgressCard p={p} picture={pic} canEdit={canEdit} />
                <HistoryTab p={p} canEdit={canEdit && p.status !== "done"} />
                {/* the materials, folded to one line once it's started: it opens in place (SPEC §15.82) */}
                <section className={s.matFold} data-testid="materials-folded">
                  <button type="button" className={s.matHead} aria-expanded={showMaterials} onClick={() => setShowMaterials(showMaterials ? "closed" : "open")} data-testid="show-materials">
                    <span className={cx(s.matArrow, showMaterials && s.matArrowOn)} aria-hidden>▸</span>
                    {t("materials")}
                    {pp && p.needs && <span className={s.matMeta}>{open ? (buyCount ? t("lacksN", { n: buyCount }) : t("allThere")) : t("coloursN", { n: p.needs.threads.length + p.needs.beads.length })}</span>}
                  </button>
                  <div className={cx(s.matBody, showMaterials && s.matBodyOpen)} inert={!showMaterials}>
                    <div className={s.matInner}>{materials}</div>
                  </div>
                </section>
              </>
            ) : materials}
          </section>
        </div>
      </main>
      <HomeFooter />
      {finishing && pp && <FinishDialog plan={pp} stash={stashList} onClose={() => setFinishing(false)} />}
    </div>
  );
}

/** Started: stitching, paused or finished — its progress comes first. */
const isStarted = (st: Status) => st === "active" || st === "paused" || st === "done";

/** Text shown as it is, edited where it is (a click): Enter or leaving it saves, Esc puts it back. */
function InlineText({ value, label, placeholder, canEdit, required, numeric, testId, onSave }: {
  value: string;
  label: string;
  placeholder?: string;
  canEdit: boolean;
  required?: boolean;
  numeric?: boolean;
  testId?: string;
  onSave: (v: string) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  if (!canEdit) return value ? <span>{value}</span> : null;
  if (editing === null)
    return (
      <button type="button" className={cx(s.inline, !value && s.inlineEmpty)} onClick={() => setEditing(value)} title={label} aria-label={`${label}: ${value || placeholder || ""}`} data-testid={testId}>
        {value || placeholder}
        <Icon name="pencil" size={13} />
      </button>
    );
  const done = (save: boolean) => {
    const v = editing.trim();
    setEditing(null);
    if (save && v !== value && (v || !required)) void onSave(v);
  };
  return (
    <input className={cx(ui.input, s.inlineInput)} autoFocus value={editing} aria-label={label} placeholder={placeholder} inputMode={numeric ? "numeric" : undefined} data-testid={testId ? `${testId}-input` : undefined}
      onChange={(e) => setEditing(e.target.value)} onBlur={() => done(true)} onKeyDown={(e) => {
        if (e.key === "Enter") done(true);
        if (e.key === "Escape") done(false);
      }} />
  );
}

/** Where a category comes from, in its card's head: kit | stash (switching it resets its colours' own switches). */
function SourceSwitch({ pp, c, canEdit }: { pp: ProjectPlan; c: Category; canEdit: boolean }) {
  const t = useTranslations("projectsPage");
  const p = pp.project;
  const setSource = (v: Source) => {
    const refs = c === "floss" ? pp.threads.map((l) => l.need.ref) : c === "beads" ? pp.beads.map((l) => l.need.ref) : [];
    void projectsStore.update(p.id, (q) => ({ ...q, sources: { ...q.sources, [c]: v }, overrides: Object.fromEntries(Object.entries(q.overrides).filter(([k]) => !refs.includes(k))) }));
  };
  return (
    <div className={cx(ui.seg, s.sourceSeg)} role="radiogroup" aria-label={t("sourceOf", { what: t(`cat_${c}`) })}>
      {(["kit", "stash"] as const).map((v) => (
        <button key={v} type="button" role="radio" aria-checked={p.sources[c] === v} className={cx(p.sources[c] === v && ui.on)} disabled={!canEdit} onClick={() => setSource(v)} data-testid={`source-${c}-${v}`}>{t(`src_${v}`)}</button>
      ))}
    </div>
  );
}

function Materials({ pp, all, stash, canEdit }: { pp: ProjectPlan; all: Plan; stash: StashItem[]; canEdit: boolean }) {
  const t = useTranslations("projectsPage");
  const p = pp.project;
  const [editing, setEditing] = useState(false);
  const [extraFor, setExtraFor] = useState<{ ref: string; kind: "floss" | "beads"; now: number } | null>(null);
  const [taking, setTaking] = useState<"floss" | "beads" | null>(null);
  // every change applies to the project as it is by then (two clicks in a row never undo each other)
  const save = (change: (q: Project) => Project) => void projectsStore.update(p.id, change);
  const flip = (c: "floss" | "beads", ref: string, now: Source) => {
    const next: Source = now === "kit" ? "stash" : "kit";
    save((q) => {
      const overrides = { ...q.overrides };
      if (next === q.sources[c]) delete overrides[ref];
      else overrides[ref] = next;
      return { ...q, overrides };
    });
  };
  const summary = (lines: Line<ThreadNeed | BeadNeed>[]) => {
    const fromStash = lines.filter((l) => l.source === "stash").length, short = lines.filter((l) => l.short).length;
    return [t("coloursN", { n: lines.length }), fromStash ? t("fromStashN", { n: fromStash }) : null, short ? t("lacksN", { n: short }) : null].filter(Boolean).join(" · ");
  };

  const manual = !!p.needs?.manual;
  return (
    <div className={s.materials}>
      {pp.fabric && (
        <Card title={t("cat_fabric")} testId="project-fabric" actions={<SourceSwitch pp={pp} c="fabric" canEdit={canEdit} />}>
          {manual && pp.fabric.source === "kit" && !pp.fabric.need.w ? <p className={ui.hint}>{t("allFromKit")}</p> : <FabricLine pp={pp} all={all} stash={stash} canEdit={canEdit} />}
        </Card>
      )}
      {(["floss", "beads"] as const).map((c) => {
        const lines = (c === "floss" ? pp.threads : pp.beads) as Line<ThreadNeed | BeadNeed>[];
        if (!lines.length && !manual) return null;
        // a kit with nothing typed: it brings everything; one colour can still be taken from the stash
        const allKit = !lines.length && p.sources[c] === "kit";
        return (
          <Card key={c} title={t(`cat_${c}`)} meta={lines.length ? summary(lines) : null} flush={lines.length > 0} testId={`card-${c}`}
            actions={<>
              {manual && canEdit && (p.sources[c] === "kit"
                ? <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => setTaking(c)} data-testid={`take-${c}`}>{t("takeFromStash")}</button>
                : <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => setEditing(true)}>{t("editColours")}</button>)}
              <SourceSwitch pp={pp} c={c} canEdit={canEdit} />
            </>}>
            {lines.length > 0 ? <ColourTable kind={c} project={p} lines={lines} all={all} canEdit={canEdit} onFlip={(ref, now) => flip(c, ref, now)} onExtra={(ref, now) => setExtraFor({ ref, kind: c, now })}
              onSub={(ref, to) => save((q) => {
                const subs = { ...(q.subs ?? {}) };
                if (to) subs[ref] = to;
                else delete subs[ref];
                return { ...q, subs: Object.keys(subs).length ? subs : undefined };
              })} />
              : <p className={ui.hint}>{allKit ? t("allFromKit") : t("noColoursYet")}</p>}
          </Card>
        );
      })}
      {editing && p.needs && <EditColours needs={p.needs} onClose={() => setEditing(false)} onSave={(needs) => save((q) => keepNeeded({ ...q, needs }))} />}
      {taking && p.needs && (
        <TakeDialog kind={taking} onClose={() => setTaking(null)} onSave={(found) => save((q) => {
          const needs = { ...q.needs! }, overrides = { ...q.overrides };
          if (taking === "floss") needs.threads = [...needs.threads.filter((x) => !found.some((f) => f.ref === x.ref)), ...(found as ThreadNeed[])];
          else needs.beads = [...needs.beads.filter((x) => !found.some((f) => f.ref === x.ref)), ...(found as BeadNeed[])];
          for (const f of found) overrides[f.ref] = "stash";
          return { ...q, needs, overrides };
        })} />
      )}
      {extraFor && (
        <ExtraDialog kind={extraFor.kind} now={extraFor.now} onClose={() => setExtraFor(null)} onSave={(n) => save((q) => {
          const extra = { ...q.extra };
          if (n > 0) extra[extraFor.ref] = n;
          else delete extra[extraFor.ref];
          return { ...q, extra };
        })} />
      )}
    </div>
  );
}

/** One or a few colours of a kit's taken from the stash instead (typed: code and amount). */
function TakeDialog({ kind, onSave, onClose }: { kind: "floss" | "beads"; onSave: (found: (ThreadNeed | BeadNeed)[]) => void; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [items, setItems] = useState<(ThreadNeed | BeadNeed)[]>([]);
  return (
    <Modal title={t("takeFromStash")} wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, disabled: !items.length, onClick: () => onSave(items) }]}>
      <p className={ui.hint}>{t("takeHint")}</p>
      <ManualColours kind={kind} items={items} onChange={setItems} />
    </Modal>
  );
}

function FabricLine({ pp, all, stash, canEdit }: { pp: ProjectPlan; all: Plan; stash: StashItem[]; canEdit: boolean }) {
  const t = useTranslations("projectsPage");
  const f = pp.fabric!, n = f.need;
  const fits = (ref: string) => ref === n.ref || [catalogueFabric(ref)?.count].some((c) => !!c && (c === n.count || c === n.count * 2));
  const free = piecesFor(n, stash, fits).filter((x) => !all.pieces.has(x.id) || all.pieces.get(x.id) === pp.project.id);
  const what = n.base !== "fabric" ? t("blank", { w: n.w, h: n.h }) : n.w ? t("fabricCut", { w: Math.ceil(n.w), h: Math.ceil(n.h), count: n.count }) : t("fabricCount", { count: n.count });
  return (
    <div className={s.fabricLine}>
      <span className={s.fabricWhat}>{n.name ? <b>{n.name}</b> : null}<span>{what}</span></span>
      {f.source === "stash" && (
        <>
          <select className={ui.input} aria-label={t("piece")} value={f.piece?.id ?? pp.project.piece ?? ""} disabled={!canEdit} onChange={(e) => void projectsStore.update(pp.project.id, { piece: e.target.value || undefined })} data-testid="project-piece">
            <option value="">{t("noPiece")}</option>
            {free.map((x) => <option key={x.id} value={x.id}>{`${catalogueFabric(x.ref)?.line ?? ""} ${x.w} × ${x.h} ${t("cm")}`.trim()}</option>)}
          </select>
          {f.piece?.ordered && <span className={cx(s.word, s.wordComing)}><Icon name="truck" size={13} />{t("onItsWayWord")}</span>}
          {f.short && <span className={cx(s.word, s.wordShort)}>{free.length ? t("pickPiece") : t("noFittingPiece")}</span>}
        </>
      )}
    </div>
  );
}

function ColourTable({ kind, project, lines, all, canEdit, onFlip, onExtra, onSub }: {
  kind: "floss" | "beads";
  project: Project;
  lines: Line<ThreadNeed | BeadNeed>[];
  all: Plan;
  canEdit: boolean;
  onFlip: (ref: string, now: Source) => void;
  onExtra: (ref: string, now: number) => void;
  /** Another colour of the stash stands in (an equivalent), or none (back to the pattern's). */
  onSub: (ref: string, to: string | null) => void;
}) {
  const [subFor, setSubFor] = useState<ThreadNeed | BeadNeed | null>(null);
  const t = useTranslations("projectsPage");
  const run = useChange();
  const flash = useFlash();
  const amount = (n: number, need: ThreadNeed | BeadNeed) => (kind === "floss" ? (n ? t("metres", { n: one(n), skeins: skeinsOf(n, need.brand) }) : "—") : n ? t("beadsN", { n: Math.ceil(n) }) : "—");
  return (
    <>
    <table className={s.table} data-testid={`project-${kind}`}>
      <thead>
        <tr>
          <th>{t("colour")}</th>
          <th className={s.num}>{t("needs")}</th>
          <th>{t("from")}</th>
          <th>{t("stash")}</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {lines.map((l) => {
          const n = l.need, need = "metres" in n ? n.metres : n.beads;
          return (
            <tr key={n.ref} className={cx(flash.has(`${project.id}|${n.ref}`) && s.flash)}>
              <td>
                <ColourCell hex={n.hex} label={`${n.brand} ${n.code}`} name={n.name !== n.code ? n.name : undefined} round={kind === "beads"} title={n.name} />
                {l.sub && <span className={s.subChip} data-testid="sub-chip">→ {labelOf(l.sub)}</span>}
              </td>
              <td className={s.num}>{amount(need, n)}</td>
              <td>
                <button type="button" className={cx(s.from, l.source === "stash" && s.fromStash)} disabled={!canEdit || !!l.sub} onClick={() => onFlip(n.ref, l.source)} title={t("flip")}>
                  {t(`from_${l.source}`)}{l.source === "kit" && l.want > 0 ? ` + ${kind === "floss" ? t("metresOnly", { n: one(l.want) }) : t("beadsN", { n: Math.ceil(l.want) })}` : ""}
                </button>
              </td>
              <td><LineState kind={kind} line={l} project={project} all={all} /></td>
              <td className={s.rowMenu}>
                {canEdit && (
                  <Dropdown className={home.more} title={t("moreFor", { name: `${n.brand} ${n.code}` })} label="⋯" items={[
                    ...(l.source === "kit" && !l.sub ? [{ label: l.want ? t("changeExtra") : t("addExtra"), onClick: () => onExtra(n.ref, l.want) }] : []),
                    ...(libraryColor(n.ref) ? [{ label: t("subWith"), onClick: () => setSubFor(n) }] : []),
                    ...(l.sub ? [{ label: t("subBack", { colour: `${n.brand} ${n.code}` }), onClick: () => onSub(n.ref, null) }] : []),
                    ...(l.pinned > 0 ? [{ label: t("unpin"), onClick: () => void run(() => unpin(project.id, n.ref)) }] : []),
                  ]} />
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
    {subFor && <SubDialog kind={kind} need={subFor} all={all} onClose={() => setSubFor(null)} onPick={(to) => onSub(subFor.ref, to)} />}
    </>
  );
}

const labelOf = (ref: string) => {
  const e = libraryColor(ref);
  return e ? `${e.brand} ${e.code}` : ref;
};

/**
 * Another colour for one of the pattern's (SPEC §15.78): its equivalent in each other brand (by the makers' chart, else
 * the nearest) and the close ones of its own brand — those in the stash first, with what's free of them.
 */
function SubDialog({ kind, need, all, onPick, onClose }: { kind: "floss" | "beads"; need: ThreadNeed | BeadNeed; all: Plan; onPick: (ref: string) => void; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const tt = useTranslations("threadsPage");
  const { items } = useStash();
  const short = useStashShort();
  const e = libraryColor(need.ref)!;
  const catalogues = kind === "floss" ? THREAD_CATALOGUES : BEAD_CATALOGUES;
  const near = similar(e, catalogues[e.brand] ?? [], 6).close.map((x) => ({ entry: x.entry, how: closeness(x.d) as string }));
  const others = inOtherBrands(e, catalogues).filter((m) => m.how === "chart" || m.d < SIMILAR).map((m) => ({ entry: m.entry, how: m.how === "chart" ? "chart" : closeness(m.d) }));
  const free = (ref: string) => {
    const h = all.held.get(ref);
    return h ? Math.max(0, h.have - h.booked) : 0;
  };
  const list = [...others, ...near].filter((x) => x.entry.id !== need.ref).map((x) => ({ ...x, has: short(stashOf(items, x.entry.id)), free: free(x.entry.id) }))
    .sort((a, b) => Number(!!b.has) - Number(!!a.has) || b.free - a.free);
  return (
    <Modal title={t("subTitle", { colour: `${need.brand} ${need.code}` })} wide onClose={onClose} buttons={[{ label: t("cancel") }]}>
      <p className={ui.hint}>{t("subHint")}</p>
      <ul className={s.subList} data-testid="sub-list">
        {list.map((x) => (
          <li key={x.entry.id}>
            <span className={s.colour}>
              <span className={cx(s.dot, kind === "beads" && s.round)} style={{ backgroundColor: x.entry.hex }} />
              <b>{x.entry.brand} {x.entry.code}</b>
              <small className={s.name}>{x.entry.name}</small>
            </span>
            <small className={ui.hint}>{x.how === "chart" ? tt("how_chart") : tt(`close_${x.how}`)}</small>
            <span className={cx(s.word, !x.has && s.wordWould)}>{x.has ?? t("notInStash")}</span>
            <button type="button" className={cx(ui.btn, ui.sm, x.has && ui.primary)} onClick={() => {
              onPick(x.entry.id);
              onClose();
            }} data-testid="sub-pick">{t("subPick")}</button>
          </li>
        ))}
      </ul>
      {!list.length && <p className={ui.hint}>{t("subNone")}</p>}
    </Modal>
  );
}

/**
 * A colour's state in a project (SPEC §15.73), in the five words used everywhere: ✓ in the stash, 🚚 on its way,
 * 📌 ordered for it, missing (and who has it, when an earlier project took it), would lack (a wished-for one).
 */
export function LineState({ kind, line: l, project, all }: { kind: "floss" | "beads"; line: Line<ThreadNeed | BeadNeed>; project: Project; all: Plan }) {
  const t = useTranslations("projectsPage");
  const q = (v: number) => (kind === "floss" ? t("metresOnly", { n: one(v) }) : t("beadsN", { n: Math.ceil(v) }));
  if (l.want <= 0) return null;
  if (l.would)
    return (
      <span className={s.state}>
        {l.short > 0 ? <span className={cx(s.word, s.wordWould)}>{t("wouldLack", { n: q(l.short) })}</span> : <span className={cx(s.word, s.wordWould)}><Icon name="check" size={12} />{t("wouldHaveIt")}</span>}
      </span>
    );
  const held = all.held.get(l.sub ?? l.need.ref);
  // who got it before this one: the projects earlier in the queue (or pinned) that took this colour
  const takers = l.short > 0 ? (held?.by ?? []).filter((x) => x.project !== project.id) : [];
  const nameOf = (id: string) => all.projects.find((x) => x.project.id === id);
  return (
    <span className={s.state}>
      {l.fromStash > 0 && <span className={s.word}><Icon name="check" size={12} />{t("inStash")}</span>}
      {l.coming > 0 && <span className={s.word}><Icon name="truck" size={13} />{t("comingN", { n: q(l.coming) })}</span>}
      {l.pinned > 0 && <span className={s.word} title={t("pinnedTitle")}><Icon name="pin" size={12} />{t("pinnedHere")}</span>}
      {l.short > 0 && <span className={cx(s.word, s.wordShort)}>{t("shortN", { n: q(l.short) })}</span>}
      {takers.length > 0 && (
        <span className={s.why}>
          {t("takenBy")}{" "}
          {takers.slice(0, 2).map((x, i) => {
            const other = nameOf(x.project);
            return (
              <span key={x.project}>
                {i > 0 && ", "}
                <Link href={projectHref(other!.project)}>«{other!.project.name}»</Link>
                {other?.place ? ` (№${other.place})` : ""}
              </span>
            );
          })}
          {takers.length > 2 && "…"}
        </span>
      )}
    </span>
  );
}

function ExtraDialog({ kind, now, onSave, onClose }: { kind: "floss" | "beads"; now: number; onSave: (n: number) => void; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [v, setV] = useState(now ? String(now) : "");
  return (
    <Modal title={t("extraTitle")} onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, onClick: () => onSave(Math.max(0, Number(v.replace(",", ".")) || 0)) }]}>
      <p className={ui.hint}>{t("extraHint")}</p>
      <label className={ui.field}>
        {t(kind === "floss" ? "extraMetres" : "extraBeads")}
        <input className={ui.input} type="number" min={0} step={kind === "floss" ? 0.5 : 10} autoFocus value={v} onChange={(e) => setV(e.target.value)} />
      </label>
    </Modal>
  );
}

function EditColours({ needs, onSave, onClose }: { needs: Needs; onSave: (n: Needs) => void; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [n, setN] = useState(needs);
  return (
    <Modal title={t("editColours")} wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, onClick: () => onSave(n) }]}>
      <div className={s.form}>
        <section className={s.block}>
          <h2>{t("floss")}</h2>
          <ManualColours kind="floss" items={n.threads} onChange={(threads: ThreadNeed[]) => setN({ ...n, threads })} />
        </section>
        <section className={s.block}>
          <h2>{t("beads")}</h2>
          <ManualColours kind="beads" items={n.beads} onChange={(beads: BeadNeed[]) => setN({ ...n, beads })} />
        </section>
      </div>
    </Modal>
  );
}
