import { withFabric } from "@/core/projects/fabric";
import type { ProjectPlan } from "@/core/projects/plan";
import { keepNeeded, type BeadNeed, type Category, type Needs, type Project, type ProjectFabric, type Source, type ThreadNeed } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import { projectsStore, uploadProjectFile, uploadProjectPhoto } from "@/editor/projects";

/*
 * What is done to a project's materials — no layout (mobile plan 2.3). Every change applies to the project as it is by
 * then (two taps in a row never undo each other), through the records engine.
 */

const save = (id: string, change: (q: Project) => Project) => void projectsStore.update(id, change);

/** Where a category comes from: kit | stash (switching it resets its colours' own switches); a fabric: its own `from`. */
export function setSource(pp: ProjectPlan, c: Category, v: Source | "own") {
  const p = pp.project;
  const refs = c === "floss" ? pp.threads.map((l) => l.need.ref) : c === "beads" ? pp.beads.map((l) => l.need.ref) : [];
  if (c === "fabric") return void projectsStore.update(p.id, (q) => withFabric(q, { ...q.fabric, from: v as ProjectFabric["from"] }));
  save(p.id, (q) => ({ ...q, sources: { ...q.sources, [c]: v as Source }, overrides: Object.fromEntries(Object.entries(q.overrides).filter(([k]) => !refs.includes(k))) }));
}

/** One colour's own switch, kit ⇄ stash (an override of its category's source, dropped when it agrees again). */
export function flipSource(id: string, c: "floss" | "beads", ref: string, now: Source) {
  const next: Source = now === "kit" ? "stash" : "kit";
  save(id, (q) => {
    const overrides = { ...q.overrides };
    if (next === q.sources[c]) delete overrides[ref];
    else overrides[ref] = next;
    return { ...q, overrides };
  });
}

/** Another colour of the stash stands in for one (an equivalent), or none (`to` null: back to the pattern's). */
export function setSub(id: string, ref: string, to: string | null) {
  save(id, (q) => {
    const subs = { ...(q.subs ?? {}) };
    if (to) subs[ref] = to;
    else delete subs[ref];
    return { ...q, subs: Object.keys(subs).length ? subs : undefined };
  });
}

/** Extra of a colour on top of what the pattern says (metres of floss, beads); 0 takes it off. */
export function setExtra(id: string, ref: string, n: number) {
  save(id, (q) => {
    const extra = { ...q.extra };
    if (n > 0) extra[ref] = n;
    else delete extra[ref];
    return { ...q, extra };
  });
}

/** The colours typed in whole (a project without a pattern). */
export const saveNeeds = (id: string, needs: Needs) => save(id, (q) => keepNeeded({ ...q, needs }));

/** One or a few colours of a kit taken from the stash instead (typed: code and amount). */
export function takeFromStash(id: string, kind: "floss" | "beads", found: (ThreadNeed | BeadNeed)[]) {
  save(id, (q) => {
    const needs = { ...q.needs! }, overrides = { ...q.overrides };
    if (kind === "floss") needs.threads = [...needs.threads.filter((x) => !found.some((f) => f.ref === x.ref)), ...(found as ThreadNeed[])];
    else needs.beads = [...needs.beads.filter((x) => !found.some((f) => f.ref === x.ref)), ...(found as BeadNeed[])];
    for (const f of found) overrides[f.ref] = "stash";
    return { ...q, needs, overrides };
  });
}

/**
 * A pattern file kept with a project that has none (mobile plan 3.5, a file shared to the app): read to count it, kept as
 * it came (on this device at once, sent behind), its picture the project's, its colours the project's needs. `unreadable`:
 * not a pattern; `full`: no room for it (the room's words are the caller's); `failed`: not kept.
 */
export async function attachPatternFile(lib: Library, p: Project, file: File): Promise<"ok" | "unreadable" | { full: { used: number; max: number; size?: number } } | "failed"> {
  const read = await lib.readFile(file, file.name, p.fabric);
  if (!read) return "unreadable";
  const kept = await uploadProjectFile(file);
  if (!kept) return "failed";
  if (!("id" in kept)) return { full: kept };
  const picture = read.preview ? await uploadProjectPhoto(read.preview) : null;
  const ok = await projectsStore.update(p.id, (q) => keepNeeded({ ...q, file: { id: kept.id, name: file.name, size: file.size, w: read.w, h: read.h }, ...(picture && "id" in picture ? { image: picture.id } : {}), needs: read.needs }));
  return ok ? "ok" : "failed";
}
