"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { ProjectPlan } from "@/core/projects/plan";
import { inFocus, isOpen, keepNeeded, MAX_FOCUS, type Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import { needsStale, projectPhotoUrl, projectsStore, uploadProjectPhoto } from "@/editor/projects";
import { requestStart } from "@/editor/startRequest";
import { EDITOR, useRouter } from "@/i18n/navigation";
import type { PatternSummary } from "@/editor/types";
import { pickFile } from "@/platform/files";
import { PICTURE_ACCEPT } from "@/platform/pictures";
import { ensureRoom, showRoom } from "../common/RoomDialog";
import { Modal, cx, ui, type MenuItem } from "../common/widgets";
import { Icon } from "../common/Icon";
import home from "../home/home.module.css";
import { usePreview } from "../common/Tiles";
import { focused, setFocus } from "@/editor/queue";
import { useChange } from "./changes";
import { useStitchOnly } from "../account/mode";
import { percent, useImportProgress, useProgressOf } from "./Progress";
import { PatternPick } from "./PatternPick";
import s from "./projects.module.css";
import { Button, IconButton, iconButtonClass, Menu, Tag } from "../kit";

/*
 * What the Projects page and a project's page share (SPEC §15.71): its picture, what it lacks, its ⋯ menu.
 */

/** A project's picture: its pattern's preview, or its own photo (`photo`: smooth, not pixelated; both whole and centred). */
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
      void lib.needsOf(pattern.id, p.fabric, pattern).then((needs) => needs && projectsStore.update(p.id, (q) => keepNeeded({ ...q, needs, needsAt: pattern.updatedAt })));
    }
  }, [projects, patterns, canEdit, lib]);
}

/** A kit's photo picked and kept in the account; its id, or null (said why with `onError`). */
export async function pickProjectPhoto(onError: (text: string) => void, t: (k: string, v?: Record<string, number>) => string): Promise<string | null> {
  const file = await pickFile(PICTURE_ACCEPT);
  return file ? keepProjectPhoto(file, onError, t) : null;
}

/** A kit's photo (picked or pasted, B54) kept in the account; its id, or null (said why with `onError`). */
export async function keepProjectPhoto(file: File, onError: (text: string) => void, t: (k: string, v?: Record<string, number>) => string): Promise<string | null> {
  const r = await uploadProjectPhoto(file);
  if (r && "id" in r) return r.id;
  // no room: the same dialog as everywhere (QW5)
  if (r) showRoom({ ok: false, reason: "space", used: r.used, max: r.max, size: r.size ?? file.size });
  else onError(t("photoFailed"));
  return null;
}

type Dialog = "delete" | "link" | null;

/**
 * ⋯ of a project (SPEC §15.77): what isn't edited where it shows — a kit's photo (and a chart from it), linking a
 * pattern, Delete… — the same menu on its card and its page.
 */
export function ProjectMenu({ project: p, canEdit, onDeleted, onNotice, lib, patterns }: {
  project: Project;
  lib: Library;
  /** The account's patterns, to link one to a project that has none. */
  patterns: PatternSummary[] | null;
  canEdit: boolean;
  onDeleted?: () => void;
  onNotice: (text: string) => void;
}) {
  const t = useTranslations("projectsPage");
  const tAll = useTranslations();
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>(null);
  // stitching only (SPEC §15.80): no chart made from the kit's photo (that's the editor)
  const stitchOnly = !!useStitchOnly();
  const importProgress = useImportProgress();
  const photo = async () => {
    const image = await pickProjectPhoto(onNotice, t);
    if (image) await projectsStore.update(p.id, { image });
  };
  // a kit's photo → the editor's "From a photo" start (SPEC §15.71); the pattern made is then linked here
  const chart = async () => {
    // a new pattern: only while the account has room for one (QW5)
    if (!(await ensureRoom("pattern"))) return;
    const url = p.image ? await projectPhotoUrl(p.image) : null;
    if (!url) return;
    const blob = await (await fetch(url)).blob();
    requestStart({ kind: "image", file: new File([blob], `${p.name}.jpg`, { type: blob.type || "image/jpeg" }) });
    router.push(EDITOR);
  };
  // as a design's ⋯ (SPEC §15.83): open first, what's done with it, Delete last
  const remove: MenuItem = { label: t("delete"), onClick: () => setDialog("delete") };
  // without Pro a project is only looked at — or deleted: one's own data is never stuck (SPEC §15.68)
  const items: MenuItem[] = !canEdit ? [remove] : [
    ...(p.patternId && !stitchOnly && patterns?.some((x) => x.id === p.patternId) ? [{ label: t("openPatternButton"), onClick: () => void lib.openable(p.patternId!).then((ok) => (ok ? router.push({ pathname: EDITOR, query: { open: p.patternId! } }) : onNotice(tAll("home.notOnDevice")))) }, "-" as const] : []),
    { label: t("progressFromFile"), onClick: () => void importProgress(p, onNotice) },
    ...(!p.patternId && !p.file ? [
      { label: p.image ? t("changePhoto") : t("addPhoto"), onClick: () => void photo() },
      ...(p.image && !stitchOnly ? [{ label: t("chartFromPhoto"), onClick: () => void chart() }] : []),
      ...(patterns?.length ? [{ label: t("linkPattern"), onClick: () => setDialog("link") }] : []),
      "-" as const,
    ] : []),
    remove,
  ];
  return (
    <>
      <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name: p.name })} label="⋯" items={items} />
      {dialog === "link" && patterns && <LinkPatternDialog lib={lib} patterns={patterns} onClose={() => setDialog(null)} onPick={async (pattern) => {
        const needs = await lib.needsOf(pattern.id, p.fabric, pattern);
        await projectsStore.update(p.id, (q) => keepNeeded({ ...q, patternId: pattern.id, image: undefined, needs, ...(needs ? { needsAt: pattern.updatedAt } : {}) }));
      }} />}
      {dialog === "delete" && (
        <Modal title={t("deleteTitle", { name: p.name })} onClose={() => setDialog(null)} buttons={[{ label: t("cancel") }, { label: t("delete"), danger: true, onClick: async () => {
          if (await projectsStore.remove(p.id)) onDeleted?.();
        } }]}>
          <p>{t("deleteBody")}</p>
        </Modal>
      )}
    </>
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

