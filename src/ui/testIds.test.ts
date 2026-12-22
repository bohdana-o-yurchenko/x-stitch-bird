// No testId goes in the refactor (docs/refactor-plan.md): every one the ui had at its start is still written somewhere.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const BASELINE = join(__dirname, "testIds.baseline.json");
const all = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? all(p) : /\.tsx?$/.test(n) && !/\.test\./.test(n) ? [p] : [];
});
const src = all(__dirname).map((p) => readFileSync(p, "utf8")).join("\n");
const ids = () => [...new Set([...src.matchAll(/\b(?:data-testid|testId)(?:=|:\s*)\{?["'`]([a-z][\w-]*)/g)].map((m) => m[1]!))].sort();

it("every testId of the baseline is still in src/ui", () => {
  if (!statSync(BASELINE, { throwIfNoEntry: false })) writeFileSync(BASELINE, `${JSON.stringify(ids(), null, 1)}\n`);
  const was = JSON.parse(readFileSync(BASELINE, "utf8")) as string[];
  expect(was.filter((id) => !new RegExp(`["'\`]${id}`).test(src))).toEqual([]);
});
