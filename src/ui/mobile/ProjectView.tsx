"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toBuyFor } from "@/core/projects/plan";
import { today } from "@/core/projects/progress";
import { STATUSES, type Project, type Status } from "@/core/projects/projects";
import type { Extra } from "@/core/projects/extras";
import { putProgress } from "@/editor/progress";
import { projectsStore } from "@/editor/projects";
import { Link } from "@/i18n/navigation";
import { Async } from "../common/Async";
import { ColourCell } from "../common/ColourCell";
import { Placeholder, Preview, Select, ButtonGroup, Button, Checkbox, Disclosure, Stepper, Tag, TextField, CardSkeleton, Card, Skeleton } from "../kit";
import { FinishDialog } from "../projects/FinishDialog";
import { Celebration } from "../projects/Celebration";
import { useChange } from "../projects/changes";
import { keepProjectPhoto, ProjectMenu } from "../projects/parts";
import { percent, useProgressOf } from "../projects/useProgress";
import { useExtras } from "../projects/useExtras";
import { useProjectPage } from "../projects/useProjectPage";
import s from "./mobile.module.css";

const one = (n: number) => Math.round(n * 10) / 10;

/**
 * One project on a phone or tablet (mobile plan 3.2): its picture and status on top; the progress card with the quick
 * log — a big − / + for today's crosses, reachable with a thumb; what's to buy; the diary; a photo from the camera. The
 * rest of what the laptop's page does is its ⋯ menu (finish, delete). No "Edit the chart", no pattern page. All of it is
 * the laptop's page's own logic (`useProjectPage`, `useProgressOf`, `putProgress`), laid out for a thumb.
 * `embedded`: the tablet's right pane (no way back, the list is beside it).
 */
export function ProjectView({ id, embedded }: { id: string; embedded?: boolean }) {
  const t = useTranslations("projectsPage");
  const page = useProjectPage(id);
  const { lib, allowed, projects, patterns, canEdit, p, pp, pattern, pic, setStatus, setNotice, finishing, setFinishing, celebrating, setCelebrating, stashList, toGet, buyCount, edit } = page;
  if (!allowed) return null;
  const back = !embedded && <Link href="/projects" className={s.back} data-testid="back-to-projects">{t("backToProjects")}</Link>;
  if (!p)
    return (
      <section className={s.screen}>
        {back}
        <Async data={projects.items} failed={projects.failed} onRetry={projectsStore.reload} errorTitle={t("unreachable")}
          skeleton={<><Skeleton shape="line" width="60%" height={28} /><CardSkeleton height={160} /></>}>
          {() => <Placeholder kind="notFound" size="sm" title={t("projectGone")} />}
        </Async>
      </section>
    );
  return (
    <section className={s.screen} data-testid="project-view">
      {back}
      <Preview src={pic.src} ratio="4 / 3" fit="contain" className={s.cover} testId="project-picture" />
      <h1 className={s.projectName} data-testid="project-name">{p.name}</h1>
      {p.maker && <p className={s.maker}>{p.maker}</p>}
      <div className={s.statusRow}>
        <Select size="lg" label={t("status")} value={p.status} disabled={!canEdit} onChange={(v: Status) => v !== p.status && setStatus(v)} testId="project-status"
          options={STATUSES.map((st) => ({ value: st, label: t(`status_${st}`) }))} />
        <ProjectMenu project={p} canEdit={canEdit} onNotice={setNotice} onDeleted={() => history.back()} lib={lib} patterns={patterns} touch />
      </div>
      {p.status === "active" || p.status === "paused" || p.status === "done" ? <Progress p={p} canEdit={canEdit} /> : null}
      {pp && (pp.extras.length > 0 || edit) && <ToGet p={p} extras={pp.extras} canEdit={edit} />}
      <Materials p={p} toGet={toGet} buyCount={buyCount} toBuy={pp ? toBuyFor(pp) : null} />
      <Diary p={p} />
      {edit && !p.patternId && !p.file && <Photo p={p} />}
      {finishing && pp && <FinishDialog plan={pp} stash={stashList} onClose={() => setFinishing(false)} onFinished={() => setCelebrating(true)} />}
      {celebrating && <Celebration p={p} picture={pic} onClose={() => setCelebrating(false)} />}
      <span hidden>{pattern?.id}</span>
    </section>
  );
}

