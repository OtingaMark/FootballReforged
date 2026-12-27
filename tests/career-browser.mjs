import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
try {
  for (const width of [320, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 860 } });
    page.setDefaultTimeout(5000);
    await page.goto("http://localhost:5173/games");
    await page.locator(".cm-link").click();
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const field = (k) => page.locator('[name="' + k + '"]');
    await field("Club").fill("Eve");
    await click("Everton · England");
    assert.equal(await field("League").inputValue(), "Premier League");
    assert.equal(await field("Budget").isVisible(), false);
    await click("Save career");
    await page.getByText("Squad & tactics").click();
    await field("Squad").fill("RB Alex\nRB Jay");
    await click("Save squad");
    for (const tab of ["Career History", "Career Assistant", "Challenges"]) {
      await click(tab);
      if (tab === "Career History") {
        await field("Event").selectOption("Purchase");
        await field("Notes").fill("Test signing");
        await field("Fee").fill("200");
        await click("Confirm entry");
      }
      if (tab === "Career Assistant") {
        await click("How much have I spent?");
        await click("Ask");
        await page.getByText(/Spent 200/).waitFor();
        await click("Should I sign a right-back?");
        await click("Ask");
        await page.getByText(/2 listed at RB/).waitFor();
      }
      if (tab === "Challenges") {
        await click("Suggest a challenge");
        await page.getByText("Adjust objectives").click();
        await field("Objective 1").fill("Win two games");
        await click("Apply and reset progress");
        await page.getByText("Win two games", { exact: true }).waitFor();
        await click("Accept");
        await page.locator(".cm input[type=checkbox]").first().check();
        await page.reload();
        await page.locator(".cm input[type=checkbox]:checked").waitFor();
        await page.getByText("Create my own").click();
        await page.locator('input[name="Title"]:visible').fill("Derby day");
        await field("Target").fill("Keep a clean sheet");
        await click("Preview challenge");
        await click("Accept");
        await page.locator(".cm input[type=checkbox]").first().check();
        await page.getByText("Player-reported completed").waitFor();
      }
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        tab,
      );
    }
    await click("Edit profile");
    await field("Manager").fill("Alex");
    await click("Save career");
    await page.getByText(/Net 200/).waitFor();
    await page.close();
    console.log(width, "career passed");
  }
} finally {
  await browser.close();
}
