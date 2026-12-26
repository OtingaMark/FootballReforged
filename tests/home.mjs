import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "msedge" });
const url = "http://localhost:5173";
const routes = {
  "/": "Can Northbank",
  "/fixtures": "Fixtures",
  "/results": "Full time",
  "/leaderboard": "Leaderboard",
  "/dashboard": "My matchday",
  "/profile": "Guest",
  "/login": "Sign in",
  "/register": "Create account",
};
try {
  for (const width of [320, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    async function check(path) {
      await page.locator("h1").filter({ hasText: routes[path] }).waitFor();
      assert.equal(new URL(page.url()).pathname, path);
      await page.evaluate(() => document.fonts.ready);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Overflow " + width + " " + path,
      );
    }
    for (const path of Object.keys(routes)) {
      await page.goto(url + path);
      await check(path);
      if (width === 390) {
        await page.reload();
        await check(path);
      }
    }
    async function nav(name) {
      if (width < 1024) await page.getByLabel("Navigation").click();
      await page
        .getByRole("navigation")
        .getByRole("link", { name, exact: true })
        .click();
    }
    await nav("Fixtures");
    await check("/fixtures");
    assert.equal(
      await page.locator("nav [aria-current]").innerText(),
      "Fixtures",
    );
    await nav("Results");
    await check("/results");
    await page.goBack();
    await check("/fixtures");
    await page.goForward();
    await check("/results");
    await nav("Fixtures");
    await page.locator(".match").first().click();
    const score = page.getByRole("spinbutton").first();
    await score.fill("4");
    await page.getByText("Submit prediction").click();
    await check("/register");
    await page.getByText(/Already a member/).click();
    await check("/login");
    await page.reload();
    await page.getByRole("link", { name: /Northbank FC 4/ }).click();
    await check("/fixtures");
    assert.equal(await score.inputValue(), "4");
    await nav("Leaderboard");
    await check("/leaderboard");
    assert.equal(await page.locator(".rank").count(), 7);
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await page.close();
  }
} finally {
  await browser.close();
}
