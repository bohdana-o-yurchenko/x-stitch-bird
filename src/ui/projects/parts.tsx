"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { ProjectPlan } from "@/core/projects/plan";
import { isOpen, type Project } from "@/core/projects/projects";
import type { StashItem } from "@/core/stash/stash";
import type { Library } from "@/editor/library";
import { needsStale, projectPhotoUrl, projectsStore, uploadProjectPhoto } from "@/editor/projects";
import { requestStart } from "@/editor/startRequest";
import { EDITOR, useRouter } from "@/i18n/navigation";
import type { PatternSummary } from "@/editor/types";
import { pickFile } from "@/platform/files";
import { Dropdown, Modal, cx, ui, type MenuItem } from "../common/widgets";
import { Icon } from "../common/Icon";
import { forgetProgress } from "@/editor/progress";
import home from "../home/home.module.css";
import { usePreview } from "../home/Tiles";
import { FinishDialog } from "./FinishDialog";
import { percent, useProgressOf } from "./Progress";
import { PatternPick } from "./PatternPick";
import s from "./projects.module.css";

/*
 * What the Projects page and a project's page share (SPEC §15.71): its picture, what it lacks, its ⋯ menu.
 */

/** A project's picture: its pattern's preview, or its own photo (`photo`: fills the box). */
export function useProjectPicture(lib: Library, p: Project, pattern: PatternSummary | undefined): { src: string | null; photo: boolean } {
  const preview = usePreview(lib, pattern);
  const [photo, setPhoto] = useState<{ id: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!p.image) return;
    let live = true;
    const id = p.image;
    void projectPhotoUrl(id).then((url) => live && setPhoto({ id, url }));
    return () => {
      live = false;
    };
  }, [p.image]);
  if (p.image) return { src: photo?.id === p.image ? photo.url : null, photo: true };
  return { src: preview, photo: false };
}

/** How many colours (and a fabric) an open project still lacks. */
export const lacksOf = (plan: ProjectPlan | undefined): number =>
  !plan || !isOpen(plan.project.status) ? 0 : plan.threads.filter((l) => l.short).length + plan.beads.filter((l) => l.short).length + (plan.fabric?.short ? 1 : 0);
/** (A wished-for project's are what it *would* lack: nothing is set aside for it.) */

/** Open projects whose pattern changed since they read it: read again (only by someone who may change them). */
export function useFreshNeeds(lib: Library, projects: ReadonlyMap<string, Project> | null, patterns: PatternSummary[] | null, canEdit: boolean) {
  useEffect(() => {
    if (!projects || !patterns || !canEdit) return;
    for (const p of projects.values()) {
      const pattern = p.patternId ? patterns.find((x) => x.id === p.patternId) : undefined;
      if (!isOpen(p.status) || !pattern || p.needs?.manual || !needsStale(p, pattern)) continue;
      void lib.needsOf(pattern.id).then((needs) => needs && projectsStore.update(p.id, { needs, needsAt: pattern.updatedAt }));
    }
  }, [projects, patterns, canEdit, lib]);
}

/** A kit's photo picked and kept in the account; its id, or null (said why with `onError`). */
export async function pickProjectPhoto(onError: (text: string) => void, t: (k: string, v?: Record<string, number>) => string): Promise<string | null> {
  const file = await pickFile("image/*");
  if (!file) return null;
  const r = await uploadProjectPhoto(file);
  if (r && "id" in r) return r.id;
  onError(r ? t("photoFull", { used: Math.round(r.used / 1048576), max: Math.round(r.max / 1048576) }) : t("photoFailed"));
  return null;
}

type Dialog = "rename" | "kit" | "finish" | "delete" | "link" | "stitches" | null;

