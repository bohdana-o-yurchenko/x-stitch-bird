import type { MetadataRoute } from "next";
import { SHARE_ACCEPT, shareAction } from "@/core/inbox/inbox";

/** The app's background in the default theme (terracotta's --bg, src/app/globals.css): the window before it paints. */
export const APP_BACKGROUND = "#f4efe6";

export interface ManifestTexts {
  description: string;
  shortcutNew: string;
  shortcutHome: string;
  shotProjects: string;
  shotStash: string;
  shotTablet: string;
}

/**
 * The installed app (SPEC §15.50), one manifest per language: the same app (one `id`) whichever it was installed
 * from, opening in that language — the address decides it, `/` would open in Ukrainian.
 */
export function appManifest(locale: string, t: ManifestTexts): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "пташечка",
    short_name: "пташечка",
    description: t.description,
    lang: locale,
    start_url: `/${locale}/start`,
    scope: "/",
    display: "standalone",
    // a phone turned sideways and a tablet's split screen are the app's too (mobile plan 2.5)
    orientation: "any",
    display_override: ["standalone", "minimal-ui"],
    // the stores' kind of list: stitching is a hobby, the app a tool for it
    categories: ["lifestyle", "productivity"],
    prefer_related_applications: false,
    // Chrome's richer install sheet (mobile plan 3.7): the real screens, with sample data (tests/e2e/shots.spec.ts)
    screenshots: [
      { src: "/screenshots/phone-projects.png", sizes: "824x1830", type: "image/png", form_factor: "narrow", label: t.shotProjects },
      { src: "/screenshots/phone-stash.png", sizes: "824x1830", type: "image/png", form_factor: "narrow", label: t.shotStash },
      { src: "/screenshots/tablet-projects.png", sizes: "2560x1600", type: "image/png", form_factor: "wide", label: t.shotTablet },
    ],
    // a link into the app (Google's return after signing in, a shared file) opens the window already there (mobile 2.6)
    // files shared from Android's share sheet: the worker keeps them for the Received screen (mobile plan 2.8)
    share_target: { action: shareAction(locale), method: "POST", enctype: "multipart/form-data", params: { files: [{ name: "files", accept: SHARE_ACCEPT }] } },
    launch_handler: { client_mode: "navigate-existing" },
    background_color: APP_BACKGROUND,
    theme_color: APP_BACKGROUND,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: t.shortcutNew, url: `/${locale}/start?to=new` },
      { name: t.shortcutHome, url: `/${locale}/start?to=home` },
    ],
  };
}
