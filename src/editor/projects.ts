import { libraryColor } from "@/core/catalog/catalog";
import type { Project, Status } from "@/core/projects/projects";
import type { PatternSummary } from "@/persistence";
import { account, accountItems } from "@/persistence";

/*
 * Projects in this page (SPEC §15.71): read once per account; a change is saved at once (projects change seldom).
 * Their needs are worked out from the pattern when it has changed since (`needsAt`).
 */

const api = accountItems("project");
type Listener = () => void;

export interface ProjectsState {
  items: ReadonlyMap<string, Project> | null;
  failed: boolean;
}

let state: ProjectsState = { items: null, failed: false };
let user: string | null = null;
const listeners = new Set<Listener>();
const emit = (next: Partial<ProjectsState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

export const projectsStore = {
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: (): ProjectsState => state,
  load(next: string | null) {
    if (next === user) return;
    user = next;
    emit({ items: null, failed: false });
    if (!next) return;
    // the session says who is signed in: storage may not have been told yet by the page
    account.signedIn = true;
    void api.list().then((list) => {
      if (user !== next) return;
      emit(list ? { items: new Map(list.map((p) => [p.id, p])) } : { failed: true });
    });
  },
  /** Saves a project (new or changed); false when it couldn't be. */
  async put(p: Project): Promise<boolean> {
    if (!state.items) return false;
    const was = state.items.get(p.id);
    emit({ items: new Map(state.items).set(p.id, p) });
    if (await api.save(p)) return true;
    const items = new Map(state.items);
    if (was) items.set(p.id, was);
    else items.delete(p.id);
    emit({ items, failed: true });
    return false;
  },
  async remove(id: string): Promise<boolean> {
    if (!state.items || !(await api.remove(id))) return false;
    const items = new Map(state.items);
    items.delete(id);
    emit({ items });
    return true;
  },
};

/** A project with another status: started the first time it's stitched; finished when done (and not when undone). */
export function withStatus(p: Project, status: Status): Project {
  const now = Date.now(), next: Project = { ...p, status };
  if (status === "done") next.finished = now;
  else delete next.finished;
  if (status === "active" && !p.started) next.started = now;
  return next;
}

/** A project's needs are older than its pattern's last change (or were never worked out). */
export const needsStale = (p: Project, pattern: PatternSummary | undefined) => !p.needs || (!!pattern && (p.needsAt ?? 0) < pattern.updatedAt);

/** What the plan looks up about a stash colour: a bead's pack, a floss's brand (its skein length). */
export const stashLook = {
  packOf: (ref: string) => libraryColor(ref)?.pack,
  brandOf: (ref: string) => libraryColor(ref)?.brand,
};
