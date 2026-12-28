import { expect, test } from "@playwright/test";
import { signedInAccount } from "./account";
import { NOW, sample, seen } from "./sample";

// The admin's Access page (SPEC §15.68): a plan and a role changed and saved, and a save that fails.
test("an account's plan and role are changed and saved; a failed save is said and can be repeated", async ({ page }) => {
  const context = page.context();
  await seen(context);
  const admin = { id: "u", email: "e2e@example.com", role: "admin" };
  await signedInAccount(context, { server: sample(), user: admin });
  await context.route("**/api/admin/access?*", (r) => r.fulfill({ json: [{ id: "u2", email: "maker@example.com", admin: false, created: NOW, plan: "free", grants: [{ role: "design" }] }] }));
  const sent: unknown[] = [];
  let refuse = false;
  await context.route("**/api/admin/access/u2", (r) => {
    sent.push(r.request().postDataJSON());
    return r.fulfill(refuse ? { status: 500, json: {} } : { json: { ok: true } });
  });
  await page.goto("/en/access");

  const row = page.getByTestId("access-row");
  const save = row.getByTestId("access-save");
  await expect(save).toBeDisabled();
  await row.getByTestId("plan-pro").click();
  await row.getByTestId("grant-stitch").check();
  await save.click();
  // saved, not only being saved: what's typed meanwhile is replaced by what was sent
  await expect(save).not.toHaveAttribute("aria-busy", "true");
  await expect(save).toBeDisabled();
  expect(sent).toEqual([{ plan: "pro", grants: [{ role: "design" }, { role: "stitch" }] }]);

  refuse = true;
  await row.getByPlaceholder("Note").fill("tester");
  await save.click();
  await expect(row.getByRole("alert")).toHaveText("Couldn’t save — try again");
  await expect(save).toBeEnabled();
  refuse = false;
  await save.click();
  await expect(save).toBeDisabled();
  await expect(row.getByRole("alert")).toHaveCount(0);
  expect(sent).toHaveLength(3);
});
