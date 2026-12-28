import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { start, play, legal } from "../src/pattern/engine.ts";
// Find a short, repeatable full round using only the same actions as a visitor.
let seed = 37,
  path = [];
for (let attempt = 0; attempt < 50; attempt++) {
  let g = start(),
    moves = [];
  for (let step = 0; step < 60 && !g.over; step++) {
    const a = legal(g);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const i = a[seed % a.length];
    moves.push(i);
    g = play(g, i);
  }
  if (g.over && (!path.length || moves.length < path.length)) path = moves;
}
assert(path.length);
console.log("End reached in", path.length, "moves");
const browser = await chromium.launch({ channel: "msedge" });
try {
  for (const width of [360, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 360 ? 740 : 900 },
      hasTouch: width === 360,
      reducedMotion: width === 360 ? "reduce" : "no-preference",
    });
    page.setDefaultTimeout(5000);
    await page.goto("http://localhost:5173/games/pattern-xi");
    const tap = (l) => (width === 360 ? l.tap() : l.click());
    const button = (name) => page.getByRole("button", { name, exact: true });
    const tray = page.locator(".xi-tray");
    const cell = (i) => page.locator('[data-square="' + i + '"]');
    const place = async (i) => {
      await tap(tray);
      await tap(cell(i));
    };
    await tray.waitFor();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert((await cell(1).boundingBox()).width >= 44);
    await place(1);
    await page.getByText(/Tap the star/).waitFor();
    for (const i of [16, 18, 12]) await place(i);
    await page.getByText("Triangle complete! +100").waitFor();
    assert.equal(await page.locator(".cleared").count(), 3);
    await tap(button("Show me a move"));
    assert.equal(await page.locator(".star").count(), 2);
    await tap(cell(0));
    await page
      .getByText("A defender blocks this move.", { exact: true })
      .waitFor();
    await tap(page.locator(".star").first());
    await tap(button("Undo"));
    assert.equal(await tray.innerText().then((t) => t.includes("pair")), true);
    await page.reload();
    await button("Undo").waitFor();
    assert.equal(
      await page.locator(".xi-head strong").last().innerText(),
      "100",
    );
    for (const i of path) await place(i);
    await page.getByText("No more moves", { exact: true }).waitFor();
    await tap(button("Play Again"));
    assert.equal(
      await page.locator(".xi-head strong").first().innerText(),
      "0",
    );
    await tap(button("How to play"));
    await tap(button("Replay lesson"));
    await tap(button("Skip lesson"));
    await tap(button("Pause"));
    await tap(button("Start Daily Pattern"));
    await page.getByText(/unverified/).waitFor();
    await page.close();
    console.log(
      width,
      "guided clear, hint, undo, record, game over, restart, replay and Daily passed",
    );
  }
} finally {
  await browser.close();
}
