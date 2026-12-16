import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BEAD_CATALOGUES, libraryColor, THREAD_CATALOGUES } from "./catalog";
import { canonicalFabricId, catalogueFabric, FABRICS } from "../fabrics/fabrics";

/*
 * Catalogue ids are stored for good — in .xbird files, stashes, projects, wants, patterns' real fabric — so an id the
 * app has shipped may never vanish or change. `shipped/*.txt` lists every one; this test fails when one no longer
 * resolves (a renamed key, a code edited in a data file), and when a new one isn't listed yet. After adding catalogue
 * entries: `pnpm catalog:ids` lists them. Retiring an id: an alias (fabrics: src/core/fabrics/data/aliases.json) —
 * never by deleting its line here.
 */

const DIR = join(__dirname, "shipped");
const UPDATE = process.env.UPDATE_CATALOGUE_IDS === "1";

const CATALOGUES = {
  floss: { now: () => Object.values(THREAD_CATALOGUES).flat().map((e) => e.id), resolves: (id: string) => !!libraryColor(id) },
  beads: { now: () => Object.values(BEAD_CATALOGUES).flat().map((e) => e.id), resolves: (id: string) => !!libraryColor(id) },
  fabrics: { now: () => FABRICS.map((f) => f.id), resolves: (id: string) => !!catalogueFabric(canonicalFabricId(id)) },
};

const read = (name: string): string[] => {
  try {
    return readFileSync(join(DIR, `${name}.txt`), "utf8").split("\n").filter(Boolean);
  } catch {
    return [];
  }
};

describe("catalogue ids never change once shipped", () => {
  for (const [name, c] of Object.entries(CATALOGUES)) {
    it(name, () => {
      const shipped = read(name), now = c.now();
      if (UPDATE) {
        const all = [...new Set([...shipped, ...now])];
        writeFileSync(join(DIR, `${name}.txt`), all.join("\n") + "\n");
        return;
      }
      const lost = shipped.filter((id) => !c.resolves(id));
      expect(lost, `ids shipped before that the catalogue no longer has — keep them, or add an alias`).toEqual([]);
      const known = new Set(shipped);
      const unlisted = now.filter((id) => !known.has(id));
      expect(unlisted, `new catalogue ids — run \`pnpm catalog:ids\` to list them as shipped`).toEqual([]);
    });
  }
});
