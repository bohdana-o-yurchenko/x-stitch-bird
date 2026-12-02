"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { fabricName } from "@/core/fabrics/fabrics";
import { emptyNeeds, newProject, type BeadNeed, type Needs, type Project, type Source, type Status, type ThreadNeed } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Modal, cx, ui } from "../common/widgets";
import { FabricPickDialog } from "../fabrics/FabricPickDialog";
import home from "../home/home.module.css";
import { usePreview } from "../home/Tiles";
import { CountSelect } from "../threads/FabricPick";
import { ManualColours } from "./ManualColours";
import { PatternPick } from "./PatternPick";
import { readKeeperProgress, readXrestykyProgress, type ImportedProgress } from "@/core/projects/progressFiles";
import { gunzipText } from "@/platform/files";
import { useRoles } from "../account/mode";
import { pickFile } from "@/platform/files";
import { useCoverage } from "../stash/useCoverage";
import { pickProjectPhoto, useProjectPicture } from "./parts";
import s from "./projects.module.css";

type Step = "how" | "pattern" | "manual" | "materials" | "progress";
type Opened = Exclude<Status, "done"> | "done";

/**
 * A new project (SPEC §15.71, §15.77), in steps: from one of my patterns (picked from their pictures) — then its name,
 * manufacturer (the pattern's designer), *a kit or my stash?* and its status; or a kit / chart not in the app — a
 * name, manufacturer, crosses, its photo, *a kit or my stash?*: a kit brings everything (nothing more to type), from the
 * stash its fabric and its floss and beads are typed. `pattern`: started from a pattern — straight to the second step.
 */
