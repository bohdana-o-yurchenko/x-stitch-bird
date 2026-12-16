import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { appManifest } from "./manifest";

const texts = { description: "d", shortcutNew: "New pattern", shortcutHome: "Main page", shotProjects: "Projects", shotStash: "Floss", shotTablet: "A project" };

describe("the installed app's manifest (SPEC §15.50)", () => {
  it("one app whichever language it was installed from, opening in that language, in a window of its own", () => {
    const [uk, en] = [appManifest("uk", texts), appManifest("en", texts)];
    expect([uk.id, en.id]).toEqual(["/", "/"]);
    expect([uk.start_url, en.start_url, en.lang, en.display]).toEqual(["/uk/start", "/en/start", "en", "standalone"]);
    expect(en.shortcuts!.map((s) => s.url)).toEqual(["/en/start?to=new", "/en/start?to=home"]);
  });

  it("icons for any shape the system cuts them to", () => {
    const icons = appManifest("en", texts).icons!;
    expect(icons.map((i) => `${i.sizes} ${i.purpose}`)).toEqual(["192x192 any", "512x512 any", "512x512 maskable"]);
  });

  it("as an app on a phone (mobile 2.5): any orientation, its own window, no store app preferred; the splash is its icon on the app's background", () => {
    const m = appManifest("en", texts);
    expect([m.orientation, m.display, m.display_override, m.prefer_related_applications]).toEqual(["any", "standalone", ["standalone", "minimal-ui"], false]);
    expect(m.categories).toEqual(["lifestyle", "productivity"]);
    // files shared from Android's share sheet go to the worker (2.8): every pattern, progress and picture format
    const target = (m as { share_target?: { action: string; method: string; enctype: string; params: { files: { name: string; accept: string[] }[] } } }).share_target!;
    expect([target.action, target.method, target.enctype, target.params.files[0]!.name]).toEqual(["/share?l=en", "POST", "multipart/form-data", "files"]);
    expect(target.params.files[0]!.accept).toEqual(expect.arrayContaining([".oxs", ".xsd", ".xbird", ".pdf", ".opgz", ".pk_progress", "image/*", "application/octet-stream"]));
    // the install sheet shows the real screens (3.7): files that exist, with the sizes they have
    const shots = (m as { screenshots?: { src: string; sizes: string; form_factor: string }[] }).screenshots!;
    expect(shots.map((x) => x.form_factor)).toEqual(["narrow", "narrow", "wide"]);
    for (const x of shots) {
      const png = readFileSync(`public${x.src}`);
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, x.src).toBe(x.sizes);
    }
    // a link into the app (Google's return, a shared file) opens the window that is already there (2.6)
    expect((m as { launch_handler?: unknown }).launch_handler).toEqual({ client_mode: "navigate-existing" });
    // Android 12 builds the splash from the icon and background_color: both there, and the status bar matches
    expect(m.background_color).toBe(m.theme_color);
    expect(m.icons!.some((i) => i.purpose === "maskable")).toBe(true);
  });
});
