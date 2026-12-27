import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { utcDay } from "./daily";
import type { Action } from "./engine";
import { revealed } from "./eligibility";
const endpoint = "/.netlify/functions/press";
export type Board = { day: string; ranked: boolean; top?: number[] };

export function useBoard() {
  const [board, set] = useState<Board>({ day: utcDay(), ranked: false });
  const [loading, wait] = useState(navigator.onLine);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    let active = true;
    if (navigator.onLine)
      void fetch(endpoint, { signal: controller.signal, cache: "no-store" })
        .then((r) => r.json())
        .then((data) => {
          if (active && data.day) set(data);
        })
        .catch(() => {})
        .finally(() => {
          if (active) wait(false);
        });
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, []);
  return { board, loading };
}
export async function submitDaily(day: string, actions: Action[]) {
  const token = (await supabase?.auth.getSession())?.data.session?.access_token;
  if (!token || !navigator.onLine || revealed(day)) throw Error();
  const r = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ day, actions }),
  });
  const data = await r.json();
  if (!r.ok || !data.best) throw Error();
  return (
    "Verified best · " +
    data.best +
    " pts" +
    (data.rank ? " · Rank #" + data.rank : "")
  );
}
