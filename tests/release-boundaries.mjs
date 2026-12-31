import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readJson } from "../netlify/lib/request.mjs";
import { handler as league } from "../netlify/functions/league.mjs";
import companion from "../netlify/functions/companion.mjs";

const request = (body, headers) =>
  new Request("https://example.invalid/", { method: "POST", body, headers });
const sample = JSON.stringify({ club: "São" });
const bytes = Buffer.byteLength(sample);
assert.deepEqual(await readJson(request(sample), bytes), {
  data: { club: "São" },
});
assert.equal((await readJson(request(sample), bytes - 1)).error, 413);
assert.equal(
  (await readJson(request("{}", { "content-length": "99" }), 8)).error,
  413,
);
for (const input of ["null", "[]", "{", new Uint8Array([255])])
  assert.equal((await readJson(request(input), 16)).error, 400);
const denied = await league({ httpMethod: "POST" });
assert.equal(denied.statusCode, 405);
assert.equal(denied.headers.Allow, "GET");
const response = await companion(request("null"));
assert.equal(response.status, 400);
assert.equal(response.headers.get("cache-control"), "private, no-store");
const config = readFileSync("netlify.toml", "utf8");
for (const directive of [
  "script-src 'self';",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "form-action 'self'",
  "base-uri 'none'",
  "nosniff",
  "no-referrer",
  "Strict-Transport-Security",
  "Permissions-Policy",
])
  assert.ok(config.includes(directive), directive);
console.log(
  "Local JSON byte bounds, malformed input, method, cache and header policy checks passed",
);
