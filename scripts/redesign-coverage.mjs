#!/usr/bin/env node
// Every data-testid of src/ui/testIds.baseline.json is in docs/redesign-inventory.md: in the testIds column of a
// surface, or in the "not visible" list. Fails with the missing ones.
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const baseline = JSON.parse(read("src/ui/testIds.baseline.json"));
const lines = read("docs/redesign-inventory.md").split("\n");

const listed = new Set();
const add = (text) => { for (const [, id] of text.matchAll(/`([^`]+)`/g)) listed.add(id); };
let column = -1, hidden = false;
for (const line of lines) {
  if (line.startsWith("## ")) hidden = line === "## Test ids not visible on screen";
  if (hidden && line.startsWith("- ")) add(line.split(" — ")[0]);
  if (!line.startsWith("|")) column = -1;
  else if (column < 0) column = line.split("|").map((c) => c.trim()).indexOf("testIds");
  else add(line.split("|")[column]);
}

const missing = baseline.filter((id) => !listed.has(id));
if (missing.length) {
  console.error(`${missing.length} of ${baseline.length} test ids are not in docs/redesign-inventory.md:\n  ${missing.join("\n  ")}`);
  process.exit(1);
}
console.log(`All ${baseline.length} test ids are in docs/redesign-inventory.md.`);
