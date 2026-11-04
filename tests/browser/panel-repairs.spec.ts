import { test, expect } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

test("flat panel controls have room and File branches open beside inline arrows on hover", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.goto("/");
  const panel = page.getByRole("complementary", { name: "Structure" });
  const title = panel.getByRole("heading", { name: "Layers", exact: true });
  await expect(title).toHaveCSS("font-size", "15px");
  for (const name of ["Collapse panel", "Project menu", "Layers page"]) {
    const control = panel.getByRole("button", { name, exact: true });
    await expect(control).toHaveCSS("border-top-width", "0px");
    await expect(control).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  }
  const bounds = (await panel.boundingBox())!;
  const collapse = (await panel.getByRole("button", { name: "Collapse panel" }).boundingBox())!;
  expect(bounds.x + bounds.width - collapse.x - collapse.width).toBeGreaterThanOrEqual(15);
  const pageSelect = (await panel.getByRole("button", { name: "Layers page" }).boundingBox())!;
  const add = (await panel.getByRole("button", { name: "Add", exact: true }).boundingBox())!;
  expect(add.x - pageSelect.x - pageSelect.width).toBeGreaterThanOrEqual(11);
  const name = (await panel.getByRole("textbox", { name: "Project name" }).boundingBox())!;
  const trigger = panel.getByRole("button", { name: "Project menu" });
  const triggerBox = (await trigger.boundingBox())!;
  expect(triggerBox.x - name.x - name.width).toBeGreaterThanOrEqual(11);
  await trigger.click();
  const file = page.getByRole("menuitem", { name: "File", exact: true });
  await file.hover();
  await expect(page.getByRole("menuitem", { name: "New Project", exact: true })).toBeVisible();
  const menu = (await file.locator("..").locator("..").boundingBox())!;
  expect(menu.x).toBeGreaterThan(triggerBox.x + triggerBox.width);
  const inline = await file.evaluate((el) => {
    const label = el.querySelector("span")!.getBoundingClientRect();
    const arrow = el.querySelector("span[aria-hidden]")!.getBoundingClientRect();
    return Math.abs(label.y + label.height / 2 - arrow.y - arrow.height / 2);
  });
  expect(inline).toBeLessThan(2);
  await page.screenshot({ path: info.outputPath("file-hover.png") });
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(
    panel.locator('[data-draggable],[data-dragging],[title="Drag to reorder"]'),
  ).toHaveCount(0);
  const rows = panel.locator("[data-layer-row]");
  const before = await rows.allTextContents();
  const row = (await rows.nth(1).boundingBox())!;
  await page.mouse.move(row.x + 80, row.y + row.height / 2);
  await page.mouse.down();
  await page.mouse.move(row.x + 80, row.y + 180, { steps: 10 });
  await page.mouse.up();
  expect(await rows.allTextContents()).toEqual(before);
});

