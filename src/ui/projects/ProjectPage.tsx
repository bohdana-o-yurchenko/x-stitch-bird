"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { skeinMetres } from "@/core/calculator/skeins";
import { toBuyFor, type Line, type Plan, type ProjectPlan } from "@/core/projects/plan";
import { isOpen, keepNeeded, STATUSES, type BeadNeed, type Category, type Needs, type Project, type Source, type Status, type ThreadNeed } from "@/core/projects/projects";
import type { StashItem } from "@/core/stash/stash";
import { projectsStore } from "@/editor/projects";
import { Link, useRouter } from "@/i18n/navigation";
import { Modal, cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { showToast } from "../common/PageToast";
import { Async } from "../common/Async";
import home from "../home/home.module.css";
import { AllSet, BuyLists } from "./BuyLists";
import { FinishDialog } from "./FinishDialog";
import { ColourRows } from "./ColourRows";
import { keepProjectPhoto, lacksOf, pickProjectPhoto, ProjectFacts, projectHref, ProjectMenu, useProjectPicture } from "./parts";
import { useChange, useFlash } from "./changes";
import { libraryColor } from "@/core/catalog/catalog";
import { makeColor, type ColorEntry } from "@/core/color/colorEntry";
import type { CustomColor } from "@/core/pattern/types";
import { DaysLeft, ProgressCard } from "./Progress";
import { CostLine } from "../prices/CostLine";
import { needsLines, toBuyLines } from "@/core/stash/prices";
import { StarButton } from "./parts";
import { FabricLine } from "./FabricLine";
import { ProjectFiles } from "./ProjectFiles";
import type { Library } from "@/editor/library";
import { ColourCell } from "../common/ColourCell";
import { SubDialog } from "./SubDialog";
import { Celebration } from "./Celebration";
import { Diary } from "./Diary";
import { useReturnToList } from "./keptScroll";
import { useOwnColours } from "./useOwnColours";
import { Icon } from "../common/Icon";
import { changeStatus } from "@/editor/queue";
import { onItsWay, unpin } from "@/editor/orders";
import { useProjectsPage } from "./useProjectsPage";
import { useChoice } from "../threads/useChoice";
import { useStitchOnly } from "../account/mode";
import { usePastedImage } from "../hooks/usePastedImage";
import s from "./projects.module.css";
import { Button, buttonClass, ButtonGroup, Card, CardSkeleton, controlClass, fieldClass, GroupItem, iconButtonClass, Loading, Menu, NumberField, numClass, Placeholder, Skeleton, Table, TableSkeleton, Tabs } from "../kit";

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
  const tc = useTranslations("common");
  const tr = useTranslations("roles");
  const router = useRouter();
  const locale = useLocale();
  // stitching only (SPEC §15.80): the pattern isn't opened in the editor — said plainly
  const stitchOnly = !!useStitchOnly();
  const { lib, allowed, projects, stash, plan, patterns, canEdit, refreshPatterns } = useProjectsPage();
  const [tab, setTab] = useState<"materials" | "buy">("materials");
  const [materialsOpen, setShowMaterials] = useChoice("stitchwork.projectMaterials", ["closed", "open"] as const, "closed");
  const showMaterials = materialsOpen === "open";
  // a word after an action: a toast, over the page (nothing pushed down)
  const setNotice = (text: string) => showToast(text);
  const [finishing, setFinishing] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const run = useChange();
  const p = projects.items?.get(`project:${id}`) ?? null;
  const pattern = p?.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined;
  const pic = useProjectPicture(lib, p ?? ({} as Project), pattern);
  useReturnToList();
  // a kit's photo pasted (B54): where it has one (no pattern, no file), as Add / Change the photo — with Undo
  usePastedImage(async (file) => {
    if (!p) return;
    const before = p.image;
    const image = await keepProjectPhoto(file, setNotice, t);
    if (!image) return;
    if (!(await projectsStore.update(p.id, { image }))) return showToast(tc("notSaved"));
    showToast(t(before ? "photoChanged" : "photoAdded"), () => projectsStore.update(p.id, { image: before }));
  }, { on: !!p && canEdit && !p.patternId && !p.file });
  if (!allowed) return null;

  const back = <Link href="/projects" className={s.back}>{t("backToProjects")}</Link>;
  if (!p)
    return (
      <div className={home.page}>
        <main className={home.main}>
          {back}
          <Async data={projects.items} failed={projects.failed} onRetry={projectsStore.reload} errorTitle={t("unreachable")} skeleton={<ProjectSkeleton />}>
            {() => <Placeholder kind="notFound" size="sm" title={t("projectGone")} />}
          </Async>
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

  // something to buy: missing, or on its way — only then has it a "What to buy" tab
  const toGet = !!pp && open && (lacksOf(pp) > 0 || [...pp.threads, ...pp.beads].some((l) => l.coming > 0) || !!pp.fabric?.piece?.ordered);
  // everything gathered: kitting is over
  const arrived = p.status === "kitting" && edit && !!pp && !!p.needs && !toGet;
  // the pattern is read (its needs worked out) after the page: its place keeps the table's shape until then
  const materials = (
    <Async data={p.needs && pp && plan ? { pp, plan } : null} failed={projects.failed} onRetry={projectsStore.reload} errorTitle={t("unreachable")}
      skeleton={<><Loading>{t("readingPattern")}</Loading><TableSkeleton rows={8} cols={4} rowHeight={46} /></>}>
      {({ pp, plan }) => (
    <div className={s.matStack}>
      {/* nothing to buy: no tab that opens on nothing — before it's started, the good news in its place */}
      {toGet ? (
        <Tabs className={s.tabs} value={tab} onChange={setTab} options={[
          { value: "materials" as const, label: t("materials"), testId: "tab-materials" },
          { value: "buy" as const, label: buyCount ? t("toBuyTabN", { n: buyCount }) : t("toBuyTab"), testId: "tab-buy" },
        ]} />
      ) : arrived ? (
        <AllSet title={t("kittedTitle")} hint={t("kittedHint")} testId="kitted-offer"
          action={<Button variant="primary" size="sm" onClick={() => setStatus("gathered")} testId="mark-kitted">{t("markKitted")}</Button>} />
      ) : open && !started ? (
        <AllSet title={t("allSetTitle")} hint={t("allSetHint")} testId="all-set"
          action={canEdit && p.status !== "kitting" ? <Button variant="primary" size="sm" onClick={() => setStatus("active")} testId="start-stitching">{t("startStitching")}</Button> : undefined} />
      ) : null}
      {tab === "buy" && toGet ? <BuyLists toBuy={toBuyFor(pp)} plan={plan} project={pp} stash={stash.items} fileName={p.name} onStart={canEdit && !started && p.status !== "kitting" ? () => setStatus("active") : undefined} />
        : <Materials lib={lib} pp={pp} all={plan} stash={stashList} canEdit={edit} onNotice={setNotice} />}
    </div>
      )}
    </Async>
  );

  return (
    <div className={cx(home.page, s.fixedPage)}>
      <main className={cx(home.main, s.wideMain, s.fixedMain)} data-testid="project-view">
        {/* the way back: in the empty room left of the columns, else above them */}
        {back}
        <div className={s.workspace}>
          {/* the project itself: like the print dialog's settings, a column of labelled groups — staying in view (with
              the way back) while the rest scrolls */}
          <aside className={s.side}>
            <div className={s.picture}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {pic.src ? <img src={pic.src} alt="" className={cx(pic.photo && s.pictureFill)} /> : !p.patternId && canEdit ? <Button size="sm" title={t("pastePhotoHint")} onClick={() => void photo()}>{t("addPhoto")}</Button> : null}
            </div>
            <div className={s.titleBlock}>
              <h1 className={s.projectName}>
                <InlineText value={p.name} label={t("name")} canEdit={canEdit} required testId="project-name" onSave={(name) => projectsStore.update(p.id, { name })} />
              </h1>
              <p className={s.maker}>
                <InlineText value={p.maker ?? ""} label={t("maker")} placeholder={t("addMaker")} canEdit={canEdit} testId="project-maker" onSave={(maker) => projectsStore.update(p.id, { maker: maker || undefined })} />
              </p>
              <ProjectFacts p={p} pattern={pattern} />
              {!p.patternId && !p.file && (
                <p className={s.factLine}>
                  <span>{t("stitchesLabel")}:</span>
                  <InlineText value={p.stitches ? p.stitches.toLocaleString(locale) : ""} label={t("stitchesLabel")} placeholder={t("addStitches")} numeric canEdit={canEdit} testId="project-stitches"
                    onSave={(v) => projectsStore.update(p.id, { stitches: Math.round(Number(v.replace(/[\s\u00a0]/g, ""))) > 0 ? Math.round(Number(v.replace(/[\s\u00a0]/g, ""))) : undefined })} />
                </p>
              )}
              {/* how long it'd take, started or not (B53) */}
              <p className={ui.hint}><DaysLeft p={p} /></p>
              {/* what it costs (B56): what's left to buy, and all its materials (not what came in the kit) */}
              {open && p.needs && <CostLine stacked testId="project-cost" sums={pp ? [{ label: "toBuy", lines: toBuyLines(toBuyFor(pp), new Set(onItsWay(stash.items).map((i) => i.ref))) }, { label: "all", lines: needsLines(p) }] : null} />}
            </div>
            {/* its status, one button (as StoryGraph's): the menu has all six, each with what it means */}
            <div className={s.statusPick}>
              {canEdit ? (
                <Menu className={cx(buttonClass(), s.statusBtn)} title={t("status")} testId="project-status"
                  label={<><span className={s.statusDot} data-status={p.status} aria-hidden /><span>{t(`status_${p.status}`)}</span><span className={s.statusCaret} aria-hidden>▾</span></>}
                  items={STATUSES.map((st) => ({ label: t(`status_${st}`), checked: p.status === st, testId: `status-${st}`, onClick: () => p.status !== st && setStatus(st) }))} />
              ) : (
                <span className={cx(buttonClass(), s.statusBtn)} data-testid="project-status"><span className={s.statusDot} data-status={p.status} aria-hidden /><span>{t(`status_${p.status}`)}</span></span>
              )}
              <p className={s.statusHint} data-testid="status-hint">{pp?.place ? <b>{t("placeTitle", { n: pp.place })}. </b> : null}{t(`statusHint_${p.status}`)}</p>
            </div>
            {!canEdit && <p className={ui.hint} data-testid="read-only">{t("readOnly")}</p>}
            <div className={s.sideActions}>
              {!p.patternId && !p.file && canEdit && p.image && <Button className={s.mainAction} title={t("pastePhotoHint")} onClick={() => void photo()}>{t("changePhoto")}</Button>}
              <StarButton p={p} canEdit={canEdit} onNotice={setNotice} />
              <ProjectMenu project={p} canEdit={canEdit} onNotice={setNotice} onDeleted={() => router.replace("/projects")} lib={lib} patterns={patterns} />
            </div>

            {pattern && stitchOnly && <p className={cx(ui.hint, s.roleNote)} data-testid="pattern-not-editable">{tr("patternNote")}</p>}

          </aside>

          <section className={s.content}>
            <ProjectFiles p={p} lib={lib} pattern={pattern} canEdit={canEdit} onPatterns={refreshPatterns} onNotice={setNotice} />
            {started ? (
              <>
                <ProgressCard p={p} picture={pic} canEdit={canEdit} />
                <Diary p={p} canEdit={canEdit} />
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
            ) : (
              <>
                {materials}
                {/* not stitched yet: what happened so far — made, kitting, kitted… (SPEC §15.91) */}
                <Diary p={p} canEdit={canEdit} />
              </>
            )}
          </section>
        </div>
      </main>
      <HomeFooter />
      {finishing && pp && <FinishDialog plan={pp} stash={stashList} onClose={() => setFinishing(false)} onFinished={() => setCelebrating(true)} />}
      {celebrating && <Celebration p={p} picture={pic} onClose={() => setCelebrating(false)} />}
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
    <input className={cx(controlClass(), s.inlineInput)} autoFocus value={editing} aria-label={label} placeholder={placeholder} inputMode={numeric ? "numeric" : undefined} data-testid={testId ? `${testId}-input` : undefined}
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
    <ButtonGroup className={s.sourceSeg} label={t("sourceOf", { what: t(`cat_${c}`) })}>
      {(["kit", "stash"] as const).map((v) => (
        <GroupItem key={v} on={p.sources[c] === v} disabled={!canEdit} onClick={() => setSource(v)} testId={`source-${c}-${v}`}>{t(`src_${v}`)}</GroupItem>
      ))}
    </ButtonGroup>
  );
}

function Materials({ lib, pp, all, stash, canEdit, onNotice }: { lib: Library; pp: ProjectPlan; all: Plan; stash: StashItem[]; canEdit: boolean; onNotice: (text: string) => void }) {
  const t = useTranslations("projectsPage");
  const p = pp.project;
  const [editing, setEditing] = useState(false);
  const [extraFor, setExtraFor] = useState<{ ref: string; kind: "floss" | "beads"; now: number } | null>(null);
  const [taking, setTaking] = useState<"floss" | "beads" | null>(null);
  const own = useOwnColours(lib);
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
          {manual && pp.fabric.source === "kit" && !pp.fabric.need.w && !p.fabric ? <p className={ui.hint}>{t("allFromKit")}</p> : <FabricLine lib={lib} pp={pp} all={all} stash={stash} canEdit={canEdit} onNotice={onNotice} />}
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
                ? <Button size="sm" onClick={() => setTaking(c)} testId={`take-${c}`}>{t("takeFromStash")}</Button>
                : <Button size="sm" onClick={() => setEditing(true)}>{t("editColours")}</Button>)}
              <SourceSwitch pp={pp} c={c} canEdit={canEdit} />
            </>}>
            {lines.length > 0 ? <ColourTable lib={lib} kind={c} project={p} lines={lines} all={all} canEdit={canEdit} onFlip={(ref, now) => flip(c, ref, now)} onExtra={(ref, now) => setExtraFor({ ref, kind: c, now })}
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
      {editing && p.needs && <EditColours own={own} needs={p.needs} onClose={() => setEditing(false)} onSave={(needs) => save((q) => keepNeeded({ ...q, needs }))} />}
      {taking && p.needs && (
        <TakeDialog own={own} kind={taking} onClose={() => setTaking(null)} onSave={(found) => save((q) => {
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
function TakeDialog({ kind, own, onSave, onClose }: { kind: "floss" | "beads"; own: readonly CustomColor[]; onSave: (found: (ThreadNeed | BeadNeed)[]) => void; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [items, setItems] = useState<(ThreadNeed | BeadNeed)[]>([]);
  return (
    <Modal title={t("takeFromStash")} wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, disabled: !items.length, onClick: () => onSave(items) }]}>
      <p className={ui.hint}>{t("takeHint")}</p>
      <ColourRows kind={kind} items={items} own={own} onChange={setItems} />
    </Modal>
  );
}

function ColourTable({ lib, kind, project, lines, all, canEdit, onFlip, onExtra, onSub }: {
  lib: Library;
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
  const own = useOwnColours(lib);
  const t = useTranslations("projectsPage");
  const run = useChange();
  const flash = useFlash();
  const amount = (n: number, need: ThreadNeed | BeadNeed) => (kind === "floss" ? (n ? t("metres", { n: one(n), skeins: skeinsOf(n, need.brand) }) : "—") : n ? t("beadsN", { n: Math.ceil(n) }) : "—");
  return (
    <>
    <Table edge="card" className={s.needsTable} testId={`project-${kind}`} columns={[{ label: t("colour") }, { label: t("needs"), num: true }, { label: t("from") }, { label: t("stash") }, {}]}>
        {lines.map((l) => {
          const n = l.need, need = "metres" in n ? n.metres : n.beads;
          return (
            <tr key={n.ref} className={cx(flash.has(`${project.id}|${n.ref}`) && s.flash)}>
              <td>
                <ColourCell hex={n.hex} label={`${n.brand} ${n.code}`} name={n.name !== n.code ? n.name : undefined} round={kind === "beads"} title={n.name} />
                {l.sub && <span className={s.subChip} data-testid="sub-chip">→ {labelOf(l.sub, own)}</span>}
              </td>
              <td className={numClass}>{amount(need, n)}</td>
              <td>
                <button type="button" className={cx(s.from, l.source === "stash" && s.fromStash)} disabled={!canEdit || !!l.sub} onClick={() => onFlip(n.ref, l.source)} title={t("flip")}>
                  {t(`from_${l.source}`)}{l.source === "kit" && l.want > 0 ? ` + ${kind === "floss" ? t("metresOnly", { n: one(l.want) }) : t("beadsN", { n: Math.ceil(l.want) })}` : ""}
                </button>
              </td>
              <td><LineState kind={kind} line={l} project={project} all={all} /></td>
              <td className={s.rowMenu}>
                {canEdit && (
                  <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name: `${n.brand} ${n.code}` })} label="⋯" items={[
                    ...(l.source === "kit" && !l.sub ? [{ label: l.want ? t("changeExtra") : t("addExtra"), onClick: () => onExtra(n.ref, l.want) }] : []),
                    // any colour, the pattern's own (an organizer's number, one's own) too: another from the stash
                    { label: t("subWith"), onClick: () => setSubFor(n) },
                    ...(l.sub ? [{ label: t("subBack", { colour: `${n.brand} ${n.code}` }), onClick: () => onSub(n.ref, null) }] : []),
                    ...(l.pinned > 0 ? [{ label: t("unpin"), onClick: () => void run(() => unpin(project.id, n.ref)) }] : []),
                  ]} />
                )}
              </td>
            </tr>
          );
        })}
    </Table>
    {subFor && <SubDialog kind={kind} need={subFor} all={all} own={own} onClose={() => setSubFor(null)} onPick={(to) => onSub(subFor.ref, to)} />}
    </>
  );
}

/** A colour of the catalogue or one's own, by its id. */
const colourOf = (ref: string, own: readonly CustomColor[]): ColorEntry | undefined => {
  const e = libraryColor(ref);
  if (e) return e;
  const c = own.find((x) => x.id === ref);
  return c ? makeColor({ id: c.id, kind: c.kind, brand: c.brand, code: c.code, name: c.name, hex: c.hex, order: 0 }) : undefined;
};

const labelOf = (ref: string, own: readonly CustomColor[]) => {
  const e = colourOf(ref, own);
  return e ? `${e.brand} ${e.code}` : ref;
};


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
      {/* who got it first: one line — the first of them, the rest as +N (all of them on hover) */}
      {takers.length > 0 && (() => {
        const named = takers.map((x) => nameOf(x.project)).filter((o): o is NonNullable<typeof o> => !!o);
        const all = named.map((o) => `«${o.project.name}»${o.place ? ` (№${o.place})` : ""}`).join(", ");
        const first = named[0];
        if (!first) return null;
        return (
          <span className={s.why} title={`${t("takenBy")} ${all}`} data-testid="taken-by">
            <span className={s.whyLead}>{t("takenBy")}</span>
            <Link href={projectHref(first.project)} className={s.whyName}>«{first.project.name}»</Link>
            {named.length > 1 && <span className={s.whyMore}>+{named.length - 1}</span>}
          </span>
        );
      })()}
    </span>
  );
}

