"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { fabricName } from "@/core/fabrics/fabrics";
import { emptyNeeds, newProject, STATUSES, type BeadNeed, type Category, type Needs, type Project, type Source, type Status, type ThreadNeed } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Dropdown, Modal, cx, ui } from "../common/widgets";
import { Card } from "./Card";
import { ColourRows } from "./ColourRows";
import { useOwnColours } from "./useOwnColours";
import { FabricPickDialog } from "../fabrics/FabricPickDialog";
import home from "../home/home.module.css";
import { usePreview } from "../home/Tiles";
import { CountSelect } from "../threads/FabricPick";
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
type Step = "how" | "pattern" | "about";
/** A rank after everyone's (made now: later than any made before). */
const rankAtEnd = () => Date.now();
/** Started: the days it was stitched matter. */
const isStarted = (st: Status) => st === "active" || st === "paused" || st === "done";

/**
 * A new project (SPEC §15.71, §15.77, §15.81): how — from one of my designs (picked from their pictures; the designing
 * role only), a pattern file, or a kit / chart not in the app — then one page laid out as the project's own: on the
 * left its picture (a kit's photo, without a pattern), its status (any, finished too — §15.75's "finished before"),
 * started: its dates, and another app's progress (optional, its days logged at once); on the right its name,
 * manufacturer (crosses, without a pattern) and the Fabric, Floss and Beads cards, each *kit | stash*. Without a
 * pattern, a card from the stash takes what's needed: the fabric's count and cut, the colours (ColourRows).
 * `pattern`: started from a pattern; `status`: the one to begin with.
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
  const [step, setStep] = useState<Step>(given ? "about" : "how");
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
    setStep("about");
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
  // where each comes from, as the project page's cards: the kit or my stash
  const [sources, setSources] = useState<Record<Category, Source>>({ fabric: "kit", floss: "kit", beads: "kit" });
  const own = useOwnColours(lib);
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
    // without a pattern: what's typed, of what comes from the stash; the kit brings the rest (the count as a progress
    // file says it)
    const typed: Needs = {
      ...needs,
      threads: sources.floss === "stash" ? needs.threads : [],
      beads: sources.beads === "stash" ? needs.beads : [],
      fabric: sources.fabric === "stash" ? needs.fabric : { ...emptyNeeds().fabric, count: imported?.count ?? needs.fabric.count },
    };
    return (await onCreate(p, attached ? attached.read.needs : manual ? typed : null, imported?.days)) ? undefined : false;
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
    : step === "pattern" ? [back("how"), { label: t("next"), primary: true, disabled: !picked, onClick: go("about") }]
    : [...(given ? [{ label: t("cancel") }] : [back(manual || attached ? "how" : "pattern")]), { label: t("create"), primary: true, disabled: (manual && !name.trim()) || !datesOk || reading, onClick: create }];

  const appName = imported?.app === "xrestyky" ? "Хрестики" : "Pattern Keeper";
  // the project's picture: its pattern's, its file's chart, or a photo of the kit (without a pattern)
  const picture = picked ? <PickedPicture lib={lib} p={picked} /> : attached ? <FilePicture src={attached.src} />
    : <ManualPicture lib={lib} image={image} onPick={async () => {
      const id = await pickProjectPhoto(setNotice, t);
      if (id) setImage(id);
    }} />;
  /** A category's card, as on the project's page: its name, kit | stash, what that means (or, typed, its colours). */
  const card = (c: Category, body: ReactNode) => (
    <Card key={c} title={t(`cat_${c}`)} testId={`new-card-${c}`}
      actions={
        <div className={cx(ui.seg, s.sourceSeg)} role="radiogroup" aria-label={t("sourceOf", { what: t(`cat_${c}`) })}>
          {(["kit", "stash"] as const).map((v) => (
            <button key={v} type="button" role="radio" aria-checked={sources[c] === v} className={cx(sources[c] === v && ui.on)} onClick={() => setSources({ ...sources, [c]: v })} data-testid={`new-source-${c}-${v}`}>{t(`src_${v}`)}</button>
          ))}
        </div>
      }>
      {body}
    </Card>
  );
  const hintOf = (c: Category) => <p className={ui.hint}>{t(sources[c] === "kit" ? "kitCardHint" : c === "fabric" ? "fabricStashHint" : "stashCardHint")}</p>;

  return (
    <Modal title={t(step === "pattern" ? "pickPattern" : step === "about" ? "aboutProject" : "newTitle")} wide onClose={onClose} buttons={buttons}>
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
              setStep("about");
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
                setStep("about");
              }} />)}
            </div>
            {!shown.length && <p className={ui.hint}>{t("noMatch")}</p>}
          </>
        )}

        {step === "about" && (
          // as the project's page: the picture and its status on the left; what it is and its materials on the right
          <div className={s.np}>
            <aside className={s.npSide}>
              {picture}
              <div className={s.statusPick}>
                <Dropdown className={cx(ui.btn, s.statusBtn)} title={t("status")} testId="new-status"
                  label={<><span className={s.statusDot} data-status={status} aria-hidden /><span>{t(`status_${status}`)}</span><span className={s.statusCaret} aria-hidden>▾</span></>}
                  items={STATUSES.map((st) => ({ label: t(`status_${st}`), checked: status === st, testId: `new-${st}`, onClick: () => setStatus(st) }))} />
                <p className={s.statusHint}>{t(`statusHint_${status}`)}</p>
              </div>
              {/* started, without a progress file to say when: the dates */}
              {isStarted(status) && !imported && (
                <div className={s.npDates}>
                  <label className={ui.field}>{t("startedField")}<input className={ui.input} type="date" value={from} max={(status === "done" ? to : "") || today()} onChange={(e) => setFrom(e.target.value)} data-testid="new-started" /></label>
                  {status === "done" && <label className={ui.field}>{t("finishedField")}<input className={ui.input} type="date" value={to} max={today()} onChange={(e) => setTo(e.target.value)} data-testid="new-finished" /></label>}
                </div>
              )}
              {/* another app's progress: rarely, so quietly */}
              <div className={s.npProgress} data-testid="new-progress">
                {imported ? (
                  <>
                    <span className={s.chartPicked} data-testid="progress-added">✓ {appName}</span>
                    <span className={ui.hint}>{t("importedDone", { n: imported.stitched.toLocaleString(locale), days: imported.days.length })}{imported.days.length ? ` · ${t("importedSpan", { from: dateOf(imported.days[0]!.day), to: dateOf(imported.days[imported.days.length - 1]!.day) })}` : ""}</span>
                    <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => setImported(null)}>{t("removeIt")}</button>
                  </>
                ) : (
                  <button type="button" className={cx(ui.btn, ui.sm, ui.ghost, s.npLink)} title={t("progressHint")} onClick={() => void addProgress()} data-testid="new-add-progress">{t("addProgressLink")}</button>
                )}
                {fileFailed === "progress" && <p className={ui.warn}>{t("progressFailed")}</p>}
              </div>
            </aside>

            <div className={s.npMain}>
              <label className={ui.field}>
                {t("name")}
                <input className={ui.input} autoFocus={manual} placeholder={picked?.name ?? attached?.read.name ?? ""} value={name} onChange={(e) => setName(e.target.value)} data-testid="new-project-name" />
                {attached && <small className={ui.hint} data-testid="new-attached">{attached.file.name} · {t("crossesN", { n: (attached.read.needs.stitches ?? 0).toLocaleString(locale) })}</small>}
              </label>
              <div className={s.npPair}>
                <label className={ui.field}>
                  {t("maker")}
                  <input className={ui.input} placeholder={t("makerExample")} value={maker} onChange={(e) => setMaker(e.target.value)} data-testid="new-project-maker" />
                </label>
                {manual && (
                  <label className={ui.field}>
                    {t("stitchesLabel")}
                    <input className={ui.input} inputMode="numeric" placeholder={t("optional")} value={stitches} onChange={(e) => setStitches(e.target.value)} data-testid="new-project-stitches" />
                  </label>
                )}
              </div>
              {notice && <p className={ui.warn} role="alert">{notice}</p>}

              <div className={s.npCards}>
                {card("fabric", sources.fabric === "stash" && manual ? (
                  <div className={s.npFabric}>
                    <CountSelect base="fabric" value={needs.fabric.count} onChange={(count) => setNeeds({ ...needs, fabric: { ...needs.fabric, count, ref: undefined, name: undefined } })} />
                    <span className={s.npSize}>
                      <input className={cx(ui.input, s.extra)} type="number" min={0} value={needs.fabric.w || ""} aria-label={t("width")} placeholder={t("width")} onChange={(e) => setNeeds({ ...needs, fabric: { ...needs.fabric, w: Number(e.target.value) || 0 } })} />
                      <span>×</span>
                      <input className={cx(ui.input, s.extra)} type="number" min={0} value={needs.fabric.h || ""} aria-label={t("height")} placeholder={t("height")} onChange={(e) => setNeeds({ ...needs, fabric: { ...needs.fabric, h: Number(e.target.value) || 0 } })} />
                      <span className={ui.hint}>{t("cm")}</span>
                    </span>
                    {needs.fabric.name ? <span className={s.fabricName}>{needs.fabric.name}</span> : null}
                    <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => setPicking(true)}>{t("realFabric")}</button>
                  </div>
                ) : hintOf("fabric"))}
                {card("floss", sources.floss === "stash" && manual
                  ? <ColourRows kind="floss" items={needs.threads} own={own} onChange={(threads: ThreadNeed[]) => setNeeds({ ...needs, threads })} />
                  : hintOf("floss"))}
                {card("beads", sources.beads === "stash" && manual
                  ? <ColourRows kind="beads" items={needs.beads} own={own} onChange={(beads: BeadNeed[]) => setNeeds({ ...needs, beads })} />
                  : hintOf("beads"))}
              </div>
            </div>
            {picking && (
              <FabricPickDialog count={needs.fabric.count} onClose={() => setPicking(false)}
                onPick={({ fabric, count }) => setNeeds({ ...needs, fabric: { ...needs.fabric, base: "fabric", count, ref: fabric.id, name: fabricName(fabric) } })} />
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

function FilePicture({ src }: { src: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <span className={s.npPicture}>{src && <img src={src} alt="" />}</span>;
}

function PickedPicture({ lib, p }: { lib: Library; p: PatternSummary }) {
  const src = usePreview(lib, p);
  // eslint-disable-next-line @next/next/no-img-element
  return <span className={s.npPicture}>{src && <img src={src} alt="" />}</span>;
}

function ManualPicture({ lib, image, onPick }: { lib: Library; image: string | null; onPick: () => void }) {
  const t = useTranslations("projectsPage");
  const { src } = useProjectPicture(lib, { image: image ?? undefined } as Project, undefined);
  return (
    <button type="button" className={cx(s.npPicture, s.npPhoto)} onClick={onPick} data-testid="new-project-photo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" /> : <span>{t("addPhoto")}</span>}
    </button>
  );
}
