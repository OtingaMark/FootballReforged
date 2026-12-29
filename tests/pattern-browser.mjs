import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { endless, play, legal, pieces } from "../src/pattern/engine.ts";
// Find a short, repeatable full round using only the same actions as a visitor.
let seed = 37,
  path = [];
for (let attempt = 0; attempt < 50; attempt++) {
  let g = endless(19),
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
    await page.addInitScript(() => {
      const fill = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (a) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(19) : fill(a);
    });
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
    let expected = endless(19);
    for (const i of path) {
      const labels = await page.locator(".xi-queue b").allTextContents();
      assert.deepEqual(
        labels,
        pieces(expected).map((n) => ["", "Single", "Pair →", "Trio ↓"][n]),
      );
      await place(i);
      expected = play(expected, i);
    }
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
    await tap(button("Levels"));
    assert(await page.locator(".xi-map button").nth(1).isDisabled());
    await tap(page.locator(".xi-map button").first());
    await tap(button("Show me a move"));
    await tap(page.locator(".star").first());
    await page.getByText("Level complete", { exact: true }).waitFor();
    await tap(button("Next level"));
    await tap(page.locator(".xi-map button").nth(1));
    const squares = () =>
      page
        .locator("[data-square]")
        .evaluateAll((ns) => ns.map((n) => n.getAttribute("aria-label")));
    const layout = await squares();
    await page.reload();
    await tap(button("Levels"));
    await tap(button("Resume level 2"));
    assert.deepEqual(await squares(), layout);
    await tap(button("Rankings"));
    await page
      .getByText(/Global rankings are not configured here|Rankings unavailable/)
      .waitFor();
    await page.context().setOffline(true);
    await page.getByText(/Offline. Global positions/).waitFor();
    await page.context().setOffline(false);
    await tap(button("Start Arena"));
    assert.equal(await button("Undo").count(), 0);
    assert.equal(await button("Show me a move").count(), 0);
    await page.close();
    console.log(
      width,
      "guided clear, hint, undo, record, game over, restart, replay and Daily passed",
    );
  }
} finally {
  await browser.close();
}
