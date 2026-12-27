import { useEffect, useState } from "react";
import { utcDay } from "./daily";
import { supabase } from "../lib/supabase";

const prefix = "fr.press.reveal.";
export function revealed(day: string) {
  try {
    return localStorage.getItem(prefix + day) === "1";
  } catch {
    return false;
  }
}
function mark(day: string) {
  localStorage.setItem(prefix + day, "1");
  if (!revealed(day)) throw Error("Storage failed");
}

async function remote(day: string, member: string, confirm: boolean) {
  const session = (await supabase?.auth.getSession())?.data.session;
  if (!session || session.user.id !== member) throw Error("Session changed");
  const r = await fetch("/.netlify/functions/press", {
    method: "POST",
    cache: "no-store",
    headers: {
      Authorization: "Bearer " + session.access_token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ day, operation: confirm ? "reveal" : "status" }),
  });
  const body = await r.json();
  if (
    !r.ok ||
    body.day !== day ||
    typeof body.revealed !== "boolean" ||
    (confirm && !body.revealed)
  )
    throw Error("Unverified status");
  return body.revealed as boolean;
}

// A guest flag applies to this browser even after signing out. On sign-in,
// bind it to the authenticated member before allowing any ranked attempt.
export function useEligibility(member: string | undefined, online: boolean) {
  const [day, setDay] = useState(utcDay);
  const [version, change] = useState(0);
  const [verified, set] = useState<{ key: string; seen: boolean } | null>(null);
  const key = day + "/" + member;
  useEffect(() => {
    const refresh = () => change((n) => n + 1);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  useEffect(() => {
    set(null);
    if (!member || !online) return;
    let active = true;
    const local = revealed(day);
    void remote(day, member, local)
      .then((seen) => {
        if (!active) return;
        set({ key, seen });
        if (seen) mark(day);
      })
      .catch(() => {
        /* No verified status means no competitive submission. */
      });
    return () => {
      active = false;
    };
  }, [key, member, day, online, version]);
  const seen = (date: string) =>
    revealed(date) || (date === day && verified?.key === key && verified.seen);
  async function reveal(date: string) {
    if (member) {
      if (!online || !(await remote(date, member, true)))
        throw Error("Reconnect");
    } else if ((await supabase?.auth.getSession())?.data.session)
      throw Error("Restoring account");
    mark(date);
    setDay(date);
    change((n) => n + 1);
  }
  return {
    seen,
    reveal,
    setDay,
    canRank: (date: string) =>
      online &&
      date === day &&
      !!member &&
      verified?.key === key &&
      !seen(date),
  };
}
