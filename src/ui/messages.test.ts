import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import uk from "../../messages/uk.json";
import { ENTRY_KINDS } from "@/core/entryKinds/registry";

const flat = (o: object, at = ""): [string, string][] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? [[at + k, v]] : flat(v, `${at}${k}.`)));

/** The forms named by each `{x, plural, …}` of a message. */
function plurals(text: string): string[][] {
  return [...text.matchAll(/\{\s*\w+\s*,\s*plural\s*,/g)].map((m) => {
    const forms: string[] = [];
    let depth = 1, word = "";
    for (let i = m.index + m[0].length; depth && i < text.length; i++) {
      if (text[i] === "{") {
        if (depth++ === 1) forms.push(word.trim());
        word = "";
      } else if (text[i] === "}") depth--;
      else if (depth === 1) word += text[i];
    }
    return forms;
  });
}

describe("messages", () => {
  it("have the same keys in en and uk", () => {
    expect(flat(uk).map(([k]) => k).sort()).toEqual(flat(en).map(([k]) => k).sort());
  });

  it("give every uk plural its three forms: one, few and the rest", () => {
    const short = flat(uk).filter(([, v]) => plurals(v).some((f) => !f.includes("one") || !f.includes("few") || !(f.includes("many") || f.includes("other"))));
    expect(short.map(([k]) => k)).toEqual([]);
  });

  it("name the PDF key page's count for every kind of entry (read as `chartPdf.unit.${kind}`)", () => {
    for (const m of [en, uk]) expect(Object.keys(m.chartPdf.unit).sort()).toEqual(ENTRY_KINDS.map((k) => k.id).sort());
  });
});
