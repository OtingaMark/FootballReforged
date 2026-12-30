import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";

// Keep the real Supabase client, but intercept its HTTP calls in the browser.
process.env.VITE_SUPABASE_URL = "http://127.0.0.1:54321";
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_only";
const server = await createServer({
  server: { port: 5197, strictPort: true },
  cacheDir: "node_modules/.timezone-vite",
});
await server.listen();
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({
    timezoneId: "Europe/London",
    viewport: { width: 390, height: 840 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(7000);
  const url = "http://localhost:5197";
  let profile = "Asia/Dubai";
  const practice = [];
  const user = {
    id: "00000000-0000-0000-0000-000000000001",
    email: "test@example.com",
  };
  await page.route("http://127.0.0.1:54321/**", async (route) => {
    const req = route.request();
    if (req.url().includes("/press_practice")) {
      if (req.method() === "POST") {
        const row = req.postDataJSON();
        assert.equal(row.member, user.id);
        practice.push(row);
      }
      return route.fulfill({ json: practice });
    }
    const auth = req.url().includes("/auth/");
    if (req.method() === "PATCH") {
      assert(req.url().includes(user.id));
      profile = req.postDataJSON().preferred_timezone;
    }
    await route.fulfill({
      json: auth
        ? {
            user,
            access_token: "test",
            refresh_token: "refresh",
            token_type: "bearer",
            expires_in: 3600,
          }
        : req.url().includes("/predictions")
          ? [
              {
                home_score: 1,
                away_score: 0,
                points: 5,
                fixtures: {
                  home_team: "Northbank",
                  away_team: "Rovers",
                  home_score: 1,
                  away_score: 0,
                  status: "finished",
                  kickoff_at: "2026-01-01T12:00:00Z",
                },
              },
            ]
          : { id: user.id, preferred_timezone: profile },
    });
  });
  const select = async (query, name) => {
    if (page.viewportSize().width < 1024)
      await page.getByLabel("Navigation").click();
    await page.getByRole("button", { name: /Change timezone/ }).click();
    await page.getByLabel("Search timezones").fill(query);
    await page.getByRole("button", { name }).click();
  };
  // Use one fixture across both routes even when another match in its round
  // has already kicked off. Never depend on the workstation's calendar.
  const instant = new Date("2026-12-30T19:29:00Z");
  await page.clock.install({ time: instant });
  await page.goto(url);
  const fixture = page.locator(".match time").first();
  await page.getByText("Times shown in Nairobi (EAT)").waitFor();
  const original = await fixture.getAttribute("datetime");
  assert.match(await fixture.innerText(), /22:30 UTC\+3/);
  await page.getByText("Use local time").click();
  await page.getByText("Times shown in London").waitFor();
  await page.locator(".match").first().click();
  await page.getByRole("spinbutton").first().fill("3");
  await select("United States New York", /America\/New_York/);
  assert.equal(await fixture.getAttribute("datetime"), original);
  assert.equal(await page.getByRole("spinbutton").first().inputValue(), "3");
  assert.equal(
    await page.locator("form time").innerText(),
    await fixture.innerText(),
  );
  assert.match(
    await page.locator(".match time").last().innerText(),
    /UTC-[45]/,
  );
  await page.reload();
  await page.getByText("Times shown in New York").waitFor();
  await page.setViewportSize({ width: 1280, height: 900 });
  const day = instant.toISOString().slice(0, 10);
  let revealed = false;
  await page.route("**/.netlify/functions/press", async (route) => {
    if (route.request().method() === "POST") {
      assert.equal(route.request().headers().authorization, "Bearer test");
      revealed ||= route.request().postDataJSON().operation === "reveal";
    }
    await route.fulfill({ json: { day, ranked: true, top: [], revealed } });
  });
  await page.evaluate(
    (day) => localStorage.setItem("fr.press.reveal." + day, "1"),
    day,
  );
  const migrated = page.waitForResponse(
    (r) =>
      r.url().endsWith("/functions/press") && r.request().method() === "POST",
  );
  await page.getByRole("link", { name: "Sign in" }).click();
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill("test-only");
  await page.locator("form").getByRole("button", { name: "Sign in" }).click();
  await page.getByText(/Exact score · 5 pts/).waitFor();
  await migrated;
  assert(revealed);
  await page.evaluate(
    (day) => localStorage.removeItem("fr.press.reveal." + day),
    day,
  );
  await page.goto(url + "/games/break-the-press/daily");
  await page.getByText("SOLUTION REVEALED — PRACTICE ONLY").waitFor();
  await page.goto(url + "/games/break-the-press/training");
  await page.getByLabel("Pivot #6").click();
  const posted = page.waitForResponse(
    (r) =>
      r.url().includes("press_practice") && r.request().method() === "POST",
  );
  await page.getByLabel("Left wing #11").click();
  await posted;
  assert.equal(practice[0].result.id, "training0");
  // Remove just this test account's browser copy to simulate a fresh device.
  await page.evaluate(
    (id) => localStorage.removeItem("fr.press.v1." + id),
    user.id,
  );
  await page.reload();
  await page
    .getByText(new RegExp("Best " + practice[0].result.score + " pts"))
    .waitFor();
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Predictor", exact: true })
    .click();
  await page.getByText("Times shown in Dubai").waitFor();
  const saved = page.waitForResponse((r) => r.request().method() === "PATCH");
  await select("London", /Europe\/London/);
  await saved;
  assert.equal(profile, "Europe/London");
  await page.reload();
  await page.getByText("Times shown in London").waitFor();
  const target = page
    .locator(".match")
    .filter({ has: page.locator('time[datetime="' + original + '"]') })
    .first();
  await target.click();
  await page.clock.fastForward(
    Date.parse(original) - (await page.evaluate(() => Date.now())) + 2000,
  );
  await page.getByText("Predictions closed").first().waitFor();
  await select("Kenya", /Africa\/Nairobi/);
  assert(
    await page
      .getByRole("button", { name: "Closed", exact: true })
      .isDisabled(),
  );
  console.log("Guest, member and deadline checks passed");
} finally {
  await browser.close();
  await server.close();
}
