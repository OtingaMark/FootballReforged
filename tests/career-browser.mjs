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
    await field("Club").fill("Liverpool");
    await field("Season").fill("2027");
    await click("Save career");
    for (const tab of [
      "Club Research",
      "AI Assistant",
      "My Career Journal",
      "Series Studio",
      "Challenges",
    ]) {
      await click(tab);
      if (tab === "Club Research") await page.locator(".cm a").waitFor();
      if (tab === "My Career Journal") {
        await field("Event").selectOption("Purchase");
        await field("Notes").fill("Test signing");
        await field("Fee").fill("200");
        await click("Confirm entry");
      }
      if (tab === "Series Studio")
        await page
          .getByText(/Test signing/)
          .first()
          .waitFor();
      if (tab === "Challenges") {
        await click("Generate");
        await click("Accept");
        await page.locator(".cm input[type=checkbox]").first().check();
        await page.reload();
        await page.locator(".cm input[type=checkbox]:checked").waitFor();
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
