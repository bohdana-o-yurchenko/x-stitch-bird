"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { fabricName } from "@/core/fabrics/fabrics";
import { emptyNeeds, newProject, STATUSES, type BeadNeed, type Needs, type Project, type Source, type Status, type ThreadNeed } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Modal, cx, ui } from "../common/widgets";
import { FabricPickDialog } from "../fabrics/FabricPickDialog";
import home from "../home/home.module.css";
import { usePreview } from "../home/Tiles";
import { CountSelect } from "../threads/FabricPick";
import { ManualColours } from "./ManualColours";
import { PatternPick } from "./PatternPick";
import type { ImportedProgress } from "@/core/projects/progressFiles";
import { today } from "@/core/projects/progress";
import { useRoles } from "../account/mode";
import { pickProgress } from "./progressFile";
import { uploadProjectFile, uploadProjectPhoto } from "@/editor/projects";
import { pickFile } from "@/platform/files";
import { useCoverage } from "../stash/useCoverage";
import { pickProjectPhoto, useProjectPicture } from "./parts";
import s from "./projects.module.css";

type FileRead = NonNullable<Awaited<ReturnType<Library["readFile"]>>>;
type Step = "how" | "pattern" | "manual" | "materials";
/** A rank after everyone's (made now: later than any made before). */
const rankAtEnd = () => Date.now();
/** Started: the days it was stitched matter. */
const isStarted = (st: Status) => st === "active" || st === "paused" || st === "done";

/**
 * A new project (SPEC §15.71, §15.77, §15.81), in steps: from one of my designs (picked from their pictures; the
 * designing role only), a pattern file, or a kit / chart not in the app — a name, manufacturer, crosses, its photo,
 * *a kit or my stash?* (a kit brings everything; from the stash its fabric and colours are typed). Then, for each, the
 * same: another app's progress (optional — its days logged at once), the status — any, finished too (§15.75's "finished
 * before" is this) — and, started, its dates. `pattern`: started from a pattern; `status`: the one to begin with.
 */
