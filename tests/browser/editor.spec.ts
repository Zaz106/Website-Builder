import { test, expect } from "@playwright/test";

test("element editing is scoped, optional content restores, and undo survives reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("radio", { name: "Pages", exact: true }).click();
  await page.getByRole("button", { name: "Construction homepage", exact: true }).click();
  const frame = page.locator("[data-canvas-frame]");
  const hero = frame.locator("section[data-layout='heroImage']");
  const heading = hero.locator("[data-slot='heading']");
  await heading.click();
  await heading.click();
  const inspector = page.getByRole("complementary", { name: "Inspector" });
  await expect(inspector.getByRole("button", { name: "Back to block" })).toBeVisible();
  await expect(inspector.getByRole("button", { name: /Delete/ })).toHaveCount(0);
  await inspector.getByRole("textbox", { name: "Heading", exact: true }).fill("A better construction homepage");
  await expect(heading).toHaveText("A better construction homepage");
  await hero.locator("[data-slot='body']").click();
  await inspector.getByRole("switch", { name: "Show Body" }).click();
  await expect(hero.locator("[data-slot='body']")).toHaveCount(0);
  await inspector.getByRole("button", { name: "Back to block" }).click();
  await inspector.getByRole("button", { name: "Body · hidden", exact: true }).click();
  await inspector.getByRole("switch", { name: "Show Body" }).click();
  await expect(hero.locator("[data-slot='body']")).toBeVisible();
  await page.screenshot({ path: ".tmp/editor-element.png" });
  await page.getByRole("button", { name: /Undo/ }).click();
  await expect(hero.locator("[data-slot='body']")).toHaveCount(0);
  await page.getByRole("button", { name: /Redo/ }).click();
  await expect(hero.locator("[data-slot='body']")).toBeVisible();
  // Do not mistake the previous revision's transient “Saved” badge for this edit.
  await expect(page.getByText("Saving…", { exact: true })).toBeVisible();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole("radio", { name: "Pages", exact: true }).click();
  await page.getByRole("button", { name: "Construction homepage /construction-homepage" }).click();
  await expect(frame.getByText("A better construction homepage", { exact: true })).toBeVisible();
});

test("repeated content edits one item and element shortcuts do not delete its block", async ({ page }) => {
  await page.goto("/");
  const frame = page.locator("[data-canvas-frame]");
  const title = frame.locator("[data-slot='cardTitle']").first();
  await title.click(); await title.click();
  const inspector = page.getByRole("complementary", { name: "Inspector" });
  await inspector.getByRole("textbox", { name: "Title", exact: true }).fill("Only this card changes");
  await expect(title).toHaveText("Only this card changes");
  await expect(frame.locator("[data-slot='cardTitle']").nth(1)).not.toHaveText("Only this card changes");
  await title.click();
  await page.keyboard.press("Delete");
  await expect(title).toHaveText("Only this card changes");
  await page.keyboard.press("Escape");
  await expect(inspector.getByRole("button", { name: "Back to block" })).toHaveCount(0);
});

test("both templates keep content within all four canvas widths", async ({ page }) => {
  await page.goto("/");
  for (const template of ["Construction homepage", "Studio homepage"]) {
    await page.getByRole("radio", { name: "Pages", exact: true }).click();
    await page.getByRole("button", { name: template, exact: true }).click();
    for (const viewport of ["Mobile", "Tablet", "Laptop", "Desktop"]) {
      await page.getByRole("button", { name: new RegExp(viewport) }).click();
      const overflow = await page.locator("[data-canvas-frame] [data-site-root]").evaluate(root =>
        [...root.querySelectorAll<HTMLElement>("[data-section-id]")].filter(section => section.scrollWidth > section.clientWidth + 2).map(section => section.id));
      expect(overflow, `${template} / ${viewport}`).toEqual([]);
    }
    await page.screenshot({ path: `.tmp/${template.startsWith("Studio") ? "studio" : "construction"}-editor.png` });
  }
});
