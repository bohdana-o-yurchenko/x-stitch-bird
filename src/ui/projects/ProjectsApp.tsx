"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { skeinMetres } from "@/core/calculator/skeins";
import { catalogueFabric } from "@/core/fabrics/fabrics";
import { piecesFor, toBuyFor, type Line, type Plan, type ProjectPlan, type ToBuy } from "@/core/projects/plan";
import { CATEGORIES, isOpen, newProject, STATUSES, type BeadNeed, type Category, type Project, type Source, type Status, type ThreadNeed } from "@/core/projects/projects";
import type { StashItem } from "@/core/stash/stash";
import { createLibrary } from "@/editor/library";
import { needsStale, projectsStore, withStatus } from "@/editor/projects";
import { EDITOR, Link, useRouter } from "@/i18n/navigation";
import type { PatternSummary } from "@/editor/types";
import { copyText } from "@/platform/files";
import { useSignedInOnly } from "../account/useSignedInOnly";
import { Modal, cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import { useStash } from "../stash/useStash";
import { FinishDialog } from "./FinishDialog";
import { usePlan, useProjects } from "./useProjects";
import s from "./projects.module.css";

const skeinsOf = (metres: number, brand: string) => (metres > 0 ? Math.ceil(metres / skeinMetres({ brand }) - 1e-9) : 0);
const one = (n: number) => Math.round(n * 10) / 10;

/**
 * Projects (SPEC §15.71–15.72): the patterns being stitched, by status, on the left — and What to buy for all of them;
 * the picked one on the right: its status, where fabric, floss and beads come from (kit or stash, each colour
 * switchable, a kit's extra from the stash), what the stash has booked for it and what's still to buy; Finish takes
 * its share out of the stash.
 */
export default function ProjectsApp() {
  const t = useTranslations("projectsPage");
  const router = useRouter();
  const lib = useMemo(() => createLibrary(), []);
  const { session, isPending, allowed } = useSignedInOnly();
  const { items, level, failed } = useProjects();
  const stash = useStash();
  const thePlan = usePlan();
  const [patterns, setPatterns] = useState<PatternSummary[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const canEdit = level === "use";

  useEffect(() => {
    if (isPending || !session?.user) return;
    lib.setSignedIn(true);
    void lib.list().then(setPatterns, () => setPatterns([]));
  }, [lib, isPending, session?.user]);
  // no projects for this account (signed in, without the feature): back to the patterns
  useEffect(() => {
    if (allowed && level === "none" && !isPending) {
      const timer = setTimeout(() => router.replace("/patterns"), 1500);
      return () => clearTimeout(timer);
    }
  }, [allowed, level, isPending, router]);
  // a pattern changed since its project last read it: read it again (open projects only)
  useEffect(() => {
    if (!items || !patterns || !canEdit) return;
    for (const p of items.values()) {
      const pattern = patterns.find((x) => x.id === p.patternId);
      if (!isOpen(p.status) || !pattern || !needsStale(p, pattern)) continue;
      void lib.needsOf(p.patternId).then((needs) => needs && projectsStore.put({ ...p, needs, needsAt: pattern.updatedAt }));
    }
  }, [items, patterns, canEdit, lib]);

  if (!allowed || level === "none") return null;
  const list = items ? [...items.values()] : [];
  const current = (picked && items?.get(picked)) || null;
  const plans = new Map(thePlan?.projects.map((p) => [p.project.id, p]) ?? []);
  const buying = picked === "buy" || (!current && !!thePlan);
  const buyCount = thePlan ? thePlan.toBuy.threads.length + thePlan.toBuy.beads.length + thePlan.toBuy.fabrics.length : 0;

  return (
    <div className={cx(home.page, s.page)}>
      <main className={s.main} data-testid="projects-page">
        <nav className={s.side} aria-label={t("title")}>
          {canEdit && <button type="button" className={cx(ui.btn, ui.primary, s.add)} onClick={() => setAdding(true)} disabled={!patterns} data-testid="project-add">{t("add")}</button>}
          <button type="button" className={cx(s.item, buying && s.on)} onClick={() => setPicked("buy")} data-testid="projects-to-buy">
            <span>{t("toBuyAll")}</span>
            <small>{thePlan ? buyCount : "…"}</small>
          </button>
          {STATUSES.map((st) => {
            const of = list.filter((p) => p.status === st);
            if (!of.length) return null;
            return (
              <div key={st} className={s.group}>
                <h3>{t(`status_${st}`)}</h3>
                {of.map((p) => {
                  const short = plans.get(p.id), lacks = short ? short.threads.some((l) => l.short) || short.beads.some((l) => l.short) || !!short.fabric?.short : false;
                  return (
                    <button key={p.id} type="button" className={cx(s.item, picked === p.id && s.on)} onClick={() => setPicked(p.id)} data-testid="project-item">
                      <span>{p.name}</span>
                      {lacks && <small className={s.lacks} title={t("lacks")}>●</small>}
                    </button>
                  );
                })}
              </div>
            );
          })}
          {items && !list.length && <p className={ui.hint}>{t("empty")}</p>}
          {!items && <p className={ui.hint}>{failed ? t("unreachable") : t("loading")}</p>}
          {items && failed && <p className={ui.warn} role="alert">{t("notSaved")}</p>}
        </nav>
        <section className={s.view}>
          {current && thePlan && plans.get(current.id) ? (
            <ProjectView key={current.id} plan={plans.get(current.id)!} all={thePlan} stash={[...(stash.items?.values() ?? [])]} pattern={patterns?.find((x) => x.id === current.patternId)} canEdit={canEdit} onDeleted={() => setPicked(null)} />
          ) : buying ? (
            <ToBuyView toBuy={thePlan!.toBuy} projects={items!} />
          ) : (
            <p className={ui.hint}>{t("loading")}</p>
          )}
        </section>
      </main>
      <HomeFooter />
      {adding && patterns && (
        <NewProjectDialog patterns={patterns} onClose={() => setAdding(false)} onCreate={async (p) => {
          const needs = await lib.needsOf(p.patternId);
          const at = patterns.find((x) => x.id === p.patternId)?.updatedAt;
          const made = { ...p, needs, ...(needs && at ? { needsAt: at } : {}) };
          if (await projectsStore.put(made)) setPicked(made.id);
        }} />
      )}
    </div>
  );
}

function ProjectView({ plan, all, stash, pattern, canEdit, onDeleted }: { plan: ProjectPlan; all: Plan; stash: StashItem[]; pattern?: PatternSummary; canEdit: boolean; onDeleted: () => void }) {
  const t = useTranslations("projectsPage");
  const p = plan.project;
  const [finishing, setFinishing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const save = (next: Partial<Project>) => void projectsStore.put({ ...p, ...next });
  const setStatus = (status: Status) => {
    if (status === "done") return setFinishing(true);
    void projectsStore.put(withStatus(p, status));
  };
  const setSource = (c: Category, v: Source) => {
    // a category's switch sets every colour of it: the colours' own switches go
    const refs = c === "floss" ? plan.threads.map((l) => l.need.ref) : c === "beads" ? plan.beads.map((l) => l.need.ref) : [];
    const overrides = Object.fromEntries(Object.entries(p.overrides).filter(([k]) => !refs.includes(k)));
    save({ sources: { ...p.sources, [c]: v }, overrides });
  };
  const flip = (c: "floss" | "beads", ref: string, now: Source) => {
    const next: Source = now === "kit" ? "stash" : "kit", overrides = { ...p.overrides };
    if (next === p.sources[c]) delete overrides[ref];
    else overrides[ref] = next;
    save({ overrides });
  };
  const setExtra = (ref: string, n: number) => {
    const extra = { ...p.extra };
    if (n > 0) extra[ref] = n;
    else delete extra[ref];
    save({ extra });
  };
  const mine = toBuyFor(plan);
  const open = isOpen(p.status);

  return (
    <div className={s.project} data-testid="project-view">
      <header className={s.head}>
        <div>
          <h1>{p.name}</h1>
          <p className={ui.hint}>
            {pattern ? <Link className={s.link} href={{ pathname: EDITOR, query: { open: p.patternId } }}>{t("openPattern", { name: pattern.name })}</Link> : t("patternGone")}
            {p.kit ? ` · ${t("kitNamed", { kit: p.kit })}` : ""}
          </p>
        </div>
        <div className={ui.seg} role="radiogroup" aria-label={t("status")}>
          {STATUSES.map((st) => (
            <button key={st} type="button" role="radio" aria-checked={p.status === st} className={cx(p.status === st && ui.on)} disabled={!canEdit} onClick={() => setStatus(st)} data-testid={`status-${st}`}>{t(`status_${st}`)}</button>
          ))}
        </div>
      </header>

      {!p.needs ? <p className={ui.hint}>{t("readingPattern")}</p> : (
        <>
          <section className={s.sources} aria-label={t("sources")}>
            {CATEGORIES.map((c) => (
              <div key={c} className={s.sourceRow}>
                <span>{t(`cat_${c}`)}</span>
                <div className={ui.seg} role="radiogroup" aria-label={t(`cat_${c}`)}>
                  {(["kit", "stash"] as const).map((v) => (
                    <button key={v} type="button" role="radio" aria-checked={p.sources[c] === v} className={cx(p.sources[c] === v && ui.on)} disabled={!canEdit || !open} onClick={() => setSource(c, v)} data-testid={`source-${c}-${v}`}>{t(`from_${v}`)}</button>
                  ))}
                </div>
              </div>
            ))}
          </section>

          <FabricBlock plan={plan} all={all} stash={stash} canEdit={canEdit && open} onPiece={(piece) => save(piece ? { piece } : { piece: undefined })} />
          {plan.threads.length > 0 && <Lines title={t("floss")} lines={plan.threads} held={all.held} kind="floss" canEdit={canEdit && open} onFlip={(ref, now) => flip("floss", ref, now)} onExtra={setExtra} />}
          {plan.beads.length > 0 && <Lines title={t("beads")} lines={plan.beads} held={all.held} kind="beads" canEdit={canEdit && open} onFlip={(ref, now) => flip("beads", ref, now)} onExtra={setExtra} />}

          {open && <BuyList title={t("toBuyThis")} toBuy={mine} />}
        </>
      )}

      {canEdit && (
        <footer className={s.foot}>
          <button type="button" className={cx(ui.btn, ui.deleteText)} onClick={() => setDeleting(true)}>{t("delete")}</button>
          <span className={s.spacer} />
          {open && p.needs && <button type="button" className={cx(ui.btn, ui.primary)} onClick={() => setFinishing(true)} data-testid="project-finish">{t("finish")}</button>}
        </footer>
      )}
      {finishing && <FinishDialog plan={plan} stash={stash} onClose={() => setFinishing(false)} />}
      {deleting && (
        <Modal title={t("deleteTitle", { name: p.name })} onClose={() => setDeleting(false)} buttons={[{ label: t("cancel") }, { label: t("delete"), danger: true, onClick: async () => {
          if (await projectsStore.remove(p.id)) onDeleted();
        } }]}>
          <p>{t("deleteBody")}</p>
        </Modal>
      )}
    </div>
  );
}

function FabricBlock({ plan, all, stash, canEdit, onPiece }: { plan: ProjectPlan; all: Plan; stash: StashItem[]; canEdit: boolean; onPiece: (id: string | null) => void }) {
  const t = useTranslations("projectsPage");
  const f = plan.fabric;
  if (!f) return null;
  const n = f.need;
  // pieces of a fabric of the pattern's count (or the very fabric it names), big enough, not booked by another project
  const fits = (ref: string) => ref === n.ref || [catalogueFabric(ref)?.count].some((c) => !!c && (c === n.count || c === n.count * 2));
  const free = piecesFor(n, stash, fits).filter((x) => !all.pieces.has(x.id) || all.pieces.get(x.id) === plan.project.id);
  const what = n.base === "fabric" ? t("fabricCut", { w: Math.ceil(n.w), h: Math.ceil(n.h), count: n.count }) : t("blank", { w: n.w, h: n.h });
  return (
    <section className={s.block} data-testid="project-fabric">
      <h2>{t("fabric")}</h2>
      <p>{n.name ? <b>{n.name}</b> : null}{n.name ? " · " : ""}{what}</p>
      {f.source === "stash" && (
        <div className={s.row}>
          <select className={ui.input} aria-label={t("piece")} value={f.piece?.id ?? plan.project.piece ?? ""} disabled={!canEdit} onChange={(e) => onPiece(e.target.value || null)} data-testid="project-piece">
            <option value="">{t("noPiece")}</option>
            {free.map((x) => <option key={x.id} value={x.id}>{`${catalogueFabric(x.ref)?.line ?? ""} ${x.w} × ${x.h} ${t("cm")}`.trim()}</option>)}
          </select>
          {f.short && <span className={s.short}>{free.length ? t("pickPiece") : t("noFittingPiece")}</span>}
        </div>
      )}
    </section>
  );
}

function Lines<N extends ThreadNeed | BeadNeed>({ title, lines, held, kind, canEdit, onFlip, onExtra }: {
  title: string;
  lines: Line<N>[];
  held: Plan["held"];
  kind: "floss" | "beads";
  canEdit: boolean;
  onFlip: (ref: string, now: Source) => void;
  onExtra: (ref: string, n: number) => void;
}) {
  const t = useTranslations("projectsPage");
  const [extraFor, setExtraFor] = useState<string | null>(null);
  const unit = (n: number, need: N) => (kind === "floss" ? t("metres", { n: one(n), skeins: skeinsOf(n, need.brand) }) : t("beadsN", { n: Math.ceil(n) }));
  return (
    <section className={s.block}>
      <h2>{title}</h2>
      <table className={s.table} data-testid={`project-${kind}`}>
        <thead>
          <tr>
            <th>{t("colour")}</th>
            <th className={s.num}>{t("needs")}</th>
            <th>{t("from")}</th>
            <th>{t("stash")}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => {
            const n = l.need, amount = "metres" in n ? n.metres : n.beads, h = held.get(n.ref);
            return (
              <tr key={n.ref}>
                <td>
                  <span className={s.colour}>
                    <span className={s.dot} style={{ backgroundColor: n.hex }} />
                    <b>{n.brand} {n.code}</b>
                  </span>
                </td>
                <td className={s.num}>{unit(amount, n)}</td>
                <td>
                  <button type="button" className={cx(s.from, l.source === "stash" && s.fromStash)} disabled={!canEdit} onClick={() => onFlip(n.ref, l.source)} title={t("flip")}>{t(`from_${l.source}`)}</button>
                  {l.source === "kit" && canEdit && (extraFor === n.ref || l.want > 0 ? (
                    <input className={cx(ui.input, s.extra)} type="number" min={0} step={kind === "floss" ? 0.5 : 10} aria-label={t("extra")} title={t("extra")} defaultValue={l.want || ""} autoFocus={extraFor === n.ref}
                      onBlur={(e) => {
                        onExtra(n.ref, Math.max(0, Number(e.target.value) || 0));
                        setExtraFor(null);
                      }} />
                  ) : <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => setExtraFor(n.ref)}>{t("addExtra")}</button>)}
                </td>
                <td>
                  {l.want > 0 || (h && h.have > 0) ? (
                    <span className={s.held}>
                      {h?.have ? t("have", { n: kind === "floss" ? one(h.have) : Math.floor(h.have), unit: t(kind === "floss" ? "unitM" : "unitBeads") }) : t("haveNone")}
                      {l.booked > 0 && <> · {t("booked", { n: kind === "floss" ? one(l.booked) : Math.ceil(l.booked) })}</>}
                      {l.short > 0 && <> · <b className={s.short}>{t("short", { n: kind === "floss" ? one(l.short) : Math.ceil(l.short) })}</b></>}
                    </span>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

/** What to buy, as rows, and as text to copy (for a shop or a note). */
function BuyList({ title, toBuy }: { title: string; toBuy: ToBuy }) {
  const t = useTranslations("projectsPage");
  const [copied, setCopied] = useState(false);
  const rows = [
    ...toBuy.threads.map((x) => `${x.need.brand} ${x.need.code} — ${t("skeinsN", { n: x.skeins })} (${t("shortM", { n: x.metres })})`),
    ...toBuy.beads.map((x) => `${x.need.brand} ${x.need.code} — ${x.packs ? t("packsN", { n: x.packs }) : t("beadsN", { n: x.beads })}`),
    ...toBuy.fabrics.map((x) => `${x.need.name ?? t("fabric")} — ${t("fabricCut", { w: Math.ceil(x.need.w), h: Math.ceil(x.need.h), count: x.need.count })}`),
  ];
  return (
    <section className={s.block} data-testid="to-buy">
      <h2>{title}</h2>
      {!rows.length ? <p className={ui.hint}>{t("nothingToBuy")}</p> : (
        <>
          <ul className={s.buy}>{rows.map((r) => <li key={r}>{r}</li>)}</ul>
          <button type="button" className={cx(ui.btn, ui.sm, s.copy)} onClick={() => void copyText(rows.join("\n")).then(setCopied)}>{copied ? t("copied") : t("copy")}</button>
        </>
      )}
    </section>
  );
}

function ToBuyView({ toBuy, projects }: { toBuy: ToBuy; projects: ReadonlyMap<string, Project> }) {
  const t = useTranslations("projectsPage");
  const open = [...projects.values()].filter((p) => isOpen(p.status));
  return (
    <div className={s.project}>
      <header className={s.head}>
        <div>
          <h1>{t("toBuyAll")}</h1>
          <p className={ui.hint}>{t("toBuyAllHint", { n: open.length })}</p>
        </div>
      </header>
      <BuyList title={t("toBuyList")} toBuy={toBuy} />
    </div>
  );
}

function NewProjectDialog({ patterns, onCreate, onClose }: { patterns: PatternSummary[]; onCreate: (p: Project) => Promise<void>; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [patternId, setPatternId] = useState(patterns[0]?.id ?? "");
  const [name, setName] = useState("");
  const [kit, setKit] = useState("");
  const [sources, setSources] = useState<Record<Category, Source>>({ fabric: "kit", floss: "kit", beads: "kit" });
  const pattern = patterns.find((x) => x.id === patternId);
  return (
    <Modal title={t("newTitle")} onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("create"), primary: true, disabled: !pattern, onClick: async () => {
      if (!pattern) return false;
      await onCreate({ ...newProject(pattern.id, name.trim() || pattern.name), sources, ...(kit.trim() ? { kit: kit.trim() } : {}) });
    } }]}>
      {!patterns.length ? <p className={ui.hint}>{t("noPatterns")}</p> : (
        <div className={s.form} data-testid="new-project">
          <label className={ui.field}>
            {t("pattern")}
            <select className={ui.input} value={patternId} onChange={(e) => setPatternId(e.target.value)} data-testid="new-project-pattern">
              {patterns.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <label className={ui.field}>
            {t("name")}
            <input className={ui.input} placeholder={pattern?.name} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className={ui.field}>
            {t("kit")}
            <input className={ui.input} placeholder={t("kitExample")} value={kit} onChange={(e) => setKit(e.target.value)} />
          </label>
          {CATEGORIES.map((c) => (
            <div key={c} className={s.sourceRow}>
              <span>{t(`cat_${c}`)}</span>
              <div className={ui.seg} role="radiogroup" aria-label={t(`cat_${c}`)}>
                {(["kit", "stash"] as const).map((v) => (
                  <button key={v} type="button" role="radio" aria-checked={sources[c] === v} className={cx(sources[c] === v && ui.on)} onClick={() => setSources({ ...sources, [c]: v })}>{t(`from_${v}`)}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
