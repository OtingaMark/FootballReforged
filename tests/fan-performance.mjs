import { chromium } from "playwright-core";
import { preview } from "vite";
import { gzipSync } from "node:zlib";
import { readFileSync, readdirSync } from "node:fs";

// Local lab sample only. No telemetry leaves the browser.
const server = await preview({ preview: { port: 5298, strictPort: true } });
let browser;
try {
  browser = await chromium.launch({ channel: "msedge" });
  const file = readdirSync("dist/assets").find((f) => /^index-.*\.js$/.test(f));
  const bundle = readFileSync("dist/assets/" + file);
  console.log("Main JS bytes raw/gzip", bundle.length, gzipSync(bundle).length);
  for (const width of [360, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    await page.addInitScript(() => {
      window.lab = { cls: 0 };
      new PerformanceObserver((list) => {
        for (const e of list.getEntries())
          if (!e.hadRecentInput) window.lab.cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.lab.lcp = e.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    await page.goto("http://localhost:5298/");
    await page.locator(".match").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);
    const result = await page.evaluate(() => ({
      ...window.lab,
      load: performance.getEntriesByType("navigation")[0].loadEventEnd,
      images: performance
        .getEntriesByType("resource")
        .filter((e) => e.initiatorType === "img")
        .reduce((n, e) => n + e.encodedBodySize, 0),
    }));
    const link = page.locator(".match-jump").first();
    // Measure in the page, excluding Playwright polling delays.
    result.route = await link.evaluate(
      (a) =>
        new Promise((resolve, reject) => {
          const start = performance.now();
          a.click();
          requestAnimationFrame(function check() {
            const elapsed = performance.now() - start;
            if (document.querySelector("h1")?.textContent === "Match centre")
              resolve(elapsed);
            else if (elapsed > 5000)
              reject(Error("Match centre did not render"));
            else requestAnimationFrame(check);
          });
        }),
    );
    console.log(width, result);
    await page.close();
  }
} finally {
  await browser?.close();
  server.httpServer.close();
}
