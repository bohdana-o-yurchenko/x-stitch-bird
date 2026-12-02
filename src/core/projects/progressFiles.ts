import { parseXml } from "../formats/oxs/xml";

/*
 * Progress kept by a stitching app (SPEC §15.81), read into a project: what was stitched, when — a day's crosses for
 * each day — and what the file says of the chart. Neither app's file holds the chart's colours or its total: those
 * come from the chart itself, when it's added.
 *
 * Хрестики (.opgz): gzipped XML, `<chart_progress>` — the chart's properties (title, author, size, count) and every
 * stitch done, with when (`stitched_time`, the stitcher's local time).
 * Pattern Keeper (.pk_progress): MessagePack — ["PatternKeeperAndroid", "chart_progress", 1, [2, <chart id>, [..],
 * <cells>, {..}, {..}]], a cell per chart square (row by row): null, or [<when: a timestamp>, <flag>].
 */

export interface ImportedProgress {
  app: "xrestyky" | "patternKeeper";
  /** The chart's name: its title (Хрестики), else the file's name. */
  name: string;
  /** Who made the chart (Хрестики's author). */
  author?: string;
  w?: number;
  h?: number;
  /** Stitches per inch. */
  count?: number;
  /** Crosses done each day, oldest first. */
  days: { day: string; stitches: number }[];
  /** Crosses done in all. */
  stitched: number;
  /** Also done (Хрестики): backstitch lines, beads and knots. */
  backstitches?: number;
  objects?: number;
}

/** A local calendar day of a time (ms). */
export const localDay = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const DAY = /^\d{4}-\d{2}-\d{2}/;
const byDay = (days: Map<string, number>) => [...days].sort(([a], [b]) => a.localeCompare(b)).map(([day, stitches]) => ({ day, stitches }));
const count = (days: Map<string, number>, day: string | undefined) => {
  if (day && DAY.test(day)) days.set(day.slice(0, 10), (days.get(day.slice(0, 10)) ?? 0) + 1);
};

export class ProgressFileError extends Error {}

/** Хрестики's progress (the XML, ungzipped). */
export function readXrestykyProgress(text: string): ImportedProgress {
  const els = parseXml(text);
  if (!els.some((e) => e.name === "chart_progress")) throw new ProgressFileError("not a Хрестики progress file");
  const pr = els.find((e) => e.name === "properties")?.attrs ?? {};
  const days = new Map<string, number>();
  let stitched = 0, backstitches = 0, objects = 0;
  for (const e of els) {
    const parent = e.path[e.path.length - 1];
    if (e.name === "stitch" && (parent === "fullstitches" || parent === "partstitches")) {
      stitched++;
      count(days, e.attrs.stitched_time);
    } else if (e.name === "backstitch") backstitches++;
    else if (e.name === "object") objects++;
  }
  const num = (v: string | undefined) => (v && Number(v) > 0 ? Number(v) : undefined);
  const w = num(pr.chartwidth), h = num(pr.chartheight), c = num(pr.stitchesperinch);
  return {
    app: "xrestyky",
    name: (pr.charttitle ?? "").trim(),
    ...(pr.author?.trim() ? { author: pr.author.trim() } : {}),
    ...(w ? { w } : {}),
    ...(h ? { h } : {}),
    ...(c ? { count: c } : {}),
    days: byDay(days),
    stitched,
    backstitches,
    objects,
  };
}

// ——— MessagePack, as much as Pattern Keeper's file uses ———

/** A MessagePack extension value: its type and bytes. */
class Ext {
  constructor(readonly ext: number, readonly data: Uint8Array) {}
}
type Packed = null | boolean | number | string | Uint8Array | Packed[] | { [k: string]: Packed } | Ext;

