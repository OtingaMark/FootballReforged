import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
// Browser fixtures are confined to this test. No real users or score service are contacted.
process.env.VITE_SUPABASE_URL = "http://127.0.0.1:54321";
process.env.VITE_SUPABASE_ANON_KEY = "test-only";
const server = await createServer({
  server: { port: 5207, strictPort: false },
  cacheDir: "node_modules/.pattern-vite",
});
await server.listen();
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
  page.setDefaultTimeout(8000);
  let respond;
  const gate = new Promise((r) => (respond = r));
  let count = 0;
  await page.route("**/.netlify/functions/pattern?*", async (r) => {
    count++;
    if (count === 1) {
      await gate;
      return r.fulfill({ json: { version: "arena-v1", me: null, rows: [] } });
    }
    if (count === 2) return r.fulfill({ status: 503 });
    const offset =
      Number(new URL(r.request().url()).searchParams.get("page")) * 20;
    return r.fulfill({
      json: {
        version: "arena-v1",
        me: null,
        rows: Array.from({ length: 21 - offset }, (_, j) => ({
          rank: j + 1 + offset,
          alias: "Test" + (j + offset),
          points: (21 - offset - j) * 100,
        })),
      },
    });
  });
  await page.goto(server.resolvedUrls.local[0]+"games/pattern-xi");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Skip lesson");
  await click("Rankings");
  await page.getByText(/Checking rankings/).waitFor();
  respond();
  await page.getByText(/No scores on this page/).waitFor();
  await click("Refresh");
  await page.getByText(/Rankings unavailable/).waitFor();
  await click("Refresh");
  await page.getByText(/#1 Test0/).waitFor();
  assert.equal(await page.locator(".xi-rank").count(), 20);
  await click("Next page");
  await page.getByText(/#21 Test20/).waitFor();
  console.log(
    "Ranking loading, empty, error and paging passed with intercepted responses",
  );
} finally {
  await browser.close();
  await server.close();
}
