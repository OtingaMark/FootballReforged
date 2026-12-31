import { createClient } from "@supabase/supabase-js";
import { readJson } from "../lib/request.mjs";
const providers = {
  assistant: "CAREER_ASSISTANT",
  research: "CAREER_RESEARCH",
  image: "CAREER_IMAGE",
};
const usage = new Map();
// Each configured endpoint is a trusted adapter. Never forward the session token.
export async function answer(kind, input, env, send = fetch, timeout = 12000) {
  const prefix = providers[kind];
  const url = env[prefix + "_URL"];
  if (!url?.startsWith("https://")) throw Error("Unavailable");
  const res = await send(url, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(timeout),
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + env[prefix + "_KEY"],
    },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw Error("Provider failed");
  const data = await res.json();
  if (
    typeof data.text !== "string" ||
    !data.text.trim() ||
    data.text.length > 6000
  )
    throw Error("Invalid answer");
  const sources = (Array.isArray(data.sources) ? data.sources : [])
    .filter(
      (s) => typeof s?.url === "string" && /^https:\/\/[^\s/]+/.test(s.url),
    )
    .slice(0, 8)
    .map((s) => ({
      url: s.url,
      date: typeof s.date === "string" ? s.date : null,
    }));
  const label = [
    "Historical fact",
    "Current fact",
    "Estimate",
    "Game assumption",
    "Creative suggestion",
  ].includes(data.label)
    ? data.label
    : "Creative suggestion";
  if ((kind === "research" || label.endsWith("fact")) && !sources.length)
    throw Error("Missing citations");
  return { text: data.text, label, sources, checked: new Date().toISOString() };
}
export default async function handler(req) {
  const reply = (body, status = 200) =>
    Response.json(body, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  const env = process.env;
  const available = Object.entries(providers)
    .filter(
      ([, k]) =>
        env[k + "_URL"]?.startsWith("https://") &&
        env[k + "_KEY"] &&
        env.VITE_SUPABASE_URL &&
        env.SUPABASE_SERVICE_ROLE_KEY,
    )
    .map(([k]) => k);
  if (req.method === "GET") return reply(available);
  if (req.method !== "POST") return reply({}, 405);
  try {
    const body = await readJson(req, 1500000);
    if (body.error) return reply({}, body.error);
    const { kind, question, profile, entries, image } = body.data;
    if (!available.includes(kind)) return reply({}, 503);
    const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return reply({}, 401);
    const {
      data: { user },
    } = await createClient(
      env.VITE_SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY,
    ).auth.getUser(token);
    if (!user) return reply({}, 401);
    const now = Date.now();
    for (const [id, v] of usage) if (v.until <= now) usage.delete(id);
    const limit = usage.get(user.id) || { until: now + 60000, count: 0 };
    usage.set(user.id, limit);
    if (++limit.count > 5) return reply({}, 429);
    const input =
      kind === "image"
        ? { image }
        : kind === "research"
          ? { club: profile.Club, country: profile.Country, question }
          : { profile, entries, question };
    if (
      kind === "image"
        ? !/^data:image\/(png|jpeg|webp);base64,/.test(image)
        : JSON.stringify(input).length > 20000 ||
          typeof question !== "string" ||
          !question.trim()
    )
      return reply({}, 400);
    return reply(await answer(kind, input, env));
  } catch {
    return reply({}, 502);
  }
}
