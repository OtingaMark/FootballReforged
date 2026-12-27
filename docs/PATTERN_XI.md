# PATTERN XI playtest

Run `npm run dev` and open http://localhost:5173/games/pattern-xi. Run `npm test` for rules and `npm run test:pattern` with Vite running for the Edge touch and mouse checks.

## Rules

Coordinates start at the top left. Rotate before placing the top-left shirt. A three-piece hand refills only when empty. Unplaceable pieces may wait or cost up to 50 points to discard while another fits. If all remaining pieces fail in all rotations, the round ends.

For any origin (x,y), offsets below are in cells.

- Triangle, 100. From the apex use (−1,d) and (1,d) with the same d of +1 or −1.
- Staggered line, 140. Add (1,d) and (2,2d) with the same d of +1 or −1.
- Overload, 120. At least three shirts in a 2×2 window outnumber defenders.
- Midfield box, 180. All four cells of a 2×2 window are CM or AM.
- Front three, 200. LW, ST and RW in that order in three consecutive columns of one row.
- Diamond, 220. The four orthogonal neighbours of an empty centre.

Only sets involving new shirts score. Identical cell sets keep the highest award. Multiply the sum by the number of distinct sets and clear their union. Three defenders start on the pitch. Each 1,000 points earns another defender for the opposition, at most one per move and ten extra per game. They only enter unused spaces.

Daily Pattern uses UTC date, a reproducible tray sequence and unlimited retries. Local daily bests are unverified and separate from Endless. The date stays fixed through a round. Select the mode again for a new day.

## Human checks

Open /games/pattern-xi with a fresh browser profile. Let a tester play unaided and record the first hesitation, illegal placement and voluntary retry. Check again with reduced motion and touch only at 360px.

- Can they explain the goal within 15 seconds and make a first pattern unaided?
- Does the first clear feel satisfying? Can they explain the points and identify the open cells?
- Is rotation predictable? Can they tell a blocked piece from a blocked placement?
- Can they play with one finger without horizontal scrolling?
- Does a full pitch encourage a retry? Does planning remain interesting after 10–15 minutes?

No independent playtest has been recorded. Triangles originally pointed sideways too, making a diamond impossible to finish one shirt at a time. The prototype limits the apex to above or below its base. The scripted lesson now starts without completed shapes.
