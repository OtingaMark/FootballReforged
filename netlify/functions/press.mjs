import { createClient } from "@supabase/supabase-js";
import { utcDay, verify } from "../../src/game/daily.ts";

export default async function press(request) {
  const day = utcDay();
  const send = (body, status = 200) =>
    Response.json(
      { day, ...body },
      { status, headers: { "Cache-Control": "private, no-store" } },
    );
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.VITE_SUPABASE_URL;
  if (!key || !url) return send({ ranked: false });
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  if (request.method === "GET") {
    const { data, error } = await db
      .from("daily_press")
      .select("score")
      .eq("challenge_day", day)
      .eq("revealed", false)
      .order("score", { ascending: false })
      .limit(5);
    return error
      ? send({ ranked: false })
      : send({ ranked: true, top: data.map((r) => r.score) });
  }
  if (request.method !== "POST") return send({}, 405);
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return send({}, 401);
  const {
    data: { user },
  } = await db.auth.getUser(token);
  if (!user) return send({}, 401);
  const raw = await request.text();
  if (raw.length > 2048) return send({}, 413);
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return send({}, 400);
  }
  if (payload?.day !== day) return send({}, 409);
  if (payload.operation === "status" || payload.operation === "reveal") {
    const { data: revealed, error } = await db.rpc("press_status", {
      p_day: day,
      p_member: user.id,
      p_reveal: payload.operation === "reveal",
    });
    return error ? send({}, 503) : send({ revealed });
  }
  const score = verify(day, payload.actions);
  if (!score) return send({}, 422);
  const { data: best, error } = await db.rpc("record_press", {
    p_day: day,
    p_member: user.id,
    p_score: score,
  });
  if (error) return send({}, error.code === "42501" ? 403 : 503);
  const rank = await db
    .from("daily_press")
    .select("score", { count: "exact", head: true })
    .eq("challenge_day", day)
    .eq("revealed", false)
    .gt("score", best);
  return send({ best, rank: rank.count === null ? null : rank.count + 1 });
}