export function NewProjectDialog({ lib, patterns, pattern: given, status: givenStatus, onCreate, onClose }: {
  lib: Library;
  patterns: PatternSummary[];
  pattern?: PatternSummary;
  status?: Status;
  onCreate: (p: Project, needs: Needs | null, days?: { day: string; stitches: number }[]) => Promise<boolean>;
  onClose: () => void;
}) {
  const t = useTranslations("projectsPage");
  const [step, setStep] = useState<Step>(given ? "materials" : "how");
  const [picked, setPicked] = useState<PatternSummary | null>(given ?? null);
  const [query, setQuery] = useState("");
  const [fromStash, setFromStash] = useState(false);
  const [reading, setReading] = useState(false);
  const [fileFailed, setFileFailed] = useState<"pattern" | "progress" | null>(null);
  // a pattern file (SPEC §15.88): read to count it, kept with the project as it came — not one of one's patterns
  const [attached, setAttached] = useState<{ file: File; read: FileRead; src: string | null } | null>(null);
  const fromFile = async () => {
    const file = await pickFile(".xbird,.json,.oxs,.xsd");
    if (!file) return;
    setReading(true);
    setFileFailed(null);
    const read = await lib.readFile(file, file.name);
    setReading(false);
    if (!read) return setFileFailed("pattern");
    setPicked(null);
    setAttached({ file, read, src: read.preview ? URL.createObjectURL(read.preview) : null });
    setMaker(read.designer ?? "");
    setStep("materials");
  };
  // another app's progress (SPEC §15.81), on top of any start: its days, and what it says of the chart
  const [imported, setImported] = useState<ImportedProgress | null>(null);
  const addProgress = async () => {
    setFileFailed(null);
    const p = await pickProgress();
    if (!p) return;
    if (p === "failed") return setFileFailed("progress");
    setImported(p);
    if (!name.trim() && !picked && !attached) setName(p.name);
    if (!maker.trim() && p.author) setMaker(p.author);
    if (!isStarted(status)) setStatus("active");
  };
  const roles = useRoles();
  const locale = useLocale();
  const dateOf = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
  // without the designing role a project isn't made from one's designs (SPEC §15.80)
  const fromDesigns = !roles || roles.design;
  const [name, setName] = useState("");
  const [maker, setMaker] = useState(given?.designer ?? "");
  const [image, setImage] = useState<string | null>(null);
  const [needs, setNeeds] = useState<Needs>(emptyNeeds);
  const [picking, setPicking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [source, setSource] = useState<Source>("kit");
  const [status, setStatus] = useState<Status>(givenStatus ?? "wish");
  // started without a progress file: when (finished: the day it was, today by default)
  const [from, setFrom] = useState("");
  const [to, setTo] = useState(today());
  const [stitches, setStitches] = useState("");
  const manual = !picked && !attached;
  const coverage = useCoverage(lib);
  // most of it in the stash first (as known), then the latest
  const share = (id: string) => {
    const c = coverage?.get(id);
    return c?.all ? c.have / c.all : 0;
  };
  const sorted = useMemo(() => [...patterns].sort((a, b) => (fromStash ? share(b.id) - share(a.id) : 0) || b.updatedAt - a.updatedAt),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patterns, coverage, fromStash]);
  const shown = sorted.filter((p) => !query.trim() || p.name.toLowerCase().includes(query.trim().toLowerCase()));

  const create = async () => {
    const crosses = Math.round(Number(stitches.replace(/\s/g, "")));
    const sources = { fabric: source, floss: source, beads: source };
    // planned: into the queue, at its end (a rank after everyone's)
    const p: Project = { ...newProject(picked?.id, (name.trim() || picked?.name || attached?.read.name || "").trim()), sources, status, ...(status !== "wish" ? { rank: rankAtEnd() } : {}), ...(manual && crosses > 0 ? { stitches: crosses } : {}), ...(maker.trim() ? { maker: maker.trim() } : {}), ...(manual && image ? { image } : {}) };
    if (!p.name) return false;
    if (attached) {
      // the file first: without room for it there's no project from it
      setReading(true);
      const kept = await uploadProjectFile(attached.file);
      if (!kept || !("id" in kept)) {
        setReading(false);
        setNotice(kept ? t("fileFull", { used: Math.round(kept.used / 1048576), max: Math.round(kept.max / 1048576) }) : t("fileNotSaved"));
        return false;
      }
      p.file = { id: kept.id, name: attached.file.name, size: attached.file.size, w: attached.read.w, h: attached.read.h };
      const picture = attached.read.preview && (await uploadProjectPhoto(attached.read.preview));
      if (picture && "id" in picture) p.image = picture.id;
      setReading(false);
    }
    if (isStarted(status)) {
      // its days: from the progress file (the first and the last stitched), else as given (stitching: from today)
      const first = imported ? imported.days[0]?.day : from || (status === "done" ? undefined : today());
      const last = imported ? imported.days[imported.days.length - 1]?.day : status === "done" ? to || today() : status === "paused" ? today() : undefined;
      const at = (d: string) => new Date(`${d}T12:00:00`).getTime();
      if (first) p.started = at(first);
      if (status === "done") p.finished = at(last ?? today());
      p.events = [...(first ? [{ day: first, status: "active" as const }] : []), ...(last && status !== "active" ? [{ day: last, status }] : [])];
    }
    // a kit without a pattern brings everything: nothing typed (the count as a progress file says it)
    const blank = emptyNeeds();
    if (imported?.count) blank.fabric.count = imported.count;
    return (await onCreate(p, attached ? attached.read.needs : manual ? (source === "kit" ? blank : needs) : null, imported?.days)) ? undefined : false;
  };

  const datesOk = !isStarted(status) || !!imported || ((status !== "done" || !!to) && (!from || !to || status !== "done" || from <= to));
  /** A button that moves to another step (the dialog stays open). */
  const go = (to: Step) => () => {
    setStep(to);
    return false;
  };
  const back = (to: Step) => ({ label: t("back"), onClick: go(to) });
  const buttons =
    step === "how" ? [{ label: t("cancel") }]
    : step === "pattern" ? [back("how"), { label: t("next"), primary: true, disabled: !picked, onClick: go("materials") }]
    : step === "manual" ? [back("how"), { label: t("create"), primary: true, disabled: !name.trim() || !datesOk, onClick: create }]
    : [...(given ? [{ label: t("cancel") }] : [back(attached ? "how" : manual ? "manual" : "pattern")]), { label: t("create"), primary: true, disabled: (manual && !name.trim()) || !datesOk || reading, onClick: create }];

  const sourceQuestion = (
    <div className={s.question}>
      <div className={s.sourceRow}>
        <span>{t("kitOrStash")}</span>
        <div className={ui.seg} role="radiogroup" aria-label={t("kitOrStash")}>
          {(["kit", "stash"] as const).map((v) => (
            <button key={v} type="button" role="radio" aria-checked={source === v} className={cx(source === v && ui.on)} onClick={() => setSource(v)} data-testid={`new-source-${v}`}>{t(`src_${v}`)}</button>
          ))}
        </div>
      </div>
      <p className={ui.hint}>{t(source === "kit" ? (manual ? "kitManualHint" : "kitHint") : (manual ? "stashManualHint" : "stashHint"))}</p>
    </div>
  );
  const statusQuestion = (
    <div className={s.question}>
      <div className={s.sourceRow}>
        <span>{t("status")}</span>
        <div className={ui.seg} role="radiogroup" aria-label={t("status")}>
          {STATUSES.map((v) => (
            <button key={v} type="button" role="radio" aria-checked={status === v} className={cx(status === v && ui.on)} onClick={() => setStatus(v)} data-testid={`new-${v}`}>{t(`status_${v}`)}</button>
          ))}
        </div>
      </div>
      <p className={ui.hint}>{t(`statusHint_${status}`)}</p>
      {/* started, without a progress file to say when: the dates */}
      {isStarted(status) && !imported && (
        <div className={s.row}>
          <label className={ui.field}>{t("startedField")}<input className={ui.input} type="date" value={from} max={(status === "done" ? to : "") || today()} onChange={(e) => setFrom(e.target.value)} data-testid="new-started" /></label>
          {status === "done" && <label className={ui.field}>{t("finishedField")}<input className={ui.input} type="date" value={to} max={today()} onChange={(e) => setTo(e.target.value)} data-testid="new-finished" /></label>}
        </div>
      )}
    </div>
  );
  const appName = imported?.app === "xrestyky" ? "Хрестики" : "Pattern Keeper";
  const progressQuestion = (
    <div className={s.question} data-testid="new-progress">
      <div className={s.sourceRow}>
        <span>{t("progressFrom")}</span>
        {imported ? (
          <>
            <span className={s.chartPicked} data-testid="progress-added">✓ {appName}</span>
            <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => setImported(null)}>{t("removeIt")}</button>
          </>
        ) : <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => void addProgress()} data-testid="new-add-progress">{t("addProgress")}</button>}
      </div>
      {imported ? (
        <div className={s.imported}>
          <span>{t("importedDone", { n: imported.stitched.toLocaleString(locale), days: imported.days.length })}{imported.days.length ? ` · ${t("importedSpan", { from: dateOf(imported.days[0]!.day), to: dateOf(imported.days[imported.days.length - 1]!.day) })}` : ""}</span>
          {(imported.backstitches || imported.objects) ? <span>{t("importedOther", { lines: imported.backstitches ?? 0, objects: imported.objects ?? 0 })}</span> : null}
          {imported.w && imported.h ? <span>{t("importedChart", { w: imported.w, h: imported.h, count: imported.count ?? 14 })}</span> : null}
        </div>
      ) : <p className={ui.hint}>{fileFailed === "progress" ? <span className={ui.warn}>{t("progressFailed")}</span> : t("progressHint")}</p>}
    </div>
  );

  return (
    <Modal title={t(step === "pattern" ? "pickPattern" : step === "manual" || step === "materials" ? "aboutProject" : "newTitle")} wide onClose={onClose} buttons={buttons}>
      <div className={s.wizard} data-testid={`new-project-${step}`}>
        {step === "how" && (
          <div className={s.choices}>
            {fromDesigns && (
              <button type="button" className={s.choice} onClick={() => {
                setAttached(null);
                setStep("pattern");
              }} disabled={!patterns.length} data-testid="new-from-pattern">
                <b>{t("fromPattern")}</b>
                <span>{patterns.length ? t("fromPatternHint") : t("noPatterns")}</span>
              </button>
            )}
            <button type="button" className={s.choice} disabled={reading} onClick={() => void fromFile()} data-testid="new-from-file">
              <b>{t("fromFile")}</b>
              <span>{fileFailed === "pattern" ? <span className={ui.warn}>{t("fileFailed")}</span> : t("fromFileHint")}</span>
            </button>
            <button type="button" className={s.choice} onClick={() => {
              setPicked(null);
              setAttached(null);
              setStep("manual");
            }} data-testid="new-without-pattern">
              <b>{t("withoutPattern")}</b>
              <span>{t("withoutPatternHint")}</span>
            </button>
          </div>
        )}

        {step === "pattern" && (
          <>
            <div className={s.pickBar}>
              <input className={cx(ui.input, s.pickSearch)} type="search" autoFocus placeholder={t("searchPatterns")} value={query} onChange={(e) => setQuery(e.target.value)} />
              {coverage && (
                <label className={ui.chk}>
                  <input type="checkbox" checked={fromStash} onChange={(e) => setFromStash(e.target.checked)} data-testid="pick-from-stash" />
                  {t("sortFromStash")}
                </label>
              )}
            </div>
            <div className={cx(home.grid, s.pickGrid)} data-testid="pick-patterns">
              {shown.map((p) => <PatternPick key={p.id} lib={lib} p={p} coverage={coverage?.get(p.id)} picked={picked?.id === p.id} onPick={() => {
                setPicked(p);
                setMaker(p.designer ?? "");
              }} onOpen={() => {
                setPicked(p);
                if (!maker) setMaker(p.designer ?? "");
                setStep("materials");
              }} />)}
            </div>
            {!shown.length && <p className={ui.hint}>{t("noMatch")}</p>}
          </>
        )}

        {step === "manual" && (
          <div className={s.form}>
            <div className={s.manualHead}>
              <ManualPicture lib={lib} image={image} onPick={async () => {
                const id = await pickProjectPhoto(setNotice, t);
                if (id) setImage(id);
              }} />
              <div className={s.form}>
                <label className={ui.field}>
                  {t("name")}
                  <input className={ui.input} autoFocus value={name} onChange={(e) => setName(e.target.value)} data-testid="new-project-name" />
                </label>
                <label className={ui.field}>
                  {t("maker")}
                  <input className={ui.input} placeholder={t("makerExample")} value={maker} onChange={(e) => setMaker(e.target.value)} data-testid="new-project-maker" />
                </label>
                <label className={ui.field}>
                  {t("stitchesLabel")}
                  <input className={ui.input} inputMode="numeric" placeholder={t("optional")} value={stitches} onChange={(e) => setStitches(e.target.value)} data-testid="new-project-stitches" />
                </label>
              </div>
            </div>
            {notice && <p className={ui.warn}>{notice}</p>}
            {sourceQuestion}
            {progressQuestion}
            {statusQuestion}
            {source === "stash" && <>
            <section className={s.block}>
              <h2>{t("fabric")}</h2>
              <div className={s.row}>
                <span className={s.label}>{t("count")}</span>
                <CountSelect base="fabric" value={needs.fabric.count} onChange={(count) => setNeeds({ ...needs, fabric: { ...needs.fabric, count, ref: undefined, name: undefined } })} />
                <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => setPicking(true)}>{t("realFabric")}</button>
                {needs.fabric.name && <span className={s.fabricName}>{needs.fabric.name}</span>}
              </div>
              <div className={s.row}>
                <span className={s.label}>{t("cutSize")}</span>
                <input className={cx(ui.input, s.extra)} type="number" min={0} value={needs.fabric.w || ""} aria-label={t("width")} placeholder={t("width")} onChange={(e) => setNeeds({ ...needs, fabric: { ...needs.fabric, w: Number(e.target.value) || 0 } })} />
                <span>×</span>
                <input className={cx(ui.input, s.extra)} type="number" min={0} value={needs.fabric.h || ""} aria-label={t("height")} placeholder={t("height")} onChange={(e) => setNeeds({ ...needs, fabric: { ...needs.fabric, h: Number(e.target.value) || 0 } })} />
                <span>{t("cm")}</span>
              </div>
            </section>
            <section className={s.block}>
              <h2>{t("floss")}</h2>
              <ManualColours kind="floss" items={needs.threads} onChange={(threads: ThreadNeed[]) => setNeeds({ ...needs, threads })} />
            </section>
            <section className={s.block}>
              <h2>{t("beads")}</h2>
              <ManualColours kind="beads" items={needs.beads} onChange={(beads: BeadNeed[]) => setNeeds({ ...needs, beads })} />
            </section>
            </>}
            {picking && (
              <FabricPickDialog count={needs.fabric.count} onClose={() => setPicking(false)}
                onPick={({ fabric, count }) => setNeeds({ ...needs, fabric: { ...needs.fabric, base: "fabric", count, ref: fabric.id, name: fabricName(fabric) } })} />
            )}
          </div>
        )}

        {step === "materials" && (
          <div className={s.form}>
            {picked && (
              <div className={s.pickedLine}>
                <PickedThumb lib={lib} p={picked} />
                <label className={ui.field}>
                  {t("name")}
                  <input className={ui.input} placeholder={picked.name} value={name} onChange={(e) => setName(e.target.value)} />
                </label>
              </div>
            )}
            {attached && (
              <div className={s.pickedLine} data-testid="new-attached">
                <span className={s.thumb}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {attached.src && <img src={attached.src} alt="" />}
                </span>
                <label className={ui.field}>
                  {t("name")}
                  <input className={ui.input} placeholder={attached.read.name} value={name} onChange={(e) => setName(e.target.value)} />
                  <small className={ui.hint}>{attached.file.name} · {t("crossesN", { n: (attached.read.needs.stitches ?? 0).toLocaleString(locale) })}</small>
                </label>
              </div>
            )}
            {notice && attached && <p className={ui.warn} role="alert">{notice}</p>}
            {(picked || attached) && (
              <label className={ui.field}>
                {t("maker")}
                <input className={ui.input} placeholder={t("makerExample")} value={maker} onChange={(e) => setMaker(e.target.value)} data-testid="new-project-maker" />
              </label>
            )}
            {sourceQuestion}
            {progressQuestion}
            {statusQuestion}
          </div>
        )}
      </div>
    </Modal>
  );
}

function PickedThumb({ lib, p }: { lib: Library; p: PatternSummary }) {
  const src = usePreview(lib, p);
  // eslint-disable-next-line @next/next/no-img-element
  return <span className={s.thumb}>{src && <img src={src} alt="" />}</span>;
}

function ManualPicture({ lib, image, onPick }: { lib: Library; image: string | null; onPick: () => void }) {
  const t = useTranslations("projectsPage");
  const { src } = useProjectPicture(lib, { image: image ?? undefined } as Project, undefined);
  return (
    <button type="button" className={s.photoPick} onClick={onPick} data-testid="new-project-photo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" /> : <span>{t("addPhoto")}</span>}
    </button>
  );
}
