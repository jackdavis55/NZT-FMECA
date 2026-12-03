import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const base = process.env.TEST_BASE_URL || "http://localhost:3000";
await mkdir("artifacts", { recursive: true });
const browser = await chromium.launch();
try {
  for (const [device, viewport] of Object.entries({
    desktop: { width: 1440, height: 900 },
    mobile: { width: 390, height: 844 },
  })) {
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(10_000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });

    for (const [path, name] of [["/", "landing"], ["/dashboard", "dashboard"]]) {
      assert.equal((await page.goto(base + path)).status(), 200);
      await page.locator("h1").waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => Promise.all(Array.from(document.images, (image) => image.decode())));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === window.innerWidth), `${device} ${name} overflows`);
      const skip = page.getByRole("link", { name: "Skip to content" });
      await page.keyboard.press("Tab");
      assert.ok(await skip.evaluate((link) => link === document.activeElement), `${device} ${name} has no keyboard skip entry`);
      await skip.blur();
      if (name === "dashboard") await page.locator(".recharts-pie-sector").first().waitFor();
      await page.screenshot({ path: `artifacts/${name}-${device}.png`, fullPage: true });
      await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const issues = await page.evaluate(async () => (await window.axe.run({ runOnly: ["wcag2a", "wcag2aa", "wcag21aa"] })).violations);
      assert.deepEqual(issues.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })), []);
    }

    if (device === "mobile") {
      await page.getByRole("button", { name: "Open workspace menu" }).click();
      await page.getByRole("dialog", { name: "Workspace menu" }).waitFor();
      await page.keyboard.press("Escape");
      await page.getByRole("dialog", { name: "Workspace menu" }).waitFor({ state: "hidden" });
      await page.getByRole("button", { name: "Open workspace menu" }).click();
      await page.getByRole("dialog").getByRole("link", { name: "Assets & Systems" }).click();
      await page.getByRole("heading", { name: "Assets & Systems" }).waitFor();
    } else {
      const cell = page.getByRole("link", { name: /Severity 5, likelihood 5/ });
      const before = Number(await cell.textContent());
      await cell.click();
      await page.getByRole("heading", { name: "FMECA Register" }).waitFor();
      assert.equal(await page.getByLabel("Likelihood", { exact: true }).inputValue(), "5");
      await page.getByRole("button", { name: "Clear filters" }).click();
      await page.getByRole("button", { name: "Edit FM-024", exact: true }).click();
      const editor = page.getByRole("dialog");
      await editor.getByLabel("Severity", { exact: true }).selectOption("5");
      await editor.getByLabel("Likelihood", { exact: true }).selectOption("5");
      await editor.getByLabel("Detection", { exact: true }).selectOption("5");
      await editor.getByLabel("Assessment status").selectOption("Approved");
      await editor.getByRole("button", { name: "Save locally" }).click();
      await page.getByText("Saved failure mode in this browser.").waitFor();
      await page.getByRole("navigation").getByRole("link", { name: "Dashboard", exact: true }).click();
      await page.getByRole("heading", { name: "FMECA Dashboard" }).waitFor();
      assert.equal(Number(await cell.textContent()), before + 1);
      await page.reload();
      await cell.filter({ hasText: String(before + 1) }).waitFor();

      for (const [path, title] of [
        ["/assets", "Assets & Systems"], ["/spvs", "SPVs (Critical Components)"],
        ["/maintenance", "Maintenance (PM / CM)"], ["/actions", "Action Tracker"],
        ["/reports", "Engineering Reports"], ["/failure-modes", "Failure Modes"],
        ["/risk-matrix", "Risk Matrix"], ["/methodology", "Methodology"],
      ]) {
        assert.equal((await page.goto(base + path)).status(), 200);
        await page.getByRole("heading", { name: title, exact: true }).waitFor();
      }
      await page.goto(base + "/reports");
      const download = page.waitForEvent("download");
      await page.getByRole("button", { name: "Export coverage CSV" }).click();
      assert.equal((await download).suggestedFilename(), "coverage-by-system.csv");

      await page.goto(base + "/settings");
      await page.getByRole("button", { name: "Reset local workspace" }).click();
      await page.getByRole("button", { name: "Clear local edits" }).click();
      await page.getByText("Local edits cleared.").waitFor();
      await page.goto(base + "/dashboard");
      await cell.filter({ hasText: String(before) }).waitFor();
    }
    assert.deepEqual(errors, []);
    console.log(`Passed ${device} browser checks`);
    await page.close();
  }
} finally {
  await browser.close();
}
