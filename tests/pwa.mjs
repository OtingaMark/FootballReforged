import { chromium } from "playwright-core";
import { preview } from "vite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import sharp from "sharp";

const manifest = JSON.parse(readFileSync("dist/manifest.webmanifest", "utf8"));
for (const [key, value] of Object.entries({
  name: "Football Reforged",
  short_name: "Reforged",
  display: "standalone",
  scope: "/",
  start_url: "/",
  theme_color: "#0B1428",
  background_color: "#0B1428",
}))
  assert.equal(manifest[key], value);
for (const size of [192, 512])
  for (const purpose of ["any", "maskable"]) {
    const icon = manifest.icons.find(
      (i) => i.sizes === size + "x" + size && i.purpose === purpose,
    );
    const img = sharp("dist" + icon.src);
    const m = await img.metadata();
    assert.deepEqual([m.width, m.height, m.format], [size, size, "png"]);
    if (purpose === "maskable")
      assert.deepEqual(
        [
          ...(await img
            .extract({ left: 0, top: 0, width: 1, height: 1 })
            .removeAlpha()
            .raw()
            .toBuffer()),
        ],
        [11, 20, 40],
      );
  }
console.log("Manifest and icons passed");

// Serve a second worker revision on demand without modifying the production build.
let revision = 1,
  disconnected = false;
const server = await preview({
  configFile: false,
  preview: { host: "127.0.0.1", port: 5198, strictPort: true },
  plugins: [
    {
      name: "revision",
      configurePreviewServer(s) {
        s.middlewares.use((req, res, next) => {
          if (disconnected) {
            req.socket.destroy();
            return;
          }
          if (req.url !== "/sw.js") return next();
          res.setHeader("Content-Type", "application/javascript");
          res.setHeader("Cache-Control", "no-store");
          res.end(readFileSync("dist/sw.js", "utf8") + "\n// test " + revision);
        });
      },
    },
  ],
});
const url = "http://127.0.0.1:5198";
// A throwaway profile allows installability checks outside private browsing.
const context = await chromium.launchPersistentContext("", {
  channel: "msedge",
  viewport: { width: 320, height: 800 },
  isMobile: true,
  hasTouch: true,
});
try {
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  const routes = [
    "/",
    "/predictor",
    "/discover",
    "/pools",
    "/circle",
    "/match/pl-2627-hull-city-leeds-united",
    "/fixtures",
    "/results",
    "/leaderboard",
    "/dashboard",
    "/profile",
    "/login",
    "/register",
    "/games",
    "/games/football-iq",
    "/games/squad-builder",
    "/games/crossbar-challenge",
    "/games/pattern-xi",
    "/games/break-the-press",
    "/games/career-mode-companion",
    "/games/break-the-press/training",
    "/games/break-the-press/learn",
    "/games/break-the-press/career",
    "/games/break-the-press/daily",
    "/games/break-the-press/results",
  ];
  async function visit(route) {
    const response = await page.goto(url + route);
    await page.locator("h1").waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "overflow " + route,
    );
    return response;
  }
  await visit("/");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const cdp = await context.newCDPSession(page);
  const info = await cdp.send("Page.getAppManifest");
  assert.deepEqual(info.errors, []);
  console.log(
    "Browser manifest and worker passed",
    await cdp.send("Page.getInstallabilityErrors"),
  );
  for (const path of routes) await visit(path);
  await visit("/profile");
  // Simulate browser events only. Native install consent requires a physical device.
  for (const outcome of ["dismissed", "accepted"]) {
    await page.evaluate((outcome) => {
      const e = new Event("beforeinstallprompt", { cancelable: true });
      e.prompt = async () => {
        document.body.dataset.prompted = "yes";
      };
      e.userChoice = Promise.resolve({ outcome });
      window.dispatchEvent(e);
    }, outcome);
    await page
      .getByRole("button", { name: "Install Football Reforged" })
      .click();
    assert.equal(
      await page.locator("body").getAttribute("data-prompted"),
      "yes",
    );
    await page
      .getByText(
        outcome === "accepted"
          ? /Installation requested/
          : /Installation dismissed/,
      )
      .waitFor();
  }
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await page.getByText(/Installed · Ready/).waitFor();
  assert.equal(
    await page
      .getByRole("button", { name: "Install Football Reforged" })
      .count(),
    0,
  );
  console.log("Simulated install choices passed");

  await cdp.detach();
  disconnected = true;
  await context.setOffline(true);
  for (const route of routes) {
    assert((await visit(route)).fromServiceWorker());
    if (route === "/games/pattern-xi") {
      for (const index of [16, 18, 12]) {
        await page.locator(".xi-tray").click();
        await page.locator('[data-square="' + index + '"]').click();
      }
      await page
        .locator(".xi-status")
        .getByText(/Triangle complete/)
        .waitFor();
    }
    await page.getByText(/Offline · Schedule updates/).waitFor();
  }
  await visit("/games/break-the-press/training");
  await page.getByLabel("Pivot #6").click();
  await page.getByLabel("Left wing #11").click();
  await page.getByText("Retry", { exact: true }).waitFor();
  // Keep this round partially played even when the test runs after the season.
  await page.clock.setFixedTime(new Date("2026-12-30T12:00:00Z"));
  await visit("/fixtures?match=0");
  const score = page.getByRole("spinbutton").first();
  assert(
    await score.isEnabled(),
    "Next-match shortcut opened a closed fixture",
  );
  await score.fill("4");
  const submit = page.getByRole("button", { name: "Offline · drafts only" });
  assert(await submit.isDisabled());
  await page.reload();
  assert.equal(await score.inputValue(), "4");
  assert(await submit.isDisabled());
  const cached = await page.evaluate(async () =>
    (
      await Promise.all(
        (await caches.keys()).map(async (key) =>
          (await (await caches.open(key)).keys()).map(
            (r) => new URL(r.url).pathname,
          ),
        ),
      )
    ).flat(),
  );
  assert(
    cached.length > 0 &&
      cached.every((path) =>
        /^\/(index\.html|manifest\.webmanifest|assets\/|images\/|icons\/)/.test(
          path,
        ),
      ),
  );
  disconnected = false;
  await context.setOffline(false);
  await page.bringToFront();
  await page.getByText(/Back online/).waitFor();
  assert(
    await page
      .getByRole("button", { name: "Save practice pick on device" })
      .isEnabled(),
  );
  console.log("Offline routes, cache boundaries, draft and recovery passed");
  revision++;
  await page.evaluate(async () => {
    await (await navigator.serviceWorker.ready).update();
  });
  const update = page.getByRole("button", { name: "Update now" });
  await update.waitFor();
  await page.getByText(/refresh\/reload the page/).waitFor();
  assert.equal(await score.inputValue(), "4");
  await Promise.all([page.waitForEvent("load"), update.click()]);
  assert.equal(await score.inputValue(), "4");
  console.log("Worker update preserved draft");
  const phone = await context.browser().newPage({
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
  });
  await phone.goto(url + "/profile");
  await phone.getByText(/In Safari, tap Share/).waitFor();
  await phone.addInitScript(() =>
    Object.defineProperty(navigator, "standalone", { value: true }),
  );
  await phone.reload();
  await phone.getByText(/Installed · Ready/).waitFor();
  console.log("Simulated iPhone and standalone states passed");
} finally {
  await context.close();
  server.httpServer.closeAllConnections();
  server.httpServer.close();
}
