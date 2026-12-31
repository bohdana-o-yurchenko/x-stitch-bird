/*
 * Every name this app keeps in localStorage / sessionStorage, with what it is for (B68 §8.1 R2, §20). Storage is
 * touched only through here (lint): a new key means a new line below, with its class — and there is no class for the
 * person's data, which belongs in the local database. Keys are `xbird.<name>`; the old `stitchwork.<name>` ones are
 * moved over on every load, before anything reads a key (MIGRATE_KEYS_BOOT_SCRIPT, first in the page's <head>).
 *
 * Classes:
 * - boot: read by the inline scripts before the first paint (theme, mode, the signed-in hint)
 * - setting: this device's choices (views, sorts, panel sizes, what's folded)
 * - hint: an item's id to come back to (only a hint: a missing one is ignored)
 * - seen: something shown once (the guide, a tip, What's new)
 * - cache: the account's, kept to show at once (cleared on sign-out)
 * - draft: the working pattern while it fits (the one exception, §20.2)
 * - tab: where this tab was (sessionStorage)
 * - legacy: the person's data or its sync state — leaves for the local database in B68 step B; no new name may be one
 */

export type KeyClass = "boot" | "setting" | "hint" | "seen" | "cache" | "draft" | "tab" | "legacy";

export const PREFIX = "xbird.";
export const OLD_PREFIX = "stitchwork.";

const KEYS = {
  /** The look chosen: one of the ten (core/looks.ts). */
  look: "boot",
  /** The theme of a version before the ten looks: read while `look` isn't there, never written — an open tab of that
   * version still writes it. */
  theme: "boot",
  mode: "boot",
  modes: "boot",
  signedIn: "boot",
  /** Who was signed in last: whose local database to open before the session is known (B68 §19 W1). */
  lastUser: "boot",

  toolbar: "setting",
  sideWidth: "setting",
  panelSections: "setting",
  openSection: "setting",
  sectionHeight: "setting",
  sections: "setting",
  keyView: "setting",
  checks: "setting",
  autofillView: "setting",
  colourMore: "setting",
  checkPage: "setting",
  printOptions: "setting",
  projectMaterials: "setting",
  progressMode: "setting",
  logTime: "setting",
  patternsView: "setting",
  patternsSort: "setting",
  fabricsView: "setting",
  fabricsSort: "setting",
  threadsView: "setting",
  threadsSort: "setting",
  beadsView: "setting",
  beadsSort: "setting",
  projectsView: "setting",
  projectsBy: "setting",
  /** Which groups are closed, page by page (core/closedGroups). */
  closedGroups: "setting",

  fabricsPicked: "hint",
  threadsPicked: "hint",
  beadsPicked: "hint",

  guideSeen: "seen",
  seenVersion: "seen",
  queueIntroSeen: "seen",
  largePhotoOk: "seen",

  access: "cache",
  /** Who was signed in last (id, email, name, role): the account shown while the session can't be reached (offline). */
  lastAccount: "cache",
  /** Whose changes wait on this device for the account (a user id): a session that ended meanwhile asks to sign in again, not to forget them (mobile 1.10). */
  unsent: "cache",

  current: "draft",

  projectsScroll: "tab",
  projectsReturn: "tab",

  /** The preset this device used last: an id to come back to (B68: a hint, not the person's data). */
  lastPreset: "hint",

  accountRevs: "legacy",
  pictureSync: "legacy",
  editedPattern: "legacy",
} as const satisfies Record<string, KeyClass>;

/**
 * Names that held the person's data before the records engine (B68 step B): read once into the local database by
 * the import (editor/sync/adopt.ts), then removed. Nothing writes them any more.
 */
export const RETIRED = ["mySpecials", "mySpecialsSynced", "myPresets", "myPresetsSynced", "readerChecks", "tips"] as const;
export type RetiredName = (typeof RETIRED)[number];
export const retiredKey = (name: RetiredName): string => PREFIX + name;
/** The storage the retired names are read from, by the import alone (null where there's none). */
export const retiredStorage = (): Storage | null => (typeof localStorage === "undefined" ? null : localStorage);

/** Names made of a family and an id: a folded card, a tip seen, an old reference window list. */
const FAMILIES = {
  "fold.": "setting",
  "tipSeen.": "seen",
  "refs.": "legacy",
} as const satisfies Record<string, KeyClass>;

