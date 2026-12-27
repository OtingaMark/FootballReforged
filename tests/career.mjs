import assert from "node:assert/strict";
import { answer } from "../netlify/functions/companion.mjs";
import { generate, review, totals } from "../src/career/model.ts";
const p = {
  Club: "Liverpool",
  Season: "2027",
  Strictness: "Balanced",
  Budget: "100",
  "Wage cap": "20",
  Rules: "No loans",
};
const run = () => generate(p, "Random", "Expert", "seed");
assert.deepEqual(run(), run());
assert.match(run().title, /Liverpool/);
assert.equal(run().rules, p.Rules);
assert.equal(run().goals.length, 3);
assert.equal(
  totals([
    { Event: "Purchase", Fee: 50 },
    { Event: "Sale", Fee: 30 },
  ]).net,
  20,
);
const deal = { Fee: "80", Wage: "10" };
assert.match(review(p, deal), /^Plausible/);
assert.match(
  review({ ...p, Strictness: "Highly realistic" }, deal),
  /^Ambitious/,
);
assert.match(review(p, { ...deal, Fee: "101" }), /^Unrealistic/);
const env = { CAREER_RESEARCH_URL: "https://example.org" };
const call = (data) =>
  answer("research", {}, env, async () => Response.json(data));
await assert.rejects(answer("assistant", {}, {}));
await assert.rejects(call({ text: "uncited" }));
await assert.rejects(
  answer("research", {}, env, async () => new Response(null, { status: 500 })),
);
const timer = setTimeout(() => {}, 100);
await assert.rejects(
  answer(
    "research",
    {},
    env,
    (_, o) =>
      new Promise(
        (_, reject) => (o.signal.onabort = () => reject(o.signal.reason)),
      ),
    5,
  ),
  /timeout/i,
);
clearTimeout(timer);
const result = await call({
  label: "Estimate",
  text: "Sample",
  sources: [
    { url: "https://example.org", date: "2000-01-01" },
    { url: "javascript:void()" },
  ],
});
assert.equal(result.label, "Estimate");
assert.equal(result.sources.length, 1);
assert.equal(result.sources[0].date, "2000-01-01");
console.log(
  "Career challenges, transfer limits, journal arithmetic and adapter failure cases passed",
);
