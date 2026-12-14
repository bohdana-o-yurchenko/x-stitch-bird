import { libraryColor } from "@/core/catalog/catalog";
import { plan, type Plan } from "@/core/projects/plan";
import { newCheckId } from "@/core/projects/extras";
import { readProject, withDate, withEvent, type CheckItem, type Project, type ProjectFile, type Status } from "@/core/projects/projects";
import type { Undo } from "./orders";
import { today } from "@/core/projects/progress";
import { stashStore } from "./stash";
import { wantsStore } from "./wants";
import type { PatternSummary } from "@/persistence";
import { accountPictureApi, localImages } from "@/persistence";
import { recordStore, type RecordState } from "./sync/recordStore";
import { progressStore } from "./progress";
import { imageId } from "@/persistence/blobs";
import { downscaleToBlob, loadImage } from "@/platform/images";
import { decodablePicture } from "@/platform/pictures";
import { checkBytes } from "./room";

/*
 * Projects (SPEC §15.71). Their needs are worked out from the pattern when it has changed since (`needsAt`).
 */

/** Projects on the records engine (B68 step B): an edit sends only what it changed; their needs stay on this device (§7.4). */
export type ProjectsState = RecordState<Project>;
const store = recordStore<Project>("project", { local: ["needs", "needsAt"], read: readProject });
export const projectsStore = {
  ...store,
  /** Removes a project, and its days of progress with it (the account does the same). */
  remove(id: string): Promise<boolean> {
    const days = [...(progressStore.get().byProject?.get(id) ?? [])];
    return store.applyMany([{ id, change: "project.remove", args: [] }, ...days.map((d) => ({ kind: "progress" as const, id: d.id, change: "progress.remove", args: [] }))]);
  },
};

/**
 * A project's checklist (premobile §2): each action is a named change on one item — two devices changing different
 * items both keep theirs — and gives back its Undo: the inverse named change.
 */
const itemOf = (id: string, itemId: string) => projectsStore.get().items?.get(id)?.checklist?.find((x) => x.id === itemId);
const apply = (id: string, change: string, ...args: unknown[]) => store.applyMany([{ id, change: `project.${change}`, args }]);
export const checklist = {
  /** An item added at the end (nothing for an empty text). */
  async add(id: string, text: string): Promise<Undo | null> {
    const item: CheckItem = { id: newCheckId(), text: text.trim() };
    if (!item.text || !projectsStore.get().items?.has(id) || !(await apply(id, "checklistAdd", item))) return null;
    return () => apply(id, "checklistRemove", item.id);
  },
  /** An item's text or marks (`done` takes `ordered` off). */
  async set(id: string, itemId: string, fields: { text?: string; done?: boolean; ordered?: boolean }): Promise<Undo | null> {
    const was = itemOf(id, itemId);
    if (!was || !(await apply(id, "checklistSet", itemId, fields))) return null;
    return () => apply(id, "checklistSet", itemId, { text: was.text, done: !!was.done, ordered: !!was.ordered });
  },
  /** An item taken out; its Undo puts it back where it was. */
  async remove(id: string, itemId: string): Promise<Undo | null> {
    const was = itemOf(id, itemId), at = projectsStore.get().items?.get(id)?.checklist?.findIndex((x) => x.id === itemId) ?? -1;
    if (!was || !(await apply(id, "checklistRemove", itemId))) return null;
    return () => apply(id, "checklistAdd", was, at);
  },
};

/**
 * A project with another status: started the first time it's stitched; finished when done (and not when undone);
 * out of focus (★) when no longer being stitched.
 */
export function withStatus(p: Project, status: Status): Project {
  const now = Date.now(), next: Project = { ...p, status };
  if (status !== "active") delete next.starred;
  if (status === "done") next.finished = now;
  else delete next.finished;
  if (status === "active" && !p.started) next.started = now;
  // the day's status change, for the history and the pace (one a day: the last one counts)
  if (status !== p.status) next.events = [...(p.events ?? []).filter((e) => e.day !== today()), { day: today(), status }];
  return next;
}

/** A project's needs are older than its pattern's last change (or were never worked out). */
export const needsStale = (p: Project, pattern: PatternSummary | undefined) => !p.needs || (!!pattern && (p.needsAt ?? 0) < pattern.updatedAt);

/** One's own colours seen in this tab, by id: whether each is floss or a bead (a stand-in not in the stash). */
const ownKinds = new Map<string, "thread" | "bead">();
export const noteOwnColours = (list: readonly { id: string; kind: "thread" | "bead" }[]) => {
  for (const c of list) ownKinds.set(c.id, c.kind);
};

/** What the plan looks up about a stash colour: a bead's pack, a floss's brand (its skein length), its kind. */
export const stashLook = {
  packOf: (ref: string) => libraryColor(ref)?.pack,
  brandOf: (ref: string) => libraryColor(ref)?.brand,
  kindOf: (ref: string): "thread" | "bead" | undefined => {
    const k = libraryColor(ref)?.kind;
    return k === "thread" || k === "bead" ? k : ownKinds.get(ref);
  },
};

/**
 * A kit's photo for a project without a pattern (SPEC §15.71): made at most 1200 px on its long side and kept in the
 * account like a pattern's photos (it counts toward their room). Its id, or why not.
 */