type Family = keyof typeof FAMILIES;
export type KeyName = keyof typeof KEYS | `${Family}${string}`;

/** The class of a name; null when it isn't one of the app's. */
export function keyClass(name: string): KeyClass | null {
  if (Object.hasOwn(KEYS, name)) return KEYS[name as keyof typeof KEYS];
  const family = (Object.keys(FAMILIES) as Family[]).find((f) => name.startsWith(f) && name.length > f.length);
  return family ? FAMILIES[family] : null;
}

/** Every registered name and family, with its class. */
export const registeredKeys = (): [string, KeyClass][] => [...Object.entries(KEYS), ...Object.entries(FAMILIES).map(([f, c]) => [`${f}*`, c] as [string, KeyClass])];

/** Signing out (§20.3): the account's cached keys go; settings stay — they're this device's. */
export function forgetAccountKeys(storage: Storage = localStorage) {
  for (const [name, c] of Object.entries(KEYS)) if (c === "cache") storage.removeItem(PREFIX + name);
  storage.removeItem(PREFIX + "lastUser");
}

/** The service worker's cache of the patterns' thumbnails (B68 §15): the account's, gone on signing out (§20.3). */
export const THUMBS_CACHE = "thumbs-xbird";
/** The installed app's saved copies (B68 §14): this, then the build's version. Never renamed — apps in the wild use it. */
export const CACHE_PREFIX = "xbird-";

/** The stored key of a name. */
export const storageKey = (name: KeyName): string => PREFIX + name;

/** The name of a stored key; null when it isn't the app's. */
export const keyName = (key: string): string | null => (key.startsWith(PREFIX) ? key.slice(PREFIX.length) : null);

function access(store: () => Storage) {
  return {
    get: (name: KeyName): string | null => store().getItem(storageKey(name)),
    set: (name: KeyName, value: string): void => store().setItem(storageKey(name), value),
    remove: (name: KeyName): void => store().removeItem(storageKey(name)),
  };
}

/** localStorage, by name. Throws as localStorage does (blocked storage, a full quota): callers keep their try. */
export const local = access(() => localStorage);
/** sessionStorage, by name. */
export const session = access(() => sessionStorage);

/** The app's keys in localStorage now, by name (tests, the I13 check). */
export function storedNames(storage: Storage = localStorage): string[] {
  const out: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const name = keyName(storage.key(i) ?? "");
    if (name !== null) out.push(name);
  }
  return out;
}

/**
 * Moves every `stitchwork.<name>` key to `xbird.<name>`: copied when the new one isn't there, or when the old value
 * says it was saved later (`savedAt`; a newer twin is never overwritten), then the old one removed. Runs on every load — a tab open from before may still write old keys —
 * and is idempotent. Self-contained (no names from outside): it's also the inline boot script, as its source.
 */
export function migrateKeys(storage: Storage): void {
  const from = "stitchwork.", to = "xbird.";
  const old: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k && k.indexOf(from) === 0 && k.length > from.length) old.push(k);
  }
  for (let i = 0; i < old.length; i++) {
    const k = old[i]!, v = storage.getItem(k), next = to + k.slice(from.length);
    if (v === null) continue;
    const twin = storage.getItem(next);
    if (twin !== null) {
      // …unless the old one says it was saved later (the draft, written by a tab from before the move — B69 M1)
      let later = false;
      try {
        later = JSON.parse(v).savedAt > JSON.parse(twin).savedAt;
      } catch {
        // not that kind of value: the new key's stays
      }
      if (!later) {
        storage.removeItem(k);
        continue;
      }
    }
    // removed first: the new key is shorter, so a full quota has room for it
    storage.removeItem(k);
    try {
      storage.setItem(next, v);
    } catch {
      try {
        storage.setItem(k, v); // no room after all: kept under its old name, moved on a later load
      } catch {
        // nothing more to do
      }
    }
  }
}

/** The first script of every page: moves old keys in both storages before the theme, mode and account scripts read. */
export const MIGRATE_KEYS_BOOT_SCRIPT = `try{var m=(${migrateKeys.toString()});m(localStorage);m(sessionStorage)}catch(e){}`;
