import { account, accountPatternApi, accountPictureApi, accountRevs, createPersistence, localImages, localPatterns, patternBooks, patternsReady, pictureIdsOf, syncManifest, type Persistence } from "@/persistence";
import { connection, metered, pictureStep, room, type PictureChoice } from "./pictureChoice";
import type { PatternFile } from "@/core/formats/json/serialize";
import type { SyncEngine } from "./engine";
import { accountNewer } from "./accountNewer";
import { THUMBS_CACHE } from "@/core/storageKey";

/*
 * The installed app's full download (B68 §15.3, P0–P4): everything of the account on this device, so it works offline
 * — every record (the engine's first pull), every pattern file, their thumbnails, every picture (the patterns' and the
 * projects' photos). One piece of data is one chunk: a record, a pattern file, a thumbnail, a picture. What's here
 * already counts as done at once, so a reload or a lost connection picks up where it stopped (§15.6). It runs again on
 * every start and when the internet comes back: then only what changed is fetched.
 */

export interface BackfillState {
  /**
   * idle: not started (a tab, signed out); running; paused: offline or the account unreachable (goes on when back);
   * done; failed: some chunks couldn't be had after their tries (Try again).
   */
  phase: "idle" | "running" | "paused" | "done" | "failed";
  done: number;
  total: number;
  /** Chunks that failed after their tries. */
  failed: number;
  /** Something was downloaded in this run (the first time on this device, or changes since). */
  fetched: number;
  /** This run finished the first full download on this device (said once: the later runs only catch up). */
  first?: boolean;
  /** The pictures wait for an answer (this many bytes of them aren't here): Now, On Wi-Fi, Only when opened. */
  asking?: number;
  /** Pictures left online because this device has no room for them. */
  noRoom?: number;
}

const IDLE: BackfillState = { phase: "idle", done: 0, total: 0, failed: 0, fetched: 0 };
let state: BackfillState = IDLE;
const listeners = new Set<() => void>();
const set = (next: Partial<BackfillState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

/** Set once everything of the account has been on this device (patternBooks: per account). */
const COMPLETE = "backfillComplete";

/** At most this many downloads at once. */
const PARALLEL = 3;
/** Pattern files asked for in one batch request (the server answers at most ~2 MB of them). */
const BATCH = 50;
/** A chunk is tried this many times before it counts as failed. */
const TRIES = 3;

let run = 0;
let current: SyncEngine | null = null;
let persistence: Persistence | null = null;

const online = () => typeof navigator === "undefined" || navigator.onLine !== false;

class Stopped extends Error {}

async function tries<T>(mine: number, f: () => Promise<T | null>): Promise<T | null> {
  for (let i = 0; i < TRIES; i++) {
    if (mine !== run || !online()) throw new Stopped();
    const v = await f().catch(() => null);
    if (v !== null) return v;
    await new Promise((r) => setTimeout(r, 500 * 2 ** i));
  }
  return null;
}

/** Runs `jobs` a few at a time. */
async function pool<T>(items: readonly T[], job: (item: T) => Promise<void>) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(PARALLEL, items.length) }, async () => {
    while (next < items.length) await job(items[next++]!);
  }));
}

/** Resolves when the engine has read every record of the account once (its first pull). */
function firstPull(engine: SyncEngine, mine: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const check = () => {
      if (mine !== run) return done(reject, new Stopped());
      if (!engine.status().firstPull) done(resolve);
    };
    const done = (f: (v?: never) => void, v?: unknown) => {
      off();
      f(v as never);
    };
    const off = engine.onStatus(check);
    check();
  });
}

/** A pattern's thumbnail the service worker has kept (sw-app.js keeps them by their full address). */
async function thumbKept(url: string): Promise<boolean> {
  try {
    const cache = await globalThis.caches?.open(THUMBS_CACHE);
    return !!(await cache?.match(new URL(url, location.href).href));
  } catch {
    // (no saved copies to look in: fetched, as before)
    return false;
  }
}

