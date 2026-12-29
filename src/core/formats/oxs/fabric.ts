import { cleanSetting, isBaseId } from "../../calculator/fabric";
import { cleanFabricRef } from "../../fabrics/ref";
import { isClear } from "../../pattern/cloth";
import type { Pattern } from "../../pattern/types";

/*
 * What a pattern is stitched on, in this app's own .oxs attribute `xbird_fabric` (SPEC §15.69): OXS itself keeps only a
 * whole count (`stitchesperinch`) and the cloth's colour, so the exact count (12.5 for 25 ct over two), the base, its
 * thickness, the margins, the real fabric from the catalogue and a transparent cloth ride along here — other apps ignore it.
 */

type FabricAttr = Partial<Pick<Pattern, "count" | "base" | "thickness" | "margin" | "fabricRef" | "clearCloth">>;

/** The attribute's JSON for `p`. */
export function fabricAttr(p: Pattern): string {
  const out: FabricAttr = { count: p.count };
  if (p.base && p.base !== "fabric") out.base = p.base;
  if (p.thickness !== undefined) out.thickness = p.thickness;
  if (p.margin !== undefined) out.margin = p.margin;
  if (p.fabricRef) out.fabricRef = { id: p.fabricRef.id, name: p.fabricRef.name };
  if (isClear(p)) out.clearCloth = true;
  return JSON.stringify(out);
}

/** Sets on `p` what the attribute holds; anything broken or out of range is left as the file's plain OXS says. */
export function readFabricAttr(text: string | undefined, p: Pattern) {
  if (!text) return;
  let v: Record<string, unknown>;
  try {
    v = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return;
  }
  if (!v || typeof v !== "object") return;
  if (typeof v.count === "number" && Number.isFinite(v.count) && v.count >= 2 && v.count <= 80) p.count = v.count;
  if (isBaseId(v.base) && v.base !== "fabric") p.base = v.base;
  const thickness = cleanSetting("thickness", v.thickness), margin = cleanSetting("margin", v.margin);
  if (thickness !== undefined) p.thickness = thickness;
  if (margin !== undefined) p.margin = margin;
  // a real fabric is fabric (never a blank)
  const ref = p.base ? undefined : cleanFabricRef(v.fabricRef);
  if (ref) p.fabricRef = ref;
  if (v.clearCloth === true) p.clearCloth = true;
}
