"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { skeinMetres } from "@/core/calculator/skeins";
import { catalogueFabric } from "@/core/fabrics/fabrics";
import { piecesFor, toBuyFor, type Line, type Plan, type ProjectPlan } from "@/core/projects/plan";
import { CATEGORIES, isOpen, STATUSES, type BeadNeed, type Category, type Needs, type Project, type Source, type Status, type ThreadNeed } from "@/core/projects/projects";
import type { StashItem } from "@/core/stash/stash";
import { projectsStore } from "@/editor/projects";
import { EDITOR, Link } from "@/i18n/navigation";
import { Dropdown, Modal, cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import { BuyLists } from "./BuyLists";
import { FinishDialog } from "./FinishDialog";
import { ManualColours } from "./ManualColours";
import { Card } from "./Card";
import { lacksOf, pickProjectPhoto, ProjectFacts, projectHref, ProjectMenu, useProjectPicture } from "./parts";
import { useChange, useFlash } from "./changes";
import { HistoryTab, ProgressSummary } from "./Progress";
import { StarButton } from "./parts";
import { Icon } from "../common/Icon";
import { changeStatus } from "@/editor/queue";
import { unpin } from "@/editor/orders";
import { useProjectsPage } from "./useProjectsPage";
import s from "./projects.module.css";

const one = (n: number) => Math.round(n * 10) / 10;
const skeinsOf = (metres: number, brand: string) => (metres > 0 ? Math.ceil(metres / skeinMetres({ brand }) - 1e-9) : 0);

/**
 * A project's own page (SPEC §15.71): on top, like the Continue card, its picture, status, name, facts, Open the
 * pattern and ⋯; then two tabs — Materials (where fabric, floss and beads come from, each colour's need and what the
 * stash has for it) and What to buy (for this project).
 */
export default function ProjectPage({ id }: { id: string }) {
  const t = useTranslations("projectsPage");
  const { lib, allowed, projects, stash, plan, patterns, canEdit } = useProjectsPage();
  const [tab, setTab] = useState<"materials" | "buy" | "history">("materials");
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
  const setStatus = (st: Status) => (st === "done" ? setFinishing(true) : void run(() => changeStatus(p.id, st), undefined, { smooth: true }));
  const photo = async () => {
    const image = await pickProjectPhoto(setNotice, t);
    if (image) await projectsStore.update(p.id, { image });
  };
  const buyCount = pp ? lacksOf(pp) : 0;

  return (
    <div className={home.page}>
      <main className={cx(home.main, s.wideMain)} data-testid="project-view">
        {back}
        <div className={s.workspace}>
          {/* the project itself: like the print dialog's settings, a column of labelled groups */}
          <aside className={s.side}>
            <div className={s.picture}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {pic.src ? <img src={pic.src} alt="" className={cx(pic.photo && s.pictureFill)} /> : !p.patternId && canEdit ? <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => void photo()}>{t("addPhoto")}</button> : null}
            </div>
            <div className={s.titleBlock}>
              <h1 className={s.projectName}>{p.name}</h1>
              <ProjectFacts p={p} pattern={pattern} />
            </div>
            <div className={s.sideActions}>
              {pattern && <Link href={{ pathname: EDITOR, query: { open: pattern.id } }} className={cx(ui.btn, ui.primary, s.mainAction)} data-testid="project-open-pattern">{t("openPatternButton")}</Link>}
              {!p.patternId && canEdit && p.image && <button type="button" className={cx(ui.btn, s.mainAction)} onClick={() => void photo()}>{t("changePhoto")}</button>}
              <StarButton p={p} canEdit={canEdit} />
              <ProjectMenu project={p} plan={pp} stash={stashList} canEdit={canEdit} onNotice={setNotice} onDeleted={() => history.back()} lib={lib} patterns={patterns} />
            </div>

            <section className={s.sideGroup}>
              <h3>{t("status")}</h3>
              <ol className={s.path} role="radiogroup" aria-label={t("status")}>
                {STATUSES.map((st) => (
                  <li key={st}>
                    <button type="button" role="radio" aria-checked={p.status === st} className={cx(s.step, p.status === st && s.stepOn)} disabled={!canEdit} onClick={() => setStatus(st)} data-testid={`status-${st}`}>
                      <span className={s.stepDot} aria-hidden />
                      {t(`status_${st}`)}
                      {p.status === st && pp?.place ? <small>{t("placeTitle", { n: pp.place })}</small> : null}
                    </button>
                  </li>
                ))}
              </ol>
            </section>

            {p.status !== "wish" && (
              <section className={s.sideGroup}>
                <h3>{t("progressTitle")}</h3>
                <ProgressSummary p={p} picture={pic} canEdit={canEdit && p.status !== "done"} />
              </section>
            )}

            {pp && p.needs && (
              <section className={s.sideGroup}>
                <h3>{t("sourcesTitle")}</h3>
                <Sources pp={pp} canEdit={canEdit && open} />
              </section>
            )}
          </aside>

          <section className={s.content}>
            {notice && (
              <div className={home.banner} role="status">
                <p>{notice}</p>
                <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => setNotice(null)}>{t("ok")}</button>
              </div>
            )}
            <div className={cx(ui.seg, s.tabs)} role="tablist">
              <button type="button" role="tab" aria-selected={tab === "materials"} className={cx(tab === "materials" && ui.on)} onClick={() => setTab("materials")}>{t("materials")}</button>
              <button type="button" role="tab" aria-selected={tab === "buy"} className={cx(tab === "buy" && ui.on)} onClick={() => setTab("buy")} data-testid="tab-buy">{buyCount ? t("toBuyTabN", { n: buyCount }) : t("toBuyTab")}</button>
              <button type="button" role="tab" aria-selected={tab === "history"} className={cx(tab === "history" && ui.on)} onClick={() => setTab("history")} data-testid="tab-history">{t("historyTab")}</button>
            </div>

            {tab === "history" ? <HistoryTab p={p} canEdit={canEdit && p.status !== "done"} />
              : !p.needs || !pp || !plan ? <p className={ui.hint}>{t("readingPattern")}</p>
              : tab === "buy" ? (
                open ? <BuyLists toBuy={toBuyFor(pp)} plan={plan} project={pp} stash={stash.items} fileName={p.name} /> : <p className={ui.hint}>{t("finishedNothing")}</p>
              ) : (
                <Materials pp={pp} all={plan} stash={stashList} canEdit={canEdit && open} />
              )}
          </section>
        </div>
      </main>
      <HomeFooter />
      {finishing && pp && <FinishDialog plan={pp} stash={stashList} onClose={() => setFinishing(false)} />}
    </div>
  );
}

