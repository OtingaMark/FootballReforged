# Pattern XI · Simple Mode

Run npm run dev and open http://localhost:5173/games/pattern-xi. Run npm test and npm run test:pattern for rule checks and Edge touch/desktop checks.

Make triangles. Clear players. Score points. Beat your best before the next piece has nowhere to go.

```
· ● ·       ● · ●
● · ●       · ● ·
```

Each shape occupies three squares in a 3×2 window. Dots are unrestricted. Score 100 per completed triangle, clear the union once, leave every other shirt alone. The dashed outline remains until the next selection. Help shows both shapes. A star indicates a suggested destination. Tap the left square of a pair. Undo reverses the most recent non-tutorial placement outside Arena, keeping personal records.

The old six shapes, role requirements, rotating pieces, discard cost, multipliers and changing pressure have been retired from both modes. Single shirts alone can never run out of legal moves because a full pitch would contain triangles. Every fourth turn supplies a horizontal pair, with no skip or replacement. Crosses stay fixed. Daily adds two fixed markers using the UTC date. Unlimited retries and undo are allowed. Best scores are local and unverified. Simple Mode uses separate records so old multiplier scores remain untouched.

## Independent test pending

Use a fresh profile at 360px. Observe silently. Ask the tester afterwards to explain the objective, points, disappearing shirts and end condition. Record time to first explanation (target 10 seconds), time to first triangle (20 seconds), any missed taps or confusion around pairs, and whether they voluntarily choose Play Again. Repeat with reduced motion. Check if players notice the queue, plan beyond the first clear, anticipate a blocked pair, understand Undo and return to a harder level. Observe enjoyment and frustration after 10–15 minutes. No human results have been recorded.

## Design decision before implementation

Starting on clean main at b13d903, eight commits ahead. The two 3×2 masks already agree with the lesson and help. Three corners of a 2×2 do not score. Both diagonals must meet at the apex. New masks score simultaneously, clearing their union. A legal move need not lead to another triangle. The previous fourth-turn constraint was predictable in code but invisible before it arrived. Show the next two pieces, connect hints to real options, and preserve the previous selection and hint on undo.

A level number fixes its learning objective, board constraints, score target, action sequence and move budget. No performance or history adjusts difficulty. Use horizontal and vertical reflections, including the correct left anchor for reflected pairs, so strategies correspond exactly across layouts. Verify solvability and decision difficulty by enumerating legal continuations and comparing variants. Keep active attempts stable. Reserve a separate fixed, versioned challenge for rankings. No personal level may enter that competition.
## What a move means

Every player sees Single, Single, Single, Pair on repeat. Now, Next and Then show up to three actual remaining turns. A pair places two adjacent players together. One unused square alone cannot fit a pair. Input stays live during clears. The three lesson moves use normal scoring. Control passes to the player with the first pair. Free play ends only when the current piece fits nowhere. A hint selects a move without playing it. Gold borders identify teammates in a suggested finish. Open play checks immediate clears, next-turn chances and remaining space. Campaign hints search for a winning continuation and warn when the budget is insufficient. Undo restores the preceding board, turn, queue, selection, hint, move log and score. It cancels transient effects. Earned personal records persist.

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

Deployments require the existing Supabase auth project, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, server-only SUPABASE_SERVICE_ROLE_KEY, migration 007_pattern_arena.sql and the pattern Netlify function. Vite alone cannot provide live ranks. No service key goes into the client. The server resolves identity from the bearer token, rejects extra fields or mismatched versions and replays the entire move list before calling a service-only database function. RLS blocks client reads and writes. The highest score wins. Repeating a lower or equal score cannot lower a best. The database throttles successful writes to one per member per five seconds. Use an upstream quota for request floods. Replay proves legality, not human authorship or absence of external assistance.

The page function ranks by descending points with shared ties (1, 2, 2, 4), alphabetical presentation within ties and a direct count of higher scores for the current member. Pages display 20 rows plus one lookahead for paging. Responses expose only nickname, points, rank and a self flag. Fetches bypass caches. Offline and missing-service states do not invent scores. For new competitive rules create a new version, update the database constraint and functions and retain historical rows separately.

## Validation

The fixed Endless board was simulated with 1,000 seeds per policy and a 40-move cap. Greedy samples four options. Lookahead also samples three replies per candidate. Random selects one legal move. The simulation measures short runs and does not estimate uncapped round length.

| Policy | Mean moves | Turns with clears | Dead boards | End before move 8 | Score P10 / median / P90 |
| --- | ---: | ---: | ---: | ---: | --- |
| Random | 39.567 | 30% | 29 | 1 | 1500 / 1700 / 1900 |
| Greedy | 40 | 35% | 0 | 0 | 1500 / 1600 / 1800 |
| Lookahead | 40 | 32% | 0 | 0 | 1600 / 1800 / 2000 |

All 29 stops still had open squares but no horizontal pair. Retain the cycle provisionally because it gives planning value and has no random surprise. The simulated median for greedy fell below random despite more frequent clears. This is consistent with the value of simultaneous triangles. It does not prove human strategy or enjoyment. Watch for long repetitive sequences in Endless and forced openings in Levels.

**Checks run locally** — npm test, npm run test:pattern-sim, npm run test:pattern (including the separate ranking browser script), npm run test:pwa, npm run test:timezone, npm run test:career, npm run test:learning, npm run test:game, node tests/home.mjs, node tests/platform.mjs and npm run build. The production build includes TypeScript. Edge checks cover 360px touch and desktop mouse, including reduced motion, reload, hint, undo, level completion and offline play. Ranking tests use intercepted browser responses, simulated authentication and an isolated PostgreSQL database. No deployed Supabase project or human participants were involved.
