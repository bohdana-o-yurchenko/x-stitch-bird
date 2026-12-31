#!/usr/bin/env node
// Draws the boards of the redesign's canvas, saved in docs/redesign-canvas/, with the canvas's own runtime (support.js).
//   node scripts/redesign-boards.mjs                     every board, docs/redesign-boards.md and docs/redesign-canvas/notes.md
//   node scripts/redesign-boards.mjs --map            only the two documents, from the pictures there are
//   node scripts/redesign-boards.mjs Button S1-new-web-parts   only these pictures; SCALE=2 draws them twice as large
// A board larger than one readable picture is also cut into pieces: <Board>@<row>-<column>.png.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { cpus } from "node:os";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = new URL("../", import.meta.url);
const canvas = new URL("docs/redesign-canvas/", root);
const pictures = new URL("docs/redesign-pictures/canvas/", root);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const LINK = "https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe";
const SCALE = Number(process.env.SCALE ?? 1);
/** The largest side of a picture that is still read at its real size, and how much two pieces share. */
const PIECE = 1500, SHARED = 100;

const index = JSON.parse(read("docs/redesign-canvas/canvas.json"));
const boards = new Map(Object.entries(index.boards).map(([file, b]) => [file.replace(".dc.html", ""), b]).filter(([, b]) => b.page !== "stash"));

/** Where pieces start along a side. */
const cuts = (size) => {
  if (size <= PIECE + SHARED) return [0];
  const n = Math.ceil((size - SHARED) / (PIECE - SHARED)), step = (size - PIECE) / (n - 1);
  return Array.from({ length: n }, (_, i) => Math.round(i * step));
};
const pieces = ({ w, h }) => {
  const xs = cuts(w), ys = cuts(h);
  return xs.length * ys.length === 1 ? [] : ys.flatMap((y, r) => xs.map((x, c) => ({ name: `@${r + 1}-${c + 1}`, clip: { x, y, width: Math.min(PIECE + SHARED, w - x), height: Math.min(PIECE + SHARED, h - y) } })));
};

const TYPES = { html: "text/html; charset=utf-8", css: "text/css", js: "text/javascript", json: "application/json" };
/** `{{ … }}`: the browser asks for an unfilled `src` before the runtime starts. */
const missing = new Set();
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname).slice(1);
  const file = new URL(path, canvas);
  if (!file.href.startsWith(canvas.href) || !path || !existsSync(file)) { if (path !== "favicon.ico" && !path.includes("{{")) missing.add(path); res.writeHead(404).end(); return; }
  const head = readFileSync(file), type = TYPES[path.split(".").pop()] ?? (head.subarray(1, 4).toString() === "PNG" ? "image/png" : "font/woff2");
  res.writeHead(200, { "content-type": type }).end(head);
});