async function go(mine: number, engine: SyncEngine) {
  const p = (persistence ??= createPersistence());
  // the account's routes answer only once this page knows it's signed in (the engine's person is)
  account.signedIn = true;
  set({ phase: "running", done: 0, total: 0, failed: 0, fetched: 0, first: undefined, asking: undefined, noRoom: undefined });
  let done = 0, failed = 0, fetched = 0;
  const step = (got: "here" | "fetched" | "failed") => {
    // a run stopped (offline, a new one): what's still finishing doesn't move this one's count
    if (mine !== run) return;
    done++;
    if (got === "fetched") fetched++;
    if (got === "failed") failed++;
    set({ done, failed, fetched });
  };

  // P0: what there is — counts for the progress, the account's patterns
  const [manifest, list] = await Promise.all([tries(mine, syncManifest), tries(mine, () => accountPatternApi.list())]);
  if (!manifest || !list) throw new Stopped();
  await patternsReady();
  const here = new Map((await localPatterns.list()).map((x) => [x.id, x.updatedAt]));
  const withPreview = list.filter((x) => x.hasPreview && x.previewVersion);
  // pictures: the manifest's count until each pattern's are known
  let pictures = manifest.pictures.n;
  const total = () => manifest.records.n + list.length + withPreview.length + pictures;
  set({ total: total() });

  // P1: every record — the engine's first pull (already done on later starts)
  const records = firstPull(engine, mine).then(() => {
    for (let i = 0; i < manifest.records.n; i++) step("here");
  });

  // P2 + P3: every pattern file not here, or older here than the account's (never over changes not sent yet)
  const stale = (x: { id: string; rev?: number; updatedAt: number }) => accountNewer(here.get(x.id), accountRevs.get(x.id), x);
  const byId = new Map(list.map((x) => [x.id, x]));
  const inUse = new Set([...manifest.inProgress, ...manifest.recent]);
  // what's in use first (§15.3 P2), then the newest
  const need = list.filter(stale).sort((a, b) => Number(inUse.has(b.id)) - Number(inUse.has(a.id)) || b.updatedAt - a.updatedAt).map((x) => x.id);
  for (let i = 0; i < list.length - need.length; i++) step("here");
  const keep = async (id: string, rev: number, doc: PatternFile) => {
    // changed here while it came: this device's copy stays (it goes up on its own)
    if (accountRevs.get(id)?.pending) return step("here");
    const r = await localPatterns.save(doc, { at: byId.get(id)?.updatedAt });
    if (r.ok) accountRevs.set(id, { rev });
    step(r.ok ? "fetched" : "failed");
  };
  const docs = (async () => {
    let queue = need;
    while (queue.length) {
      const ask = queue.slice(0, BATCH);
      queue = queue.slice(BATCH);
      const got = await tries(mine, () => accountPatternApi.batch(ask));
      if (!got) {
        ask.forEach(() => step("failed"));
        continue;
      }
      for (const d of got.docs) await keep(d.id, d.rev, d.doc);
      got.missing.forEach(() => step("here"));
      queue = [...got.later, ...queue];
      await pool(got.single, async (id) => {
        const one = await tries(mine, () => accountPatternApi.get(id));
        if (one) await keep(id, one.rev, one.doc);
        else step("failed");
      });
    }
  })();

  // P3: thumbnails — asked through the service worker, which keeps them (sw-app.js)
  const thumbs = pool(withPreview, async (x) => {
    if (!navigator.serviceWorker?.controller) return step("here");
    const url = accountPatternApi.previewUrl(x.id, x.previewVersion);
    // kept already (each address names its picture's version): here, not fetched again
    if (await thumbKept(url)) return step("here");
    const ok = await tries(mine, async () => ((await fetch(url)).ok ? true : null));
    step(ok ? "fetched" : "failed");
  });

  // P4: pictures — each pattern's (its photo windows and the image behind its chart), then the projects' photos
  const pics = (async () => {
    const owners: { patternId: string | null; ids: string[] }[] = [];
    await pool(list, async (x) => {
      const remote = await tries(mine, () => accountPictureApi.get(x.id).then((r) => r ?? null));
      owners.push({ patternId: x.id, ids: remote ? pictureIdsOf(remote.refs, remote.underlay) : [] });
    });
    await records;
    const photos = [...engine.items("project").values()].map((x) => (x as { image?: string }).image).filter((x): x is string => !!x);
    owners.push({ patternId: null, ids: photos });
    const all = [...new Set(owners.flatMap((o) => o.ids))];
    pictures = all.length;
    set({ total: total() });
    const kept = new Set(photos);
    const missing: string[] = [];
    for (const id of all) {
      if (await localImages.get(id).catch(() => null)) step("here");
      else missing.push(id);
    }
    // (their size from the account's total: the pictures aren't sized one by one)
    const bytes = all.length ? Math.round((manifest.pictures.bytes * missing.length) / all.length) : 0;
    const what = pictureStep({ bytes, metered: metered(), choice: patternBooks.get<PictureChoice>("pictureChoice") });
    if (what !== "download") {
      if (what === "ask") set({ asking: bytes });
      // not now: they come as their patterns are opened (or on Wi-Fi, when the connection changes)
      missing.forEach(() => step("here"));
      return;
    }
    let left = await room(), noRoom = 0;
    await pool(missing, async (id) => {
      if (left <= 0) {
        noRoom++;
        return step("here");
      }
      const blob = await tries(mine, () => accountPictureApi.download(id));
      if (!blob) return step("failed");
      left -= blob.size;
      const put = left >= 0 && (await localImages.put(blob, { kept: kept.has(id) }).then(() => true, () => false));
      if (!put) {
        left = 0;
        noRoom++;
        return step("here");
      }
      step("fetched");
    });
    if (noRoom) {
      set({ noRoom });
      return;
    }
    // the pattern records that name them, as the account has them (the pictures are here: nothing more comes)
    await pool(owners.filter((o) => o.patternId && o.ids.length), (o) => p.pictures?.refresh(o.patternId!) ?? Promise.resolve());
    await localImages.keepOnly?.(photos);
  })();

  await Promise.all([records, docs, thumbs, pics]);
  if (mine !== run) return;
  // the first whole download here, kept per account on this device (a device that had it all before: nothing fetched)
  const first = !failed && fetched > 0 && !patternBooks.get<boolean>(COMPLETE);
  if (!failed) patternBooks.set(COMPLETE, true);
  set({ phase: failed ? "failed" : "done", done: total(), total: total(), failed, fetched, first });
}