/** ⋯ of a project: Rename…, Kit…, its photo, Finish…, Delete… — the same menu on its card and its page. */
export function ProjectMenu({ project: p, plan, stash, canEdit, onDeleted, onNotice, lib, patterns }: {
  project: Project;
  lib: Library;
  /** The account's patterns, to link one to a project that has none. */
  patterns: PatternSummary[] | null;
  plan: ProjectPlan | undefined;
  stash: StashItem[];
  canEdit: boolean;
  onDeleted?: () => void;
  onNotice: (text: string) => void;
}) {
  const t = useTranslations("projectsPage");
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>(null);
  if (!canEdit) return null;
  const photo = async () => {
    const image = await pickProjectPhoto(onNotice, t);
    if (image) await projectsStore.update(p.id, { image });
  };
  // a kit's photo → the editor's "From a photo" start (SPEC §15.71); the pattern made is then linked here
  const chart = async () => {
    const url = p.image ? await projectPhotoUrl(p.image) : null;
    if (!url) return;
    const blob = await (await fetch(url)).blob();
    requestStart({ kind: "image", file: new File([blob], `${p.name}.jpg`, { type: blob.type || "image/jpeg" }) });
    router.push(EDITOR);
  };
  const items: MenuItem[] = [
    { label: t("rename"), onClick: () => setDialog("rename") },
    { label: t("kitMenu"), onClick: () => setDialog("kit") },
    { label: p.starred ? t("unstar") : t("star"), onClick: () => void projectsStore.update(p.id, (q) => ({ ...q, starred: !q.starred || undefined })) },
    ...(!p.patternId ? [{ label: t("stitchesMenu"), onClick: () => setDialog("stitches") }] : []),
    ...(!p.patternId ? [
      { label: p.image ? t("changePhoto") : t("addPhoto"), onClick: () => void photo() },
      ...(p.image ? [{ label: t("chartFromPhoto"), onClick: () => void chart() }] : []),
      ...(patterns?.length ? [{ label: t("linkPattern"), onClick: () => setDialog("link") }] : []),
    ] : []),
    ...(isOpen(p.status) && plan && p.needs ? ["-" as const, { label: t("finish"), onClick: () => setDialog("finish") }] : []),
    "-",
    { label: t("delete"), onClick: () => setDialog("delete") },
  ];
  return (
    <>
      <Dropdown className={home.more} title={t("moreFor", { name: p.name })} label="⋯" items={items} />
      {dialog === "rename" && <TextDialog title={t("rename")} label={t("name")} initial={p.name} required onClose={() => setDialog(null)} onSave={(name) => projectsStore.update(p.id, { name })} />}
      {dialog === "stitches" && <TextDialog title={t("stitchesMenu")} label={t("stitchesLabel")} initial={p.stitches ? String(p.stitches) : ""} onClose={() => setDialog(null)}
        onSave={(v) => projectsStore.update(p.id, { stitches: Math.round(Number(v.replace(/\s/g, ""))) > 0 ? Math.round(Number(v.replace(/\s/g, ""))) : undefined })} />}
      {dialog === "kit" && <TextDialog title={t("kitMenu")} label={t("kit")} initial={p.kit ?? ""} placeholder={t("kitExample")} onClose={() => setDialog(null)} onSave={(kit) => projectsStore.update(p.id, { kit: kit || undefined })} />}
      {dialog === "finish" && plan && <FinishDialog plan={plan} stash={stash} onClose={() => setDialog(null)} />}
      {dialog === "link" && patterns && <LinkPatternDialog lib={lib} patterns={patterns} onClose={() => setDialog(null)} onPick={async (pattern) => {
        const needs = await lib.needsOf(pattern.id);
        await projectsStore.update(p.id, { patternId: pattern.id, image: undefined, needs, ...(needs ? { needsAt: pattern.updatedAt } : {}) });
      }} />}
      {dialog === "delete" && (
        <Modal title={t("deleteTitle", { name: p.name })} onClose={() => setDialog(null)} buttons={[{ label: t("cancel") }, { label: t("delete"), danger: true, onClick: async () => {
          if (await projectsStore.remove(p.id)) {
            forgetProgress(p.id);
            onDeleted?.();
          }
        } }]}>
          <p>{t("deleteBody")}</p>
        </Modal>
      )}
    </>
  );
}

function TextDialog({ title, label, initial, placeholder, required, onSave, onClose }: { title: string; label: string; initial: string; placeholder?: string; required?: boolean; onSave: (v: string) => Promise<unknown>; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [v, setV] = useState(initial);
  const save = async () => {
    if (required && !v.trim()) return false;
    await onSave(v.trim());
  };
  return (
    <Modal title={title} onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, disabled: required && !v.trim(), onClick: save }]}>
      <label className={ui.field}>
        {label}
        <input className={ui.input} autoFocus value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void save().then((r) => r !== false && onClose())} />
      </label>
    </Modal>
  );
}

