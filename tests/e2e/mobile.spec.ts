// The phone and tablet UI (docs/mobile-plan.md). Runs in the `phone` and `tablet` projects only (touch, narrow).
import { expect, test } from "@playwright/test";
import { signedInAccount } from "./account";

test("2.4: a dialog is a sheet from the bottom; Android back closes it first, then goes back a page", async ({ page, context }) => {
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context);
  await page.goto("/en/projects");
  await page.getByTestId("tab-projects").waitFor({ state: "attached" }).catch(() => {});
  await page.goto("/en/account");
  await page.getByTestId("account-delete").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  // a sheet: as wide as the screen, at its bottom, its buttons touch-sized
  const view = page.viewportSize()!;
  await expect.poll(async () => { const b = (await dialog.boundingBox())!; return [Math.round(b.width), Math.round(b.y + b.height)]; }).toEqual([view.width, view.height]);
  expect((await dialog.getByRole("button", { name: "Cancel" }).boundingBox())!.height).toBeGreaterThanOrEqual(47);
  // back: the dialog first, the page after
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/\/en\/account$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/projects$/);
});

test("2.4: closing a sheet from the screen leaves the history as it was", async ({ page, context }) => {
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context);
  await page.goto("/en/projects");
  await page.goto("/en/account");
  const before = await page.evaluate(() => history.length);
  await page.getByTestId("account-delete").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.waitForTimeout(300);
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/projects$/);
  expect(before).toBeGreaterThan(0);
});

test("2.8: a file shared to the installed app is kept on the device by its worker, offline too — and the window goes on to /receive", async ({ page, context }) => {
  test.setTimeout(120_000);
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context);
  await page.goto("/en/help");
  // the tiny worker serves any visit; installing the app brings the full one
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration("/"))?.active?.scriptURL ?? ""), { timeout: 30_000 }).toMatch(/\/sw\.js$/);
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration("/"))?.active?.scriptURL ?? ""), { timeout: 90_000 }).toMatch(/\/sw-app\.js$/);
  await page.reload();
  await context.setOffline(true);
  const sent = await page.evaluate(async () => {
    const form = new FormData();
    form.append("files", new File(["<chart/>"], "storks.oxs", { type: "application/octet-stream" }));
    form.append("files", new File(["x"], "photo.jpg", { type: "image/jpeg" }));
    // the share sheet's POST, as Chrome makes it (the worker answers with a redirect to the Received screen)
    const res = await fetch("/share?l=en", { method: "POST", body: form, redirect: "manual" });
    return { type: res.type, status: res.status };
  });
  // a manual redirect is opaque to a page; the entry is what matters
  expect(sent.type).toBe("opaqueredirect");
  const entries = await page.evaluate(() => new Promise<{ name: string; type: string }[][]>((resolve) => {
    const r = indexedDB.open("xbird-inbox", 1);
    r.onsuccess = () => {
      const q = r.result.transaction("files").objectStore("files").getAll();
      q.onsuccess = () => resolve((q.result as { files: { name: string; type: string }[] }[]).map((e) => e.files.map((f) => ({ name: f.name, type: f.type }))));
    };
  }));
  expect(entries).toEqual([[{ name: "storks.oxs", type: "application/octet-stream" }, { name: "photo.jpg", type: "image/jpeg" }]]);
  await context.setOffline(false);
});

// 2.10: the server's text pages (landing, help, privacy, support) fit a phone: nothing sideways, nothing cut off
for (const path of ["/en", "/uk", "/en/help", "/en/help/draw", "/en/privacy", "/en/support", "/uk/help"])
  test(`2.10: ${path} fits the screen — no sideways scroll`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const over = await page.evaluate(() => {
      const w = document.documentElement.clientWidth;
      const wide = [...document.querySelectorAll<HTMLElement>("body *")].filter((e) => e.getBoundingClientRect().right > w + 1 && getComputedStyle(e).position !== "fixed" && !e.closest("[data-allow-overflow]")).slice(0, 5).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().right)}>${w}`);
      return { scroll: document.documentElement.scrollWidth - w, wide };
    });
    expect(over.scroll, over.wide.join("\n")).toBeLessThanOrEqual(0);
  });
