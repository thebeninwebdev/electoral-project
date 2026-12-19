import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import axe from "axe-core";

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
const url = new URL(
  "/simulation",
  process.env.DEMO_URL || "http://localhost:3100",
).href;
const key = "electoral-project:evergreen-simulation:v1";
try {
  for (const width of [360, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: 850 },
    });
    const unexpected = [];
    context.on("request", (r) => {
      if (r.method() !== "GET" || new URL(r.url()).pathname.startsWith("/api/"))
        unexpected.push(r.url());
    });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date("2036-06-01T12:00:00Z"));
    page.setDefaultTimeout(5000);
    page.on("pageerror", (error) => unexpected.push(error.message));
    const button = (name) => page.getByRole("button", { name });
    const radio = page.getByRole("radio");
    const tally = page
      .locator("section")
      .filter({ has: page.getByText("Practice tally", { exact: true }) });
    async function checkLayout() {
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.addScriptTag({ content: axe.source });
      const issues = await page.evaluate(async () =>
        (await window.axe.run()).violations.map((v) => [
          v.id,
          v.nodes.map((n) => n.target),
        ]),
      );
      assert.deepEqual(issues, []);
    }
    await page.goto(url);
    await radio.first().waitFor();
    assert.equal(await radio.count(), 3);
    assert.ok(await button(/Review selected/).isDisabled());
    await checkLayout();
    await radio.first().check();
    await button(/Review selected/).click();
    await checkLayout();
    await button(/Change selection/).click();
    await radio.nth(1).focus();
    await page.keyboard.press("Space");
    await button(/Review selected/).click();
    await button(/Confirm practice/).click();
    await button(/Attempt/).click();
    await page.getByText(/Duplicate blocked/).waitFor();
    assert.deepEqual(await tally.locator(".tabular-nums").allTextContents(), [
      "0 votes",
      "1 vote",
      "0 votes",
    ]);
    await checkLayout();
    await page.reload();
    await button(/Attempt/).waitFor();
    await page.getByText(/You selected Candidate B/).waitFor();
    const other = await context.newPage();
    await other.goto(url);
    await other.getByRole("radio").first().waitFor({ timeout: 5000 });
    await other.close();
    await button(/Restart/).click();
    await page.reload();
    await radio.first().waitFor();
    assert.equal(await tally.getByText("0 votes").count(), 3);
    await page.evaluate((k) => sessionStorage.setItem(k, "invalid"), key);
    await page.reload();
    await radio.last().check();
    await page.evaluate(() =>
      Object.defineProperty(window, "sessionStorage", {
        get() {
          throw new Error("Storage disabled");
        },
      }),
    );
    await button(/Review selected/).click();
    await button(/Confirm practice/).click();
    await page.getByText(/Tab storage is unavailable/).waitFor();
    await button(/Restart/).click();
    await radio.first().waitFor();
    await page.getByText(/357 fictional votes/).waitFor();
    assert.deepEqual(unexpected, []);
    console.log("Simulation passed at width", width);
    await context.close();
  }
} finally {
  await browser.close();
}
