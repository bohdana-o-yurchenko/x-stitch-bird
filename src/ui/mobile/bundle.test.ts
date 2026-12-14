import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* mobile 2.2: a phone or tablet never loads the editor — the app reaches it only through a dynamic import. */

const read = (p: string) => readFileSync(`src/ui/${p}`, "utf8");
const staticImports = (src: string) => [...src.matchAll(/^import[^;]*?from\s+["']([^"']+)["']/gms)].map((m) => m[1]!);

describe("the editor's code stays out of phones and tablets", () => {
  it("the app root imports no editor screen statically; the editor entry loads the editor with a dynamic import", () => {
    const root = staticImports(read("app/AppRoot.tsx"));
    expect(root.filter((s) => /EditorApp|\/stage\/|\/side\/|\/header\//.test(s))).toEqual([]);
    expect(staticImports(read("EditorEntry.tsx")).filter((s) => /EditorApp/.test(s))).toEqual([]);
    expect(read("EditorEntry.tsx")).toMatch(/dynamic\(\(\) => import\("\.\/EditorApp"\)/);
  });
});
