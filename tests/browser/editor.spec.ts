import { test, expect } from "@playwright/test";

test("one click focuses an element, visibility restores, and edits survive reload", async ({
  page,
}) => {
  await page.goto("/");
  const frame = page.locator("[data-canvas-frame]");
  const heading = frame.locator("[data-slot='heading']").first();
  const hero = heading.locator("xpath=ancestor::*[@data-section-id][1]");
  await heading.click();
  const inspector = page.getByRole("complementary", { name: "Inspector" });
  await expect(inspector.getByRole("button", { name: "Back to block" })).toHaveCount(0);
  await inspector.getByRole("radio", { name: "Content", exact: true }).click();
  await inspector.getByRole("textbox", { name: "Heading", exact: true }).fill("A better homepage");
  await expect(heading).toHaveText("A better homepage");

  await page.keyboard.press("Escape");
  await inspector.getByRole("radio", { name: "Design", exact: true }).click();
  await inspector.getByRole("button", { name: "Hide Secondary button" }).click();
  await expect(hero.locator("[data-slot='secondary']")).toHaveCount(0);
  await inspector.getByRole("button", { name: "Show Secondary button" }).click();
  await expect(hero.locator("[data-slot='secondary']")).toBeVisible();

  await page.getByRole("button", { name: "Project menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "File", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: /^Saved/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(frame.getByText("A better homepage", { exact: true })).toBeVisible();
});

test("repeated content edits one item and element shortcuts do not delete its block", async ({
  page,
}) => {
  await page.goto("/");
  const frame = page.locator("[data-canvas-frame]");
  const title = frame.locator("[data-slot='cardTitle']").first();
  await title.click();
  const inspector = page.getByRole("complementary", { name: "Inspector" });
  await inspector.getByRole("radio", { name: "Content", exact: true }).click();
  await inspector
    .getByRole("textbox", { name: "Title", exact: true })
    .fill("Only this card changes");
  await expect(title).toHaveText("Only this card changes");
  await expect(frame.locator("[data-slot='cardTitle']").nth(1)).not.toHaveText(
    "Only this card changes",
  );
  await page.keyboard.press("Delete");
  await expect(title).toHaveText("Only this card changes");
  await page.keyboard.press("Escape");
  await inspector.getByRole("radio", { name: "Design", exact: true }).click();
  await expect(inspector.getByText("Elements", { exact: true })).toBeVisible();
});

test("the restored starter keeps content within all four canvas widths", async ({ page }) => {
  await page.goto("/");
  for (const viewport of ["Mobile", "Tablet", "Laptop", "Desktop"]) {
    await page.getByRole("button", { name: new RegExp(viewport) }).click();
    const overflow = await page
      .locator("[data-canvas-frame] [data-site-root]")
      .evaluate((root) =>
        [...root.querySelectorAll<HTMLElement>("[data-section-id]")]
          .filter((section) => section.scrollWidth > section.clientWidth + 2)
          .map((section) => section.id),
      );
    expect(overflow, viewport).toEqual([]);
  }
  await page.screenshot({ path: ".tmp/current-editor.png" });
});
