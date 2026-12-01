import { DMC_BY_CODE } from "../catalog/catalog";
import { isFabricType, type Fabric, type Look } from "./fabrics";

/* One's own fabric (SPEC §15.69): any maker, article, count, material, and a colour through DMC or of its own. */

const TEXT = 80;
const text = (v: unknown, max = TEXT): string | null => (typeof v === "string" && v.length <= max * 2 ? v.trim().slice(0, max) : null);
export const OWN_FABRIC_PREFIX = "fabric:own-";
const ID = /^fabric:own-[a-z0-9]{4,24}$/;

export function cleanLook(v: unknown): Look | null | undefined {
  if (v === null || v === undefined) return null;
  const l = v as { dmc?: unknown; hex?: unknown };
  if (typeof l.hex === "string" && /^#[0-9A-Fa-f]{6}$/.test(l.hex)) return { hex: l.hex.toUpperCase() };
  if (Array.isArray(l.dmc) && l.dmc.length >= 1 && l.dmc.length <= 3 && l.dmc.every((c) => typeof c === "string" && DMC_BY_CODE.has(c))) return { dmc: [...l.dmc] as string[] };
  return undefined;
}

/** One's own fabric as stored, cleaned; null when it isn't one. */
export function cleanOwnFabric(v: unknown): Fabric | null {
  const f = v as Partial<Record<keyof Fabric, unknown>> | null;
  if (!f || typeof f !== "object" || typeof f.id !== "string" || !ID.test(f.id)) return null;
  const maker = text(f.maker), line = text(f.line), material = text(f.material ?? ""), code = text(f.code ?? "", 30), colourName = text(f.colourName ?? ""), look = cleanLook(f.look);
  const count = typeof f.count === "number" && f.count >= 5 && f.count <= 60 ? Math.round(f.count * 10) / 10 : null;
  if (!maker || !line || material === null || code === null || colourName === null || look === undefined || !count || !isFabricType(f.type)) return null;
  return { id: f.id, maker, line, type: f.type, count, material, code, colourName, look, checked: false, own: true, ...(typeof f.article === "string" && f.article.trim() ? { article: f.article.trim().slice(0, 30) } : {}) };
}

export const newOwnFabricId = () => `${OWN_FABRIC_PREFIX}${Math.random().toString(36).slice(2, 10)}`;