/** Link a pattern of the account to a project that had none: its needs come from the pattern from then on. */
function LinkPatternDialog({ lib, patterns, onPick, onClose }: { lib: Library; patterns: PatternSummary[]; onPick: (p: PatternSummary) => Promise<void>; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [picked, setPicked] = useState<PatternSummary | null>(null);
  const sorted = [...patterns].sort((a, b) => b.updatedAt - a.updatedAt);
  return (
    <Modal title={t("linkPattern")} wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("link"), primary: true, disabled: !picked, onClick: () => picked && onPick(picked) }]}>
      <p className={ui.hint}>{t("linkHint")}</p>
      <div className={cx(home.grid, s.pickGrid)}>
        {sorted.map((x) => <PatternPick key={x.id} lib={lib} p={x} picked={picked?.id === x.id} onPick={() => setPicked(x)} onOpen={() => void onPick(x).then(onClose)} />)}
      </div>
    </Modal>
  );
}

export const projectHref = (p: Project) => `/projects/${p.id.slice("project:".length)}`;

/** Its status and what it lacks, as one line of chips. */
export function ProjectChips({ p, plan, inQueue }: { p: Project; plan: ProjectPlan | undefined; inQueue?: boolean }) {
  const t = useTranslations("projectsPage");
  const lacks = lacksOf(plan);
  const wish = p.status === "wish";
  const locale = useLocale();
  const progress = useProgressOf(p);
  return (
    <>
      {p.starred && <span className={cx(s.chip, s.starOn)} aria-label={t("starred")}>★</span>}
      {progress.share !== null && p.status !== "wish" && <span className={s.chip} title={t("progressTitle")}>{percent(progress.share, locale)}</span>}
      {plan?.place && !inQueue && <span className={cx(s.chip, s.chipPlace)} title={t("placeTitle", { n: plan.place })}>№{plan.place}</span>}
      {(!inQueue || p.status === "paused") && <span className={cx(s.chip, s[`chip_${p.status}`])}>{t(`status_${p.status}`)}</span>}
      {isOpen(p.status) && plan && p.needs && (lacks
        ? <span className={cx(s.chip, wish ? s.chipWould : s.chipLacks)}>{t(wish ? "wouldLackN" : "lacksN", { n: lacks })}</span>
        : <span className={s.chip}>{t(wish ? "wouldHave" : "allThere")}</span>)}
    </>
  );
}

/** What a project is, in one line: its pattern's size, its colours, its kit. */
export function ProjectFacts({ p, pattern }: { p: Project; pattern: PatternSummary | undefined }) {
  const t = useTranslations("projectsPage");
  const th = useTranslations("home");
  const locale = useLocale();
  const facts = [
    pattern ? th("size", { w: pattern.w, h: pattern.h }) : p.patternId ? t("patternGone") : t("noPattern"),
    p.needs ? t("coloursN", { n: p.needs.threads.length + p.needs.beads.length }) : null,
    p.kit ? t("kitNamed", { kit: p.kit }) : null,
    p.started ? t("startedOn", { date: new Date(p.started).toLocaleDateString(locale) }) : null,
  ].filter(Boolean);
  return <p className={ui.hint}>{facts.join(" · ")}</p>;
}

/** ★ a project (SPEC §15.74): a quick filter on the Projects page shows only those. */
export function StarButton({ p, canEdit }: { p: Project; canEdit: boolean }) {
  const t = useTranslations("projectsPage");
  if (!canEdit && !p.starred) return null;
  return (
    <button type="button" className={cx(ui.iconbtn, s.star, p.starred && s.starOn)} disabled={!canEdit} aria-pressed={!!p.starred} title={t(p.starred ? "unstar" : "star")} aria-label={t(p.starred ? "unstar" : "star")}
      onClick={() => void projectsStore.update(p.id, (q) => ({ ...q, starred: !q.starred || undefined }))} data-testid="star">
      <Icon name={p.starred ? "starOn" : "star"} size={18} />
    </button>
  );
}

