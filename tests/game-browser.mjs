import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { career, solution } from "../src/game/engine.ts";
const browser = await chromium.launch({ channel: "msedge" });
try {
  for (const width of [320, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      reducedMotion: "reduce",
      hasTouch: true,
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const url = "http://localhost:5173/games/break-the-press";
    for (const path of ["", "/results", "/career", "/daily", "/training"]) {
      await page.goto(url + path);
      await page.locator("h1").waitFor();
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        width + path,
      );
    }
    const tap = (text) => {
      const control = page.getByRole("button", { name: text, exact: true });
      return width >= 1024 ? control.click() : control.tap();
    };
    await tap("Left wing #11");
    await page.locator(".feedback.lost").waitFor();
    await tap("Replay");
    await tap("Stop replay");
    await tap("Retry");
    await tap("Move");
    await tap("Left back #3");
    await page.keyboard.press("ArrowUp");
    await page.getByText("3 left", { exact: true }).waitFor();
    await tap("Restart puzzle");
    await tap("Show hint");
    await tap("Pivot #6");
    await tap("Left wing #11");
    await page.locator(".feedback.won").waitFor();
    await tap("Retry");
    await page.reload();
    await page
      .getByText(/Best .* pts/)
      .first()
      .waitFor();
    await page.goto("http://localhost:5173/profile");
    await page.getByText(/Escaped · 2 moves/).waitFor();
    await page.getByText(/Stopped · 1 move/).waitFor();
    if (width === 390) {
      await page.goto(url + "/career");
      for (let level = 0; level < 6; level++) {
        const s = career(level);
        for (const { to } of solution(s))
          await tap(s.blue[to].role + " #" + s.blue[to].number);
        await page.locator(".feedback.won").waitFor();
        if (level < 5) await page.getByText("Next →").tap();
      }
      await page.locator(".bench").getByText("My records →").tap();
      await page.getByText("Press Breaker Elite").waitFor();
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width, "game passed");
  }
} finally {
  await browser.close();
}