export async function uploadProjectPhoto(file: Blob): Promise<{ id: string } | Full | null> {
  try {
    // a TIFF or HEIC drawn by this browser first, where it can (quick wins QW3)
    const blob = await downscaleToBlob(await loadImage(await decodablePicture(file)), 1200, 0.85);
    const id = await imageId(blob);
    // no room in the account: said before anything is sent (QW5), offline too
    const room = await checkBytes(blob.size, id);
    if (!room.ok) return { used: room.used, max: room.max, size: blob.size };
    const done = await accountPictureApi.upload(id, blob);
    if (done === true) {
      urls.set(id, URL.createObjectURL(blob));
      return { id };
    }
    return done || null;
  } catch {
    return null;
  }
}

/** No room in the account for it (SPEC §15.35): what it uses, its most, and what this needed. */
export type Full = { used: number; max: number; size?: number };

/** A pattern file kept for a project (SPEC §15.88), as it came. Its id, or why not: no room, or not sent. */
export async function uploadProjectFile(file: Blob): Promise<{ id: string } | Full | null> {
  const blob = new Blob([file], { type: "application/octet-stream" }), id = await imageId(blob).catch(() => null);
  const room = await checkBytes(blob.size, id ?? undefined);
  if (!room.ok) return { used: room.used, max: room.max, size: blob.size };
  const done = id ? await accountPictureApi.upload(id, blob).catch(() => false) : false;
  if (done === true) {
    files.set(id!, blob);
    return { id: id! };
  }
  return done || null;
}
/** Project files read in this tab: not downloaded twice. */
const files = new Map<string, Blob>();
/** A project's file; null when the account can't be reached. */
export async function projectFile(f: Pick<ProjectFile, "id">): Promise<Blob | null> {
  const blob = files.get(f.id) ?? (await accountPictureApi.download(f.id));
  if (blob) files.set(f.id, blob);
  return blob;
}

const urls = new Map<string, string>();
/** A project photo to show: this page's copy, else the account's (a short-lived link, then kept here). */
export async function projectPhotoUrl(id: string): Promise<string | null> {
  const had = urls.get(id);
  if (had) return had;
  // this device's copy first (the installed app keeps every one, B68 §15); a download is kept for next time
  let blob = await localImages.get(id).catch(() => null);
  if (!blob) {
    blob = await accountPictureApi.download(id);
    if (!blob) return null;
    void localImages.put(blob, { kept: true }).catch(() => {});
  }
  const url = URL.createObjectURL(blob);
  urls.set(id, url);
  return url;
}

/** The plan as the stores hold it this moment (after a change is shown, before it's saved): to say what changed. */
export function planNow(): Plan | null {
  const projects = projectsStore.get().items, stash = stashStore.get().items;
  return projects && stash ? plan([...projects.values()], [...stash.values()], stashLook) : null;
}

/**
 * Takes back a change: the projects and stash entries it touched, as they were before (SPEC §15.73's Undo).
 * `touched`: their ids, read before the change.
 */
export function snapshot(touched: { projects?: string[]; stash?: string[]; wants?: string[] }): () => Promise<boolean> {
  const projects = new Map((touched.projects ?? []).map((id) => [id, projectsStore.get().items?.get(id)]));
  const stash = new Map((touched.stash ?? []).map((id) => [id, stashStore.get().items?.get(id)]));
  const wants = new Map((touched.wants ?? []).map((id) => [id, wantsStore.get().items?.get(id)]));
  return async () => {
    let ok = true;
    for (const [id, was] of projects) if (was) ok = (await projectsStore.update(id, () => was)) && ok;
    const put = [...stash.values()].filter((x): x is NonNullable<typeof x> => !!x);
    const remove = [...stash].filter(([, was]) => !was).map(([id]) => id);
    if (put.length || remove.length) ok = (await stashStore.change(put, remove)) && ok;
    const putW = [...wants.values()].filter((x): x is NonNullable<typeof x> => !!x);
    const removeW = [...wants].filter(([, was]) => !was).map(([id]) => id);
    if (putW.length || removeW.length) ok = (await wantsStore.change(putW, removeW)) && ok;
    return ok;
  };
}

/** A status change of the diary moved to another day, or (null) taken out; undoable (SPEC §15.91). */
export async function moveEvent(id: string, index: number, day: string | null): Promise<Undo | null> {
  if (!projectsStore.get().items?.get(id)) return null;
  const undo = snapshot({ projects: [id] });
  return (await projectsStore.update(id, (q) => withEvent(q, index, day))) ? undo : null;
}

/** A project's start moved back to a day stitched before it (days added for the time before), undoable. */
export async function startedBy(id: string, day: string): Promise<Undo | null> {
  const p = projectsStore.get().items?.get(id);
  if (!p) return null;
  const at = new Date(`${day}T12:00:00`).getTime();
  const first = (p.events ?? []).findIndex((e) => e.status === "active");
  if (p.started && p.started <= at && first >= 0 && p.events![first]!.day <= day) return null;
  const undo = snapshot({ projects: [id] });
  return (await projectsStore.update(id, (q) => {
    const events = [...(q.events ?? [])];
    const i = events.findIndex((e) => e.status === "active");
    if (i >= 0 && events[i]!.day > day) events[i] = { ...events[i]!, day };
    else if (i < 0) events.push({ day, status: "active" });
    return { ...q, started: Math.min(q.started ?? at, at), events: events.sort((a, b) => a.day.localeCompare(b.day)) };
  })) ? undo : null;
}

/** A start / finish known only by its time, put right — or (null) a start taken out; undoable (SPEC §15.91). */
export async function moveDate(id: string, what: "started" | "finished", day: string | null): Promise<Undo | null> {
  if (!projectsStore.get().items?.get(id)) return null;
  const undo = snapshot({ projects: [id] });
  return (await projectsStore.update(id, (q) => withDate(q, what, day))) ? undo : null;
}