/** How far, its status (`withStatus`: when not grouped by it) and what it lacks, as one line of chips. */
export function ProjectChips({ p, plan, withStatus }: { p: Project; plan: ProjectPlan | undefined; withStatus?: boolean }) {
  const t = useTranslations("projectsPage");
  const lacks = lacksOf(plan);
  const wish = p.status === "wish";
  const locale = useLocale();
  const progress = useProgressOf(p);
  return (
    <>
      {inFocus(p) && <Tag className={s.starOn} aria-label={t("starred")}>★</Tag>}
      {progress.share !== null && p.status !== "wish" && <Tag title={t("progressTitle")}>{percent(progress.share, locale)}</Tag>}
      {withStatus && <Tag tone={p.status === "active" ? "active" : "default"} faded={p.status === "done"}>{t(`status_${p.status}`)}</Tag>}
      {isOpen(p.status) && plan && p.needs && (lacks
        ? <Tag tone={wish ? "default" : "accent"} dashed={wish}>{t(wish ? "wouldLackN" : "lacksN", { n: lacks })}</Tag>
        : <Tag tone={wish ? "default" : "success"}>{t(wish ? "wouldHave" : "allThere")}</Tag>)}
    </>
  );
}

/**
 * What it lacks, as a dot (the gallery's cards): green ✓ all there, yellow N missing, grey N it would lack (wished-for).
 * Nothing when it has no needs or isn't open. The words are its title and name.
 */
export function NeedsDot({ p, plan }: { p: Project; plan: ProjectPlan | undefined }) {
  const t = useTranslations("projectsPage");
  if (!isOpen(p.status) || !plan || !p.needs) return null;
  const lacks = lacksOf(plan);
  const wish = p.status === "wish";
  const words = lacks ? t(wish ? "wouldLackN" : "lacksN", { n: lacks }) : t(wish ? "wouldHave" : "allThere");
  return (
    <span className={cx(s.needsDot, wish ? s.needsWish : lacks ? s.needsLack : s.needsAll)} title={words} role="img" aria-label={words} data-testid="needs-dot">
      {lacks ? lacks : "✓"}
    </span>
  );
}

/**
 * ★ in focus (SPEC §15.77): only a project being stitched, at most three — a fourth asks which one leaves. The ones in
 * focus are the big cards on top of the Projects page.
 */
export function StarButton({ p, canEdit, onNotice, size = 18 }: { p: Project; canEdit: boolean; onNotice?: (text: string) => void; size?: number }) {
  const t = useTranslations("projectsPage");
  const [full, setFull] = useState(false);
  const run = useChange();
  if (p.status !== "active" || (!canEdit && !p.starred)) return null;
  const on = !!p.starred;
  const toggle = async () => {
    const r = await setFocus(p.id, !on);
    if (r === "full") setFull(true);
    else if (!r) onNotice?.(t("notSaved"));
  };
  return (
    <>
      <IconButton label={t(on ? "unstar" : "star")} className={cx(s.star, on && s.starOn)} disabled={!canEdit} aria-pressed={on}
        onClick={() => void toggle()} testId="star">
        <Icon name={on ? "starOn" : "star"} size={size} />
      </IconButton>
      {full && (
        <Modal title={t("focusFullTitle", { n: MAX_FOCUS })} onClose={() => setFull(false)} buttons={[{ label: t("cancel") }]}>
          <p className={ui.hint}>{t("focusFullHint", { name: p.name })}</p>
          <ul className={s.replaceList}>
            {focused().map((q) => (
              <li key={q.id}>
                <span>{q.name}</span>
                <Button size="sm" onClick={() => {
                  setFull(false);
                  void run(() => setFocus(p.id, true, q.id).then((r) => (r === "full" ? null : r)), () => t("focusReplaced", { name: p.name, other: q.name }));
                }} testId="focus-replace">{t("focusReplace")}</Button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </>
  );
}
