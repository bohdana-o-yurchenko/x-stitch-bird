import { INBOX_DB, INBOX_STORE, isExpired, type ShareEntry } from "@/core/inbox/inbox";

/*
 * The inbox port (mobile plan 2.8): what was shared to the app, taken once. The service worker fills it; the screens
 * only ever `take`. A native shell (Capacitor, later) would fill the same database from an intent, and nothing above
 * this file changes.
 */

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(INBOX_DB, 1);
    // the worker may not have made it yet (nothing was ever shared): made here the same way
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(INBOX_STORE)) r.result.createObjectStore(INBOX_STORE, { keyPath: "id" });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

const done = (tx: IDBTransaction) => new Promise<void>((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onerror = tx.onabort = () => reject(tx.error);
});

/** The files of one entry — and the entry is gone. Empty when there is none (taken already, or too old). */
export async function take(id: string): Promise<File[]> {
  const db = await open();
  try {
    const tx = db.transaction(INBOX_STORE, "readwrite");
    const store = tx.objectStore(INBOX_STORE);
    const entry = await new Promise<ShareEntry | undefined>((resolve, reject) => {
      const r = store.get(id);
      r.onsuccess = () => resolve(r.result as ShareEntry | undefined);
      r.onerror = () => reject(r.error);
    });
    store.delete(id);
    await done(tx);
    if (!entry || isExpired(entry, Date.now())) return [];
    return entry.files.map((f) => new File([f.blob], f.name, { type: f.type }));
  } finally {
    db.close();
  }
}

/** Entries over a day old go. */
export async function sweep(now = Date.now()): Promise<void> {
  const db = await open();
  try {
    const tx = db.transaction(INBOX_STORE, "readwrite");
    const store = tx.objectStore(INBOX_STORE);
    const all = await new Promise<ShareEntry[]>((resolve, reject) => {
      const r = store.getAll();
      r.onsuccess = () => resolve(r.result as ShareEntry[]);
      r.onerror = () => reject(r.error);
    });
    for (const e of all) if (isExpired(e, now)) store.delete(e.id);
    await done(tx);
  } finally {
    db.close();
  }
}
