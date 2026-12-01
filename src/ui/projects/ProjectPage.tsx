"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { skeinMetres } from "@/core/calculator/skeins";
import { catalogueFabric } from "@/core/fabrics/fabrics";
import { piecesFor, toBuyFor, type Line, type Plan, type ProjectPlan } from "@/core/projects/plan";
import { CATEGORIES, isOpen, STATUSES, type BeadNeed, type Category, type Needs, type Project, type Source, type Status, type ThreadNeed } from "@/core/projects/projects";
import type { StashItem } from "@/core/stash/stash";
import { projectsStore, withStatus } from "@/editor/projects";
import { EDITOR, Link } from "@/i18n/navigation";
import { Dropdown, Modal, cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import { Hero } from "../home/Tiles";
import { BuyLists } from "./BuyLists";
import { FinishDialog } from "./FinishDialog";
import { ManualColours } from "./ManualColours";
import { lacksOf, pickProjectPhoto, ProjectMenu, useProjectPicture } from "./parts";
import { ProjectChips, ProjectFacts } from "./ProjectsApp";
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
  const [tab, setTab] = useState<"materials" | "buy">("materials");
  const [notice, setNotice] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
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
  const setStatus = (st: Status) => (st === "done" ? setFinishing(true) : void projectsStore.update(p.id, (q) => withStatus(q, st)));
  const photo = async () => {
    const image = await pickProjectPhoto(setNotice, t);
    if (image) await projectsStore.update(p.id, { image });
  };
  const buyCount = pp ? lacksOf(pp) : 0;

  return (
    <div className={home.page}>
      <main className={home.main} data-testid="project-view">
        {back}
        <Hero src={pic.src} photo={pic.photo} kicker={t(`status_${p.status}`)} title={p.name} label={p.name}
          actions={<>
            {pattern ? <Link href={{ pathname: EDITOR, query: { open: pattern.id } }} className={cx(ui.btn, ui.primary, home.go)} data-testid="project-open-pattern">{t("openPatternButton")}</Link>
              : !p.patternId && canEdit ? <button type="button" className={cx(ui.btn, ui.primary, home.go)} onClick={() => void photo()}>{p.image ? t("changePhoto") : t("addPhoto")}</button> : null}
            <div className={ui.seg} role="radiogroup" aria-label={t("status")}>
              {STATUSES.map((st) => (
                <button key={st} type="button" role="radio" aria-checked={p.status === st} className={cx(p.status === st && ui.on)} disabled={!canEdit} onClick={() => setStatus(st)} data-testid={`status-${st}`}>{t(`status_${st}`)}</button>
              ))}
            </div>
            <ProjectMenu project={p} plan={pp} stash={stashList} canEdit={canEdit} onNotice={setNotice} onDeleted={() => history.back()} lib={lib} patterns={patterns} />
          </>}>
          <ProjectFacts p={p} pattern={pattern} />
          <p className={home.cardSub}><ProjectChips p={p} plan={pp} /></p>
        </Hero>

        {notice && (
          <div className={home.banner} role="status">
            <p>{notice}</p>
            <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => setNotice(null)}>{t("ok")}</button>
          </div>
        )}

        <div className={cx(ui.seg, s.tabs)} role="tablist">
          <button type="button" role="tab" aria-selected={tab === "materials"} className={cx(tab === "materials" && ui.on)} onClick={() => setTab("materials")}>{t("materials")}</button>
          <button type="button" role="tab" aria-selected={tab === "buy"} className={cx(tab === "buy" && ui.on)} onClick={() => setTab("buy")} data-testid="tab-buy">{buyCount ? t("toBuyTabN", { n: buyCount }) : t("toBuyTab")}</button>
        </div>

        {!p.needs || !pp || !plan ? <p className={ui.hint}>{t("readingPattern")}</p>
          : tab === "buy" ? (
            open ? <BuyLists toBuy={toBuyFor(pp)} fileName={p.name} /> : <p className={ui.hint}>{t("finishedNothing")}</p>
          ) : (
            <Materials pp={pp} all={plan} stash={stashList} canEdit={canEdit && open} />
          )}
      </main>
      <HomeFooter />
      {finishing && pp && <FinishDialog plan={pp} stash={stashList} onClose={() => setFinishing(false)} />}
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
  const setSource = (c: Category, v: Source) => {
    // a category's switch sets every colour of it: the colours' own switches go
    const refs = c === "floss" ? pp.threads.map((l) => l.need.ref) : c === "beads" ? pp.beads.map((l) => l.need.ref) : [];
    save((q) => ({ ...q, sources: { ...q.sources, [c]: v }, overrides: Object.fromEntries(Object.entries(q.overrides).filter(([k]) => !refs.includes(k))) }));
  };
  const flip = (c: "floss" | "beads", ref: string, now: Source) => {
    const next: Source = now === "kit" ? "stash" : "kit";
    save((q) => {
      const overrides = { ...q.overrides };
      if (next === q.sources[c]) delete overrides[ref];
      else overrides[ref] = next;
      return { ...q, overrides };
    });
  };
  const sourceSwitch = (c: Category) => (
    <div className={ui.seg} role="radiogroup" aria-label={t(`cat_${c}`)}>
      {(["kit", "stash"] as const).map((v) => (
        <button key={v} type="button" role="radio" aria-checked={p.sources[c] === v} className={cx(p.sources[c] === v && ui.on)} disabled={!canEdit} onClick={() => setSource(c, v)} data-testid={`source-${c}-${v}`}>{t(`from_${v}`)}</button>
      ))}
    </div>
  );
  const summary = (lines: Line<ThreadNeed | BeadNeed>[]) => {
    const fromStash = lines.filter((l) => l.source === "stash").length, short = lines.filter((l) => l.short).length;
    return [t("coloursN", { n: lines.length }), fromStash ? t("fromStashN", { n: fromStash }) : null, short ? t("lacksN", { n: short }) : null].filter(Boolean).join(" · ");
  };

  return (
    <div className={s.materials}>
      {pp.fabric && (
        <section className={s.block} data-testid="project-fabric">
          <div className={s.blockHead}>
            <h2>{t("cat_fabric")}</h2>
            {sourceSwitch("fabric")}
          </div>
          <FabricLine pp={pp} all={all} stash={stash} canEdit={canEdit} />
        </section>
      )}
      {CATEGORIES.filter((c) => c !== "fabric").map((c) => {
        const lines = (c === "floss" ? pp.threads : pp.beads) as Line<ThreadNeed | BeadNeed>[];
        if (!lines.length && !p.needs?.manual) return null;
        return (
          <section key={c} className={s.block}>
            <div className={s.blockHead}>
              <h2>{t(`cat_${c}`)}</h2>
              {sourceSwitch(c)}
              <span className={ui.hint}>{summary(lines)}</span>
              <span className={home.spacer} />
              {p.needs?.manual && canEdit && <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => setEditing(true)}>{t("editColours")}</button>}
            </div>
            {lines.length > 0 && <ColourTable kind={c as "floss" | "beads"} lines={lines} held={all.held} canEdit={canEdit} onFlip={(ref, now) => flip(c as "floss" | "beads", ref, now)} onExtra={(ref, now) => setExtraFor({ ref, kind: c as "floss" | "beads", now })} />}
          </section>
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
    <div className={s.row}>
      <span>{n.name ? <b>{n.name}</b> : null}{n.name ? " · " : ""}{what}</span>
      <span className={home.spacer} />
      {f.source === "stash" && (
        <>
          <select className={ui.input} aria-label={t("piece")} value={f.piece?.id ?? pp.project.piece ?? ""} disabled={!canEdit} onChange={(e) => void projectsStore.update(pp.project.id, { piece: e.target.value || undefined })} data-testid="project-piece">
            <option value="">{t("noPiece")}</option>
            {free.map((x) => <option key={x.id} value={x.id}>{`${catalogueFabric(x.ref)?.line ?? ""} ${x.w} × ${x.h} ${t("cm")}`.trim()}</option>)}
          </select>
          {f.short && <span className={s.short}>{free.length ? t("pickPiece") : t("noFittingPiece")}</span>}
        </>
      )}
    </div>
  );
}

function ColourTable({ kind, lines, held, canEdit, onFlip, onExtra }: {
  kind: "floss" | "beads";
  lines: Line<ThreadNeed | BeadNeed>[];
  held: Plan["held"];
  canEdit: boolean;
  onFlip: (ref: string, now: Source) => void;
  onExtra: (ref: string, now: number) => void;
}) {
  const t = useTranslations("projectsPage");
  const amount = (n: number, need: ThreadNeed | BeadNeed) => (kind === "floss" ? (n ? t("metres", { n: one(n), skeins: skeinsOf(n, need.brand) }) : "—") : n ? t("beadsN", { n: Math.ceil(n) }) : "—");
  const short = (n: number) => (kind === "floss" ? t("metresOnly", { n: one(n) }) : t("beadsN", { n: Math.ceil(n) }));
  return (
    <table className={s.table} data-testid={`project-${kind}`}>
      <thead>
        <tr>
          <th>{t("colour")}</th>
          <th className={s.num}>{t("needs")}</th>
          <th>{t("from")}</th>
          <th>{t("stash")}</th>
          <th aria-label={t("more", { name: "" })} />
        </tr>
      </thead>
      <tbody>
        {lines.map((l) => {
          const n = l.need, h = held.get(n.ref), need = "metres" in n ? n.metres : n.beads;
          return (
            <tr key={n.ref}>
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
                  {t(`from_${l.source}`)}{l.source === "kit" && l.want > 0 ? ` + ${short(l.want)}` : ""}
                </button>
              </td>
              <td className={s.held}>
                {l.short > 0 ? <b className={s.short}>{t("short", { n: kind === "floss" ? one(l.short) : Math.ceil(l.short) })}</b>
                  : l.booked > 0 ? <span>{t("bookedOk")}</span>
                  : h?.have ? <span>{t("have", { n: kind === "floss" ? one(h.have) : Math.floor(h.have), unit: t(kind === "floss" ? "unitM" : "unitBeads") })}</span> : null}
              </td>
              <td className={s.rowMenu}>
                {canEdit && l.source === "kit" && (
                  <Dropdown className={home.more} title={t("more", { name: `${n.brand} ${n.code}` })} label="⋯" items={[{ label: l.want ? t("changeExtra") : t("addExtra"), onClick: () => onExtra(n.ref, l.want) }]} />
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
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
