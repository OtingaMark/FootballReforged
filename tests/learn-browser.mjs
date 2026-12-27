import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { example, lessonFrames } from "../src/game/learning.ts";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 870 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(5000);
  const url = "http://localhost:5173/games/break-the-press";
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto(url);
  await page.locator(".intro-course a").click();
  for (let i = 0; i < 6; i++) {
    await page.locator(".review").waitFor();
    await click("Start guided practice");
    for (const solo of [false, true]) {
      if (solo) await click("Try on my own");
      const frames = lessonFrames(i, solo);
      for (const [j, a] of example(i, solo).entries()) {
        assert.equal(
          await page.locator("[data-guide=true]").count(),
          solo ? 0 : 1,
        );
        const p = frames[j].blue[a.to];
        if (a.point) await click("Move");
        await click(p.role + " #" + p.number);
        if (a.point) await page.keyboard.press("ArrowUp");
      }
      await page.locator(".feedback.won").waitFor();
    }
    if (i < 5) await page.getByText("Next lesson").click();
  }
  await page.reload();
  await page.getByText("Safe Passing Beginner", { exact: false }).waitFor();
  await page.goto(url + "/daily");
  await click("VIEW OFFICIAL SOLUTION");
  await click("CANCEL");
  assert(
    !(await page.evaluate(() =>
      Object.keys(localStorage).some((x) => x.startsWith("fr.press.reveal.")),
    )),
  );
  await click("VIEW OFFICIAL SOLUTION");
  await click("VIEW SOLUTION");
  await page.locator(".review").waitFor();
  await click("Step");
  await click("Restart");
  await click("Pause");
  await click("Back to practice");
  await page.reload();
  await page.getByText("SOLUTION REVEALED — PRACTICE ONLY").waitFor();
  await click("Restart puzzle");
  await page.getByText("SOLUTION REVEALED — PRACTICE ONLY").waitFor();
  console.log(
    "Six lessons, guide removal, progress, cancel, replay and persistent guest restriction passed",
  );
} finally {
  await browser.close();
}