export const backfill = {
  get: (): BackfillState => state,
  subscribe(l: () => void): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  /** The installed app opened for `user` (null: closes it). Runs once now, and again when the internet comes back. */
  start(user: string | null, engine: SyncEngine | null) {
    run++;
    current = user && engine ? engine : null;
    if (!current) return set(IDLE);
    this.resume();
  },
  /** The answer about the pictures, kept for this account on this device. */
  choosePictures(choice: PictureChoice) {
    patternBooks.set("pictureChoice", choice);
    set({ asking: undefined });
    this.resume();
  },
  /** Again (back online, Try again): only what isn't here yet is fetched. */
  resume() {
    if (!current) return;
    if (!online()) return set({ phase: state.phase === "done" ? "done" : "paused" });
    const mine = ++run, engine = current;
    void go(mine, engine).catch((e) => {
      if (mine !== run) return;
      // stopped (offline, or the account unreachable): what came stays; it goes on when the internet is back
      set({ phase: e instanceof Stopped ? "paused" : "failed" });
    });
  },
};

if (typeof window !== "undefined") {
  window.addEventListener("online", () => backfill.resume());
  // on Wi-Fi again: what waited for it comes
  connection()?.addEventListener?.("change", () => patternBooks.get("pictureChoice") === "wifi" && !metered() && backfill.resume());
  window.addEventListener("offline", () => {
    if (state.phase === "running") {
      run++;
      set({ phase: "paused" });
    }
  });
}
