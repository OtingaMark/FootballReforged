import { createClient } from "@supabase/supabase-js";
import { readJson } from "../lib/request.mjs";
import { validName, verify, version } from "../../src/pattern/arena.ts";
const send = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export default async function handler(req) {
  const url = process.env.VITE_SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return send({}, 503);
  return dispatch(
    req,
    createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  );
}
export async function dispatch(req, db) {
  try {
    const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
    const player = token ? (await db.auth.getUser(token)).data.user?.id : null;
    if (token && !player) return send({}, 401);
    const page_number = Number(new URL(req.url).searchParams.get("page") || 0);
    if (
      !Number.isSafeInteger(page_number) ||
      page_number < 0 ||
      page_number > 100000
    )
      return send({}, 400);
    if (req.method === "POST") {
      if (!player) return send({}, 401);
      const { data: body, error: invalid } = await readJson(req, 512);
      if (invalid) return send({}, invalid);
      if (
        !body ||
        Object.keys(body).sort().join() !== "moves,name,version" ||
        body.version !== version ||
        !validName(body.name)
      )
        return send({}, 400);
      const earned = verify(body.moves);
      if (earned === null) return send({}, 400);
      const { error } = await db.rpc("pattern_submit", {
        player,
        nickname: body.name,
        earned,
      });
      if (error)
        return send(
          {},
          error.code === "23505"
            ? 409
            : error.message === "Retry later"
              ? 429
              : 503,
        );
    } else if (req.method !== "GET") return send({}, 405);
    const { data, error } = await db.rpc("pattern_page", {
      player,
      page_number,
    });
    if (error) return send({}, 503);
    return send({ ...data, version });
  } catch (e) {
    return send({}, e instanceof SyntaxError ? 400 : 503);
  }
}