/** How far, and today's crosses with a big − / +: each tap one logged change, with its toast and Undo. */
function Progress({ p, canEdit }: { p: Project; canEdit: boolean }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const run = useChange();
  const g = useProgressOf(p);
  const [step, setStep] = useState(10);
  const day = today();
  const was = g.entries.find((e) => e.day === day);
  const todays = g.days.find((d) => d.entry.day === day)?.stitches ?? 0;
  const log = (delta: number) => {
    const n = Math.max(-todays, delta);
    if (!n) return;
    void run(() => putProgress({ project: p.id, day, ...(was?.minutes ? { minutes: was.minutes } : {}), ...(was?.note ? { note: was.note } : {}), stitches: (was?.stitches ?? 0) + n }, was),
      () => t(n > 0 ? "loggedToast" : "loggedLessToast", { n: String(Math.abs(n)), day: t("todayWord") }));
  };
  const n = (v: number) => v.toLocaleString(locale);
  return (
    <Card title={t("progressTitle")} testId="progress-card">
      <div className={s.bar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((g.share ?? 0) * 100)}><span style={{ width: `${Math.min(100, (g.share ?? 0) * 100)}%` }} /></div>
      <p className={s.figures}>
        {g.total ? <b>{t("doneOf", { done: n(g.done), total: n(g.total) })}</b> : g.done ? <b>{t("doneN", { done: n(g.done) })}</b> : t("notStarted")}
        {g.share !== null && ` · ${percent(g.share, locale)}`}
      </p>
      {canEdit && p.status === "active" && (
        <div className={s.quickLog} data-testid="quick-log">
          <span className={s.quickLabel}>{t("logStepOf")}</span>
          <Stepper value={todays} step={step} min={0} onStep={log} label={t("logStepOf")} labels={{ dec: `− ${step}`, inc: `+ ${step}` }} testId="quick-stepper" />
          <ButtonGroup size="lg" label={t("logStep")} value={step} onChange={setStep} options={[1, 10, 50, 100].map((v) => ({ value: v, label: String(v) }))} testId="quick-step" />
        </div>
      )}
    </Card>
  );
}

/** What is to buy for it (floss, beads), from the same plan as the laptop's tab. */
function Materials({ p, toGet, buyCount, toBuy }: { p: Project; toGet: boolean; buyCount: number; toBuy: ReturnType<typeof toBuyFor> | null }) {
  const t = useTranslations("projectsPage");
  if (!p.needs) return null;
  const head = <>{t("materials")} {buyCount ? <Tag tone="danger">{t("lacksN", { n: buyCount })}</Tag> : <Tag tone="success">{t("allThere")}</Tag>}</>;
  return (
    <Disclosure look="section" summary={head} defaultOpen={toGet} testId="project-materials">
      <ul className={s.lines}>
        {toBuy?.threads.map((x) => <li key={x.need.ref}><ColourCell hex={x.need.hex} label={`${x.need.brand} ${x.need.code}`} name={x.need.name !== x.need.code ? x.need.name : undefined} /><span>{t("metres", { n: one(x.metres), skeins: x.skeins })}</span></li>)}
        {toBuy?.beads.map((x) => <li key={x.need.ref}><ColourCell hex={x.need.hex} label={`${x.need.brand} ${x.need.code}`} name={x.need.name !== x.need.code ? x.need.name : undefined} round /><span>{t("beadsN", { n: Math.ceil(x.beads) })}</span></li>)}
        {toBuy && !toBuy.threads.length && !toBuy.beads.length && <li className={s.none}>{t("tobuyNone")}</li>}
      </ul>
    </Disclosure>
  );
}

