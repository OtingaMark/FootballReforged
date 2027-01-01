import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";

// Use the real auth client with intercepted loopback responses only.
const endpoint = "http://127.0.0.1:54321";
process.env.VITE_SUPABASE_URL = endpoint;
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_only";
process.env.VITE_ACCOUNT_FOLLOWS = "true";
process.env.VITE_GOOGLE_AUTH_ORIGIN = "http://127.0.0.1:5297";
process.env.VITE_GUEST_BETA = "false";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5297, strictPort: true },
  cacheDir: "node_modules/.auth-vite",
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({ channel: "msedge" });
  const page = await browser.newPage({ viewport: { width: 320, height: 820 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.name));
  const user = {
    id: crypto.randomUUID(),
    email: "mock@example.invalid",
    user_metadata: { display_name: "Fixture Fan" },
    created_at: new Date().toISOString(),
  };
  const token = () => crypto.randomUUID();
  let googleEnabled = false;
  let referralActive = false;
  let recoverRateLimited = false;
  let releaseSignup;
  const pendingSignup = new Promise((resolve) => {
    releaseSignup = resolve;
  });
  let signups = 0,
    logins = 0,
    logouts = 0,
    following = false,
    resets = 0,
    resends = 0,
    updates = 0;
  await page.route(endpoint + "/**", (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname;
    const ok = (json) => route.fulfill({ json });
    if (path.endsWith("/settings"))
      return ok({ external: { google: googleEnabled } });
    if (path.endsWith("/authorize"))
      return route.fulfill({ status: 200, body: "Intercepted before OAuth" });
    if (path.endsWith("/signup")) {
      const signupBody = req.postDataJSON();
      assert.equal(signupBody.data?.referral, user.id);
      assert.equal(
        signupBody.email_redirect_to ?? new URL(req.url()).searchParams.get("redirect_to"),
        "https://footballreforged.netlify.app/auth/callback",
      );
      signups++;
      const code = [
        null,
        "user_already_exists",
        "weak_password",
        "over_request_rate_limit",
      ][signups - 1];
      if (code)
        return route.fulfill({
          status: signups === 4 ? 429 : 422,
          json: { error_code: code, message: "Private provider detail" },
        });
      return pendingSignup.then(() => ok(user));
    }
    if (path.endsWith("/token")) {
      if (++logins === 1)
        return route.fulfill({
          status: 400,
          json: {
            error_code: "invalid_credentials",
            message: "Private provider detail",
          },
        });
      if (logins === 2)
        return route.fulfill({
          status: 400,
          json: {
            error_code: "email_not_confirmed",
            message: "Private provider detail",
          },
        });
      if (logins === 3) return route.abort();
      return ok({
        user,
        access_token: token(),
        refresh_token: token(),
        expires_in: 3600,
        token_type: "bearer",
      });
    }
    if (path.endsWith("/logout")) {
      logouts++;
      return route.fulfill({ status: 204 });
    }
    if (path.endsWith("/recover")) {
      assert.equal(
        new URL(req.url()).searchParams.get("redirect_to"),
        "https://footballreforged.netlify.app/reset-password",
      );
      resets++;
      if (recoverRateLimited)
        return route.fulfill({
          status: 429,
          json: { error_code: "over_email_send_rate_limit", message: "rate limit" },
        });
      return ok({});
    }
    if (path.endsWith("/resend")) {
      resends++;
      return ok({});
    }
    if (path.endsWith("/user")) {
      if (req.method() === "PUT") updates++;
      return ok(user);
    }
    if (path.endsWith("/follows")) {
      if (req.method() === "POST") following = true;
      if (req.method() === "DELETE") following = false;
      return ok(following ? [{ entity: "club:ARS" }] : []);
    }
    if (path.endsWith("/my_rewards"))
      return ok({
        balance: 7,
        qualified: 0,
        history: [],
      });
    if (path.endsWith("/my_referrals"))
      return ok({ code: referralActive ? user.id : null, history: [] });
    return ok([]);
  });
  const go = (path) => page.goto(server.resolvedUrls.local[0] + path);
  const email = page.locator("input[name=email]"),
    password = page.locator("input[name=password]"),
    submit = page.locator("form button.primary");
  const pass = crypto.randomUUID();
  await go("rules-privacy");
  await page.getByText(/Referrals and rewards are inactive/).waitFor();
  const settings = page.waitForResponse((r) =>
    r.url().endsWith("/auth/v1/settings"),
  );
  await go("register?ref=" + user.id);
  await settings;
  const google = page.getByRole("button", { name: "Continue with Google" });
  assert.equal(await google.count(), 0);
  await page.getByText(/Referrals are inactive/).waitFor();
  await page.locator("input[name=name]").fill("Fixture Fan");
  await email.fill("invalid");
  await password.fill(pass);
  await submit.click();
  assert.equal(signups, 0);
  await email.fill(user.email);
  await password.fill("");
  await password.pressSequentially("abc");
  await submit.click();
  assert.equal(signups, 0);
  await password.fill(pass);
  await submit.click();
  await page.getByText(/Please wait/).waitFor();
  assert.ok(await submit.isDisabled());
  releaseSignup();
  await page.getByText(/Check your email/).waitFor();
  assert.equal(signups, 1);
  const confirmation = await page.getByText(/Check your email/).textContent();
  await page.getByRole("button", { name: "Resend confirmation email" }).click();
  await page.getByText(/new email is on its way/).waitFor();
  assert.equal(resends, 1);
  for (const expected of [
    confirmation,
    /stronger password/,
    /Too many attempts/,
  ]) {
    await submit.click();
    await page.locator("fieldset:enabled").waitFor();
    await page.getByText(expected).waitFor();
    assert.equal(await page.getByText("Private provider detail").count(), 0);
  }
  assert.equal(signups, 4);
  await go("login");
  await page.getByRole("link", { name: "Forgot password?" }).waitFor();
  await email.fill(user.email);
  await password.fill(pass);
  await page.getByLabel("Remember my email on this device").check();
  await submit.click();
  await page.getByText("Invalid credentials").waitFor();
  await submit.click();
  await page.getByText(/confirmation link before signing in/).waitFor();
  await submit.click();
  await page
    .getByText(/Account service unavailable|Couldn’t connect/)
    .waitFor();
  assert.equal(new URL(page.url()).pathname, "/login");
  await submit.click();
  await page.waitForURL("**/dashboard");
  assert.equal(await page.evaluate(() => localStorage.getItem("football-reforged:remembered-email")), user.email);
  await go("forgot-password");
  await page.getByLabel("Email").fill(user.email);
  await page.getByRole("button", { name: "Send reset email" }).click();
  await page.getByText(/recovery email is on its way/).waitFor();
  assert.equal(resets, 1);
  recoverRateLimited = true;
  await page.getByRole("button", { name: "Send reset email" }).click();
  await page.getByText(/temporarily rate-limited/).waitFor();
  assert.equal(await page.getByRole("button", { name: "Send reset email" }).isDisabled(), true);
  await go("reset-password?flow=recovery");
  await page.getByLabel("New password", { exact: true }).fill("new-password");
  await page
    .getByLabel("Confirm new password", { exact: true })
    .fill("new-password");
  await page.getByRole("button", { name: "Update password" }).click();
  await page.getByText(/Password updated/).waitFor();
  assert.equal(updates, 1);
  await go("discover");
  const follow = page.getByRole("button", {
    name: "Follow Arsenal",
    exact: true,
  });
  await follow.click();
  await page
    .locator('[aria-label="Follow Arsenal"][aria-pressed=true]:enabled')
    .waitFor();
  await page.reload();
  await page
    .locator('[aria-label="Follow Arsenal"][aria-pressed=true]:enabled')
    .waitFor();
  await follow.click();
  await page
    .locator('[aria-label="Follow Arsenal"][aria-pressed=false]:enabled')
    .waitFor();
  assert.equal(following, false);
  await go("network");
  await page.getByText("7 FRC", { exact: true }).waitFor();
  referralActive = true;
  await go("discover");
  await go("network");
  await page.getByLabel("Personal referral link").waitFor();
  assert.match(await page.getByLabel("Personal referral link").inputValue(), /\/register\?ref=/);
  assert.match(await page.getByRole("link", { name: "WhatsApp" }).getAttribute("href"), /^https:\/\/wa\.me\/\?text=/);
  await go("profile");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByRole("heading", { name: "Guest", exact: true }).waitFor();
  assert.equal(logouts, 1);
  await page.reload();
  await page.getByRole("heading", { name: "Guest", exact: true }).waitFor();
  assert.equal(await page.getByText("7 FRC", { exact: true }).count(), 0);
  await go("login");
  assert.equal(await email.inputValue(), user.email);
  await page.getByRole("button", { name: "Forget saved email" }).click();
  assert.equal(await email.inputValue(), "");
  // Only intercept the Supabase authorization request, never visit Google.
  googleEnabled = true;
  for (const path of ["register", "login"]) {
    await go(path + "?next=https://example.invalid");
    await google.waitFor();
    assert.ok(await email.isEnabled());
    const authorization = page.waitForRequest((r) =>
      r.url().startsWith(endpoint + "/auth/v1/authorize?"),
    );
    await google.click();
    const target = new URL((await authorization).url());
    assert.equal(target.searchParams.get("provider"), "google");
    assert.equal(
      target.searchParams.get("redirect_to"),
      "https://footballreforged.netlify.app/auth/callback",
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "Intercepted signup validation, login retry, persistence, follow/unfollow and private balance logout passed",
  );
} finally {
  await browser?.close();
  await server.close();
}
