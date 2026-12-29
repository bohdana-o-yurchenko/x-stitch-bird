"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { fabricName, type Fabric } from "@/core/fabrics/fabrics";
import { datesOk as datesHold, projectFrom, typedNeeds } from "@/core/projects/create";
import { today } from "@/core/projects/progress";
import type { ImportedProgress } from "@/core/projects/progressFiles";
import { emptyNeeds, isStarted, type BeadNeed, type Category, type Needs, type Project, type Source, type Status, type ThreadNeed } from "@/core/projects/projects";
import { mbUp } from "@/core/text/bytes";
import type { Library } from "@/editor/library";
import { projectFileFull, uploadProjectFile, uploadProjectPhoto, type Full } from "@/editor/projects";
import type { PatternSummary } from "@/editor/types";
import { pickFile } from "@/platform/files";
import { useRoles } from "../account/mode";
import { showError } from "../common/PageToast";
import { usePastedImage } from "../hooks/usePastedImage";
import { keepProjectPhoto, pickProjectPhoto } from "./projectPhoto";
import { pickProgress } from "./progressFile";
import { useOwnColours } from "./useOwnColours";
import { usePatternPicker } from "./usePatternPicker";

const NONE: PatternSummary[] = [];
type FileRead = NonNullable<Awaited<ReturnType<Library["readFile"]>>>;
export type NewProjectStep = "how" | "pattern" | "about";

export interface NewProjectProps {
  lib: Library;
  /** null while they're coming. */
  patterns: PatternSummary[] | null;
  /** They couldn't be read: the picker says so. */
  patternsFailed?: boolean;
  onRetryPatterns?: () => void;
  /** The manufacturer field's choices (`makerChoices`). */
  makers: readonly string[];
  pattern?: PatternSummary;
  status?: Status;
  /** A pattern file already in hand (shared to the app, mobile plan 3.5): read and attached as if picked. */
  file?: File;
  /** Another app's progress already read (shared to the app): its days logged with the project. */
  progress?: ImportedProgress;
  onCreate: (p: Project, needs: Needs | null, days?: { day: string; stitches: number }[]) => Promise<boolean>;
  onClose: () => void;
}

