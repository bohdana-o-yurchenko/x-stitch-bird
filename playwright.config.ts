import { defineConfig, devices } from "@playwright/test";

const port = 3200;

/** The specs every screen runs (docs/mobile-plan.md 2.9): the layout never shifts, and the mobile flows. */
const EVERY_SCREEN = /(layout|mobile)\.spec\.ts$/;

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
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
