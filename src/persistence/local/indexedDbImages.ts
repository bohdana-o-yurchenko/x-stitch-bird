import type { ImageRepository } from "../ports";
import { dataUrlToBlob, imageId, isDataUrl } from "../blobs";
import { run } from "./indexedDb";

interface StoredImage {
  blob: Blob;
  created: number;
  /** A project's photo, downloaded for offline (B68 §15): nothing in the pattern records names it. */
  kept?: boolean;
  /** Added here and not in the account yet (offline): never collected, sent when it can be (mobile plan 1.3). */
  pending?: boolean;
}

/** Pictures saved within this window are never collected: their record may not be saved yet. */
const GRACE_MS = 60 * 60_000;

export const indexedDbImageRepository: ImageRepository = {
  async put(blob, o) {
    const id = await imageId(blob);
    const existing = await run<StoredImage>("images", "readonly", (s) => s.get(id));
    if (!existing) await run("images", "readwrite", (s) => s.put({ blob, created: Date.now(), ...(o?.kept ? { kept: true } : {}), ...(o?.pending ? { pending: true } : {}) } satisfies StoredImage, id));
    else if ((o?.kept && !existing.kept) || (o?.pending && !existing.pending))
      await run("images", "readwrite", (s) => s.put({ ...existing, ...(o.kept ? { kept: true } : {}), ...(o.pending ? { pending: true } : {}) } satisfies StoredImage, id));
    return id;
  },
  async pending() {
    const keys = ((await run<IDBValidKey[]>("images", "readonly", (s) => s.getAllKeys())) ?? []) as string[];
    const out: string[] = [];
    for (const id of keys) if ((await run<StoredImage>("images", "readonly", (s) => s.get(id)))?.pending) out.push(id);
    return out;
  },
  async sent(id) {
    const img = await run<StoredImage>("images", "readonly", (s) => s.get(id));
    if (img?.pending) await run("images", "readwrite", (s) => s.put({ blob: img.blob, created: img.created, ...(img.kept ? { kept: true } : {}) } satisfies StoredImage, id));
  },
  async keepOnly(ids) {
    const keep = new Set(ids);
    const keys = ((await run<IDBValidKey[]>("images", "readonly", (s) => s.getAllKeys())) ?? []) as string[];
    for (const id of keys) {
      if (keep.has(id)) continue;
      const img = await run<StoredImage>("images", "readonly", (s) => s.get(id));
      if (img?.kept) await run("images", "readwrite", (s) => s.put({ blob: img.blob, created: img.created, ...(img.pending ? { pending: true } : {}) } satisfies StoredImage, id));
    }
  },
  async get(id) {
    return (await run<StoredImage>("images", "readonly", (s) => s.get(id)).catch(() => undefined))?.blob ?? null;
  },
  async collectGarbage(keep) {
    const used = new Set<string>();
    collectIds(keep, used);
    for (const store of ["refs", "underlays"] as const) {
      const all = (await run<unknown[]>(store, "readonly", (s) => s.getAll())) ?? [];
      collectIds(all, used);
    }
    const keys = ((await run<IDBValidKey[]>("images", "readonly", (s) => s.getAllKeys())) ?? []) as string[];
    const now = Date.now();
    for (const id of keys) {
      if (used.has(id)) continue;
      const img = await run<StoredImage>("images", "readonly", (s) => s.get(id));
      if (img && !img.kept && !img.pending && now - img.created > GRACE_MS) await run("images", "readwrite", (s) => s.delete(id));
    }
  },
};

/** Every image id mentioned anywhere in stored records (strings starting with "img:"). */
function collectIds(v: unknown, into: Set<string>) {
  if (typeof v === "string") {
    if (v.startsWith("img:")) into.add(v);
  } else if (Array.isArray(v)) v.forEach((x) => collectIds(x, into));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => collectIds(x, into));
}

/** A data URL from older storage, moved into the image store; ids and nulls pass through. */
export async function storeIfDataUrl(v: unknown): Promise<string | null> {
  if (isDataUrl(v)) return indexedDbImageRepository.put(dataUrlToBlob(v));
  return typeof v === "string" && v ? v : null;
}
