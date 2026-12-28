// Many pictures on one sheet, each under its name, so that they can be looked at together.
// node scripts/redesign-sheet.mjs <out.png> <height of each> <files…>
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { chromium } from "@playwright/test";

const [out, height, ...files] = process.argv.slice(2);
if (!out || !Number(height) || !files.length) throw new Error("redesign-sheet.mjs <out.png> <height> <files…>");
const figures = files.map((f) => `<figure><figcaption>${basename(f)}</figcaption><img height="${Number(height)}" src="data:image/png;base64,${readFileSync(f).toString("base64")}"></figure>`);
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 2000, height: 800 } });
await page.setContent(`<style>body{margin:0;background:#777;color:#fff;font:14px sans-serif;display:flex;flex-wrap:wrap;gap:10px}figure{margin:0}</style>${figures.join("")}`, { waitUntil: "load" });
await page.screenshot({ path: out, fullPage: true });
await browser.close();
