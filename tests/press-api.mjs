import assert from "node:assert/strict";
import press from "../netlify/functions/press.mjs";
import { daily, utcDay, verify } from "../src/game/daily.ts";
import { solution } from "../src/game/engine.ts";

// Isolate Supabase HTTP while exercising the real function and replay rules.
const day = utcDay();
const actions = solution(daily(day));
const call = (body, auth = true) =>
  press(
    new Request("https://example.invalid/.netlify/functions/press", {
      method: "POST",
      body: JSON.stringify(body),
      headers: auth ? { authorization: "Bearer test" } : {},
    }),
  );
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-only";
process.env.VITE_SUPABASE_URL = "https://example.invalid";
let writes = 0;
let seen = false;
globalThis.fetch = async (input, init) => {
  const request = new Request(input, init);
  const path = new URL(request.url).pathname;
  if (path === "/auth/v1/user") return Response.json({ id: "member" });
  if (path.endsWith("/press_status")) {
    const body = await request.json();
    assert.equal(body.p_member, "member");
    seen ||= body.p_reveal;
    return Response.json(seen);
  }
  if (path === "/rest/v1/rpc/record_press") {
    if (seen)
      return Response.json(
        { code: "42501", message: "Practice only" },
        { status: 403 },
      );
    const body = await request.json();
    assert.deepEqual(body, {
      p_day: day,
      p_score: verify(day, actions),
      p_member: "member",
    });
    writes++;
    return Response.json(body.p_score);
  }
  if (path === "/rest/v1/daily_press")
    return new Response(null, { headers: { "Content-Range": "*/2" } });
  throw Error("Unexpected request");
};
assert.equal((await call({ day, actions }, false)).status, 401);
assert.equal((await call({ day: "1999-01-01", actions })).status, 409);
assert.equal((await call({ day, actions: [{ to: 999 }] })).status, 422);
const result = await call({ day, actions, score: 999999, member: "other" });
assert.deepEqual(await result.json(), {
  best: verify(day, actions),
  day,
  rank: 3,
});
assert.equal(writes, 1);
assert.equal((await call({ day, operation: "reveal" }, false)).status, 401);
assert((await (await call({ day, operation: "reveal" })).json()).revealed);
assert((await (await call({ day, operation: "status" })).json()).revealed);
assert.equal((await call({ day, actions })).status, 403);
console.log(
  "Daily endpoint replay and identity checks passed with simulated Supabase",
);
