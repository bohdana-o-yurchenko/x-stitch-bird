import { defineConfig, devices } from "@playwright/test";
import { MOBILE_SCREENS } from "./src/core/nav/formFactor";

// the mobile test build has its own port, so a server of one build is never reused for the other.
// E2E_PORT: a folder's own port, so several worktrees run e2e at once
const port = Number(process.env.E2E_PORT) || (MOBILE_SCREENS ? 3201 : 3200);

/** The specs every screen runs (docs/mobile-plan.md 2.9): the layout never shifts, and the mobile flows — once the phone
 * screens are released (`MOBILE_SCREENS`); till then a phone shows only "mobile is coming" (formFactor.spec) and a tablet is a laptop. */
const EVERY_SCREEN = MOBILE_SCREENS ? /(layout|mobile)\.spec\.ts$/ : /^$/;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  fullyParallel: true,
  use: {
    baseURL: `http://localhost:${port}`,
    // uses the locally installed Chrome, so no browser download is needed
    channel: "chrome",
    acceptDownloads: true,
  },
  projects: [
    // a laptop: every spec but the mobile flows
    { name: "desktop", testIgnore: /mobile\.spec\.ts$/, use: { viewport: { width: 1600, height: 900 } } },
    // a Pixel 7 (412 × 915, touch): shortest side under 600
    { name: "phone", testMatch: EVERY_SCREEN, use: { ...devices["Pixel 7"], channel: "chrome" } },
    // a tablet (800 × 1280, touch): 600 and over
    { name: "tablet", testMatch: EVERY_SCREEN, use: { ...devices["Pixel 7"], channel: "chrome", viewport: { width: 800, height: 1280 }, deviceScaleFactor: 2 } },
  ],
  webServer: {
    command: `pnpm build && pnpm start --port ${port}`,
    url: `http://localhost:${port}/en`,
    // with a port of its own a server already there is never reused: it may be another folder's build
    reuseExistingServer: !process.env.E2E_PORT,
    timeout: 240_000,
  },
});
