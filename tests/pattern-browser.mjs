import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { round } from "./pattern-round.mjs";
const browser = await chromium.launch({ channel: "msedge" });
try {
  for (const width of [360, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: 800 },
      hasTouch: width === 360,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(4500);
    await page.goto("http://localhost:5173/games");
    await page.evaluate(() => {
      localStorage.setItem("fr.pattern.v1", "bad");
      crypto.getRandomValues = (a) => {
        a[0] = 7;
        return a;
      };
    });
    const press = async (l) => (width === 360 ? l.tap() : l.click());
    const button = (name) => page.getByRole("button", { name, exact: true });
    const cell = (i) => page.locator("[data-square='" + i + "']");
    const piece = (id) => page.locator("[data-piece='" + id + "']");
    await press(page.locator(".xi-link"));
    await press(piece(0));
    await press(cell(39));
    await page
      .getByText(/Triangle \+100/)
      .first()
      .waitFor({ state: "visible" });
    await press(piece(1));
    await press(cell(13));
    await press(button("Play Endless"));
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await press(button("Pause"));
    await press(button("Resume"));
    await press(piece(0));
    await press(cell(9));
    await page
      .locator(".xi-call")
      .getByText(/Defender/)
      .waitFor();
    const { moves, g } = round(7);
    assert(g.over);
    for (const [id, i, r] of moves) {
      await press(piece(id));
      if (await button("Rotate").isEnabled())
        for (let k = 0; k < r; k++) await press(button("Rotate"));
      await press(cell(i));
    }
    await page
      .locator(".xi-cover")
      .getByText(g.score + " pts")
      .waitFor();
    await press(button("Restart"));
    await page.reload();
    await button("Replay lesson").waitFor();
    assert.equal(
      await page.evaluate(
        () => JSON.parse(localStorage.getItem("fr.pattern.v1")).best,
      ),
      g.score,
    );
    await press(button("Replay lesson"));
    await press(button("Skip lesson"));
    if (width === 1280) {
      await pieceForDrag();
      async function pieceForDrag() {
        const src = page.locator(".xi-tray button").first();
        await src.dragTo(cell(0));
        await cell(0).locator("b").waitFor();
      }
    }
    const dailyButton = page.getByRole("button", { name: /Daily Pattern/ });
    await press(dailyButton);
    const deal = await page.locator(".xi-tray").innerText();
    await page.getByText(/unverified/).waitFor();
    await page.reload();
    await press(dailyButton);
    assert.equal(await page.locator(".xi-tray").innerText(), deal);
    console.log(
      width,
      "tutorial, illegal placement, full round, restart, record, replay passed",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
