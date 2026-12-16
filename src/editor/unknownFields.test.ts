// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { parsePattern } from "@/core/formats/json/parse";
import { serializePattern, type PatternFile } from "@/core/formats/json/serialize";
import { createPattern } from "@/core/pattern/createPattern";
import { ALL_SYMBOLS } from "@/core/symbols/symbols";
import { account } from "@/persistence";
import { withAccount } from "@/persistence/cloud/accountPatterns";
import { testEditor } from "../../tests/support/editorHarness";
import { saveToLibrary } from "./actions/importExport";
import { loadPattern } from "./actions/pattern";

/* B69 M10: the editor's own save — this browser's copy and the account's — keeps a newer app's field. */
afterEach(() => {
  vi.unstubAllGlobals();
  account.signedIn = false;
});

describe("opened, edited and saved", () => {
  it("the unknown field is in the saved file and in what goes to the account", async () => {
    const sent: Record<string, unknown>[] = [];
    vi.stubGlobal("fetch", async (_url: string, init?: RequestInit) => {
      if (init?.method === "PUT" && typeof init.body === "string") sent.push(JSON.parse(init.body));
      return Response.json({ rev: 1 });
    });
    const { ed } = testEditor(4, 4);
    // the browser's library with the account's alongside, as the app has it
    const here = new Map<string, PatternFile>();
    ed.persistence.patterns = withAccount({ list: async () => [], load: async (id) => here.get(id) ?? null, save: async (d) => (here.set(d.id, d), { ok: true }), remove: async () => {} });
    loadPattern(ed, parsePattern({ ...serializePattern(createPattern(5, 5, "Bird")), gradients: [1] }, ALL_SYMBOLS).pattern);
    ed.history.transaction("name", () => void (ed.doc.name = "Edited"));
    account.signedIn = true;
    await saveToLibrary(ed, { quiet: true });
    expect(sent.at(-1)).toMatchObject({ name: "Edited", gradients: [1] });
    expect(await ed.persistence.patterns.load(ed.doc.id)).toMatchObject({ gradients: [1] });
  });
});
