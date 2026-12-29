// Generate reviewable SQL only. No network, project credentials or database access.
import { readFileSync } from "node:fs";
import { normalise } from "../src/predictor.ts";
const rows = normalise(
  JSON.parse(readFileSync(process.argv[2] || "src/schedule.json", "utf8")),
  Date.now(),
);
if (!rows.length) throw Error("No fixtures");
const payload = JSON.stringify(rows).replaceAll("'", "''");
// Preserve fixture identity on reschedule. Never overwrite a final with a scheduled snapshot.
console.log(`begin;
set local standard_conforming_strings=on;
insert into public.fixtures as f(id,league,season,round_start,home_team,away_team,kickoff_at,status,home_score,away_score)
select id,league,season,round_start,home_team,away_team,kickoff_at,status,home_score,away_score
from jsonb_populate_recordset(null::public.fixtures,'${payload}'::jsonb)
on conflict(id) do update set kickoff_at=excluded.kickoff_at,status=excluded.status,
round_start=excluded.round_start,home_score=excluded.home_score,away_score=excluded.away_score
where (f.league,f.season,f.home_team,f.away_team)=(excluded.league,excluded.season,excluded.home_team,excluded.away_team)
and (f.status=excluded.status or excluded.status='finished' or f.status='scheduled');
commit;`);
