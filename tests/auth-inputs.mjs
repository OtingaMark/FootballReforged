import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";

// Test only the unconfigured guest build. No credentials are submitted.
const remote = process.argv.includes("--preview");
const server = remote
  ? null
  : await preview({
      preview: { host: "127.0.0.1", port: 5298, strictPort: true },
    });
const root = remote
  ? "https://deploy-preview-1--footballreforged.netlify.app"
  : "http://127.0.0.1:5298";
const browser = await chromium.launch({ channel: "msedge" });
try {
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 860 },
      hasTouch: width < 768,
    });
    page.setDefaultTimeout(10000);
    const failures = [],
      diagnostics = new Set();
    page.on("pageerror", (e) => failures.push(e.name));
    page.on("requestfailed", (r) => {
      if (r.failure()?.errorText !== "net::ERR_ABORTED")
        diagnostics.add("failed " + r.resourceType());
    });
    page.on("console", (m) => {
      if (["warning", "error"].includes(m.type())) {
        const text = m.text();
        diagnostics.add(
          text.includes("VITE_SUPABASE")
            ? "missing config"
            : text.includes("Framing")
              ? "frame blocked"
              : m.type(),
        );
        if (/hydration failed|uncaught|refused to execute/i.test(text))
          failures.push("runtime");
      }
    });
    page.on("request", (r) => {
      if (r.url().includes("/auth/v1/"))
        failures.push("unexpected auth request");
    });
    await page.addInitScript(() => {
      window.violations = [];
      document.addEventListener("securitypolicyviolation", (e) => {
        window.violations.push([
          e.effectiveDirective,
          e.blockedURI.split("/")[2] || "inline",
        ]);
      });
    });
    async function check(register) {
      await page.waitForURL(root + (register ? "/register" : "/login"));
      await page
        .locator("h1")
        .filter({ hasText: register ? "Create account" : "Sign in" })
        .waitFor();
      const inputs = page.locator("form input");
      await inputs.first().waitFor();
      const fields = [
        ...(register ? [["Display name", "nickname", "Fan"]] : []),
        ["Email", "email", "fan@example.invalid"],
        [
          "Password",
          register ? "new-password" : "current-password",
          "test-only",
        ],
      ];
      assert.equal(await inputs.count(), fields.length);
      for (const [label, autocomplete, value] of fields) {
        const input = page.getByLabel(label, { exact: true });
        assert.ok(await input.isEnabled(), label + " disabled");
        assert.equal(await input.getAttribute("autocomplete"), autocomplete);
        await input.scrollIntoViewIfNeeded();
        assert.ok(
          await input.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return (
              !el.readOnly &&
              !el.closest("[inert]") &&
              getComputedStyle(el).pointerEvents !== "none" &&
              document.elementFromPoint(
                r.x + r.width / 2,
                r.y + r.height / 2,
              ) === el
            );
          }),
        );
        if (width < 768) await input.tap();
        else await input.click();
        await page.keyboard.type(value);
        assert.equal(await input.inputValue(), value);
      }
      await inputs.first().focus();
      for (let i = 0; i < fields.length; i++) {
        if (i) await page.keyboard.press("Tab");
        const input = inputs.nth(i);
        await page.keyboard.press("End");
        await page.keyboard.type("x");
        assert.equal(await input.inputValue(), fields[i][2] + "x");
        assert.ok(
          await input.evaluate(
            (el) =>
              document.activeElement === el &&
              parseFloat(getComputedStyle(el).outlineWidth) > 0,
          ),
        );
        await page.keyboard.press("Backspace");
      }
      const password = inputs.last();
      assert.equal(await password.getAttribute("type"), "password");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      assert.equal(await password.getAttribute("type"), "text");
      await page.getByRole("button", { name: "Hide password" }).click();
      assert.equal(await password.getAttribute("type"), "password");
      assert.ok(await page.locator("form button.primary").isDisabled());
      assert.equal(await page.getByText("Continue with Google").count(), 0);
      await page.getByText(/Accounts are unavailable/).waitFor();
      await page.locator("input[name=email]").fill("invalid");
      assert.ok(
        await page
          .locator("input[name=email]")
          .evaluate((el) => el.validity.typeMismatch),
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      for (const [directive, host] of await page.evaluate(
        () => window.violations,
      )) {
        diagnostics.add(directive + " " + host);
        if (directive !== "frame-src") failures.push(directive);
      }
    }
    for (const path of ["/register", "/login"]) {
      const response = await page.goto(root + path);
      if (remote)
        assert.match(
          response.headers()["content-security-policy"],
          /script-src 'self';/,
        );
      await check(path === "/register");
    }
    await page.goto(root + "/discover");
    const control = page.getByLabel("Search football");
    await control.fill("Arsenal");
    assert.equal(await control.inputValue(), "Arsenal");
    await page.locator(".signin").click();
    await check(false);
    await page.getByText(/New here/).click();
    await check(true);
    assert.deepEqual(failures, []);
    console.log(width, "direct and navigation passed", [...diagnostics]);
    await page.close();
  }
} finally {
  await browser.close();
  server?.httpServer.close();
}
