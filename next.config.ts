import { readFileSync } from "node:fs";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// the app's version (package.json) is shown in "What's new" and decides when that dialog appears (.claude/skills/release/RELEASING.md)
const { version } = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };

// this build's id: the service worker's version is .next/BUILD_ID (server/offlineAssets.ts), and the page knows the same
// one, so a new version is told only when it's another build (ui/install/offline.ts). Kept in the environment: the
// build's worker processes read this file again
const buildId = (process.env.XBIRD_BUILD_ID ||= process.env.VERCEL_GIT_COMMIT_SHA || Date.now().toString(36));

const nextConfig: NextConfig = { generateBuildId: () => buildId, env: { NEXT_PUBLIC_APP_VERSION: version, NEXT_PUBLIC_BUILD_ID: buildId } };

export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);
