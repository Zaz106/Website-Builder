import { test, expect } from "@playwright/test";

const key = "builder:editor-theme";

test("theme follows system until chosen, persists, and leaves the site and history unchanged", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const frame = page.locator("[data-canvas-frame]");
  await expect(frame).toBeVisible();
  const siteBefore = await frame.evaluate((el) => {
    const css = getComputedStyle(el.querySelector("h1")!);
    return [el.innerHTML, css.color, css.fontSize, css.fontFamily];
  });
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.getByRole("button", { name: "Switch to light mode" })).toBeVisible();
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-editor-theme", "light");
  await page.emulateMedia({ colorScheme: "light" });
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-editor-theme", "light");
  expect(
    await frame.evaluate((el) => {
      const css = getComputedStyle(el.querySelector("h1")!);
      return [el.innerHTML, css.color, css.fontSize, css.fontFamily];
    }),
  ).toEqual(siteBefore);
  await expect(page.getByRole("button", { name: "Undo", exact: true })).toBeDisabled();
  await page.reload();
  await expect(page.getByRole("button", { name: "Switch to dark mode" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("saved preference applies before hydration", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript((storageKey) => localStorage.setItem(storageKey, "dark"), key);
  await page.route("**/_next/**/*.js*", (route) => route.abort());
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-editor-theme", "dark");
  await expect(page.getByText("Loading project…")).toBeVisible();
  await expect(page.locator(".editor-root")).toHaveCSS("background-color", "rgb(20, 20, 20)");
});

test("open portalled font menu follows system theme and preserves keyboard selection", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.locator("[data-canvas-frame] [data-slot=heading]").first().click();
  const font = page
    .getByRole("complementary", { name: "Inspector" })
    .getByRole("button", { name: "Font", exact: true });
  await font.click();
  const list = page.getByRole("listbox");
  await expect(list).toBeVisible();
  await expect(list).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(list).toHaveCSS("background-color", "rgb(28, 28, 28)");
  await page.keyboard.press("Escape");
  await expect(list).not.toBeVisible();
  await expect(font).toBeFocused();
});

test("theme remains usable when preference storage throws", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript((storageKey) => {
    const read = Storage.prototype.getItem;
    const write = Storage.prototype.setItem;
    Storage.prototype.getItem = function (name) {
      if (name === storageKey) throw new DOMException("Blocked", "SecurityError");
      return read.call(this, name);
    };
    Storage.prototype.setItem = function (name, value) {
      if (name === storageKey) throw new DOMException("Blocked", "QuotaExceededError");
      return write.call(this, name, value);
    };
  }, key);
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.getByRole("button", { name: "Switch to dark mode" })).toBeVisible();
  await page.emulateMedia({ colorScheme: "light" });
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-editor-theme", "light");
});

test("preview chrome synchronises across tabs without restyling the site", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.locator("[data-canvas-frame]")).toBeVisible();
  const popupPromise = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  const preview = await popupPromise;
  await expect(preview.getByRole("navigation", { name: "Preview controls" })).toBeVisible();
  const siteBefore = await preview.locator("[data-site-root]").innerHTML();
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(preview.locator("html")).toHaveAttribute("data-editor-theme", "dark");
  expect(await preview.locator("[data-site-root]").innerHTML()).toBe(siteBefore);
  await preview.close();
});

for (const mode of ["light", "dark"] as const) {
  test(`readable controls fit supported desktop widths in ${mode} mode`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("[data-canvas-frame]")).toBeVisible();
    const toolbar = page.getByRole("toolbar", { name: "Canvas", exact: true });
    const inspector = page.getByRole("complementary", { name: "Inspector" });
    for (const width of [1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      const [bar, panel] = await Promise.all([toolbar.boundingBox(), inspector.boundingBox()]);
      expect(bar!.x).toBeGreaterThanOrEqual(0);
      expect(bar!.x + bar!.width).toBeLessThanOrEqual(panel!.x);
      await expect(toolbar.getByRole("button", { name: "Undo", exact: true })).toHaveCSS(
        "height",
        "32px",
      );
      await expect(page.locator(".editor-root > header")).toHaveCSS("height", "60px");
      await expect(page.getByRole("button", { name: "Export", exact: true })).toHaveCSS(
        "font-size",
        "14px",
      );
      await page.screenshot({ path: testInfo.outputPath(`${mode}-${width}.png`) });
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.addStyleTag({ content: "html { font-size: 32px; }" });
    await expect(page.getByRole("button", { name: "Export", exact: true })).toHaveCSS(
      "font-size",
      "28px",
    );
    const overflow = await inspector.evaluate((el) => el.scrollWidth > el.clientWidth + 2);
    expect(overflow).toBe(false);
    await page.screenshot({ path: testInfo.outputPath(`${mode}-text-200.png`) });
  });
}