/** Where fabric, floss and beads come from: a row each, its switch on the right (a category's switch resets its colours). */
function Sources({ pp, canEdit }: { pp: ProjectPlan; canEdit: boolean }) {
  const t = useTranslations("projectsPage");
  const p = pp.project;
  const setSource = (c: Category, v: Source) => {
    const refs = c === "floss" ? pp.threads.map((l) => l.need.ref) : c === "beads" ? pp.beads.map((l) => l.need.ref) : [];
    void projectsStore.update(p.id, (q) => ({ ...q, sources: { ...q.sources, [c]: v }, overrides: Object.fromEntries(Object.entries(q.overrides).filter(([k]) => !refs.includes(k))) }));
  };
  return (
    <div className={s.sourceList}>
      {CATEGORIES.map((c) => (
        <div key={c} className={s.sourceLine}>
          <span>{t(`cat_${c}`)}</span>
          <div className={ui.seg} role="radiogroup" aria-label={t(`cat_${c}`)}>
            {(["kit", "stash"] as const).map((v) => (
              <button key={v} type="button" role="radio" aria-checked={p.sources[c] === v} className={cx(p.sources[c] === v && ui.on)} disabled={!canEdit} onClick={() => setSource(c, v)} data-testid={`source-${c}-${v}`}>{t(`from_${v}`)}</button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Materials({ pp, all, stash, canEdit }: { pp: ProjectPlan; all: Plan; stash: StashItem[]; canEdit: boolean }) {
  const t = useTranslations("projectsPage");
  const p = pp.project;
  const [editing, setEditing] = useState(false);
  const [extraFor, setExtraFor] = useState<{ ref: string; kind: "floss" | "beads"; now: number } | null>(null);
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

  return (
    <div className={s.materials}>
      {pp.fabric && (
        <Card title={t("cat_fabric")} meta={t(`from_${pp.fabric.source}`)} testId="project-fabric">
          <FabricLine pp={pp} all={all} stash={stash} canEdit={canEdit} />
        </Card>
      )}
      {CATEGORIES.filter((c) => c !== "fabric").map((c) => {
        const lines = (c === "floss" ? pp.threads : pp.beads) as Line<ThreadNeed | BeadNeed>[];
        if (!lines.length && !p.needs?.manual) return null;
        return (
          <Card key={c} title={t(`cat_${c}`)} meta={summary(lines)} flush
            actions={p.needs?.manual && canEdit ? <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => setEditing(true)}>{t("editColours")}</button> : null}>
            {lines.length > 0 ? <ColourTable kind={c as "floss" | "beads"} project={p} lines={lines} all={all} canEdit={canEdit} onFlip={(ref, now) => flip(c as "floss" | "beads", ref, now)} onExtra={(ref, now) => setExtraFor({ ref, kind: c as "floss" | "beads", now })} /> : null}
          </Card>
        );
      })}
      {editing && p.needs && <EditColours needs={p.needs} onClose={() => setEditing(false)} onSave={(needs) => save((q) => ({ ...q, needs }))} />}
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
          {f.short && <span className={cx(s.word, s.wordShort)}>{free.length ? t("pickPiece") : t("noFittingPiece")}</span>}
        </>
      )}
    </div>
  );
}

function ColourTable({ kind, project, lines, all, canEdit, onFlip, onExtra }: {
  kind: "floss" | "beads";
  project: Project;
  lines: Line<ThreadNeed | BeadNeed>[];
  all: Plan;
  canEdit: boolean;
  onFlip: (ref: string, now: Source) => void;
  onExtra: (ref: string, now: number) => void;
}) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  const flash = useFlash();
  const amount = (n: number, need: ThreadNeed | BeadNeed) => (kind === "floss" ? (n ? t("metres", { n: one(n), skeins: skeinsOf(n, need.brand) }) : "—") : n ? t("beadsN", { n: Math.ceil(n) }) : "—");
  return (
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
                <span className={s.colour}>
                  <span className={cx(s.dot, kind === "beads" && s.round)} style={{ backgroundColor: n.hex }} />
                  <b>{n.brand} {n.code}</b>
                  <small className={s.name}>{n.name}</small>
                </span>
              </td>
              <td className={s.num}>{amount(need, n)}</td>
              <td>
                <button type="button" className={cx(s.from, l.source === "stash" && s.fromStash)} disabled={!canEdit} onClick={() => onFlip(n.ref, l.source)} title={t("flip")}>
                  {t(`from_${l.source}`)}{l.source === "kit" && l.want > 0 ? ` + ${kind === "floss" ? t("metresOnly", { n: one(l.want) }) : t("beadsN", { n: Math.ceil(l.want) })}` : ""}
                </button>
              </td>
              <td><LineState kind={kind} line={l} project={project} all={all} /></td>
              <td className={s.rowMenu}>
                {canEdit && (l.source === "kit" || l.pinned > 0) && (
                  <Dropdown className={home.more} title={t("moreFor", { name: `${n.brand} ${n.code}` })} label="⋯" items={[
                    ...(l.source === "kit" ? [{ label: l.want ? t("changeExtra") : t("addExtra"), onClick: () => onExtra(n.ref, l.want) }] : []),
                    ...(l.pinned > 0 ? [{ label: t("unpin"), onClick: () => void run(() => unpin(project.id, n.ref)) }] : []),
                  ]} />
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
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
  const held = all.held.get(l.need.ref);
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