/** The days stitched, the last week (all of them behind a fold). */
function Diary({ p }: { p: Project }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const g = useProgressOf(p);
  const days = [...g.days].reverse();
  const row = (d: (typeof days)[number]) => <li key={d.entry.day}><span>{new Date(`${d.entry.day}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short" })}</span><b>{d.stitches.toLocaleString(locale)}</b></li>;
  return (
    <Disclosure look="section" summary={<>{t("diaryTitle")} {days.length > 0 && <Tag>{t("daysStitched", { n: days.length })}</Tag>}</>} testId="project-diary">
      {days.length ? <ul className={s.lines}>{days.slice(0, 7).map(row)}</ul> : <p className={s.none}>{t("diaryEmpty")}</p>}
      {days.length > 7 && <Disclosure summary={t("showAllDays", { n: days.length })}><ul className={s.lines}>{days.slice(7).map(row)}</ul></Disclosure>}
    </Disclosure>
  );
}

/** A kit's photo, from the camera (the phone's picker offers it) — kept at once, sent behind (also offline). */
function Photo({ p }: { p: Project }) {
  const t = useTranslations("projectsPage");
  const input = useRef<HTMLInputElement>(null);
  const run = useChange();
  const take = async (file: File | undefined) => {
    if (!file) return;
    const before = p.image;
    const image = await keepProjectPhoto(file, (text) => void run(async () => null, () => text), t);
    if (image) await run(() => projectsStore.update(p.id, { image }).then((ok) => (ok ? () => projectsStore.update(p.id, { image: before }) : null)), () => t(before ? "photoChanged" : "photoAdded"));
  };
  return (
    <>
      <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} data-testid="photo-input" />
      <Button size="lg" onClick={() => input.current?.click()} testId="photo-take">{t("photoCamera")}</Button>
    </>
  );
}

/** What it needs besides floss and beads — a base of its own, a frame, a charm: ticked when got, *Ordered* as a reminder. */
function ToGet({ p, extras, canEdit }: { p: Project; extras: readonly Extra[]; canEdit: boolean }) {
  const t = useTranslations("projectsPage");
  const ex = useExtras(p);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const add = async () => {
    const v = text.trim();
    if (!v || busy) return;
    setBusy(true);
    if (await ex.add(v)) setText("");
    setBusy(false);
  };
  return (
    <Card title={t("toGetTitle")} testId="project-extras">
      {extras.length > 0 ? (
        <ul className={s.lines} data-testid="extra-rows">
          {extras.map((e) => {
            const name = ex.nameOf(e), got = e.state === "got";
            return (
              <li key={e.id} data-testid="extra-row" data-state={e.state} data-kind={e.kind}>
                <Checkbox size="lg" checked={got} disabled={!canEdit} onChange={(on) => void ex.setState(e, on ? "got" : "get")} aria-label={`${t("checkGot")}: ${name}`} testId="extra-got">{name}</Checkbox>
                {e.kind === "base" && <Tag tone={got ? "success" : e.state === "ordered" ? "accent" : "danger"} testId="fabric-state">{t(got ? "checkGot" : e.state === "ordered" ? "checkOrdered" : "toGetTitle")}</Tag>}
                {e.state === "ordered" ? (e.kind === "item" ? <Tag tone="accent">{t("checkOrdered")}</Tag> : null)
                  : e.state === "get" && canEdit ? <Button onClick={() => void ex.setState(e, "ordered")} testId="extra-order">{t("checkOrdered")}</Button> : null}
              </li>
            );
          })}
        </ul>
      ) : <p className={s.none} data-testid="extras-empty">{t("checkEmpty")}</p>}
      {canEdit && (
        <form className={s.addRow} onSubmit={(e) => { e.preventDefault(); void add(); }}>
          <TextField size="lg" aria-label={t("checkText")} placeholder={t("checkPlaceholder")} value={text} onChange={setText} testId="check-input" />
          <Button type="submit" size="lg" busy={busy} disabled={!text.trim()} testId="check-add">{t("checkAdd")}</Button>
        </form>
      )}
    </Card>
  );
}
