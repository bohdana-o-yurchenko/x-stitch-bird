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

/** The projects' side: every control says which one it is (SPEC §15.109). */
const PROJECTS_SIDE = ["projects", "stash", "threads", "fabrics", "charts"];
const CONTROL = /<(Button|IconButton|TextField|TextArea|NumberField|Select|Stepper|Check|Chip|Tabs|MoreMenu|Menu|Link|BrandField|InlineName|PickList|Modal|Group|button|input)(?=[\s>/])/g;

/** An opening tag from `at` to its ">", past the ones inside `{…}`. */
function tagAt(code: string, at: number): string {
  let depth = 0;
  for (let i = at; i < code.length; i++) {
    if (code[i] === "{") depth++;
    else if (code[i] === "}") depth--;
    else if (code[i] === ">" && !depth) return code.slice(at, i + 1);
  }
  return code.slice(at);
}

it("every control of the projects' side has an id", () => {
  const without = PROJECTS_SIDE.flatMap((d) => all(join(__dirname, d))).filter((p) => p.endsWith(".tsx")).flatMap((p) => {
    const code = readFileSync(p, "utf8");
    return [...code.matchAll(CONTROL)].map((m) => tagAt(code, m.index))
      // (a form's hidden submit isn't pressed; a stepper's id may come with what is spread into it)
      .filter((tag) => !/testId|data-testid|\shidden\b/i.test(tag) && !/<Stepper[^>]*\{\.\.\./.test(tag))
      .map((tag) => `${p.slice(__dirname.length + 1)}: ${tag.replace(/\s+/g, " ").slice(0, 90)}`);
  });
  expect(without).toEqual([]);
});