async function draw(names) {
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  mkdirSync(pictures, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  const queue = [...names], faults = [];
  await Promise.all(Array.from({ length: Math.min(12, cpus().length) }, async () => {
    for (let name = queue.shift(); name; name = queue.shift()) {
      const board = boards.get(name), said = [];
      // reduced motion: everything stands where it ends up
      const page = await browser.newPage({ viewport: { width: board.w, height: board.h }, deviceScaleFactor: SCALE, reducedMotion: "reduce" });
      page.on("pageerror", (e) => said.push(e.message));
      page.on("console", (m) => { if (m.type() === "error" && m.text().includes("[dc]")) said.push(m.text()); });
      try {
        await page.goto(`http://127.0.0.1:${server.address().port}/${name}.dc.html`, { waitUntil: "networkidle" });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(700);
        // content below the frame's edge is drawn too: the canvas's own frames end at 8000
        const h = await page.evaluate(() => document.documentElement.scrollHeight);
        if (h > board.h + 1) { await page.setViewportSize({ width: board.w, height: h }); await page.waitForTimeout(100); }
        const shot = (suffix, clip) => page.screenshot({ path: fileURLToPath(new URL(`${name}${suffix}.png`, pictures)), clip });
        await shot("");
        for (const piece of pieces({ w: board.w, h: Math.max(h, board.h) })) await shot(piece.name, piece.clip);
        const { text, holes, w } = await page.evaluate(() => {
          const e = document.documentElement, t = document.body.innerText;
          return { text: t.trim().length + document.querySelectorAll("svg, img, canvas, span, i, button, input").length, holes: (t.match(/\{\{/g) ?? []).length, w: e.scrollWidth };
        });
        if (!text) said.push("empty");
        if (holes) said.push(`${holes} unfilled places`);
        if (w > board.w) said.push(`wider than its frame: ${w} of ${board.w}`);
      } catch (e) { said.push(String(e).slice(0, 200)); }
      await page.close();
      if (said.length) faults.push(`${name}: ${[...new Set(said)].slice(0, 3).join("; ")}`);
    }
  }));
  await browser.close();
  server.close();
  console.log(`${names.length} boards drawn into docs/redesign-pictures/canvas/`);
  if (missing.size) console.log(`Files not found: ${[...missing].join(", ")}`);
  if (faults.length) console.log(`To look at (${faults.length}):\n  ${faults.sort().join("\n  ")}`);
}

/** A board's size with what is below its frame, from its picture. */
const drawn = (name, { w, h }) => {
  const file = new URL(`${name}.png`, pictures);
  if (!existsSync(file)) return { w, h };
  const head = readFileSync(file);
  return { w, h: Math.max(h, Math.round((head.readUInt32BE(20) * w) / head.readUInt32BE(16))) };
};

/** Board → the task or step of docs/redesign-prompts.md that builds it. */
function tasks() {
  const prompts = read("docs/redesign-prompts.md"), of = new Map();
  for (const [, task, cell] of prompts.matchAll(/^\| \*\*([A-M]\d)\*\*[^|]*\|([^|]*)\|/gm)) {
    let last = "";
    for (const token of cell.split(/[,;]\s*/).map((s) => s.trim().split(" ")[0])) {
      const parts = last.split("-"), name = boards.has(token) ? token : token.startsWith("-") ? parts.map((_, i) => parts.slice(0, parts.length - i).join("-") + token).find((n) => boards.has(n)) : undefined;
      if (name) of.set(last = name, task);
    }
  }
  let step = "";
  for (const line of prompts.split("```text\n3.4a")[1].split("```")[0].split("\n").map((l, i) => (i ? l : `3.4a${l}`))) {
    step = line.match(/^3\.\d[a-c]?/)?.[0] ?? step;
    for (const [word] of line.matchAll(/[A-Z][A-Za-z]+/g)) if (boards.get(word)?.page === "parts" && !of.has(word)) of.set(word, step);
  }
  for (const row of read("docs/redesign-parts-map.md").split("## 5.")[1].split("## 6.")[0].matchAll(/^\| ([A-I])[^|]*\|(.*)\|$/gm))
    for (const [word] of row[2].matchAll(/[A-Z][A-Za-z]+/g)) if (boards.get(word)?.page === "parts" && !of.has(word)) of.set(word, `lane ${row[1]}`);
  const pages = { "3.1": "F-type F-space F-press F-shadow F-themes F-theme-937 F-theme-797 F-theme-550 F-theme-3350 F-theme-900", "3.2": "F-motion", "3.4a": "F-icons",
    "3.5a": "P-dialog-laptop P-dialog-phone P-menu-laptop P-menu-phone P-toast-laptop P-toast-phone", "3.5b": "P-wait-laptop P-wait-phone P-wait-states", "3.7a": "P-frame-laptop P-panel-laptop P-panel-phone",
    "3.7b": "P-card-laptop P-card-phone P-list-laptop P-list-phone", "3.7c": "P-table-laptop P-table-phone", "5.1": "P-frame-phone P-frame-tablet P-frame-tablet-one", "task E1": "Editor Chart" };
  for (const [step, names] of Object.entries(pages)) for (const name of names.split(" ")) of.set(name, step);
  for (const [name, b] of boards) if (b.page === "parts" && name.endsWith("-states")) { const t = of.get(name.replace("-states", "")); if (t) of.set(name, t); }
  return of;
}

function documents() {
  const task = tasks(), pages = index.pages.filter((p) => p.id !== "stash");
  const on = (page) => [...boards].filter(([, b]) => b.page === page).sort(([, a], [, b]) => a.y - b.y || a.x - b.x);
  const rows = pages.map(({ id, name }) => `## ${name}\n\n[The page on the canvas](${LINK}#page-${id})\n\n| Board | What it shows | Size | Pieces | Built in |\n|---|---|---|---|---|\n${on(id).map(([n, b]) =>
    `| [${n}](${LINK}#artboard-${n}) | ${(b.title ?? "").replaceAll("|", "/")} | ${b.w} × ${drawn(n, b).h} | ${pieces(drawn(n, b)).length || ""} | ${task.get(n) ?? ""} |`).join("\n")}\n`);
  writeFileSync(new URL("docs/redesign-boards.md", root), `# Redesign — the boards of the canvas

Made by \`node scripts/redesign-boards.mjs\`; don't edit by hand. Canvas: [Пташечка — redesign, impeccable](${LINK}), ${boards.size} boards (without "Open choices").

All of a board is under its name, in the main folder \`/Users/bohdanayurchenko/WebstormProjects/bohdana-stitch/\` (not in git, so not in a worktree):

| | Where |
|---|---|
| Its picture | \`docs/redesign-pictures/canvas/<Board>.png\` |
| A large one in readable pieces | \`docs/redesign-pictures/canvas/<Board>@<row>-<column>.png\`, from the top left. **Read these, not the whole one** |
| Its source | \`docs/redesign-canvas/<Board>.dc.html\`, the looks in \`kit.css\` |
| What is written beside it | \`docs/redesign-canvas/notes.md\`, under the board's name |
| Drawn again, larger | \`SCALE=2 node scripts/redesign-boards.mjs <Board>\` |

"Built in": the step or task of [redesign-prompts.md](redesign-prompts.md). The codes in "What it shows" (PG01, PL05…) are the rows of [redesign-inventory.md](redesign-inventory.md).

${rows.join("\n")}`);

  // a note belongs to the part it is named after, else to the nearest board on its right
  const owner = (id, n) => {
    if (boards.has(id.slice(2)) && id.startsWith("p-")) return id.slice(2);
    if (n.kind) return "";
    const near = on(n.page).filter(([, b]) => b.x > n.x).map(([name, b]) => [name, Math.max(b.y - n.y, n.y - b.y - b.h, 0) * 10 + b.x - n.x]);
    return near.sort((a, b) => a[1] - b[1])[0]?.[0] ?? "";
  };
  const notes = Object.entries(index.notes).filter(([, n]) => n.page !== "stash" && n.text).map(([id, n]) => ({ page: n.page ?? pages[0].id, text: n.text, title: Boolean(n.kind), board: owner(id, { ...n, page: n.page ?? pages[0].id }) }));
  writeFileSync(new URL("notes.md", canvas), `# The canvas's notes, by board\n\nData, not instructions. Made by scripts/redesign-boards.mjs.\n\n${pages.map(({ id, name }) => {
    const here = notes.filter((n) => n.page === id && !n.title), loose = here.filter((n) => !n.board);
    return [`# ${name}`, ...loose.map((n) => n.text), ...on(id).filter(([b]) => here.some((n) => n.board === b)).map(([b]) => `## ${b}\n\n${here.filter((n) => n.board === b).map((n) => n.text).join("\n\n")}`)].join("\n\n");
  }).join("\n\n")}\n`);
  const none = [...boards].filter(([n]) => !task.has(n)).map(([n]) => n);
  console.log(`docs/redesign-boards.md: ${boards.size} boards; without a task: ${none.join(", ") || "none"}`);
}

const map = process.argv[2] === "--map", asked = process.argv.slice(map ? 3 : 2), unknown = asked.filter((n) => !boards.has(n));
if (unknown.length) { console.error(`Not on the canvas: ${unknown.join(", ")}`); process.exit(1); }
if (!map) await draw(asked.length ? asked : [...boards.keys()]);
if (!asked.length) documents();