function ExtraDialog({ kind, now, onSave, onClose }: { kind: "floss" | "beads"; now: number; onSave: (n: number) => void; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [v, setV] = useState(now ? String(now) : "");
  return (
    <Modal title={t("extraTitle")} onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, onClick: () => onSave(Math.max(0, Number(v.replace(",", ".")) || 0)) }]}>
      <p className={ui.hint}>{t("extraHint")}</p>
      <label className={fieldClass}>
        {t(kind === "floss" ? "extraMetres" : "extraBeads")}
        <NumberField min={0} step={kind === "floss" ? 0.5 : 10} autoFocus value={v} onChange={(v) => setV(v)} />
      </label>
    </Modal>
  );
}

function EditColours({ needs, own, onSave, onClose }: { needs: Needs; own: readonly CustomColor[]; onSave: (n: Needs) => void; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [n, setN] = useState(needs);
  return (
    <Modal title={t("editColours")} wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, onClick: () => onSave(n) }]}>
      <div className={s.npCards}>
        <Card title={t("cat_floss")}><ColourRows kind="floss" items={n.threads} own={own} onChange={(threads: ThreadNeed[]) => setN({ ...n, threads })} /></Card>
        <Card title={t("cat_beads")}><ColourRows kind="beads" items={n.beads} own={own} onChange={(beads: BeadNeed[]) => setN({ ...n, beads })} /></Card>
      </div>
    </Modal>
  );
}

/** A project's page while it comes: its head, the tabs, a card with rows (B65). */
function ProjectSkeleton() {
  return (
    <div className={s.projectSkeleton}>
      <Skeleton shape="line" width="40%" height={28} />
      <Skeleton shape="line" width="25%" />
      <CardSkeleton height={220} />
      <TableSkeleton rows={6} cols={4} rowHeight={46} />
    </div>
  );
}
