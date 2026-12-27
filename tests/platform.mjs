import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";

process.env.VITE_AD_PREVIEW = "true";
const server = await createServer({
  server: { port: 5196, strictPort: true },
  cacheDir: "node_modules/.platform-vite",
});
await server.listen();
const browser = await chromium.launch({ channel: "msedge" });
const root = "/games/break-the-press";
try {
  for (const width of [320, 390, 768, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 844 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(7500);
    const url = "http://localhost:5196";
    const external = [];
    page.on("request", (r) => {
      if (!r.url().startsWith(url)) external.push(r.url());
    });
    for (const path of [
      "/games",
      root + "/training",
      "/predictor",
      "/fixtures",
      "/results",
      "/leaderboard",
      "/dashboard",
    ]) {
      await page.goto(url + path);
      await page.locator("h1").waitFor();
      await page.evaluate(() => document.fonts.ready);
      async function check() {
        const slot = page.locator("[data-placement]");
        const box = await slot.boundingBox();
        assert(
          box &&
            box.x >= 0 &&
            box.x + box.width <= width + 1 &&
            box.height <= (width <= 760 ? 72 : 116),
          path,
        );
        assert.equal(await slot.locator("a,button,iframe").count(), 0);
        const bottom = await page.evaluate(() =>
          Math.max(
            ...Array.from(
              document.querySelectorAll("main > :not(.banner)"),
            ).map((e) => e.getBoundingClientRect().bottom),
          ),
        );
        assert(box.y >= bottom - 1, "Banner overlaps " + path);
      }
      await check();
      if (path.endsWith("training")) {
        await page.getByLabel("Left wing #11").click();
        await page.locator(".feedback.lost").waitFor();
        await check();
        await page.getByRole("button", { name: "Retry" }).click();
        await page.getByLabel("Pivot #6").click();
        await page.getByLabel("Left wing #11").click();
        await page.locator(".feedback.won").waitFor();
        await check();
      }
      if (path === "/fixtures") {
        await page.locator(".match").first().click();
        await check();
      }
    }
    await page.goto(url + "/profile");
    await page.locator("h1").waitFor();
    assert.equal(await page.locator("[data-placement]").count(), 0);
    assert.deepEqual(external, []);
    console.log(width, "reserved placements passed");
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
