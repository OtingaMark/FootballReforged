import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "msedge" });
try {
  for (const width of [320, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    await page.goto("http://localhost:5173");
    await page.locator("h1").waitFor({ timeout: 5000 });
    await page.evaluate(() => document.fonts.ready);
    const fits = async () =>
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Overflow at " + width,
      );
    await fits();
    if (width < 1024) await page.getByLabel("Navigation").click();
    await page.getByRole("link", { name: "Fixtures" }).click();
    await page.locator(".match").first().click();
    const score = page.getByRole("spinbutton").first();
    await score.fill("4");
    await fits();
    await page.getByText("Submit prediction").click();
    await page.getByRole("dialog").waitFor();
    await page.keyboard.press("Escape");
    assert.equal(await score.inputValue(), "4");
    await page.getByText(/View full leaderboard/).click();
    assert.equal(await page.locator(".rank").count(), 7);
    console.log(width, "passed");
    await page.close();
  }
} finally {
  await browser.close();
}
