import { describe, expect, it } from "vitest";
import { ProgressFileError, readKeeperProgress, readXrestykyProgress } from "./progressFiles";

const XRESTYKY = `<?xml version="1.0" encoding="UTF-8" ?>
<chart_progress xmlns="http://xrestyky.com/2025/chart_progress">
  <properties software="Хрестики" chartheight="59" chartwidth="44" charttitle="Серце надії" author="Наталя" stitchesperinch="14"/>
  <palette><palette_item index="1" number="#1" name="прогрес #1"/></palette>
  <fullstitches>
    <stitch x="1" y="21" palindex="1" stitched_time="2026-10-21T20:10:05.626375"/>
    <stitch x="1" y="22" palindex="1" stitched_time="2026-10-12T23:52:16.737450"/>
    <stitch x="1" y="23" palindex="1" stitched_time="2026-10-21T08:00:00"/>
  </fullstitches>
  <partstitches><stitch x="3" y="3" palindex="1" stitched_time="2026-10-12T10:00:00"/></partstitches>
  <backstitches><backstitch x1="1" x2="2" y1="1" y2="1" palindex="1" objecttype="backstitch" stitched_time="2026-11-27T23:54:04"/></backstitches>
  <ornaments_inc_knots_and_beads><object x1="1.5" y1="1.5" palindex="1" objecttype="bead" stitched_time="2026-11-29T17:06:38"/></ornaments_inc_knots_and_beads>
</chart_progress>`;

/** Pattern Keeper's file, made by hand: [app, "chart_progress", 1, [2, id, [], cells, {}, {}]]. */
function keeperFile(cells: (number | null)[]): Uint8Array {
  const out: number[] = [];
  const str = (s: string) => {
    const b = [...new TextEncoder().encode(s)];
    out.push(0xa0 | b.length, ...b);
  };
  out.push(0x94);
  str("PatternKeeperAndroid");
  str("chart_progress");
  out.push(0x01, 0x96, 0x02);
  str("1e653e79");
  out.push(0x90, 0xdc, cells.length >> 8, cells.length & 0xff);
  for (const c of cells) {
    if (c === null) out.push(0xc0);
    // [timestamp (ext -1, 4 bytes of seconds), true]
    else out.push(0x92, 0xd6, 0xff, (c >>> 24) & 0xff, (c >>> 16) & 0xff, (c >>> 8) & 0xff, c & 0xff, 0xc3);
  }
  out.push(0x80, 0x80);
  return new Uint8Array(out);
}

describe("progress from stitching apps (SPEC §15.81)", () => {
  it("Хрестики: the chart's title, author, size, count; crosses (full and part) by the local day; backstitch and beads apart", () => {
    const p = readXrestykyProgress(XRESTYKY);
    expect(p).toMatchObject({ app: "xrestyky", name: "Серце надії", author: "Наталя", w: 44, h: 59, count: 14, stitched: 4, backstitches: 1, objects: 1 });
    expect(p.days).toEqual([{ day: "2026-10-12", stitches: 2 }, { day: "2026-10-21", stitches: 2 }]);
    expect(() => readXrestykyProgress("<chart><properties/></chart>")).toThrow(ProgressFileError);
  });

  it("Pattern Keeper: the stitched cells by day, the name from the file's", () => {
    const day1 = Date.UTC(2025, 11, 20, 12) / 1000, day2 = Date.UTC(2025, 11, 21, 12) / 1000;
    const p = readKeeperProgress(keeperFile([null, day1, day1, null, day2]), "StardewSampler-WINTER_261202-1524.pk_progress", (ms) => new Date(ms).toISOString().slice(0, 10));
    expect(p).toMatchObject({ app: "patternKeeper", name: "StardewSampler WINTER", stitched: 3 });
    expect(p.days).toEqual([{ day: "2025-12-20", stitches: 2 }, { day: "2025-12-21", stitches: 1 }]);
    expect(() => readKeeperProgress(new Uint8Array([0x91, 0x01]), "x.pk_progress")).toThrow(ProgressFileError);
  });
});
