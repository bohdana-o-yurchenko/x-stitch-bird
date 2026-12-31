import { describe, expect, it } from "vitest";
import { matchingOptions } from "./PickField";

describe("the pick-or-type field's search (B48)", () => {
  const all = ["Dimensions", "Чарівна Мить", "Затишні Хрестики", "Tela Artis", "Сузір’я Єдинорога"].map((value) => ({ value }));
  const found = (typed: string) => matchingOptions(all, typed).map((o) => o.value);

  it("finds what's typed anywhere in a name, any case, as it's typed", () => {
    expect(found("ть")).toEqual(["Чарівна Мить"]);
    expect(found("ЧАР")).toEqual(["Чарівна Мить"]);
    expect(found("хрест")).toEqual(["Затишні Хрестики"]);
    expect(found("artis")).toEqual(["Tela Artis"]);
    expect(found("єдин")).toEqual(["Сузір’я Єдинорога"]);
    expect(found("  ")).toHaveLength(all.length);
    expect(found("zzz")).toEqual([]);
  });
});
