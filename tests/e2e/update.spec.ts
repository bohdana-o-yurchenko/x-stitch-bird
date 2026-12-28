// B69 M4, L2: a new version under a running installed app, and a database upgrade from another tab.
import { createServer, request, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test, type Page } from "@playwright/test";
import { asInstalled, signedInAccount, seed } from "./account";
import { countToasts, toastsSaid } from "./helpers";

/**
 * The app through a door of its own, where a "new build" can be deployed: the full service worker's script changes.
 * `deploy(true)`: the same build once more — another script, the same version.
 */
async function deployable(target: string) {
  const state = { deployed: false, same: false };
  const server: Server = createServer((req, res) => {
    const out = request(new URL(req.url!, target), { method: req.method, headers: { ...req.headers, "accept-encoding": "identity" } }, (from) => {
      if (!(state.deployed && req.url!.startsWith("/sw-app.js"))) {
        res.writeHead(from.statusCode!, from.headers);
        return void from.pipe(res);
      }
      let body = "";
      from.on("data", (d) => (body += d));
      from.on("end", () => {
        const headers = { ...from.headers };
        delete headers["content-length"];
        res.writeHead(from.statusCode!, headers);
        if (state.same) return void res.end(`${body}\n// again\n`);
        // another build: its own saved copy and version, and it says so when asked
        res.end(body.replace(/const CACHE = PREFIX \+ "/, 'const CACHE = PREFIX + "next-').replace(/version: "/g, 'version: "next-') + '\nself.addEventListener("message", (e) => e.data === "which" && e.source.postMessage("next"));\n');
      });
    });
    req.pipe(out);
  });
  await new Promise<void>((ok) => server.listen(0, ok));
  return { url: `http://localhost:${(server.address() as AddressInfo).port}`, deploy: (same = false) => void Object.assign(state, { deployed: true, same }), close: () => server.close() };
}

const fullWorker = (page: Page) => expect.poll(() => page.evaluate(async () => {
  const r = await navigator.serviceWorker.getRegistration("/");
  return !!r?.active?.scriptURL.endsWith("/sw-app.js") && r.active.state === "activated" && !!navigator.serviceWorker.controller;
}), { timeout: 90_000 }).toBe(true);

const which = (page: Page) => page.evaluate(() => new Promise<string>((ok) => {
  navigator.serviceWorker.addEventListener("message", (e) => ok(e.data as string));
  navigator.serviceWorker.startMessages();
  navigator.serviceWorker.controller!.postMessage("which");
  setTimeout(() => ok("first"), 1000);
}));

for (const found of ["saved already", "not looked for yet"] as const)
  test(`installed: a new version (${found}) — one Reload brings it, served by the new worker`, async ({ context, page, baseURL }) => {
    test.setTimeout(150_000);
    const door = await deployable(baseURL!);
    try {
      const account = await signedInAccount(context);
      await asInstalled(context);
      await page.goto(`${door.url}/en/projects`);
      await fullWorker(page);
      await page.reload();
      expect(await which(page)).toBe("first");
      door.deploy();
      if (found === "saved already") {
        // coming back to the front, the app looks for a new version
        await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
        await expect(page.getByTestId("sync-word")).toHaveText("Update", { timeout: 60_000 });
        // the download was told, and its end said with a Reload (quick wins QW7)
        await expect(page.getByTestId("page-toast")).toContainText("A new version is downloaded");
      } else {
        // the account has data of a newer app: sync stops until the app is updated
        account.server.push("stash", "stash:dmc:310", { id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 1, metres: 0 } as never, 0, ["x"], "c-new");
        account.server.rows.get("stash/stash:dmc:310")!.v = 99;
        // coming back to the front syncs (Sync now shows only when something is stuck)
        await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
        await expect(page.getByTestId("sync-word")).toContainText("A new version is ready");
        account.server.rows.get("stash/stash:dmc:310")!.v = 1;
      }
      await page.getByTestId("sync-button").click();
      const loaded = page.waitForEvent("load", { timeout: 90_000 });
      await page.getByTestId("sync-reload").click();
      await loaded;
      await fullWorker(page);
      expect(await which(page)).toBe("next");
    } finally {
      door.close();
    }
  });

test("installed: the same build saved once more isn't a new version — nothing said, no Update", async ({ context, page, baseURL }) => {
  test.setTimeout(150_000);
  const door = await deployable(baseURL!);
  try {
    await signedInAccount(context);
    await asInstalled(context);
    await countToasts(context, "A new version");
    await page.goto(`${door.url}/en/projects`);
    await fullWorker(page);
    await page.reload();
    door.deploy(true);
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration("/"))?.waiting), { timeout: 60_000 }).toBe(true);
    await page.waitForTimeout(1000);
    expect(await toastsSaid(page)).toBe(0);
    await page.getByTestId("sync-button").click();
    await expect(page.getByTestId("device-section")).toBeVisible();
    await expect(page.getByTestId("sync-reload")).toHaveCount(0);
  } finally {
    door.close();
  }
});

test("a newer version opening the database in another tab: this one says to reload", async ({ context, page }) => {
  const account = await signedInAccount(context);
  seed(account.server, "stash", [{ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 1, metres: 0 }]);
  await page.goto("/en/threads");
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced");
  const other = await context.newPage();
  await other.goto("/en/privacy");
  // the test's own raised version: the app's stays what it is
  await other.evaluate(() => new Promise((ok) => {
    const r = indexedDB.open("xbird-u-u", 3);
    r.onsuccess = () => ok(r.result.close());
  }));
  await expect(page.getByTestId("db-outdated")).toContainText("A new version is open in another tab");
  // no way round it: only Reload (redesign D3)
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("db-outdated").getByRole("button")).toHaveText(["Reload"]);
});

test("waiting for an older tab to let go of the database: says to close the others", async ({ context, page }) => {
  await signedInAccount(context);
  const old = await context.newPage();
  // a file of the site, not the app: nothing else opens the database here
  await old.goto("/icon.svg");
  // an older version's tab that doesn't close when asked
  await old.evaluate(() => new Promise((ok) => {
    const r = indexedDB.open("xbird-u-u", 1);
    r.onsuccess = () => ok(((window as unknown as { held: IDBDatabase }).held = r.result) && true);
  }));
  await page.goto("/en/threads");
  await expect(page.getByTestId("db-blocked")).toContainText("Close the other tabs");
  // it can't be closed, and has nothing to press: it leaves with the other tab (redesign D3)
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("db-blocked").getByRole("button")).toHaveCount(0);
  await expect(page.getByTestId("db-blocked")).toBeVisible();
  await old.close();
  await expect(page.getByTestId("db-blocked")).toHaveCount(0);
});
