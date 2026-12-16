import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/* The time budgets alone, on a machine doing nothing else of the test run (B69 T3): run by `pnpm test:perf`. */
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["src/editor/perfBudget.test.ts"], environment: "node", fileParallelism: false },
});