test("Styles keeps the canvas and design inspector, opens a full-screen guide and retains theme edits", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Styles", exact: true }).click();
  const panel = page.getByRole("complementary", { name: "Structure" });
  const inspector = page.getByRole("complementary", { name: "Inspector" });
  await expect(inspector).toContainText("Layout");
  await expect(inspector).toContainText("Visibility");
  await expect(inspector.getByRole("button", { name: "Heading font", exact: true })).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Style guide" })).toHaveCount(0);
  await expect(page.locator("[data-canvas-frame]")).toBeVisible();
  for (const width of [1600, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    for (const mode of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: mode });
      await expect(page.locator("html")).toHaveAttribute("data-editor-theme", mode);
      await expect(panel).toHaveCSS(
        "background-color",
        mode === "dark" ? "rgb(29, 29, 29)" : "rgb(255, 255, 255)",
      );
      await expect(panel.getByRole("button", { name: "Edit Theme 1", exact: true })).toHaveCSS(
        "background-color",
        "rgb(255, 255, 255)",
      );
      await page.screenshot({ path: info.outputPath(`styles-${width}-${mode}.png`) });
      await panel.getByRole("button", { name: "Edit Theme 1", exact: true }).click();
      const guide = page.getByRole("dialog", { name: "Style guide" });
      const bounds = (await guide.boundingBox())!;
      expect(bounds).toEqual({ x: 0, y: 0, width, height: 800 });
      await guide.getByRole("button", { name: /^Accent: / }).click();
      await guide.getByRole("textbox", { name: "Hex colour" }).fill("#aa3355");
      await page.keyboard.press("Escape");
      await expect(guide).toBeVisible();
      await guide.getByRole("button", { name: "Heading font", exact: true }).click();
      await expect(guide.getByRole("listbox")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(guide).toBeVisible();
      await expect(guide.getByRole("listbox")).toHaveCount(0);
      await guide.getByRole("complementary", { name: "Brand settings" }).evaluate((el) => {
        el.scrollTop = 0;
      });
      await page.screenshot({ path: info.outputPath(`guide-${width}-${mode}.png`) });
      await guide.getByRole("button", { name: "Done", exact: true }).click();
      await expect(panel.getByRole("button", { name: "Edit Theme 1", exact: true })).toBeFocused();
    }
  }
  await panel.getByRole("button", { name: "Add theme", exact: true }).click();
  const guide = page.getByRole("dialog", { name: "Style guide" });
  await guide.getByRole("textbox", { name: "Theme name", exact: true }).fill("Rose");
  await guide.getByRole("button", { name: /^Accent: / }).click();
  await guide.getByRole("textbox", { name: "Hex colour" }).fill("#336699");
  await page.keyboard.press("Escape");
  await guide.getByRole("button", { name: "Done", exact: true }).click();
  await panel.getByRole("button", { name: "Edit Theme 1", exact: true }).click();
  await guide.getByRole("button", { name: "Apply theme", exact: true }).click();
  await expect(guide.getByRole("button", { name: "Accent: #aa3355", exact: true })).toBeVisible();
  await guide.getByRole("button", { name: "Done", exact: true }).click();
  await panel.getByRole("button", { name: "Add colour scheme", exact: true }).click();
  await guide.getByRole("button", { name: /^Scheme 1 light accent:/ }).click();
  await guide.getByRole("textbox", { name: "Hex colour" }).fill("#117755");
  await page.keyboard.press("Escape");
  await guide.getByRole("button", { name: "Done", exact: true }).click();
  await page.reload();
  await page.getByRole("button", { name: "Styles", exact: true }).click();
  await expect(panel.getByRole("button", { name: "Edit Rose", exact: true })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Edit Scheme 1", exact: true })).toBeVisible();
});

test("pages stay in a horizontal row and page selection centres the frame without resetting zoom", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Site", exact: true }).click();
  await page.getByRole("button", { name: "Duplicate Home", exact: true }).click();
  await page.getByRole("button", { name: "New page", exact: true }).click();
  const frames = page.locator("[data-canvas-frame]");
  await expect(frames).toHaveCount(3);
  const bounds = await frames.evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width };
    }),
  );
  expect(Math.abs(bounds[0].y - bounds[1].y)).toBeLessThan(1);
  expect(Math.abs(bounds[1].y - bounds[2].y)).toBeLessThan(1);
  expect(bounds[1].x).toBeGreaterThan(bounds[0].x + bounds[0].width);
  expect(bounds[2].x).toBeGreaterThan(bounds[1].x + bounds[1].width);
  await page.getByRole("button", { name: "Zoom presets", exact: true }).click();
  await page.getByRole("menuitem", { name: "25%", exact: true }).click();
  await page.getByRole("button", { name: /^Home \/$/, exact: true }).click();
  await expect
    .poll(async () => {
      const r = (await frames.first().boundingBox())!;
      return r.x;
    })
    .toBeGreaterThan(340);
  await expect(page.getByRole("button", { name: "Zoom presets", exact: true })).toContainText(
    "25%",
  );
  await page.screenshot({ path: info.outputPath("pages-horizontal.png") });
  await page.getByRole("button", { name: "Home copy /home-copy", exact: true }).click();
  await expect
    .poll(async () => {
      const r = (await frames.nth(1).boundingBox())!;
      return r.x;
    })
    .toBeGreaterThan(340);
  await frames.nth(1).locator("[data-slot=heading]").first().click();
  await expect(page.getByRole("complementary", { name: "Inspector" })).toContainText("Heading");
});
