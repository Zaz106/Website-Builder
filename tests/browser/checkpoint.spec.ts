import { test, expect, type Page } from "@playwright/test";

async function fileAction(page: Page, name: string) {
  await page.getByRole("button", { name: "Project menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "File", exact: true }).click();
  await page.getByRole("menuitem", { name, exact: true }).click();
}

test("project versions survive reload, restore content, and duplicate independently", async ({
  page,
}) => {
  await page.goto("/");
  const heading = page.locator("[data-canvas-frame] [data-slot=heading]").first();
  const original = await heading.textContent();
  await fileAction(page, "Version History");
  let dialog = page.getByRole("dialog", { name: "Version history" });
  await dialog.getByRole("button", { name: "Create checkpoint" }).click();
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await heading.dblclick();
  await page
    .getByRole("form", { name: "Edit canvas text" })
    .getByRole("textbox")
    .fill("Version after checkpoint");
  await page.keyboard.press("Control+Enter");
  await expect(heading).toHaveText("Version after checkpoint");
  await page.reload();
  await expect(heading).toHaveText("Version after checkpoint");
  await fileAction(page, "Version History");
  dialog = page.getByRole("dialog", { name: "Version history" });
  await dialog.getByRole("button", { name: "Restore", exact: true }).click();
  await expect(heading).toHaveText(original!);
  await fileAction(page, "Duplicate Project");
  await expect(page.getByRole("textbox", { name: "Project name", exact: true })).toHaveValue(
    /copy$/,
  );
  await fileAction(page, "Open Project");
  const open = page.getByRole("dialog", { name: "Open project" });
  await expect(open.getByRole("button").filter({ hasText: "copy" })).toBeDisabled();
  await open.getByRole("button", { name: "Close", exact: true }).click();
  await fileAction(page, "Delete Project");
  await page
    .getByRole("dialog", { name: "Delete project" })
    .getByRole("button", { name: "Delete project permanently" })
    .click();
  await expect(page.getByRole("textbox", { name: "Project name", exact: true })).not.toHaveValue(
    /copy$/,
  );
  await page.reload();
  await fileAction(page, "Open Project");
  await expect(open.getByRole("button").filter({ hasText: "copy" })).toHaveCount(0);
  await open.getByRole("button", { name: "Close", exact: true }).click();
  await fileAction(page, "New Project");
  await fileAction(page, "Version History");
  await expect(dialog.getByRole("button", { name: "Restore", exact: true })).toHaveCount(0);
});

test("Insert and media Library are separate, uploads persist and removal is explicit", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Workspace tools" })
    .getByRole("button", { name: "Library", exact: true })
    .click();
  await page.locator("input[type=file]").setInputFiles({
    name: "brief.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Approved brief"),
  });
  await expect(page.getByText("brief.txt", { exact: true })).toBeVisible();
  await page.reload();
  await page
    .getByRole("navigation", { name: "Workspace tools" })
    .getByRole("button", { name: "Library", exact: true })
    .click();
  await expect(page.getByText("brief.txt", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Remove brief.txt", exact: true }).click();
  await expect(page.getByText("brief.txt", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Add media", exact: true }).click();
  await page.getByRole("menuitem", { name: "Add YouTube reference", exact: true }).click();
  await page.getByRole("textbox", { name: "Video name", exact: true }).fill("Demo video");
  await page
    .getByRole("textbox", { name: "YouTube URL", exact: true })
    .fill("https://youtu.be/dQw4w9WgXcQ");
  await page.getByRole("button", { name: "Add reference", exact: true }).click();
  await expect(page.getByText("Demo video", { exact: true })).toBeVisible();
  await page
    .getByRole("navigation", { name: "Workspace tools" })
    .getByRole("button", { name: "Insert", exact: true })
    .click();
  await expect(
    page
      .getByRole("complementary", { name: "Structure" })
      .getByRole("heading", { name: "Insert", exact: true }),
  ).toBeVisible();
});

test("project submenus support keyboard return and brand/settings stay outside Inspector", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Project menu", exact: true }).click();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("menuitem", { name: "New Project", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("menuitem", { name: "File", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await page
    .getByRole("navigation", { name: "Workspace tools" })
    .getByRole("button", { name: "Styles", exact: true })
    .click();
  await expect(page.getByRole("complementary", { name: "Inspector" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Style guide" })).toHaveCount(0);
  await page.getByRole("button", { name: "Add colour scheme", exact: true }).click();
  const guide = page.getByRole("dialog", { name: "Style guide" });
  await expect(guide).toBeVisible();
  await expect(guide.getByRole("textbox").first()).toHaveValue("Scheme 1");
  await guide.getByRole("button", { name: "Done", exact: true }).click();
  await page.getByRole("button", { name: "Site settings", exact: true }).click();
  await page.getByRole("button", { name: "Domains", exact: true }).click();
  await expect(page.getByText("Domains is not connected", { exact: false })).toBeVisible();
});

test("multipage frames share edits and undo while preserving zoom and page context", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Site", exact: true }).click();
  await page.getByRole("button", { name: "Duplicate Home", exact: true }).click();
  await expect(page.locator("[data-canvas-frame]")).toHaveCount(2);
  await page.getByRole("button", { name: "Zoom presets", exact: true }).click();
  await page.getByRole("menuitem", { name: "50%", exact: true }).click();
  await page.getByRole("button", { name: "Home copy /home-copy", exact: true }).click();
  const logos = page.locator(
    "[data-canvas-frame] [data-site-root] > [data-section-id]:first-child [data-slot=logo]",
  );
  const original = await logos.first().textContent();
  await logos.nth(1).click();
  const inspector = page.getByRole("complementary", { name: "Inspector" });
  await inspector.getByRole("radio", { name: "Content", exact: true }).click();
  await inspector.getByRole("textbox", { name: "Logo Text", exact: true }).fill("Shared brand");
  await expect(logos.first()).toHaveText("Shared brand");
  await expect(logos.nth(1)).toHaveText("Shared brand");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(logos.first()).toHaveText(original!);
  await expect(logos.nth(1)).toHaveText(original!);
  await page.getByRole("button", { name: /^Home \/$/ }).click();
  await expect(page.getByRole("button", { name: "Zoom presets", exact: true })).toContainText(
    "50%",
  );
  await page.getByRole("button", { name: "New page", exact: true }).click();
  await expect(page.locator("[data-canvas-frame]")).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Zoom presets", exact: true })).toContainText(
    "50%",
  );
});
