import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * I7 (B68 §16.1): old files keep opening. These fixtures were written by older apps — the old single-file one, v1,
 * v1.3.0 — and are the proof that a reader still takes them. They must never be regenerated or edited: a changed
 * checksum here means one was, and the tests reading it no longer prove anything about old files.
 */

const FROZEN: [file: string, sha256: string][] = [
  ["1.json", "5704941642513e99871e67e0baf3a04cc753934763095a6daa2412ba23cbce72"],
  ["1.oxs", "ab46947e51f32b053fc17d7db2235e68ac3b414c0dfba4950d16543f3ad7994a"],
  ["xbird-v1.xbird", "15a5ded61d49486e64813387503aa88752c2197c22f728102b18acd113f4560a"],
  ["xbird-v1.3.0.xbird", "1ff6a83b692976d28381b09de0f9f5b097ba9af99b5378ec7f55b859d59d0270"],
  ["legacy/csvFrom1json.csv", "9f5babb094fbe36c260c7c1e4277f8775c09c9fd7cc2585422c5c6a807905a01"],
  ["legacy/findBlendsTeal.json", "2cb2a9af68b6ac6786ed06223478fdfa92d6a9b8675825cc05744903aa223731"],
  ["legacy/labels1json.json", "e48ac0a1cb4c4d7af2273b960674875fbeda2dd5d961e4c7bd4076cd9732f965"],
  ["legacy/oxsFrom1json.oxs", "7611b7741a840ef2e554ce642a5f4f09211a37e6a4592f60a97104c5db60519a"],
  ["legacy/oxsReport.json", "12ae32cb1ec02d01eda3581b127c1fee3b0dc53572ed6baf239721a03d82e126"],
  ["legacy/serialize1json.json", "1a851d7243341400eef8b3114ef763048f6fce83d05546b261612db422d6351d"],
  ["legacy/serialize1oxs.json", "8fba94493e40507b1bac51fd016b776bbecd9688fc775f325d63b25a23bdc997"],
  ["legacy/serializeOxsRoundtrip.json", "559e1dbc8a8fe818c426f443914d1fc91766e9b0fb660b5425a6a9aa2bf37945"],
  ["legacy/shopping1json.json", "464f3f42876180ff0d8ea383aae2b8061ee582ad3bc46d2444c0eadf9871c8c5"],
  ["legacy/symbolsUsable.json", "e0850a775c17a87060c0cf6efad1020e0cbef5a44ba942bef6add5776598de53"],
];

describe("old files are frozen (I7)", () => {
  it.each(FROZEN)("%s", (file, sum) => {
    const data = readFileSync(resolve(process.cwd(), "tests/fixtures", file));
    expect(createHash("sha256").update(data).digest("hex")).toBe(sum);
  });
});
