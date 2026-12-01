"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { fabricName } from "@/core/fabrics/fabrics";
import { CATEGORIES, emptyNeeds, newProject, type BeadNeed, type Category, type Needs, type Project, type Source, type ThreadNeed } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Modal, cx, ui } from "../common/widgets";
import { FabricPickDialog } from "../fabrics/FabricPickDialog";
import home from "../home/home.module.css";
import { usePreview } from "../home/Tiles";
import { CountSelect } from "../threads/FabricPick";
import { ManualColours } from "./ManualColours";
import { PatternPick } from "./PatternPick";
import { pickProjectPhoto, useProjectPicture } from "./parts";
import s from "./projects.module.css";

type Step = "how" | "pattern" | "manual" | "materials";

/**
 * A new project (SPEC §15.71), in steps: from one of my patterns (picked from their pictures) or a kit / chart not in
 * the app (a name, its photo, its fabric, its floss and beads by hand); then where the materials come from.
 * `pattern`: started from a pattern (My patterns, the editor) — straight to the materials.
 */
export function NewProjectDialog({ lib, patterns, pattern: given, onCreate, onClose }: {
  lib: Library;
  patterns: PatternSummary[];
  pattern?: PatternSummary;
  onCreate: (p: Project, needs: Needs | null) => Promise<boolean>;
  onClose: () => void;
}) {
  const t = useTranslations("projectsPage");
  const [step, setStep] = useState<Step>(given ? "materials" : "how");
  const [picked, setPicked] = useState<PatternSummary | null>(given ?? null);
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [kit, setKit] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [needs, setNeeds] = useState<Needs>(emptyNeeds);
  const [picking, setPicking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [sources, setSources] = useState<Record<Category, Source>>({ fabric: "kit", floss: "kit", beads: "kit" });
  const [planned, setPlanned] = useState(false);
  const [stitches, setStitches] = useState("");
  const manual = !picked;
  const sorted = useMemo(() => [...patterns].sort((a, b) => b.updatedAt - a.updatedAt), [patterns]);
  const shown = sorted.filter((p) => !query.trim() || p.name.toLowerCase().includes(query.trim().toLowerCase()));

  const create = async () => {
    // planned: into the queue, at its end (a rank after everyone's)
    const crosses = Math.round(Number(stitches.replace(/\s/g, "")));
    const p = { ...newProject(picked?.id, (name.trim() || picked?.name || "").trim()), sources, ...(manual && crosses > 0 ? { stitches: crosses } : {}), ...(planned ? { status: "planned" as const, rank: Date.now() } : {}), ...(kit.trim() ? { kit: kit.trim() } : {}), ...(manual && image ? { image } : {}) };
    if (!p.name) return false;
    return (await onCreate(p, manual ? needs : null)) ? undefined : false;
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
    : step === "manual" ? [back("how"), { label: t("next"), primary: true, disabled: !name.trim(), onClick: go("materials") }]
    : [...(given ? [{ label: t("cancel") }] : [back(manual ? "manual" : "pattern")]), { label: t("create"), primary: true, disabled: manual && !name.trim(), onClick: create }];

  return (
    <Modal title={t(step === "pattern" ? "pickPattern" : step === "manual" ? "aboutKit" : step === "materials" ? "materialsTitle" : "newTitle")} wide onClose={onClose} buttons={buttons}>
      <div className={s.wizard} data-testid={`new-project-${step}`}>
        {step === "how" && (
          <div className={s.choices}>
            <button type="button" className={s.choice} onClick={() => setStep("pattern")} disabled={!patterns.length} data-testid="new-from-pattern">
              <b>{t("fromPattern")}</b>
              <span>{patterns.length ? t("fromPatternHint") : t("noPatterns")}</span>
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
            <input className={cx(ui.input, s.pickSearch)} type="search" autoFocus placeholder={t("searchPatterns")} value={query} onChange={(e) => setQuery(e.target.value)} />
            <div className={cx(home.grid, s.pickGrid)} data-testid="pick-patterns">
              {shown.map((p) => <PatternPick key={p.id} lib={lib} p={p} picked={picked?.id === p.id} onPick={() => setPicked(p)} onOpen={() => {
                setPicked(p);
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
                  {t("kit")}
                  <input className={ui.input} placeholder={t("kitExample")} value={kit} onChange={(e) => setKit(e.target.value)} />
                </label>
                <label className={ui.field}>
                  {t("stitchesLabel")}
                  <input className={ui.input} inputMode="numeric" placeholder={t("optional")} value={stitches} onChange={(e) => setStitches(e.target.value)} data-testid="new-project-stitches" />
                </label>
              </div>
            </div>
            {notice && <p className={ui.warn}>{notice}</p>}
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
            {picked && (
              <label className={ui.field}>
                {t("kit")}
                <input className={ui.input} placeholder={t("kitExample")} value={kit} onChange={(e) => setKit(e.target.value)} />
              </label>
            )}
            <div className={s.sourceRow}>
              <span>{t("status")}</span>
              <div className={ui.seg} role="radiogroup" aria-label={t("status")}>
                <button type="button" role="radio" aria-checked={!planned} className={cx(!planned && ui.on)} onClick={() => setPlanned(false)} data-testid="new-wish">{t("status_wish")}</button>
                <button type="button" role="radio" aria-checked={planned} className={cx(planned && ui.on)} onClick={() => setPlanned(true)} data-testid="new-planned">{t("status_planned")}</button>
              </div>
            </div>
            <p className={ui.hint}>{planned ? t("plannedHint") : t("wishHint")}</p>
            <p className={ui.hint}>{t("sourcesHint")}</p>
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
