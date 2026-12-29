# Pattern XI · Simple Mode

Run npm run dev and open http://localhost:5173/games/pattern-xi. Run npm test and npm run test:pattern for rule checks and Edge touch/desktop checks.

Make triangles. Clear players. Score points. Beat your best before the next piece has nowhere to go.

```
· ● ·       ● · ●
● · ●       · ● ·
```

## Endless · lead shirt v2

Select the whole piece. Tap the lead shirt's square. A single uses that square, a pair also fills its right neighbour and a trio also fills the next two squares below it. All squares must be open. Only the tapped shirt can trigger a triangle. Check the two diagrams above in each 3×2 window, top row first then left to right. The first match containing the lead shirt clears exactly three shirts and earns 100 points. A shape made by support players alone has no effect. Nothing cascades. A dotted square is a legal anchor, a star is a suggested footprint, gold borders indicate teammates in a scoring move.

The 5×5 board has 4×3 windows and two vertical orientations, so a completely filled unrestricted pitch contains 24 triangles. No sideways tips. With six fixed defenders only 14 masks remain. A full pitch contains triangles but cannot play a piece, and existing shapes never cause a clear by themselves. All 524,288 occupancy subsets of the playable 19 squares give 1 no-fit state for singles, 33,800 for pairs and 301,056 for trios. Of these, 1, 33,234 and 252,023 respectively contain triangles. These counts describe geometry, not reachability. A fully occupied post-move state cannot be reached if the last lead square necessarily completes a triangle. A completely full board is unnecessary for loss. For example, leave just the centre empty, play a single there and require a horizontal pair. Even after the one clear, the three open cells are not neighbours in a row. The round ends.

The old +200 move on zero-based cells 6, 8, 16, 18 plus 12 cleared five cells. Neighbour 5 stayed. The previous wording about connected players was wrong. The old hint repeated its turn-three position and piece phase on turn 15, gaining 500 points. Clearing the whole union and recycling a fixed four-turn cycle made this possible. The new move clears 6, 8 and 12, leaving 16, 18 and 5.

## Preview and challenge rhythm

A fresh seed controls future phases, independent of score, player history and board position. Now / Next / Then are immutable projections of that state. The only end test is no legal placement for Now after the previous clear. No swaps, waiting or turn cap. Undo restores the previous sequence state without rerolling. The first three singles guide the same triangle and the fourth is a pair. All later placements are the player's choice.

- Normal lasts 6–7 turns with singles and spaced pairs. The first normal leads into hard. Later normal phases lead to hard or intense.
- Hard lasts five moves with concentrated pairs. It leads to intense on 7 of 10 draw values, normal on two and recovery on one.
- Intense lasts 4–5 moves. Two vertical trios in sequence reward leaving separate columns. It leads to recovery on six draw values, normal on three or hard on one.
- Recovery lasts 3–4 turns, including a pair. It leads back to hard or intense. It grants neither points nor safety.

The new Endless record has its own storage bucket. Old free-play records remain visible in Help. Personal bests never affect the draw. Daily (UTC), campaign and Arena v1 retain their published rules below. In those modes each newly completed triangle scores 100 and the union clears once. No unrelated connected shirt clears.

## Academy v1

Open Levels after finishing or skipping the lesson. Each button states the goal and move limit. Reach the triangle target within that limit to unlock the next level. Failed attempts have instant retries. You can replay earlier levels without losing unlocked content. There are no timers or performance adjustments.

| Levels | Goal | Move limit | Practice |
| --- | ---: | ---: | --- |
| 1–5 | 1 | 1 | Spot the missing corner |
| 6–10 | 1 | 2 | Arrange a finish |
| 11–15 | 2 | 3 | Link triangles |
| 16–20 | 3 | 4 | Keep room for the first pair |
| 21–25 | 3 | 5 | Reuse space |
| 26–30 | 4 | 6 | Plan a sequence of clears |

Each five-level group increases minimum solution depth. Inside each group candidates are ordered by nonincreasing success probability under uniformly random legal actions. Some tie. This measures available solutions, not perceived human difficulty. The offline authoring script tests/pattern-pack.mjs samples clusters of triangle masks, rejects completed openings and repeated or symmetric layouts, and keeps solvable boards that need the full planning depth. src/pattern/pack.ts holds published rows. Generation never runs during play.

The stored seed selects one of four reflections per level. Players can share a variant. On a horizontal reflection, mirror both cells of a pair and tap the new left cell. This maps every legal continuation onto a legal continuation with identical score and remaining budget. tests/pattern-search.mjs evaluates the full bounded decision tree with memoisation. tests/pattern-levels.mjs checks move counts, immediate scoring opportunities, viable openings, minimum depth and random success probability, plus 50 paired trajectories per variant. All four Level 19 layouts offer five opening moves, two immediate scoring actions, three viable starts, a minimum of four moves and a 5.95% uniform random completion probability. The target is three triangles. No history feeds the selector.

