import { chromium } from "playwright-core";
import { createServer } from "vite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
process.env.VITE_SUPABASE_URL = "http://127.0.0.1:54321";
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_only";
process.env.VITE_ACCOUNT_FOLLOWS = "true";
process.env.VITE_PREDICTOR_ENABLED = "true";
const server = await createServer({
  server: { port: 5296 },
  cacheDir: "node_modules/.predictor-vite",
});
await server.listen();
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 760 } });
  page.setDefaultTimeout(8000);
  await page.clock.setFixedTime(new Date("2026-12-28T12:00:00Z"));
  const id = "00000000-0000-0000-0000-000000000001";
  await page.addInitScript(
    (id) =>
      localStorage.setItem(
        "sb-127-auth-token",
        JSON.stringify({
          user: { id },
          access_token: "test",
          refresh_token: "test",
          expires_at: Date.now() / 1000 + 3600,
        }),
      ),
    id,
  );
  const games = JSON.parse(readFileSync("src/schedule.json", "utf8"));
  let boardAvailable = false;
  let competitionOpen = false;
  let picks = [],
    writes = 0;
  await page.route("http://127.0.0.1:54321/**", (r) => {
    const req = r.request();
    const path = new URL(req.url()).pathname;
    if (path.endsWith("/follows")) {
      if (req.method() === "POST")
        return r.fulfill({ status: 403, json: { message: "denied" } });
      return r.fulfill({ json: [{ entity: "club:CHE" }] });
    }
    if (path.endsWith("/second_half"))
      return r.fulfill(
        boardAvailable
          ? {
              json: competitionOpen
                ? { state: "open", fixtures: { [games[170].id]: 20 } }
                : { state: "scheduled" },
            }
          : { status: 503, json: { message: "unavailable" } },
      );
    if (path.endsWith("/my_rewards"))
      return r.fulfill({
        json: {
          balance: 10,
          active: false,
          qualified: 1,
          closed: true,
          code: id,
          history: [
            {
              date: "2026-12-01T10:00:00Z",
              source: "Referral",
              amount: 10,
              status: "Posted",
              explanation: "Verified referral",
            },
          ],
        },
      });
    if (path.endsWith("/invite_info"))
      return r.fulfill({
        json: {
          code: id,
          opt: false,
          program: {
            launch: "2026-12-01",
            ends: "2027-12-01",
            enabled: true,
            rate: 10,
            version: 1,
            terms: "Test",
          },
        },
      });
    if (path.endsWith("/fixtures")) return r.fulfill({ json: games });
    if (path.endsWith("/predictions")) return r.fulfill({ json: picks });
    if (path.endsWith("/save_checked_pick")) {
      writes++;
      const { game, h, a, competitive, expected_kickoff } = req.postDataJSON();
      assert.equal(competitive, false);
      assert.equal(
        Date.parse(expected_kickoff),
        Date.parse(games[170].kickoff_at),
      );
      assert.equal(req.headers().authorization, "Bearer test");
      assert.equal(game, games[170].id);
      if (writes === 1)
        return r.fulfill({ status: 403, json: { message: "denied" } });
      picks = [
        {
          fixture_id: game,
          home_score: h,
          away_score: a,
          points: 0,
          fixtures: games[170],
        },
      ];
      return r.fulfill({ status: 204 });
    }
    return r.fulfill({ json: [] });
  });
  await page.goto(server.resolvedUrls.local[0] + "predictor");
  await page.getByText(/Schedule connected/).waitFor();
  await page.locator(".match").first().click();
  await page.getByText("Competition status unconfirmed").waitFor();
  assert(
    await page
      .getByRole("button", { name: "Account save unavailable" })
      .isDisabled(),
  );
  boardAvailable = true;
  await page.getByText("Retry competition check").click();
  await page.getByText("Competition locked").waitFor();
  const [home, away] = await page.getByRole("spinbutton").all();
  const send = () =>
    page.getByRole("button", { name: "Save practice pick to account" }).click();
  await home.fill("21");
  await away.fill("0");
  await send();
  await page.getByText(/Enter a whole number/).waitFor();
  assert.equal(writes, 0);
  await home.fill("2");
  await send();
  await page.getByText(/Save unconfirmed/).waitFor();
  await send();
  await page.getByText(/Saved to account · 2–0/).waitFor();
  await away.fill("1");
  await send();
  await page.getByText(/Saved to account · 2–1/).waitFor();
  await page.reload();
  await page.getByText(/Saved to account · 2–1/).waitFor();
  assert.equal(writes, 3);
  // An existing practice pick needs explicit resubmission after opening.
  competitionOpen = true;
  await page.reload();
  await page.getByText(/resubmit to enter GW20/).waitFor();
  await page.locator(".match").first().click();
  await page.getByRole("button", { name: "Submit competition pick" }).waitFor();
  assert.equal(writes, 3);
  competitionOpen = false;
  // The match and history must explain the server award without revealing drafts.
  const final = {
    ...games[170],
    status: "finished",
    home_score: 3,
    away_score: 1,
    kickoff_at: "2026-12-27T17:00:00Z",
  };
  games[170] = final;
  picks = [
    { ...picks[0], home_score: 1, away_score: 1, points: 1, fixtures: final },
  ];
  await page.goto(server.resolvedUrls.local[0] + "match/" + final.id);
  await page.getByText(/Correct away goals/).waitFor();
  assert.match(await page.locator(".settled").innerText(), /1 pts/);
  await page.goto(server.resolvedUrls.local[0] + "profile");
  await page.getByText(/Correct away goals/).waitFor();
  await page.evaluate(() =>
    localStorage.setItem("fr.follow.guest.v1", '["club:ARS"]'),
  );
  await page.goto(server.resolvedUrls.local[0] + "discover");
  await page
    .locator('button[aria-label="Follow Chelsea"][aria-pressed=true]')
    .waitFor();
  const arsenal = page.getByRole("button", {
    name: "Follow Arsenal",
    exact: true,
  });
  assert.equal(await arsenal.getAttribute("aria-pressed"), "false");
  await arsenal.click();
  await page.getByText(/Change was not saved/).waitFor();
  assert.equal(await arsenal.getAttribute("aria-pressed"), "false");
  assert.equal(
    await page.evaluate(() => localStorage.getItem("fr.follow.guest.v1")),
    '["club:ARS"]',
  );
  // An inactive programme preserves an old code without inviting new signups.
  await page.goto(server.resolvedUrls.local[0] + "predictor/rewards");
  await page.getByText(/Referrals are inactive/).waitFor();
  await page.getByText("10 FRC", { exact: true }).waitFor();
  assert.equal(await page.getByText("Create my referral link").count(), 0);
  assert.equal(await page.getByLabel("Personal referral link").count(), 0);
  assert.equal(await page.getByText(/Copy link|Share link|14 days/).count(), 0);
  await page.goto(server.resolvedUrls.local[0] + "register?ref=" + id);
  await page.reload();
  await page.locator("h1").waitFor();
  assert.equal(
    await page.evaluate(() => sessionStorage.getItem("fr.invite")),
    null,
  );
  console.log(
    "Member validation, denied save, retry, edit and account reload passed with intercepted requests",
  );
} finally {
  await browser.close();
  await server.close();
}
