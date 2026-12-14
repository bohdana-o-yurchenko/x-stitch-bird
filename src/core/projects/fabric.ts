import { fabricName, type Fabric } from "../fabrics/fabrics";
import type { FabricStash, StashItem } from "../stash/stash";
import { DEFAULT_MARGIN } from "../calculator/fabric";
import type { FabricNeed, Project, ProjectFabric, Source } from "./projects";

/*
 * What a project is stitched on, as rules (premobile §1, §5.1): the cut at another count, a stash piece as the
 * project's fabric, which pieces fit and which come first. Pure — the page and the mobile screens both read these.
 */

const round = (n: number) => Math.round(n * 10) / 10;

/** The cut at another count (stitched size + 2 × margin, cm); a blank has no margin. Old needs without the size: scaled. */
export function cutAt(need: FabricNeed, count: number): { w: number; h: number } {
  if (!(count > 0)) return { w: need.w, h: need.h };
  const margin = need.margin ?? (need.base === "fabric" ? DEFAULT_MARGIN : 0), cell = 25.4 / count / 10;
  if (need.sw !== undefined && need.sh !== undefined) return { w: round(need.sw * cell + 2 * margin), h: round(need.sh * cell + 2 * margin) };
  const k = need.count / count;
  return { w: round((need.w - 2 * margin) * k + 2 * margin), h: round((need.h - 2 * margin) * k + 2 * margin) };
}

/** A piece of this size is big enough for a cut (either way round). */
export const fits = (cut: { w: number; h: number }, p: Pick<FabricStash, "w" | "h">): boolean => (p.w >= cut.w && p.h >= cut.h) || (p.w >= cut.h && p.h >= cut.w);

/** Linen and evenweave of 25 ct or finer can be stitched over two threads (D2): the count is then halved. */
export const canBeOverTwo = (f: Pick<Fabric, "type" | "count">): boolean => f.type !== "aida" && f.count >= 25;

/** A stash piece as the project's fabric: it *is* its fabric (the base and the thickness go). Unknown fabric: keeps the project's. */
export function fabricFromPiece(piece: Pick<FabricStash, "id" | "ref">, f: Fabric | undefined, overTwo: boolean, current?: ProjectFabric): ProjectFabric {
  if (!f) {
    const { ref, name, count } = current ?? {};
    return { from: "stash", piece: piece.id, ...(ref && name ? { ref, name } : {}), ...(count !== undefined ? { count } : {}) };
  }
  return { from: "stash", piece: piece.id, ref: f.id, name: fabricName(f), count: overTwo && canBeOverTwo(f) ? f.count / 2 : f.count };
}

export interface PieceChoices {
  /** Pieces of the project's own fabric. */
  same: FabricStash[];
  /** Another fabric of the same stitches per inch (over one, or over two). */
  sameCount: FabricStash[];
  /** The rest — the floss is recounted. */
  other: FabricStash[];
}

/**
 * The stash's pieces a project could take: free ones (not booked by another project — its own is always in), each big
 * enough at its own count, the smallest that fits first.
 */
export function piecesFor(
  p: Pick<Project, "id" | "fabric">,
  need: FabricNeed,
  stash: readonly StashItem[],
  fabricOf: (ref: string) => Fabric | undefined,
  booked: ReadonlyMap<string, string>,
): PieceChoices {
  const out: PieceChoices = { same: [], sameCount: [], other: [] };
  const mine = p.fabric.ref ?? need.ref, count = p.fabric.count ?? need.count;
  for (const i of stash) {
    if (i.what !== "fabric") continue;
    const by = booked.get(i.id);
    if (by !== undefined && by !== p.id) continue;
    const f = fabricOf(i.ref);
    if (!fits(cutAt(need, f?.count ?? count), i)) continue;
    if (mine && i.ref === mine) out.same.push(i);
    else if (f && (f.count === count || (canBeOverTwo(f) && f.count / 2 === count))) out.sameCount.push(i);
    else out.other.push(i);
  }
  const area = (x: FabricStash) => x.w * x.h;
  for (const g of [out.same, out.sameCount, out.other]) g.sort((a, b) => area(a) - area(b));
  return out;
}

/**
 * The project with another fabric: needs to be worked out again (`needsAt` dropped), the legacy mirror kept right
 * (LEGACY(premobile)). Kit: no piece, no one-off; own: no piece; a piece: fabric only.
 */
export function withFabric(p: Project, next: ProjectFabric): Project {
  const fabric: ProjectFabric = { ...next };
  if (fabric.from !== "stash") delete fabric.piece;
  if (fabric.from !== "own") {
    delete fabric.label;
    delete fabric.state;
  }
  if (fabric.from === "stash") {
    delete fabric.base;
    delete fabric.thickness;
  }
  const out: Project = { ...p, fabric, sources: { ...p.sources, fabric: (fabric.from === "stash" ? "stash" : "kit") as Source } };
  delete out.needsAt;
  return out;
}
