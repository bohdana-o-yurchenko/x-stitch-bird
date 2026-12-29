import { describe, expect, it } from "vitest";
import { FirstLetters, stepTo } from "./selectKeys";

const list = [{ label: "Без бісеру", disabled: true }, { label: "Один бренд" }, { label: "Кілька брендів", disabled: true }, { label: "Нумерований" }, { label: "Нічого" }];

describe("the keys of a dropdown", () => {
  it("pass over what can't be chosen and stop at the ends", () => {
    expect(stepTo(list, 1, "ArrowDown")).toBe(3);
    expect(stepTo(list, 4, "ArrowDown")).toBe(4);
    expect(stepTo(list, 1, "ArrowUp")).toBe(1);
    expect(stepTo(list, 3, "ArrowUp")).toBe(1);
    expect(stepTo(list, 3, "Home")).toBe(1);
    expect(stepTo(list, 1, "End")).toBe(4);
    expect(stepTo(list, 1, "x")).toBeNull();
    expect(stepTo([{ label: "a", disabled: true }], 0, "Home")).toBeNull();
    expect(stepTo(list, -1, "ArrowDown")).toBe(1);
  });
  it("go by pages through a long one", () => {
    const pages = Array.from({ length: 30 }, (_, i) => ({ label: String(i) }));
    expect(stepTo(pages, 3, "PageDown")).toBe(12);
    expect(stepTo(pages, 25, "PageDown")).toBe(29);
    expect(stepTo(pages, 3, "PageUp")).toBe(0);
  });
  it("letters: a word, one letter again and again, a new word after a pause", () => {
    const f = new FirstLetters();
    expect(f.find(list, 1, "Н", 0)).toBe(3);
    expect(f.find(list, 3, "н", 100)).toBe(4);
    expect(f.find(list, 4, "н", 200)).toBe(3);
    expect(f.going(300)).toBe(true);
    expect(f.going(2000)).toBe(false);
    expect(f.find(list, 3, "н", 2000)).toBe(4);
    expect(f.find(list, 4, "у", 2100)).toBe(3);
    expect(f.find(list, 3, "б", 5000)).toBeNull();
  });
});