test("image reset and remove actions stay readable and reversible in both themes", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("[data-canvas-frame] [data-slot=media]").first().click();
  const inspector = page.getByRole("complementary", { name: "Inspector" });
  const opacity = inspector.getByRole("textbox", { name: "Opacity value", exact: true });
  await opacity.fill("85");
  await opacity.press("Tab");
  const reset = inspector.getByRole("button", { name: "Reset image", exact: true });
  await reset.scrollIntoViewIfNeeded();
  await expect(reset).toHaveCSS("font-size", "14px");
  expect((await reset.boundingBox())!.height).toBeGreaterThanOrEqual(32);
  expect(await reset.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("reset-image-light.png") });
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-editor-theme", "dark");
  await page.screenshot({ path: testInfo.outputPath("reset-image-dark.png") });
  await reset.click();
  await expect(opacity).toHaveValue("100");
  await inspector.getByRole("radio", { name: "Content", exact: true }).click();
  const url = inspector.getByRole("textbox", { name: "Image URL", exact: true });
  const original = await url.inputValue();
  await inspector.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(url).toHaveValue("");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(url).toHaveValue(original);
  await inspector.getByRole("radio", { name: "Design", exact: true }).click();
  await inspector.getByRole("button", { name: /: #/ }).click();
  const hex = page.getByRole("textbox", { name: "Hex colour" });
  await expect(hex).toBeVisible();
  await page.emulateMedia({ colorScheme: "light" });
  await expect(hex).toHaveCSS("background-color", "rgb(244, 244, 244)");
  await page.screenshot({ path: testInfo.outputPath("colour-menu-light.png") });
  await page.keyboard.press("Escape");
  await expect(hex).not.toBeVisible();
});

test("collapsing groups and changing Auto to Reset preserve control alignment", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("[data-canvas-frame] [data-slot=heading]").first().click();
  const inspector = page.getByRole("complementary", { name: "Inspector" });
  const groupToggle = inspector.locator("button[aria-expanded]").first();
  await groupToggle.scrollIntoViewIfNeeded();
  const relativeTop = () =>
    groupToggle.evaluate(
      (button) =>
        button.getBoundingClientRect().top - button.closest("section")!.getBoundingClientRect().top,
    );
  const closedTop = await relativeTop();
  await groupToggle.click();
  expect(await relativeTop()).toBe(closedTop);
  await groupToggle.click();
  expect(await relativeTop()).toBe(closedTop);

  await page.locator("[data-canvas-frame] [data-slot=media]").first().click();
  // A wider fallback font reproduces the CI-only intrinsic Reset width.
  await page.locator(".editor-root").evaluate((el) => {
    (el as HTMLElement).style.setProperty("--editor-font", "monospace");
  });
  const opacity = inspector.getByRole("textbox", { name: "Opacity value", exact: true });
  const field = opacity.locator("xpath=ancestor::div[./div/label][1]");
  await expect(field.locator("span[title]")).toHaveCSS("font-size", "14px");
  const before = await field.evaluate((el) => {
    const aside = el.querySelector("span[title]")!;
    return [
      el.getBoundingClientRect().height,
      aside.getBoundingClientRect().width,
      aside.getBoundingClientRect().height,
    ];
  });
  await opacity.fill("85");
  await opacity.press("Tab");
  await expect(field.getByRole("button", { name: "Reset", exact: true })).toHaveCSS(
    "font-size",
    "14px",
  );
  const after = await field.evaluate((el) => {
    const aside = el.querySelector("button")!;
    return [
      el.getBoundingClientRect().height,
      aside.getBoundingClientRect().width,
      aside.getBoundingClientRect().height,
    ];
  });
  expect(after).toEqual(before);
});