/** The new project's answers, step by step, and the making of it. */
export function useNewProject({ lib, patterns, patternsFailed, onRetryPatterns, pattern: given, status: givenStatus, file: givenFile, progress: givenProgress, onCreate }: NewProjectProps) {
  const t = useTranslations("projectsPage");
  const [step, setStep] = useState<NewProjectStep>(given || givenProgress ? "about" : "how");
  const [picked, setPicked] = useState<PatternSummary | null>(given ?? null);
  const pick = usePatternPicker(lib, patterns ?? NONE);
  const [reading, setReading] = useState(false);
  // a pattern file (SPEC §15.88): read to count it, kept with the project as it came — not one of one's patterns
  const [attached, setAttached] = useState<{ file: File; read: FileRead; src: string | null } | null>(null);
  const noRoom = (key: "newNoRoom" | "newWithoutFile", f: Full, size: number) => t(key, { used: mbUp(f.used), max: mbUp(f.max), size: mbUp(f.size ?? size) });
  const attach = async (file: File) => {
    setReading(true);
    const read = await lib.readFile(file, file.name), full = read && (await projectFileFull(file));
    setReading(false);
    if (!read) return showError(t("fileFailed"));
    setPicked(null);
    setAttached({ file, read, src: read.preview ? URL.createObjectURL(read.preview) : null });
    setMaker(read.designer ?? "");
    // the account is full: said here, before it is made — the project is made without the file, its colours are counted
    setNotice(full ? noRoom("newNoRoom", full, file.size) : null);
    setStep("about");
  };
  const fromFile = async () => {
    const file = await pickFile(".xbird,.json,.oxs,.xsd");
    if (file) await attach(file);
  };
  // another app's progress (SPEC §15.81), on top of any start: its days, and what it says of the chart
  const [imported, setImported] = useState<ImportedProgress | null>(givenProgress ?? null);
  const addProgress = async () => {
    const p = await pickProgress();
    if (!p) return;
    if (p === "failed") return showError(t("progressFailed"));
    setImported(p);
    if (!name.trim() && !picked && !attached) setName(p.name);
    if (!maker.trim() && p.author) setMaker(p.author);
    if (!isStarted(status)) setStatus("active");
  };
  const roles = useRoles();
  // without the designing role a project isn't made from one's designs (SPEC §15.80)
  const fromDesigns = !roles || roles.design;
  const [name, setName] = useState(givenProgress?.name ?? "");
  const [maker, setMaker] = useState(given?.designer ?? givenProgress?.author ?? "");
  const [image, setImage] = useState<string | null>(null);
  const [needs, setNeeds] = useState<Needs>(emptyNeeds);
  const [picking, setPicking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // where each comes from, as the project page's cards: the kit or my stash
  const [sources, setSources] = useState<Record<Category, Source>>({ fabric: "kit", floss: "kit", beads: "kit" });
  const own = useOwnColours(lib);
  const [status, setStatus] = useState<Status>(givenStatus ?? (givenProgress ? "active" : "wish"));
  // started without a progress file: when (finished: the day it was, today by default)
  const [from, setFrom] = useState("");
  const [to, setTo] = useState(today());
  const [stitches, setStitches] = useState("");
  const manual = !picked && !attached;
  // a kit's photo pasted (B54) while its place is shown (and no fabric picked over it)
  usePastedImage(async (file) => {
    const id = await keepProjectPhoto(file, setNotice, t);
    if (id) setImage(id);
  }, { on: step === "about" && manual && !picking, inDialog: true });

  // a pattern file handed over (shared to the app, mobile plan 3.5): read and attached as if picked, once
  const handed = useRef(false);
  useEffect(() => {
    if (handed.current || !givenFile) return;
    handed.current = true;
    void attach(givenFile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const create = async () => {
    const p = projectFrom({ patternId: picked?.id, name, fallbackName: picked?.name || attached?.read.name, sources, status, maker, manual, image, stitches, from, to, imported });
    if (!p.name) return false;
    let without: string | null = null;
    if (attached) {
      // the file first; without room for it the project is made all the same, and says so
      setReading(true);
      const kept = await uploadProjectFile(attached.file);
      if (!kept) {
        setReading(false);
        setNotice(t("fileNotSaved"));
        return false;
      }
      if ("id" in kept) p.file = { id: kept.id, name: attached.file.name, size: attached.file.size, w: attached.read.w, h: attached.read.h };
      else without = noRoom("newWithoutFile", kept, attached.file.size);
      const picture = attached.read.preview && (await uploadProjectPhoto(attached.read.preview));
      if (picture && "id" in picture) p.image = picture.id;
      setReading(false);
    }
    // without a pattern: what's typed, of what comes from the stash
    const made = await onCreate(p, attached ? attached.read.needs : manual ? typedNeeds(needs, sources, imported?.count) : null, imported?.days);
    if (made && without) showError(without);
    return made ? undefined : false;
  };

  const datesOk = datesHold(status, !!imported, from, to);

  const startFromDesigns = () => {
    setAttached(null);
    setStep("pattern");
  };
  const startWithout = () => {
    setPicked(null);
    setAttached(null);
    setStep("about");
  };
  const choosePattern = (p: PatternSummary) => {
    setPicked(p);
    setMaker(p.designer ?? "");
  };
  const openPattern = (p: PatternSummary) => {
    setPicked(p);
    if (!maker) setMaker(p.designer ?? "");
    setStep("about");
  };
  const pickPhoto = async () => {
    const id = await pickProjectPhoto(setNotice, t);
    if (id) setImage(id);
  };
  const pickCount = (count: number) => setNeeds({ ...needs, fabric: { ...needs.fabric, count, ref: undefined, name: undefined } });
  const setSize = (side: "w" | "h", v: string) => setNeeds({ ...needs, fabric: { ...needs.fabric, [side]: Number(v) || 0 } });
  const pickFabric = ({ fabric, count }: { fabric: Fabric; count: number }) => setNeeds({ ...needs, fabric: { ...needs.fabric, base: "fabric", count, ref: fabric.id, name: fabricName(fabric) } });
  const setThreads = (threads: ThreadNeed[]) => setNeeds({ ...needs, threads });
  const setBeads = (beads: BeadNeed[]) => setNeeds({ ...needs, beads });
  const setSource = (c: Category, v: Source) => setSources({ ...sources, [c]: v });

  return {
    step, setStep, patterns, patternsFailed, onRetryPatterns, given: !!given, picked, pick, reading, attached, fromFile,
    imported, setImported, addProgress, fromDesigns, name, setName, maker, setMaker, image, needs, picking, setPicking, notice, sources,
    setSource, own, status, setStatus, from, setFrom, to, setTo, stitches, setStitches, manual, create, datesOk, startFromDesigns,
    startWithout, choosePattern, openPattern, pickPhoto, pickCount, setSize, pickFabric, setThreads, setBeads,
  };
}

export type NewProjectVM = ReturnType<typeof useNewProject>;
