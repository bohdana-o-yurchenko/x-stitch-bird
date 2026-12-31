// I9 (B68 §12, §16.1): every text a person types has a limit. The kit's TextField and PickField take core's NAME by
// default; every raw <input> and <textarea> outside the kit says its own — except those that aren't text (a file, a
// colour, a number typed for a sum) and read-only ones.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { NAME } from "@/core/text/limits";
import { TEXT_MAX } from "./kit/control";

const UI = join(__dirname);
const NOT_TEXT = /\btype="(file|color|range|hidden|checkbox|radio|search|number|date)"|\binputMode="(decimal|numeric)"|\breadOnly\b/;

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return n === "kit" ? [] : tsxFiles(p);
    return n.endsWith(".tsx") ? [p] : [];
  });
}

/** Every `<input …>` / `<textarea …>` opening tag (it may span lines), up to its end. */
function tags(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/<(input|textarea)\b/g)) {
    let depth = 0, i = m.index! + m[0].length;
    for (; i < text.length; i++) {
      const c = text[i];
      if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && depth === 0) break;
    }
    out.push(text.slice(m.index!, i + 1));
  }
  return out;
}

describe("every text field has a limit (I9)", () => {
  it("the kit's default is core's NAME", () => expect(TEXT_MAX).toBe(NAME));

  const files = tsxFiles(UI).map((p) => ({ name: relative(UI, p), text: readFileSync(p, "utf8") }));
  it("reads the components", () => expect(files.length).toBeGreaterThan(100));

  it("no raw text input or textarea without maxLength", () => {
    const found = files.flatMap((f) => tags(f.text).filter((t) => !NOT_TEXT.test(t) && !/\bmaxLength=/.test(t)).map((t) => `${f.name}: ${t.slice(0, 80).replace(/\s+/g, " ")}`));
    expect(found).toEqual([]);
  });
});