The browser keeps the seed, completed level bests and one active move list per guest or member profile. Open Levels → Resume after a refresh. The engine replays validated moves. Starting a different level replaces the incomplete attempt. These data stay on this device. Clearing storage loses them. Append a new pack with a new ID and first number 31 to levels.ts, preserving existing IDs, layouts, rules and seed mapping. Test every new row before exposing it. For incompatible changes keep the old catalogue available for resume or explicitly migrate records by ID. No second pack is published.

## Arena v1 · all-time global high scores

Rankings → Start Arena uses the fixed Endless opening, 24 moves maximum, the standard cycle and 100 per triangle. No hints or undo. A dead pitch ends early. The cap makes sessions comparable even if players sustain a loop indefinitely. Endless, Daily and campaign scores have no submission path. A finished Arena result updates a separate local device best. To publish, sign in before playing, finish online, open Rankings and submit a public nickname. Names start with a letter and use 3–16 ASCII letters, digits or underscores. Submit another completed run to update a name. Offline results are local, with no automatic upload.

Deployments require the existing Supabase auth project, VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, server-only SUPABASE_SERVICE_ROLE_KEY, migration 007_pattern_arena.sql and the pattern Netlify function. Vite alone cannot provide live ranks. No service key goes into the client. The server resolves identity from the bearer token, rejects extra fields or mismatched versions and replays the entire move list before calling a service-only database function. RLS blocks client reads and writes. The highest score wins. Repeating a lower or equal score cannot lower a best. The database throttles successful writes to one per member per five seconds. Use an upstream quota for request floods. Replay proves legality, not human authorship or absence of external assistance.

The page function ranks by descending points with shared ties (1, 2, 2, 4), alphabetical presentation within ties and a direct count of higher scores for the current member. Pages display 20 rows plus one lookahead for paging. Responses expose only nickname, points, rank and a self flag. Fetches bypass caches. Offline and missing-service states do not invent scores. For new competitive rules create a new version, update the database constraint and functions and retain historical rows separately.

## Balance tests

Run node tests/pattern-pressure.mjs and npm run test:pattern-sim. Tests use the engine for each chosen placement and independently cross-check the scoring and resulting occupancy with bit masks. Four policies per seed use random legal moves, best immediate score, best two-ply score preserving a legal third piece, or two-ply with additional weight on future legal slots. Ties use seeded draws. No policy sees beyond Then. In 160-run pilots, the space policy lasted to the 1,000-turn simulation guard 36 times with disjoint clears, three times with a single clear triggered by any new shirt and zero with the lead rule. Horizontal trios had already failed the shorter pilot. These comparisons motivated limiting activation, rather than simply increasing pair frequency.

Final sample of 1,000 seeds per policy. Every run reached a genuine no-fit state before the simulation guard. No multi-clears or automated cascades occurred. Scores below show p10 / median / p90. Occupancy is mean percent of playable squares after turns 1–10, 11–30 and later among surviving runs. Slots count legal anchors before moves in those intervals.

| Policy | Mean / median / max turns | Points | Triangles / cells per move | Score again after scoring | Occupancy % | Slots | 100+ turns |
|---|---|---|---|---|---|---|---|
| Random | 14.62 / 13 / 47 | 100 / 300 / 700 | .25 / .74 | 27.3% | 29 / 49 / 48 | 11.4 / 6.4 / 6.6 | 0 |
| Greedy | 26.22 / 23 / 160 | 400 / 900 / 2100 | .43 / 1.29 | 39.5% | 17 / 27 / 29 | 13 / 9.7 / 8.9 | 1 |
| Lookahead | 82.55 / 63 / 485 | 1200 / 3300 / 9000 | .52 / 1.57 | 32.5% | 9 / 19 / 21 | 14.5 / 10.5 / 10 | 287 |
| Space | 113.43 / 87 / 664 | 1500 / 4700 / 12800 | .54 / 1.61 | 33.8% | 9 / 19 / 21 | 14.6 / 10.8 / 10.3 | 442 |

Eight random runs ended before move eight and none of the other policies did. In table order, 0%, 3%, 54.1% and 69.2% reached 3,000. Strict best improvements among 950 follow-up runs per policy in groups of 20 were 114, 127, 123 and 125. These are simulated observations only. For random play 97 of 142 recovery entries survived the whole phase versus 83 of 619 intense entries. Among space-aware runs, normal/hard/intense/recovery phases occurred 4,586 / 6,527 / 8,545 / 5,189 times. Long runs remain possible. The search cannot prove every strategy eventually loses.

## Human playtest pending

On a fresh 360px phone, observe without coaching. Ask what the objective is, which shirt activates a clear, what stays, how the queue changed, when a column mattered, and why play ended. Time the guided triangle. Check whether the opening feels welcoming, the hard stages reward planning, recovery leaves choices, a record feels earned and another run is voluntary. Repeat with mute and reduced motion. No independent results for this revision.

See [Supabase setup and private record sync](SUPABASE.md).
