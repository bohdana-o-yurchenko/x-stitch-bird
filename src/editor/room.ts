import { PLAN_LIMITS, type Plan } from "@/core/access/access";
import { canAddBytes, canAddPattern, type Room, type RoomCheck } from "@/core/access/room";
import { account, accountList, accountRevs, accountUsageApi, localImages, localPatterns, patternBooks, patternEvents, patternsReady, roomLedger, type AccountUsage } from "@/persistence";

/*
 * The account's room as this device knows it (SPEC §15.35, quick wins QW5): the last reading of the account, kept on
 * the device, plus what this device added since and the account doesn't have yet — new patterns waiting to go up,
 * pictures on their way. Known at once on every page, online or offline, and what every "is there room?" asks. The
 * account checks again on every upload; this is what stops a person before anything is made.
 */

/** The account's reading, kept on this device: when it was taken. */
type Reading = AccountUsage & { at: number };

export interface RoomNow extends Room {
  /** The patterns the account has, as last known (`patterns` adds the new ones on their way). */
  inAccount: number;
  /** New patterns here, not in the account yet. */
  waiting: number;
  /** Of the space: what patterns use, what only projects use (as last read). */
  references?: number;
  projectFiles?: number;
  plan: Plan;
  /** When the account was last read (null: never on this device). */
  checked: number | null;
  /** Counted on this device: offline, or never read here. */
  local: boolean;
  /** The last try to read the account failed (offline, or it didn't answer). */
  readFailed: boolean;
}

let now: RoomNow | null = null;
let readFailed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const online = () => typeof navigator === "undefined" || navigator.onLine;

/** Worked out from what this device keeps (no network). Null: signed out. */
export async function computeRoom(): Promise<RoomNow | null> {
  if (!account.signedIn) return null;
  await patternsReady();
  const reading = patternBooks.get<Reading>("accountUsage");
  const plan: Plan = reading?.plan ?? "free";
  const limits = PLAN_LIMITS[plan];
  const list = accountList.get(), revs = accountRevs.all();
  const mine = await localPatterns.list().catch(() => []);
  // new here and never taken by the account: each takes a place once it goes up
  const waiting = mine.filter((p) => !list?.[p.id] && revs[p.id]?.pending && revs[p.id]?.rev == null).length;
  const inAccount = list ? Object.keys(list).length : (reading?.patterns ?? 0);
  return {
    inAccount,
    waiting,
    patterns: inAccount + waiting,
    maxPatterns: reading?.maxPatterns ?? limits.patterns,
    bytes: (reading?.photos ?? 0) + roomLedger.pending(reading?.at ?? 0),
    maxBytes: reading?.maxPhotos ?? limits.photos,
    ...(reading?.references !== undefined && { references: reading.references }),
    ...(reading?.projectFiles !== undefined && { projectFiles: reading.projectFiles }),
    plan,
    checked: reading?.at ?? null,
    local: !reading || !online(),
    readFailed: readFailed || !online(),
  };
}

async function update() {
  const next = await computeRoom().catch(() => null);
  if (JSON.stringify(next) === JSON.stringify(now)) return;
  now = next;
  emit();
}

let reading: Promise<void> | null = null;
let readAt = 0;
const AGAIN_MS = 5_000;

/** Reads the account again (online), keeps the reading here, and works the room out anew. */
async function read(): Promise<void> {
  // signed out in between (the session not known yet on this page): nothing to read, and nothing failed
  if (!account.signedIn) return update();
  if (!online()) {
    readFailed = true;
    return update();
  }
  const at = Date.now();
  // a fresh answer: one taken before an upload would count the upload twice, or not at all
  accountUsageApi.forget();
  const u = await accountUsageApi.get();
  if (!account.signedIn) return update();
  readFailed = !u;
  if (u) {
    // the books are loaded with the database, replacing what's in memory: a reading kept before they are would be lost
    await patternsReady();
    patternBooks.set("accountUsage", { ...u, at } satisfies Reading);
    // pictures the reading has now, and ones added here then dropped (never kept: nothing to send)
    const on = roomLedger.entries().filter((e) => !e.uploaded);
    const here = new Set<string>();
    for (const e of on) if (await localImages.get(e.id).catch(() => null)) here.add(e.id);
    roomLedger.settle(at, (id) => !here.has(id));
  }
  await update();
}

let watching = false;
function watch() {
  if (watching || typeof window === "undefined") return;
  watching = true;
  roomLedger.subscribe(() => void update());
  patternEvents.subscribe(() => void update());
  window.addEventListener("online", () => void room.refresh());
  window.addEventListener("offline", () => void update());
}

export const room = {
  /** The room now (null: signed out, or not worked out yet). */
  get: (): RoomNow | null => now,
  subscribe(l: () => void) {
    watch();
    listeners.add(l);
    return () => void listeners.delete(l);
  },
  /**
   * Works it out from this device at once, then reads the account (online; not again within a few seconds unless
   * `force`). `signedIn`: the session says so (asked before a library has been told).
   */
  refresh(signedIn = false, force = false): Promise<void> {
    if (signedIn) account.signedIn = true;
    watch();
    void update();
    if (reading) return reading;
    // a read that failed (or never happened) is tried again at once
    if (!force && !readFailed && now?.checked && Date.now() - readAt < AGAIN_MS) return update();
    readAt = Date.now();
    reading = read().finally(() => (reading = null));
    return reading;
  },
  /** Signed out: the next account starts from its own (its reading is in its own database). */
  forget() {
    now = null;
    readAt = 0;
    emit();
  },
};

/** Is there room for one more pattern in the account? Signed out: always (nothing is limited). */
export async function checkPattern(): Promise<RoomCheck> {
  const r = await computeRoom().catch(() => null);
  return r ? canAddPattern(r) : { ok: true };
}

/** Is there room for `size` more bytes? A picture the account (or this device's count) has already takes none. */
export async function checkBytes(size: number, id?: string): Promise<RoomCheck> {
  const r = await computeRoom().catch(() => null);
  if (!r) return { ok: true };
  if (id && roomLedger.entries().some((e) => e.id === id)) return { ok: true };
  return canAddBytes(r, size);
}

/** A picture kept here for the account: counted until a reading of the account has it. */
export function notePicture(id: string, size: number) {
  if (!account.signedIn) return;
  roomLedger.add(id, size);
}