test("inspector separates content and design, keeps its heading stable, and focuses composite fields once", async ({
  page,
}) => {
  for (const mode of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.goto("/");
    const inspector = page.getByRole("complementary", { name: "Inspector" });
    await page.locator("[data-canvas-frame] [data-slot=media]").first().click();
    await expect(inspector.getByRole("textbox", { name: "Image URL", exact: true })).toHaveCount(0);
    const visibility = inspector.getByRole("heading", { name: "Visibility", exact: true });
    await expect(visibility).toHaveCount(1);
    expect(await visibility.evaluate((el) => !el.closest("section")!.nextElementSibling)).toBe(
      true,
    );
    const opacity = inspector.getByRole("textbox", { name: "Opacity value", exact: true });
    await opacity.focus();
    await expect(opacity).toHaveCSS("outline-style", "none");
    await expect(opacity.locator("..")).toHaveCSS("outline-style", "none");
    const accent = mode === "light" ? "rgb(0, 111, 206)" : "rgb(76, 159, 254)";
    await expect(opacity.locator("..")).toHaveCSS("border-color", accent);
    await expect(opacity.locator("..")).toHaveCSS("box-shadow", `${accent} 0px 0px 0px 1px inset`);
    const description = inspector.getByText("Hero · Media Split", { exact: true });
    const elementY = (await description.boundingBox())!.y;
    await inspector.getByRole("radio", { name: "Content", exact: true }).click();
    await expect(inspector.getByRole("textbox", { name: "Image URL", exact: true })).toBeVisible();
    await expect(visibility).toHaveCount(0);
    await expect(opacity).toHaveCount(0);
    await page.keyboard.press("Escape");
    expect((await description.boundingBox())!.y).toBe(elementY);
    await inspector.getByRole("radio", { name: "Design", exact: true }).click();
    expect(await visibility.evaluate((el) => !el.closest("section")!.nextElementSibling)).toBe(
      true,
    );
  }
});

test("soft controls preserve slider editing and distinguish action and bordered hovers", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  const preview = page.getByRole("button", { name: "Preview", exact: true });
  await preview.hover();
  await expect(preview).toHaveCSS("border-color", "rgb(0, 111, 206)");
  await expect(preview).toHaveCSS("background-color", "rgb(245, 245, 245)");
  await page.locator("[data-canvas-frame] [data-slot=media]").first().click();
  const inspector = page.getByRole("complementary", { name: "Inspector" });
  await expect(inspector.getByRole("textbox", { name: "Layer name" })).toHaveCount(0);
  const linked = inspector.getByRole("button", { name: "Edit corner radii separately" });
  await linked.hover();
  await expect(linked).toHaveCSS("border-color", "rgb(0, 111, 206)");
  await expect(linked).toHaveCSS("background-color", "rgb(245, 245, 245)");
  const range = inspector.getByRole("slider", { name: "Opacity", exact: true });
  await expect(range).toHaveCSS("height", "36px");
  await range.focus();
  await range.press("ArrowLeft");
  await expect(inspector.getByRole("textbox", { name: "Opacity value", exact: true })).toHaveValue(
    "95",
  );
  await page.keyboard.press("Escape");
  const reset = inspector.getByRole("button", { name: "Reset all design changes", exact: true });
  await reset.hover();
  await expect(reset).toHaveCSS("border-color", "rgba(0, 0, 0, 0)");
  await expect(reset).toHaveCSS("color", "rgb(148, 112, 0)");
  await reset.click();
  const remove = inspector.getByRole("button", { name: "Delete Media Split", exact: true });
  await remove.hover();
  await expect(remove).toHaveCSS("border-color", "rgba(0, 0, 0, 0)");
  await expect(remove).toHaveCSS("color", "rgb(180, 35, 50)");
  await page.locator("[data-canvas-frame] [data-slot=media]").first().click();
  await expect(inspector.getByRole("textbox", { name: "Opacity value", exact: true })).toHaveValue(
    "100",
  );
});

