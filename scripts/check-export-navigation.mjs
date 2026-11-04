import { spawn } from "node:child_process";
import path from "node:path";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const browser = await chromium.launch();
try {
  for (const [target, port] of [
    ["next", 43128],
    ["vite", 43129],
  ]) {
    const cwd = path.resolve(".tmp/exports", `starter-${target}`);
    const entry =
      target === "next" ? "node_modules/next/dist/bin/next" : "node_modules/vite/bin/vite.js";
    const args =
      target === "next"
        ? ["start", "--hostname", "127.0.0.1", "--port", String(port)]
        : ["preview", "--host", "127.0.0.1", "--port", String(port)];
    const server = spawn(process.execPath, [path.join(cwd, entry), ...args], {
      cwd,
      stdio: "pipe",
      windowsHide: true,
    });
    let logs = "";
    server.stdout.on("data", (chunk) => {
      logs += chunk;
    });
    server.stderr.on("data", (chunk) => {
      logs += chunk;
    });
    const base = `http://127.0.0.1:${port}`;
    const page = await browser.newPage();
    try {
      let ready = false;
      for (let i = 0; i < 100; i++) {
        try {
          if ((await fetch(base)).ok) {
            ready = true;
            break;
          }
        } catch {
          /* Starting. */
        }
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      assert.ok(ready, logs);
      await page.goto(base);
      const newTab = page.getByRole("link", { name: "Open questions in a new tab", exact: true });
      assert.equal(await newTab.getAttribute("target"), "_blank");
      const popupPromise = page.waitForEvent("popup");
      await newTab.click();
      const popup = await popupPromise;
      await popup.waitForURL("**/about#about-faq");
      await popup.close();
      assert.equal(new URL(page.url()).pathname, "/");
      await page.getByRole("link", { name: "Read the questions", exact: true }).click();
      await page.waitForURL("**/about#about-faq");
      await page.locator("#about-faq").waitFor();
      await page.waitForFunction(() => window.scrollY > 100);
      const question = page.locator('#about-faq [data-slot="question"]').first();
      await question.click();
      await page.waitForFunction(() => {
        const answer = document.querySelector('#about-faq [data-slot="answer"]');
        return answer && answer.parentElement.getBoundingClientRect().height > 20;
      });
      await page.goBack();
      await page.getByRole("link", { name: "Read the questions", exact: true }).waitFor();
      await page.goForward();
      await page.locator("#about-faq").waitFor();
      await page.waitForFunction(() => window.scrollY > 100);
      await page.goto(`${base}/about#about-faq`);
      await page.locator("#about-faq").waitFor();
      await page.waitForFunction(() => window.scrollY > 100);
      await page.getByRole("link", { name: "Return home", exact: true }).click();
      await page.waitForURL((url) => url.pathname === "/" && !!url.hash);
      await page.getByRole("link", { name: "Read the questions", exact: true }).waitFor();
      console.log(`${target}: multipage/hash, direct load, history, new tab and accordion passed`);
    } finally {
      await page.close();
      server.kill();
    }
  }
} finally {
  await browser.close();
}
