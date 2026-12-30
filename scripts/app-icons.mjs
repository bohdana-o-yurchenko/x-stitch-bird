// Draws the installed app's icons (SPEC §15.50) from the logo's large drawing (src/ui/kit/logoPaths.ts) with the local Chrome:
//   node scripts/app-icons.mjs
// public/icons/icon-192.png, icon-512.png — the bird on nothing.
// Not drawn here: public/icons/icon-maskable-512.png and src/app/apple-icon.png. They need a ground of their own, not chosen
// yet, and stay as they are (the blue tit).
import { chromium } from "@playwright/test";
import { LOGO } from "../src/ui/kit/logoPaths.ts";

const INK = "#1a1a18";
const bird = LOGO.big.paths.map((p) => `<path d="${p.d}" stroke-width="${p.line ?? 0}"/>`).join("");

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const size of [192, 512]) {
  const file = `public/icons/icon-${size}.png`;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent"><svg style="display:block" viewBox="0 0 256 256" width="${size}" height="${size}" fill="${INK}" stroke="${INK}" stroke-linejoin="round">${bird}</svg></body></html>`);
  await page.screenshot({ path: file, omitBackground: true });
  console.log(file);
}
await browser.close();
