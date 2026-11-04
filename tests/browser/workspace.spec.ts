import { test, expect } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

test("workspace rail preserves tools, Brief and Flow, with local account and share menus", async ({
  page,
}) => {
  await page.goto("/");
  const rail = page.getByRole("navigation", { name: "Workspace tools" });
  for (const name of ["Site", "Layers", "Styles", "Insert", "Library"]) {
    await rail.getByRole("button", { name, exact: true }).click();
    await expect(rail.getByRole("button", { name, exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(
      page
        .getByRole("complementary", { name: "Structure" })
        .getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  }
  await page.getByRole("radio", { name: "Brief", exact: true }).click();
  await expect(page.getByRole("region", { name: "Site brief" })).toBeVisible();
  await expect(page.getByText("Brief preview", { exact: false })).toBeVisible();
  await expect(page.getByRole("toolbar", { name: "Canvas", exact: true })).toHaveCount(0);
  await page.getByRole("radio", { name: "Flow", exact: true }).click();
  await expect(page.getByRole("radio", { name: "Flow", exact: true })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await page.getByRole("button", { name: "Site settings", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Site settings", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Account", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: /Profile details/ })).toBeFocused();
  await page.keyboard.press("End");
  await expect(page.getByRole("menuitem", { name: "Help", exact: true })).toBeFocused();
  await expect(page.getByRole("menuitem", { name: /Log out/ })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Account", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Share site", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Share site" });
  await expect(dialog).toContainText("has not been published or shared");
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
});

test("personal notes persist separately and never enter site history", async ({ page }) => {
  await page.goto("/");
  const frame = page.locator("[data-canvas-frame]");
  await expect(frame).toBeVisible();
  const before = await frame.innerHTML();
  await page.getByRole("button", { name: "Personal notes", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Personal notes" });
  await dialog.getByLabel("Add a note").fill("Use approved portfolio artwork");
  await dialog.getByRole("button", { name: "Save note" }).click();
  await expect(dialog.getByText("Use approved portfolio artwork", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  expect(await frame.innerHTML()).toBe(before);
  await expect(page.getByRole("button", { name: "Undo", exact: true })).toBeDisabled();
  await page.reload();
  await page.getByRole("button", { name: "Personal notes", exact: true }).click();
  await expect(dialog.getByText("Use approved portfolio artwork", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Delete note" }).click();
  await expect(dialog.getByText("No notes yet.")).toBeVisible();
});

test("canvas text editing saves through undo and supports cancellation and repeated items", async ({
  page,
}) => {
  await page.goto("/");
  const heading = page.locator("[data-canvas-frame] [data-slot='heading']").first();
  const before = await heading.textContent();
  await heading.dblclick();
  const editor = page.getByRole("form", { name: "Edit canvas text" });
  await editor.getByRole("textbox").fill("Edited on the canvas");
  await editor.getByRole("button", { name: "Save text" }).click();
  await expect(heading).toHaveText("Edited on the canvas");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(heading).toHaveText(before!);
  await heading.dblclick();
  await editor.getByRole("textbox").fill("Cancelled");
  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0);
  await expect(heading).toHaveText(before!);
  const first = page.locator("[data-canvas-frame] [data-slot='cardTitle']").first();
  const second = page.locator("[data-canvas-frame] [data-slot='cardTitle']").nth(1);
  const secondBefore = await second.textContent();
  await first.dblclick();
  await editor.getByRole("textbox").fill("First card only");
  await page.keyboard.press("Control+Enter");
  await expect(first).toHaveText("First card only");
  await expect(second).toHaveText(secondBefore!);
});

test("Layers expands elements and replacement opens over the right inspector", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  const layers = page.getByRole("button", { name: "Layers", exact: true });
  if ((await layers.getAttribute("aria-pressed")) !== "true") await layers.click();
  const structure = page.getByRole("complementary", { name: "Structure" });
  await structure.getByRole("button", { name: "Elements of Media Split", exact: true }).click();
  await structure.getByRole("button", { name: "Heading", exact: true }).click();
  await expect(page.getByRole("complementary", { name: "Inspector" })).toContainText("Heading");
  await page.keyboard.press("Escape");
  await page
    .getByRole("complementary", { name: "Inspector" })
    .getByRole("button", { name: "Change", exact: true })
    .click();
  const picker = page.getByRole("complementary", { name: "Change hero", exact: true });
  await expect(picker).toBeVisible();
  const inspector = (await page.locator('[aria-label="Inspector"]').boundingBox())!;
  const box = (await picker.boundingBox())!;
  expect(Math.abs(box.x - inspector.x)).toBeLessThan(2);
  await page.screenshot({ path: testInfo.outputPath("replacement-right.png") });
  await picker.getByRole("button", { name: "Close", exact: true }).click();
  await expect(picker).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Zoom in", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Zoom out", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Zoom presets", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "100%", exact: true })).toBeVisible();
});

test("notes remain usable in-session when storage is blocked", async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key.startsWith("builder:notes:")) throw new DOMException("Blocked", "QuotaExceededError");
      original.call(this, key, value);
    };
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Personal notes", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Personal notes" });
  await dialog.getByLabel("Add a note").fill("Session note");
  await dialog.getByRole("button", { name: "Save note" }).click();
  await expect(dialog.getByRole("status")).toContainText("session only");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Personal notes", exact: true }).click();
  await expect(dialog.getByText("Session note", { exact: true })).toBeVisible();
});

test("account menu and header actions fit a short desktop in both themes", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.goto("/");
  for (const mode of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: mode });
    for (const name of ["Brief", "Canvas", "Flow", "AI"]) {
      const tab = page.getByRole("radio", { name, exact: true });
      const box = (await tab.boundingBox())!;
      expect(box.x).toBeGreaterThan(180);
      expect(box.x + box.width).toBeLessThan(750);
    }
    await page.getByRole("button", { name: "Account", exact: true }).click();
    const menu = page.getByRole("menu");
    const bounds = (await menu.boundingBox())!;
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.y).toBeGreaterThanOrEqual(60);
    expect(bounds.y + bounds.height).toBeLessThan(580);
    await page.screenshot({ path: testInfo.outputPath(`account-${mode}.png`) });
    await page.keyboard.press("Escape");
  }
});
