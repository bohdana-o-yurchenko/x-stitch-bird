import { DMC_BY_CODE } from "../catalog/catalog";
import { isFabricType, type Fabric, type Look } from "./fabrics";
import { fields, keepUnknown } from "../items/unknown";
import { CODE, NAME, readBound, storedText, type Writing } from "../text/limits";

/* One's own fabric (SPEC §15.69): any maker, fabric, type and count, and a colour through DMC or of its own. */

const text = (v: unknown, max: number, write: Writing | undefined, key: string): string | null => (typeof v === "string" && v.length <= readBound(max) * 2 ? storedText(v, max, write, key) : null);
export const OWN_FABRIC_PREFIX = "fabric:own-";
const ID = /^fabric:own-[a-z0-9]{4,24}$/;

export function cleanLook(v: unknown): Look | null | undefined {
  if (v === null || v === undefined) return null;
  const l = v as { dmc?: unknown; hex?: unknown };
  if (typeof l.hex === "string" && /^#[0-9A-Fa-f]{6}$/.test(l.hex)) return { hex: l.hex.toUpperCase() };
  if (Array.isArray(l.dmc) && l.dmc.length >= 1 && l.dmc.length <= 3 && l.dmc.every((c) => typeof c === "string" && DMC_BY_CODE.has(c))) return { dmc: [...l.dmc] as string[] };
  return undefined;
}

const OWN_FABRIC_FIELDS = fields("id", "maker", "line", "article", "type", "count", "code", "colourName", "look", "checked", "own", "material");

/** One's own fabric as stored, cleaned; null when it isn't one. Fields of a newer app are kept (B68 §7.5). */
export function cleanOwnFabric(v: unknown, write?: Writing): Fabric | null {
  const f = v as Partial<Record<keyof Fabric, unknown>> | null;
  if (!f || typeof f !== "object" || typeof f.id !== "string" || !ID.test(f.id)) return null;
  const maker = text(f.maker, NAME, write, "maker"), line = text(f.line, NAME, write, "line"), code = text(f.code ?? "", CODE, write, "code"), colourName = text(f.colourName ?? "", NAME, write, "colourName"), look = cleanLook(f.look);
  const count = typeof f.count === "number" && f.count >= 5 && f.count <= 60 ? Math.round(f.count * 10) / 10 : null;
  if (!maker || !line || code === null || colourName === null || look === undefined || !count || !isFabricType(f.type)) return null;
  return keepUnknown(f, { id: f.id, maker, line, type: f.type, count, code, colourName, look, checked: false, own: true }, OWN_FABRIC_FIELDS);
}

export const newOwnFabricId = () => `${OWN_FABRIC_PREFIX}${Math.random().toString(36).slice(2, 10)}`;
