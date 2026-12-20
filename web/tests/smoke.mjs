import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { unzipSync } from "fflate";
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  headless: true,
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.on("pageerror", (e) => console.error(e.message));
  page.setDefaultTimeout(60000);
  const show = async (text) => {
    await page.getByText(text, { exact: true }).first().waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      text,
    );
  };
  const click = async (text) =>
    page.getByText(text, { exact: true }).first().click();
  await page.goto(base);
  await show("Start practicing");
  await click("Start practicing");
  await show("Choose a problem");
  await page.locator("main[data-ready=true]").waitFor();
  assert.equal(await page.locator(".card").count(), 10);
  await page.getByPlaceholder("Search problems or topics").fill("wallet");
  await page.getByLabel("Status").selectOption("");
  await page.waitForFunction(
    () => document.querySelectorAll(".card").length === 1,
  );
  assert.equal(await page.locator(".card").count(), 1);
  await click("Digital Wallet");
  await show("Solution workspace");
  await page.locator("main[data-ready=true]").waitFor();
  await page.getByText("Solution.java", { exact: true }).first().waitFor();
  await page.getByRole("button", { name: "Run public sample tests in the isolated sandbox" }).waitFor();
  await page.getByRole("button", { name: "Submit to the full 13-scenario test suite" }).waitFor();
  await page.getByText("Commit solution to GitHub", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Save draft" }).click();
  await show("Draft saved");
  for (const [lang, name] of Object.entries({
    Java: "Solution.java",
    "C++": "solution.hpp",
    "JavaScript": "Solution.js",
    Go: "solution.go",
    Python: "solution.py",
  })) {
    await click(lang);
    const button = page
      .locator(".problem-sidebar")
      .getByText("Download " + lang + " starter");
    await button.waitFor();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      button.click(),
    ]);
    const files = unzipSync(
      await (await import("node:fs/promises")).readFile(await download.path()),
    );
    assert.ok(files[name] && files["Wallet-v1.md"]);
    assert.ok(
      !Object.keys(files).some((x) =>
        /evaluator|reference|wrong|cases/.test(x),
      ),
    );
  }
  await click("Demo push · Rollback bug");
  await show("9 / 13 scenarios passed");
  await show("✕ transferOverflow");
  const privateURL = page.url();
  await click("Return to wallet");
  await page.locator("main[data-ready=true]").waitFor();
  await click("Demo push · Correct");
  await show("13 / 13 scenarios passed");
  await click("History");
  await show("Submission history");
  assert.equal(await page.locator(".row").count(), 2);
  await click("Profile");
  await show("Demo learner");
  await page.reload();
  await show("Demo learner");
  assert.equal(await page.locator(".row").count(), 2);
  const other = await browser.newPage();
  await other.goto(base + "/api/start");
  assert.equal((await other.goto(privateURL)).status(), 404);
  console.log(
    "390px demo journey, online draft save, 5 downloads, two replays, history, profile, user isolation passed",
  );
} finally {
  await browser.close();
}
