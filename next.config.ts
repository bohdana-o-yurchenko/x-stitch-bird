import { readFileSync } from "node:fs";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import createNextIntlPlugin from "next-intl/plugin";

// the app's version (package.json) is shown in "What's new" and decides when that dialog appears (.claude/skills/release/RELEASING.md)
const { version } = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };

// this build's id: the service worker's version is .next/BUILD_ID (server/offlineAssets.ts), and the page knows the same
// one, so a new version is told only when it's another build (ui/install/offline.ts). Kept in the environment: the
// build's worker processes read this file again
const buildId = (process.env.XBIRD_BUILD_ID ||= process.env.VERCEL_GIT_COMMIT_SHA || Date.now().toString(36));

// CSS is grouped by what imports what (`graph`), not by size: by size, a moved file could make a page load the kit's
// styles after the app's, and the many overrides that win only by coming later stopped applying (refactor task 3.1)
const nextConfig: NextConfig = { experimental: { cssChunking: "graph" }, generateBuildId: () => buildId, env: { NEXT_PUBLIC_APP_VERSION: version, NEXT_PUBLIC_BUILD_ID: buildId },
  // the old address of the shopping list (SPEC §15.84): its page is gone, the list is in Floss. Here, not in the page: a
  // redirect from a page drawn on its first visit answered with a doubled address
  redirects: async () => [{ source: "/:locale(en|uk)/projects/buy", destination: "/:locale/threads", permanent: false }] };

// `page.dev.tsx` is a page only in `next dev` and in a test build (scripts/test-env.sh): /dev/parts, the redesign's parts.
// Without this ending the file isn't a page at all, so a released build has none of its code
const devPages = (phase: string) => phase === PHASE_DEVELOPMENT_SERVER || process.env.NEXT_PUBLIC_DEV_PARTS === "1";

const config = (phase: string): NextConfig => createNextIntlPlugin("./src/i18n/request.ts")({ ...nextConfig, ...(devPages(phase) ? { pageExtensions: ["tsx", "ts", "jsx", "js", "dev.tsx"] } : {}) });

export default config;
