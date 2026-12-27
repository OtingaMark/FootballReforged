import assert from "node:assert/strict";
import { daily, official } from "../src/game/daily.ts";
for (let i = 1; i < 32; i++) {
  const day = "2026-12-" + String(i).padStart(2, "0");
  const s = daily(day),
    frames = official(day, s);
  assert.equal(frames.at(-1).status, "won");
  assert.deepEqual(frames, official(day, s));
  assert.equal(official(day, { ...s, seed: s.seed + 1 }), null);
}
import {
  lessonFrames,
  lessonTurn,
  example,
  scenario,
} from "../src/game/learning.ts";
import { attempt, progress } from "../src/game/study.ts";
import { options, hint, alternative, reason } from "../src/game/coach.ts";
import { play } from "../src/game/engine.ts";
const log = [];
for (let i = 0; i < 6; i++) {
  for (const solo of [false, true]) {
    const frames = lessonFrames(i, solo);
    assert.equal(frames.at(-1).status, "won");
    assert.equal(frames.at(-1).score, 0);
    assert.deepEqual(
      example(i, solo).reduce((s, a) => lessonTurn(i, s, a), scenario(i, solo)),
      frames.at(-1),
    );
    assert.notDeepEqual(frames[0].blue, scenario(i, !solo).blue);
    frames.slice(1).forEach((s, j) => assert(reason(frames[j], s).length > 15));
    log.push(attempt(frames.at(-1), i, solo ? "solo" : "guided", 1));
    assert.equal(progress(log).rows[i].mastered, solo);
  }
}
const start = scenario(0);
const lost = lessonTurn(0, start, { to: 4 });
assert(lost.cut && lost.interceptor);
assert(lost.message.includes("#" + lost.interceptor));
assert.equal(reason(start, lost), lost.message);
assert(!options(start).some((x) => x.to === 4));
assert.equal(play(start, alternative(start, { to: 4 })).cut, undefined);
assert.match(hint(lessonFrames(4)[1]), /runner/);
assert.match(hint(scenario(2)), /opposite/);
assert(!hint(start).includes("opposite"));
assert.equal(progress(log).rows[0].hints, 2);
log.push(attempt(lost, 0, "solo", 0), attempt(lost, 0, "solo", 0));
assert.equal(progress(log).recommended, 0);
assert.equal(progress(log).recent, "60%");
console.log(
  "Lessons, independent objectives, interception evidence, hints and trends passed",
);