for (const mode of ["light", "dark"] as const) {
  test(`responsive panels, fit and menus stay accessible from small desktop to 4K in ${mode}`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.goto("/");
    const inspector = page.getByRole("complementary", { name: "Inspector" });
    const toolbar = page.getByRole("toolbar", { name: "Canvas", exact: true });
    const frame = page.locator("[data-canvas-frame]");
    for (const [width, height] of [
      [1024, 600],
      [1024, 768],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
      [2560, 1440],
      [3840, 2160],
    ]) {
      await page.setViewportSize({ width, height });
      await expect(inspector).toBeVisible();
      const panel = (await inspector.boundingBox())!;
      expect(panel.x + panel.width).toBeLessThanOrEqual(width);
      expect(panel.y + panel.height).toBeLessThanOrEqual(height);
      const bar = (await toolbar.boundingBox())!;
      expect(bar.x + bar.width).toBeLessThanOrEqual(panel.x);
      expect(bar.x).toBeGreaterThanOrEqual(0);
      await toolbar.getByRole("button", { name: "Fit to screen", exact: true }).click();
      await expect(page.locator("[data-editor-canvas]")).not.toHaveAttribute("data-moving", "");
      await expect
        .poll(() =>
          page.evaluate(() => {
            const surface = document.querySelector("[data-editor-canvas]")!.getBoundingClientRect();
            const panel = document
              .querySelector('[aria-label="Inspector"]')!
              .getBoundingClientRect();
            const bounds = document.querySelector("[data-canvas-frame]")!.getBoundingClientRect();
            return Math.abs(bounds.x + bounds.width / 2 - (surface.x + panel.x - 8) / 2);
          }),
        )
        .toBeLessThan(1);
      await expect
        .poll(async () => {
          const canvasFrame = (await frame.boundingBox())!;
          return canvasFrame.x + canvasFrame.width <= panel.x;
        })
        .toBe(true);
      const baseline = width <= 1920 ? "14px" : width === 3840 ? "16px" : undefined;
      if (baseline)
        await expect(page.getByRole("button", { name: "Export", exact: true })).toHaveCSS(
          "font-size",
          baseline,
        );
      const insert = page.getByRole("button", { name: "Insert", exact: true });
      if ((await insert.getAttribute("aria-pressed")) !== "true") await insert.click();
      await page
        .getByRole("navigation", { name: "Block categories" })
        .getByRole("button", { name: /^Hero/ })
        .click();
      const flyout = page.getByRole("complementary", { name: "Hero", exact: true });
      const picker = (await flyout.boundingBox())!;
      expect(picker.x + picker.width).toBeLessThanOrEqual(panel.x);
      expect(picker.y + picker.height).toBeLessThanOrEqual(height);
      expect(await flyout.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      await page.screenshot({ path: testInfo.outputPath(`${mode}-${width}x${height}.png`) });
      await page.keyboard.press("Escape");
      await expect(flyout).not.toBeVisible();
      await page.getByRole("radio", { name: "AI", exact: true }).click();
      const dialog = page.getByRole("dialog");
      const box = (await dialog.boundingBox())!;
      expect(box.y + box.height).toBeLessThanOrEqual(height);
      await dialog.getByRole("button", { name: "Close", exact: true }).click();
    }
  });
}

test("2x pixel density keeps desktop chrome dimensions and dark accent contrast", async ({
  browser,
  baseURL,
}) => {
  const samples = [];
  for (const deviceScaleFactor of [1, 2]) {
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor,
      colorScheme: "dark",
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    await page.goto(baseURL!);
    await expect(page.locator("[data-canvas-frame]")).toBeVisible();
    const button = page.getByRole("button", { name: "Export", exact: true });
    samples.push(
      await button.evaluate((el) => {
        const css = getComputedStyle(el);
        return [css.fontSize, css.height, css.backgroundColor, css.color];
      }),
    );
    const contrast = await button.evaluate((el) => {
      const css = getComputedStyle(el);
      const luminance = (color: string) => {
        const values = color
          .match(/[\d.]+/g)!
          .slice(0, 3)
          .map(Number)
          .map((value) => {
            const channel = value / 255;
            return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
          });
        return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
      };
      const a = luminance(css.color),
        b = luminance(css.backgroundColor);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
    expect(contrast).toBeGreaterThanOrEqual(4.5);
    await context.close();
  }
  expect(samples[0]).toEqual(samples[1]);
});
