import {
  channel,
  crowded,
  play,
  systems,
  type Action,
  type State,
} from "./engine.ts";
import { separation } from "./learning.ts";

// Test the actual passing model, not just how empty the space looks.
export function options(s: State) {
  return s.blue
    .flatMap((player, to) => {
      if (to === s.ball) return [];
      const next = play(s, { to });
      if (next.status === "lost") return [];
      return [
        {
          to,
          player,
          next,
          space: separation(s, player),
          advance: s.blue[s.ball].y - player.y,
        },
      ];
    })
    .sort((a, b) => b.space - a.space);
}
export function hint(s: State) {
  const safe = options(s);
  if (safe.some((o) => o.next.events.includes("Through ball")))
    return "Your runner has a lane between two defenders. Play it before they recover.";
  if (
    crowded(s) >= 2 &&
    safe.some((o) => o.next.events.includes("Switch") && o.space > 8)
  )
    return "Two defenders are close. Look for space on the opposite flank.";
  if (safe.some((o) => o.next.events.includes("Third man")))
    return "Use a third shirt ahead of the ball instead of returning it.";
  if (!safe.length)
    return "No clean pass left this turn. Try moving into space or change the earlier angle.";
  if (safe.every((o) => o.advance < 0))
    return "The forward routes are closed. Look behind the ball.";
  if (safe.some((o) => o.space > 9))
    return "Look for a shirt with open grass around it and a route clear of red.";
  return "The receivers have little room. Check the whole lane before you pass.";
}
export function reason(before: State, after: State) {
  const a = after.actions[after.actions.length - 1];
  const b = before.blue[a.to],
    p = before.blue[before.ball];
  if (after.cut) return after.message;
  if (a.point)
    return (
      "The run changes the angle by moving #" +
      b.number +
      (a.point.y < b.y ? " upfield." : " into a new pocket.") +
      " The defence shifts before the next pass."
    );
  if (after.events.includes("Through ball"))
    return "The pass reaches the runner between defenders on opposite sides of the lane.";
  if (after.events.includes("One-two"))
    return (
      "The return goes back to the original passer" +
      (before.origin && b.y < before.origin.y
        ? ", now further upfield."
        : ", letting the team reset.")
    );
  if (channel(p.x) * channel(b.x) === -1)
    return "The pass crosses both outside channels, away from the original side.";
  if (after.events.includes("Third man"))
    return (
      "A short relay brings a third player into the move " +
      Math.round(p.y - b.y) +
      " m further forward."
    );
  if (after.events.includes("Press broken"))
    return "The receiver is beyond the first pair of pressers. The ball beats their line.";
  return (
    "The nearest red starts " +
    Math.round(separation(before, b)) +
    " m from the receiver. " +
    (b.y > p.y
      ? "Going back changes the passing angle."
      : "The ball travels through a clear lane.")
  );
}
export function describe(before: State, a: Action) {
  const n = before.blue[a.to].number;
  return a.point
    ? "Move #" +
        n +
        " to (" +
        Math.round(a.point.x) +
        ", " +
        Math.round(a.point.y) +
        ")"
    : "#" + before.blue[before.ball].number + " → #" + n;
}
export function caution(s: State) {
  const bad = s.blue.map((_, to) => play(s, { to })).find((t) => t.cut);
  return bad
    ? "Avoid " +
        describe(s, bad.actions[bad.actions.length - 1]) +
        ". " +
        bad.message
    : [
        "Watch the front pair before going forward.",
        "Move a marker before passing into feet.",
        "Check behind midfield before forcing a pass.",
        "Release early when two reds chase.",
        "Leave an outlet away from the touchline.",
        "Recycle instead of forcing a long pass.",
      ][s.system];
}
export function summary(frames: State[]) {
  const start = frames[0],
    end = frames[frames.length - 1];
  return (
    systems[start.system] +
    " · The ball moves " +
    Math.round(start.blue[start.ball].y - end.blue[end.ball].y) +
    " m upfield in " +
    (frames.length - 1) +
    " turns. " +
    end.earned.join(" · ")
  );
}
export function alternative(s: State, failed: Action) {
  const good = options(s).find((o) => failed.point || o.to !== failed.to);
  return good ? { to: good.to } : undefined;
}
