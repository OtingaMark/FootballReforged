import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "msedge" });
const url = process.env.TEST_URL || "http://localhost:5173";
const routes = {
  "/": "Matchday",
  "/predictor": "Matchday",
  "/predictor/league": "League centre",
  "/network": "Reforged Network",
  "/discover": "Your football",
  "/pools": "Offside",
  "/circle": "Offside",
  "/match/pl-2627-hull-city-leeds-united": "Match centre",
  "/rules-privacy": "Predictor Rules",
  "/predictor/fixtures": "Fixtures",
  "/predictor/results": "Full time",
  "/predictor/history": "My performance",
  "/games": "Games",
  "/fixtures": "Fixtures",
  "/results": "Full time",
  "/leaderboard": "Leaderboard",
  "/dashboard": "My performance",
  "/profile": "Guest",
  "/login": "Sign in",
  "/register": "Create account",
};
try {
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(6000);
    await page.clock.setFixedTime(new Date("2026-12-28T12:00:00Z"));
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    async function check(path) {
      await page.locator("h1").filter({ hasText: routes[path] }).waitFor();
      assert.equal(new URL(page.url()).pathname, path);
      await page.evaluate(() => document.fonts.ready);
      const brand = page.getByRole("contentinfo").locator("span");
      assert.equal(await brand.innerText(), "Football Reforged");
      assert.ok(await brand.isVisible(), "Footer brand hidden on " + path);
      assert.equal(await page.locator("#nl-badge-frame").count(), 0);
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
      if (path === "/") {
        assert.equal(await page.locator(".product-feature").count(), 8);
        await page.getByText("Not available yet", { exact: true }).waitFor();
        await page.getByText("Data-dependent", { exact: true }).waitFor();
      }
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
    await page.goto(url + "/profile");
    await page.getByLabel("Favourite club on this device").selectOption("ARS");
    await page.goto(url + "/");
    await page.getByText("Arsenal · Favourite").waitFor();
    await check("/");
    await page.goto(url + "/discover");
    await page.getByLabel("Search football").fill("Arsenal");
    await page.getByRole("link", { name: "Arsenal", exact: true }).click();
    await page.getByRole("link", { name: "Predict the next match →" }).click();
    await page
      .getByRole("heading", { name: "Match centre", exact: true })
      .waitFor();
    await page.goto(url + "/discover");
    const follow = page.getByRole("button", {
      name: "Follow Arsenal",
      exact: true,
    });
    await follow.click();
    await page.reload();
    await page
      .locator('button[aria-label="Follow Arsenal"][aria-pressed=true]')
      .waitFor();
    await page.getByRole("link", { name: "Done", exact: true }).click();
    await page
      .locator(".your-football")
      .getByText(/Arsenal/)
      .first()
      .waitFor();
    await page.getByRole("contentinfo").getByRole("link", { name: "Games", exact: true }).click();
    await check("/games");
    assert.equal(await page.locator("[data-game]").count(), 6);
    assert.equal(
      await page
        .getByText("Practice beta · Local, unranked", { exact: true })
        .count(),
      3,
    );
    assert.equal(await page.locator(".shelf a").count(), 3);
    if (width === 360 || width === 1440) {
      await page.getByText(/Play Football IQ/).click();
      for (let i = 0; i < 6; i++) {
        await page.locator(".mini button.follow").first().click();
        await page.locator(".mini button.primary").click();
      }
      await page.getByText("Play again").click();
      await page.goto(url + "/games/squad-builder");
      for (const n of ["Ari", "Rae", "Jay"])
        await page.getByRole("button", { name: new RegExp(n) }).click();
      await page.getByText("Lock squad").click();
      await page.getByText(/Final score · 19/).waitFor();
      await page.goto(url + "/games/crossbar-challenge");
      for (const power of [52, 74, 38, 60, 85]) {
        await page.getByLabel("Shot power").fill(String(power));
        await page.getByText("Strike", { exact: true }).click();
      }
      await page.getByText(/Final score · 500/).waitFor();
      await page.reload();
      await page.getByText(/Recent scores · 500/).waitFor();
    }
    await nav("Matchday");
    await page.getByRole("contentinfo").getByRole("link", { name: "Network", exact: true }).click();
    await check("/network");
    assert.equal(new URL(page.url()).pathname, "/network");
    await page.locator('main a[href="/rules-privacy"]').first().focus();
    await page.keyboard.press("Enter");
    await check("/rules-privacy");
    await nav("Matchday");
    await check("/predictor");
    const tab = async (name) => {
      if (width < 1024) await page.getByLabel("Navigation").click();
      await page.getByRole("navigation").getByRole("link", { name, exact: true }).click();
    };
    await tab("Fixtures");
    await check("/fixtures");
    if (width < 1024) await page.getByLabel("Navigation").click();
    assert.equal(
      await page.getByRole("navigation").getByRole("link", { name: "Fixtures", exact: true }).evaluate((el) => el.classList.contains("active")),
      true,
    );
    if (width < 1024) await page.getByLabel("Navigation").click();
    await tab("Results");
    await check("/results");
    await page.goBack();
    await check("/fixtures");
    await page.goForward();
    await check("/results");
    await tab("Fixtures");
    await page.locator(".match").first().click();
    const score = page.getByRole("spinbutton").first();
    await page.locator(".score-help summary").first().press("Enter");
    await page
      .getByText(/same signed goal difference/)
      .first()
      .waitFor();
    await page.locator(".adjust button").nth(1).click();
    assert.equal(await score.inputValue(), "1");
    await page.locator(".adjust button").first().click();
    assert.equal(await score.inputValue(), "0");
    await check("/fixtures");
    await score.fill("4");
    await page.getByRole("spinbutton").last().fill("2");
    await page
      .getByRole("button", { name: "Save practice pick on device" })
      .click();
    await page.getByText(/Saved on device · 4–2/).waitFor();
    await page.goto(url + "/register");
    await check("/register");
    await page.getByText(/Already a member/).click();
    await check("/login");
    await page.reload();
    await page.goto(url + "/fixtures");
    await check("/fixtures");
    await page.locator(".match").first().click();
    assert.equal(await score.inputValue(), "4");
    await nav("Leaderboard");
    await check("/leaderboard");
    assert.equal(await page.locator(".rank").count(), 0);
    await page.getByText(/Predictor rankings unavailable/).waitFor();
    assert.equal(await page.locator(".game-ranks .rank").count(), 0);
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await page.close();
  }
} finally {
  await browser.close();
}
