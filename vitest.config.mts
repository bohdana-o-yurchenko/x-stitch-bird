import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    // time budgets (editor/perfBudget.test.ts) stretch when coverage instruments the code
    env: { PERF_SLACK: process.argv.some((a) => a.startsWith("--coverage")) ? "3" : "1" },
    coverage: {
      provider: "v8",
      include: ["src/core/**", "src/editor/**", "src/persistence/**", "src/render/**"],
      exclude: ["**/*.test.ts", "src/core/catalog/data/**", "src/editor/store/**", "src/editor/createEditor.ts"],
      // ARCHITECTURE §12.2: minimums only where unit tests pay off; raised 2026-11-30 to just under what there is
      // (docs/ARCHITECTURE-REVIEW.md, second review) so coverage can't slip before a release
      thresholds: {
        "src/core/**": { lines: 95, branches: 85 },
        "src/editor/**": { lines: 94, branches: 84 },
        "src/persistence/**": { lines: 87, branches: 78 },
        "src/render/**": { lines: 93, branches: 84 },
        "src/editor/tips.ts": { lines: 95, branches: 90 },
        "src/editor/arrival.ts": { lines: 95 },
        "src/editor/readerChecks.ts": { lines: 95 },
        "src/editor/specialsLibrary.ts": { lines: 95 },
        "src/editor/presetsLibrary.ts": { lines: 95 },
        "src/core/formats/oxs/**": { lines: 95, branches: 85 },
        "src/editor/matching/**": { lines: 95, branches: 85 },
        "src/editor/actions/keyEntries.ts": { lines: 95, branches: 88 },
        "src/editor/history/**": { lines: 60 },
        "src/editor/tools/ToolManager.ts": { lines: 60 },
        "src/editor/shortcuts/ShortcutManager.ts": { lines: 60 },
        "src/editor/selection/**": { lines: 95, branches: 85 },
        "src/editor/snapshots/**": { lines: 60 },
        "src/editor/tools/**": { lines: 75 },
        "src/editor/viewport/**": { lines: 90 },
        "src/editor/references/**": { lines: 75 },
        "src/editor/actions/paint.ts": { lines: 80 },
        "src/editor/actions/transforms.ts": { lines: 90 },
        "src/editor/actions/importExport.ts": { lines: 90 },
        "src/editor/commands/registry.ts": { lines: 85 },
        "src/render/primitives/**": { lines: 60 },
      },
    },
  },
});