export function NewProjectDialog({ lib, patterns, pattern: given, onCreate, onClose }: {
  lib: Library;
  patterns: PatternSummary[];
  pattern?: PatternSummary;
  onCreate: (p: Project, needs: Needs | null, days?: { day: string; stitches: number }[]) => Promise<boolean>;
  onClose: () => void;
}) {
  const t = useTranslations("projectsPage");
  const [step, setStep] = useState<Step>(given ? "materials" : "how");
  const [picked, setPicked] = useState<PatternSummary | null>(given ?? null);
  const [query, setQuery] = useState("");
  const [fromStash, setFromStash] = useState(false);
  const [reading, setReading] = useState(false);
  const [fileFailed, setFileFailed] = useState<"pattern" | "xrestyky" | "patternKeeper" | null>(null);
  // a pattern file straight into a project (SPEC §15.79): kept in the account to count it, not opened
  const readPattern = async (): Promise<PatternSummary | null> => {
    const f = await pickFile(".xbird,.json,.oxs,.xsd");
    if (!f) return null;
    setReading(true);
    setFileFailed(null);
    const p = await lib.addFile(f);
    setReading(false);
    if (!p) setFileFailed("pattern");
    return p;
  };
  const fromFile = async () => {
    const p = await readPattern();
    if (!p) return;
    setPicked(p);
    setMaker(p.designer ?? "");
    setStep("materials");
  };
  // another app's progress (SPEC §15.81): its days and what it says of the chart
  const [imported, setImported] = useState<ImportedProgress | null>(null);
  const fromProgress = async (app: "xrestyky" | "patternKeeper") => {
    const f = await pickFile(app === "xrestyky" ? ".opgz" : ".pk_progress");
    if (!f) return;
    setReading(true);
    setFileFailed(null);
    try {
      const p = app === "xrestyky" ? readXrestykyProgress(await gunzipText(f)) : readKeeperProgress(new Uint8Array(await f.arrayBuffer()), f.name);
      setImported(p);
      setPicked(null);
      setName(p.name);
      setMaker(p.author ?? "");
      setStatus("active");
      setStep("progress");
    } catch {
      setFileFailed(app);
    }
    setReading(false);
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
  const [status, setStatus] = useState<Opened>("wish");
  const [stitches, setStitches] = useState("");
  const manual = !picked;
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
    // planned: into the queue, at its end (a rank after everyone's)
    const crosses = Math.round(Number(stitches.replace(/\s/g, "")));
    const sources = { fabric: source, floss: source, beads: source };
    const p: Project = { ...newProject(picked?.id, (name.trim() || picked?.name || "").trim()), sources, status, ...(status !== "wish" ? { rank: Date.now() } : {}), ...(manual && crosses > 0 ? { stitches: crosses } : {}), ...(maker.trim() ? { maker: maker.trim() } : {}), ...(manual && image ? { image } : {}) };
    if (!p.name) return false;
    if (imported) {
      // started the first day stitched; paused or finished on the last
      const first = imported.days[0]?.day, last = imported.days[imported.days.length - 1]?.day;
      const at = (d: string) => new Date(`${d}T12:00:00`).getTime();
      if (first) {
        p.started = at(first);
        p.events = [{ day: first, status: "active" }, ...(last && status !== "active" ? [{ day: last, status }] : [])];
      }
      if (status === "done") p.finished = last ? at(last) : Date.now();
      // the chart's count, as the file says it (the fabric to cut is worked out from a chart added)
      const blank = emptyNeeds();
      if (imported.count) blank.fabric.count = imported.count;
      return (await onCreate(p, picked ? null : blank, imported.days)) ? undefined : false;
    }
    // a kit without a pattern brings everything: nothing typed
    return (await onCreate(p, manual ? (source === "kit" ? emptyNeeds() : needs) : null)) ? undefined : false;
  };

  /** A button that moves to another step (the dialog stays open). */
  const go = (to: Step) => () => {
    setStep(to);
    return false;
  };
  const back = (to: Step) => ({ label: t("back"), onClick: go(to) });
  const buttons =
    step === "how" ? [{ label: t("cancel") }]
    : step === "pattern" ? [back("how"), { label: t("next"), primary: true, disabled: !picked, onClick: go("materials") }]
    : step === "manual" ? [back("how"), { label: t("create"), primary: true, disabled: !name.trim(), onClick: create }]
    : step === "progress" ? [back("how"), { label: t("create"), primary: true, disabled: !name.trim(), onClick: create }]
    : [...(given ? [{ label: t("cancel") }] : [back(manual ? "manual" : "pattern")]), { label: t("create"), primary: true, disabled: manual && !name.trim(), onClick: create }];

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
          {(step === "progress" ? (["active", "paused", "done"] as const) : (["wish", "gathered", "planned"] as const)).map((v) => (
            <button key={v} type="button" role="radio" aria-checked={status === v} className={cx(status === v && ui.on)} onClick={() => setStatus(v)} data-testid={`new-${v}`}>{t(`status_${v}`)}</button>
          ))}
        </div>
      </div>
      <p className={ui.hint}>{t(`statusHint_${status}`)}</p>
    </div>
  );

  return (
    <Modal title={t(step === "pattern" ? "pickPattern" : step === "manual" || step === "materials" || step === "progress" ? "aboutProject" : "newTitle")} wide onClose={onClose} buttons={buttons}>
      <div className={s.wizard} data-testid={`new-project-${step}`}>
        {step === "how" && (
          <div className={s.choices}>
            {fromDesigns && (
              <button type="button" className={s.choice} onClick={() => setStep("pattern")} disabled={!patterns.length} data-testid="new-from-pattern">
                <b>{t("fromPattern")}</b>
                <span>{patterns.length ? t("fromPatternHint") : t("noPatterns")}</span>
              </button>
            )}
            <button type="button" className={s.choice} disabled={reading} onClick={() => void fromFile()} data-testid="new-from-file">
              <b>{t("fromFile")}</b>
              <span>{fileFailed === "pattern" ? <span className={ui.warn}>{t("fileFailed")}</span> : t("fromFileHint")}</span>
            </button>
            <button type="button" className={s.choice} disabled={reading} onClick={() => void fromProgress("xrestyky")} data-testid="new-from-xrestyky">
              <b>{t("fromXrestyky")}</b>
              <span>{fileFailed === "xrestyky" ? <span className={ui.warn}>{t("progressFailed")}</span> : t("fromXrestykyHint")}</span>
            </button>
            <button type="button" className={s.choice} disabled={reading} onClick={() => void fromProgress("patternKeeper")} data-testid="new-from-keeper">
              <b>{t("fromKeeper")}</b>
              <span>{fileFailed === "patternKeeper" ? <span className={ui.warn}>{t("progressFailed")}</span> : t("fromKeeperHint")}</span>
            </button>
            <button type="button" className={s.choice} onClick={() => {
              setPicked(null);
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

        {step === "progress" && imported && (
          <div className={s.form}>
            <div className={s.imported}>
              <b>{t(imported.app === "xrestyky" ? "fromXrestyky" : "fromKeeper")}</b>
              <span>{t("importedDone", { n: imported.stitched.toLocaleString(locale), days: imported.days.length })}{imported.days.length ? ` · ${t("importedSpan", { from: dateOf(imported.days[0]!.day), to: dateOf(imported.days[imported.days.length - 1]!.day) })}` : ""}</span>
              {(imported.backstitches || imported.objects) ? <span>{t("importedOther", { lines: imported.backstitches ?? 0, objects: imported.objects ?? 0 })}</span> : null}
              {imported.w && imported.h ? <span>{t("importedChart", { w: imported.w, h: imported.h, count: imported.count ?? 14 })}</span> : null}
            </div>
            <label className={ui.field}>
              {t("name")}
              <input className={ui.input} value={name} onChange={(e) => setName(e.target.value)} data-testid="new-project-name" />
            </label>
            <label className={ui.field}>
              {t("maker")}
              <input className={ui.input} placeholder={t("makerExample")} value={maker} onChange={(e) => setMaker(e.target.value)} data-testid="new-project-maker" />
            </label>
            {/* the chart itself: its colours and crosses in all (the progress file has neither) */}
            <div className={s.question}>
              <div className={s.sourceRow}>
                <span>{t("theChart")}</span>
                {picked ? <span className={s.chartPicked} data-testid="progress-chart">✓ {picked.name}</span>
                  : <button type="button" className={cx(ui.btn, ui.sm)} disabled={reading} onClick={() => void readPattern().then((p) => p && setPicked(p))} data-testid="progress-add-chart">{reading ? t("readingFile") : t("addChartFile")}</button>}
              </div>
              <p className={ui.hint}>{fileFailed === "pattern" ? <span className={ui.warn}>{t("fileFailed")}</span> : t(picked ? "chartFileAdded" : "chartFileHint")}</p>
            </div>
            {!picked && (
              <label className={ui.field}>
                {t("stitchesLabel")}
                <input className={ui.input} inputMode="numeric" placeholder={t("optional")} value={stitches} onChange={(e) => setStitches(e.target.value)} data-testid="new-project-stitches" />
              </label>
            )}
            {sourceQuestion}
            {statusQuestion}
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
            {picked && (
              <label className={ui.field}>
                {t("maker")}
                <input className={ui.input} placeholder={t("makerExample")} value={maker} onChange={(e) => setMaker(e.target.value)} data-testid="new-project-maker" />
              </label>
            )}
            {sourceQuestion}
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
