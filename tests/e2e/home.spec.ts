// My designs (SPEC §15.46): starting something new from the page itself, with no editor open around it.
import { expect, test } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { createPattern } from "../../src/core/pattern/createPattern";
import { SyncServer } from "../support/syncServer";
import { patternRoutes, signedInAccount } from "./account";
import { editorState } from "./helpers";

test("New ▸ Blank design: the form opens on the page, a preset is saved, Create opens the editor on it", async ({ page, context }) => {
  const server = new SyncServer();
  server.savePattern({ ...serializePattern(createPattern(10, 10, "Bird")), id: "bird", name: "Bird" });
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "design"));
  await signedInAccount(context, { server });
  await patternRoutes(context, server);
  await page.goto("/en/patterns");
  await page.getByTestId("home-new").getByRole("button").click();
  await page.getByRole("menuitem", { name: "Blank design" }).click();
  const dlg = page.getByTestId("new-pattern");
  await expect(dlg).toBeVisible();

  await dlg.getByTestId("new-uses").getByRole("switch", { name: "Partial stitches" }).click();
  await dlg.getByTestId("save-preset").getByRole("button").click();
  await dlg.getByPlaceholder("Preset name").fill("My own");
  await dlg.getByPlaceholder("Preset name").press("Enter");
  await expect(page.getByTestId("page-toast")).toContainText("Saved as “My own”");
  await expect(dlg.getByTestId("presets").getByRole("radio", { name: /My own/ })).toHaveAttribute("aria-checked", "true");

  await dlg.getByRole("textbox").first().fill("Wren");
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/editor/);
  await expect.poll(() => editorState<string>(page, "(ed) => ed.doc.name").catch(() => "")).toBe("Wren");
});
