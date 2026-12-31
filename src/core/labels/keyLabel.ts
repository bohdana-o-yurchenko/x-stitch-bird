import { brandCode, ORGANIZER } from "../catalog/catalog";
import { blendStrands, resolveColor } from "../pattern/resolve";
import { entryKind } from "../entryKinds/registry";
import type { EntryKindId, KeyEntry, KeyIndex, Pattern, StitchTypeId } from "../pattern/types";
import type { ColorEntry } from "../color/colorEntry";
import { isBuiltInSpecial, specialDef } from "../specials/specials";

/** Translation function: message key + values → text. The UI passes next-intl's `t`. */
export type Translate = (key: string, values?: Record<string, string | number>) => string;

/** A key entry's label as data; turned into text by `formatLabel` (SPEC §3.4). */
export interface LabelData {
  kind: EntryKindId;
  title: string;
  /** Title is a blend code, shown as "Blend …". */
  blend: boolean;
  name: string;
  strands: number | null;
  stitch: StitchTypeId | null;
  beadName?: string;
  series?: string;
  wraps?: number;
  /** A special stitch: a built-in one's message key (`specials.smyrna1`), or one's own name. */
  special?: { key: string } | { name: string };
}

export function labelData(e: KeyEntry, c: ColorEntry | undefined): LabelData {
  const base = { kind: e.t, name: c?.name ?? "?", strands: e.n ?? null, stitch: null, blend: false };
  if (!c) return { ...base, title: "?" };
  // a numbered organizer's blend: floss as bare numbers, beads as "Bead N"
  if (e.t !== "bead" && c.isBlend && c.parts?.some((q) => q.entry.brand === ORGANIZER)) {
    const title = c.parts.map((q) => brandCode(q.entry)).join("+");
    const floss = entryKind(e.t).floss;
    if (floss === "lines") return { ...base, title };
    if (floss === "points") return { ...base, title, wraps: e.wraps };
    return { ...base, title, stitch: e.st ?? "full", strands: blendStrands(c) || null };
  }
  if (e.t === "bead") return { ...base, strands: null, title: brandCode(c), series: c.series, stitch: e.st === "point" ? "point" : null };
  if (e.t === "combo")
    return { ...base, title: `${brandCode(c.thread)} + ${brandCode(c.bead)}`, stitch: e.st ?? "full", beadName: c.bead?.name, name: c.thread?.name ?? "?" };
  const blend = !!c.isBlend;
  const title = blend ? c.code : brandCode(c);
  // lines (backstitch, special stitches) and points (knots) have no stitch of their own; a knot has its wraps
  const floss = entryKind(e.t).floss;
  if (floss === "lines") return { ...base, title, blend };
  if (floss === "points") return { ...base, title, blend, wraps: e.wraps };
  return { ...base, title, blend, stitch: e.st ?? "full", strands: blend ? blendStrands(c) || null : e.n ?? null };
}

/** How a special stitch is named in a label: a built-in one by its message, one's own by the name given it. */
export const specialLabel = (p: Pick<Pattern, "specialDefs">, id: string | undefined): LabelData["special"] =>
  !id ? undefined : isBuiltInSpecial(id) ? { key: `specials.${id}` } : { name: specialDef(p, id)?.name || "" };

export const keyLabelData = (p: Pattern, e: KeyEntry): LabelData => {
  const d = labelData(e, resolveColor(p, e.src)), special = e.t === "special" ? specialLabel(p, e.special) : undefined;
  return special ? { ...d, special } : d;
};

/** What a label is made of, apart: a row of the key and the "Drawing with" card put the stitch first and cut only the name. */
export interface LabelParts {
  title: string;
  /** How it is stitched: "half cross ╱", "backstitch", "Rhodes stitch"; empty when its colour is gone. */
  type: string;
  /** Nothing in `type` that its kind's name (the key's group) doesn't say. */
  plain: boolean;
  strands: string;
  name: string;
}

export function labelParts(d: LabelData, t: Translate): LabelParts {
  const stitch = d.stitch ? t(`stitches.${d.stitch}`) : "";
  const base = { title: formatLabel(d, t).title, strands: d.strands && !d.blend ? t("label.strands", { n: d.strands }) : "", name: d.name };
  switch (d.kind) {
    case "bead":
      return { ...base, type: [d.series ? t("label.beadSeries", { series: d.series }) : t("label.bead"), stitch].filter(Boolean).join(", "), plain: !stitch };
    case "combo":
      return { ...base, type: stitch, plain: d.stitch === "full", name: t("label.withBead", { name: d.beadName ?? "?" }) };
    case "back":
      return { ...base, type: t("label.backstitch"), plain: true };
    case "special":
      return { ...base, type: !d.special ? t("label.special") : "key" in d.special ? t(d.special.key) : d.special.name || t("specials.own"), plain: !d.special };
    case "knot":
      return { ...base, type: d.wraps ? t("label.knotWraps", { wraps: d.wraps }) : t("label.knot"), plain: !d.wraps };
    default:
      return { ...base, type: stitch, plain: d.stitch === "full" || !d.stitch };
  }
}

/** A row of the key: `type` only where it tells something (SPEC §7.1). */
export type KeyRowLabel = Omit<LabelParts, "plain">;

/**
 * The rows' labels. A key of one type never says it; under its kind's heading (`grouped`) a row says only what the
 * heading doesn't: a half cross, which special stitch, a knot's wraps.
 */
export function keyRowLabels(p: Pattern, t: Translate): (k: KeyIndex, grouped: boolean) => KeyRowLabel {
  const parts = p.key.map((e) => (e ? labelParts(keyLabelData(p, e), t) : null));
  const mixed = new Set(parts.flatMap((q) => (q ? [q.type] : []))).size > 1;
  return (k, grouped) => {
    const q = parts[k];
    if (!q) return { title: "?", type: "", strands: "", name: "" };
    return { title: q.title, type: mixed && !(grouped && q.plain) ? q.type : "", strands: q.strands, name: q.name };
  };
}

export function formatLabel(d: LabelData, t: Translate, join = " · "): { title: string; sub: string } {
  const title = d.blend ? t("label.blendTitle", { code: d.title }) : d.title;
  const strands = d.strands ? t("label.strands", { n: d.strands }) : null;
  const stitch = d.stitch ? t(`stitches.${d.stitch}`) : null;
  const parts: (string | null)[] = [d.name];
  switch (d.kind) {
    case "bead":
      parts.push(d.series ? t("label.beadSeries", { series: d.series }) : t("label.bead"), stitch);
      break;
    case "combo":
      parts.splice(0, 1, strands, stitch, t("label.withBead", { name: d.beadName ?? "?" }));
      break;
    case "back":
      parts.push(d.blend ? null : strands, t("label.backstitch"));
      break;
    case "special":
      parts.push(d.blend ? null : strands, !d.special ? t("label.special") : "key" in d.special ? t(d.special.key) : d.special.name || t("specials.own"));
      break;
    case "knot":
      parts.push(d.blend ? null : strands, d.wraps ? t("label.knotWraps", { wraps: d.wraps }) : t("label.knot"));
      break;
    default:
      parts.push(d.blend ? null : strands, stitch);
  }
  return { title, sub: parts.filter(Boolean).join(join) };
}
