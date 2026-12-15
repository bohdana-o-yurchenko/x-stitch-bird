"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import type { ImportedProgress } from "@/core/projects/progressFiles";
import { makerChoices, type Project } from "@/core/projects/projects";
import { Link, useRouter } from "@/i18n/navigation";
import { projectsStore } from "@/editor/projects";
import { Async } from "../common/Async";
import { EmptyState } from "../common/EmptyState";
import { showToast } from "../common/PageToast";
import { showRoom } from "../common/RoomDialog";
import { Button, Card, Sheet, Tag } from "../kit";
import { NewProjectDialog } from "../projects/NewProjectDialog";
import { readProgressFile } from "../projects/progressFile";
import { attachPatternFile } from "../projects/projectEdits";
import { keepProjectPhoto } from "../projects/parts";
import { useImportProgress } from "../projects/Progress";
import { useProjectsList } from "../projects/useProjectsList";
import { useReceived, type Received } from "./useReceived";
import s from "./mobile.module.css";
import { useFormat } from "../common/useFormat";

/**
 * Files shared to the app (mobile plan 3.5), from Android's share sheet or any shell's inbox: a card per file with what
 * fits it — a pattern: *New project from it* or *Attach to a project*; another app's progress: *Import into a project…*
 * or *New project from it*; a picture: *Add as a project photo*; anything else is said, nothing more. Offline too: the
 * inbox is on this device, and what is made follows the usual sync. The laptop's own logic throughout (the New project
 * dialog, `projectsStore`, `useImportProgress`).
 */
export function ReceivedScreen() {
  const t = useTranslations("mobile");
  // the address says which entry (a query is read in the browser: the app's pages are drawn there only)
  const id = useSyncExternalStore(() => () => {}, () => new URLSearchParams(window.location.search).get("id"), () => undefined);
  const got = useReceived(id === undefined ? null : id);
  const list = useProjectsList();
  if (!list.allowed) return null;
  return (
    <section className={s.screen} data-testid="received-page">
      <Async data={got} failed={false} skeleton={<><CardSkeletons /></>} isEmpty={(l) => !l.length}
        empty={<EmptyState testId="received-empty" title={t("receivedNone")} hint={t("receivedNoneHint")}><Link href="/projects" className={s.backLink}>{t("toProjects")}</Link></EmptyState>}>
        {(files) => <>{files.map((r, i) => <FileCard key={`${r.file.name}${i}`} r={r} list={list} />)}</>}
      </Async>
    </section>
  );
}

const CardSkeletons = () => <div aria-busy="true" className={s.screen}><Card title={"…"}>{" "}</Card></div>;

type List = ReturnType<typeof useProjectsList>;

function FileCard({ r, list }: { r: Received; list: List }) {
  const f = useFormat();
  const t = useTranslations("mobile");
  const tp = useTranslations("projectsPage");
  const router = useRouter();
  const importProgress = useImportProgress();
  const { lib, patterns, canEdit, create } = list;
  const [dialog, setDialog] = useState<"new" | null>(null);
  const [choosing, setChoosing] = useState<"attach" | "progress" | "photo" | null>(null);
  const [progress, setProgress] = useState<ImportedProgress | "failed" | null>(null);
  const [busy, setBusy] = useState(false);
  const projects = useMemo(() => [...(list.projects.items?.values() ?? [])].sort((a, b) => a.name.localeCompare(b.name)), [list.projects.items]);
  // a progress file is read once, to say what it holds
  useEffect(() => {
    if (r.kind !== "progress") return;
    let live = true;
    void readProgressFile(r.file).then((p) => live && setProgress(p), () => live && setProgress("failed"));
    return () => {
      live = false;
    };
  }, [r]);
  const say = (text: string) => showToast(text);
  const open = (p: Project) => router.push(`/projects/${p.id.slice("project:".length)}`);
  const pick = async (p: Project) => {
    const what = choosing;
    setChoosing(null);
    setBusy(true);
    try {
      if (what === "attach") {
        const res = await attachPatternFile(lib, p, r.file);
        if (res === "ok") {
          say(t("attached", { project: p.name }));
          open(p);
        } else if (res === "unreadable") say(tp("fileFailed"));
        else if (res === "failed") say(tp("fileNotSaved"));
        else showRoom({ ok: false, reason: "space", used: res.full.used, max: res.full.max, size: res.full.size ?? r.file.size });
      } else if (what === "progress") {
        await importProgress(p, say, r.file);
        open(p);
      } else if (what === "photo") {
        const image = await keepProjectPhoto(r.file, say, tp);
        if (image && (await projectsStore.update(p.id, { image }))) {
          say(tp("photoAdded"));
          open(p);
        }
      }
    } finally {
      setBusy(false);
    }
  };
  const makers = makerChoices([...projects.map((p) => p.maker), ...(patterns ?? []).map((p) => p.designer)]);
  const kind = t(`kind_${r.kind}`);
  // a project that takes it: a pattern or a photo goes to one without; a progress file to any
  const targets = projects.filter((p) => (choosing === "progress" ? true : !p.patternId && !p.file));
  return (
    <div data-testid="received-file" data-kind={r.kind} style={{ display: "contents" }}>
    <Card title={r.file.name} meta={<Tag>{kind}</Tag>}>
      {r.kind === "unknown" && <p className={s.none} data-testid="received-unknown">{t("receivedUnknown")}</p>}
      {r.kind === "progress" && progress === "failed" && <p className={s.none}>{tp("progressFailed")}</p>}
      {r.kind === "progress" && progress && progress !== "failed" && <p className={s.none}>{t("progressHolds", { days: progress.days.length, n: f.number(progress.stitched) })}</p>}
      <div className={s.actions}>
        {r.kind === "pattern" && canEdit && <>
          <Button size="lg" variant="primary" onClick={() => setDialog("new")} testId="received-new">{t("newFromIt")}</Button>
          <Button size="lg" busy={busy} onClick={() => setChoosing("attach")} testId="received-attach">{t("attachToProject")}</Button>
        </>}
        {r.kind === "progress" && canEdit && progress && progress !== "failed" && <>
          <Button size="lg" variant="primary" busy={busy} onClick={() => setChoosing("progress")} testId="received-import">{t("importInto")}</Button>
          <Button size="lg" onClick={() => setDialog("new")} testId="received-new">{t("newFromIt")}</Button>
        </>}
        {r.kind === "picture" && canEdit && <Button size="lg" variant="primary" busy={busy} onClick={() => setChoosing("photo")} testId="received-photo">{t("addAsPhoto")}</Button>}
      </div>
      {choosing && (
        <Sheet title={t("pickProject")} onClose={() => setChoosing(null)} buttons={[{ label: t("close") }]} testId="pick-project">
          {targets.length ? <ul className={s.pickList}>{targets.map((p) => <li key={p.id}><Button size="lg" onClick={() => void pick(p)} testId="pick-project-row">{p.name}</Button></li>)}</ul> : <p className={s.none}>{t("noProjectForIt")}</p>}
        </Sheet>
      )}
      {dialog === "new" && patterns && (
        <NewProjectDialog lib={lib} patterns={patterns} makers={makers} {...(r.kind === "pattern" ? { file: r.file } : progress && progress !== "failed" ? { progress } : {})} onClose={() => setDialog(null)} onCreate={create} />
      )}
    </Card>
    </div>
  );
}