function unpack(b: Uint8Array): Packed {
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let i = 0;
  const bytes = (n: number) => {
    if (i + n > b.length) throw new ProgressFileError("cut short");
    const out = b.subarray(i, i + n);
    i += n;
    return out;
  };
  const uint = (n: number) => {
    let v = 0;
    for (const x of bytes(n)) v = v * 256 + x;
    return v;
  };
  const text = (n: number) => new TextDecoder().decode(bytes(n));
  const list = (n: number): Packed[] => Array.from({ length: n }, () => one());
  const map = (n: number) => {
    const out: Record<string, Packed> = {};
    for (let k = 0; k < n; k++) out[String(one())] = one();
    return out;
  };
  const one = (): Packed => {
    const t = uint(1);
    if (t <= 0x7f) return t;
    if (t >= 0xe0) return t - 256;
    if (t <= 0x8f) return map(t & 0x0f);
    if (t <= 0x9f) return list(t & 0x0f);
    if (t <= 0xbf) return text(t & 0x1f);
    switch (t) {
      case 0xc0: return null;
      case 0xc2: return false;
      case 0xc3: return true;
      case 0xc4: return bytes(uint(1));
      case 0xc5: return bytes(uint(2));
      case 0xc6: return bytes(uint(4));
      case 0xc7: { const n = uint(1); return new Ext(view.getInt8(i++), bytes(n)); }
      case 0xc8: { const n = uint(2); return new Ext(view.getInt8(i++), bytes(n)); }
      case 0xc9: { const n = uint(4); return new Ext(view.getInt8(i++), bytes(n)); }
      case 0xca: { const v = view.getFloat32(i); i += 4; return v; }
      case 0xcb: { const v = view.getFloat64(i); i += 8; return v; }
      case 0xcc: return uint(1);
      case 0xcd: return uint(2);
      case 0xce: return uint(4);
      case 0xcf: return uint(8);
      case 0xd0: return view.getInt8(i++);
      case 0xd1: { const v = view.getInt16(i); i += 2; return v; }
      case 0xd2: { const v = view.getInt32(i); i += 4; return v; }
      case 0xd3: { const v = Number(view.getBigInt64(i)); i += 8; return v; }
      case 0xd4: case 0xd5: case 0xd6: case 0xd7: case 0xd8: {
        const ext = view.getInt8(i++);
        return new Ext(ext, bytes({ 0xd4: 1, 0xd5: 2, 0xd6: 4, 0xd7: 8, 0xd8: 16 }[t]!));
      }
      case 0xd9: return text(uint(1));
      case 0xda: return text(uint(2));
      case 0xdb: return text(uint(4));
      case 0xdc: return list(uint(2));
      case 0xdd: return list(uint(4));
      case 0xde: return map(uint(2));
      case 0xdf: return map(uint(4));
    }
    throw new ProgressFileError(`unknown byte ${t}`);
  };
  return one();
}

/** A MessagePack timestamp (extension -1), as ms. */
function timeOf(v: Packed): number | null {
  if (!(v instanceof Ext) || v.ext !== -1) return null;
  const d = new DataView(v.data.buffer, v.data.byteOffset, v.data.byteLength);
  if (v.data.length === 4) return d.getUint32(0) * 1000;
  if (v.data.length === 8) {
    // 30 bits of nanoseconds, 34 of seconds
    const hi = d.getUint32(0), lo = d.getUint32(4);
    return ((hi & 0x3) * 2 ** 32 + lo) * 1000 + Math.floor((hi >>> 2) / 1e6);
  }
  if (v.data.length === 12) return Number(d.getBigInt64(4)) * 1000 + Math.floor(d.getUint32(0) / 1e6);
  return null;
}

/** Pattern Keeper's progress; `fileName` names it ("Chart_261202-1524.pk_progress" → "Chart"). */
export function readKeeperProgress(bytes: Uint8Array, fileName: string, dayOf: (ms: number) => string = localDay): ImportedProgress {
  const root = unpack(bytes);
  if (!Array.isArray(root) || root[0] !== "PatternKeeperAndroid" || root[1] !== "chart_progress" || !Array.isArray(root[3])) throw new ProgressFileError("not a Pattern Keeper progress file");
  const cells = (root[3] as Packed[])[3];
  if (!Array.isArray(cells)) throw new ProgressFileError("no cells");
  const days = new Map<string, number>();
  let stitched = 0;
  for (const c of cells) {
    if (!Array.isArray(c)) continue;
    stitched++;
    const ms = timeOf(c[0] ?? null);
    if (ms !== null) count(days, dayOf(ms));
  }
  // Pattern Keeper names its saves "<chart>_<yymmdd>-<hhmm>"
  const name = fileName.replace(/\.[^.]+$/, "").replace(/_\d{6}-\d{4}$/, "").replace(/[_-]+/g, " ").trim();
  return { app: "patternKeeper", name, days: byDay(days), stitched };
}
