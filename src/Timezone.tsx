import { useEffect, useMemo, useRef, useState } from "react";
import { Globe2, X } from "lucide-react";
import { rawTimeZones } from "@vvo/tzdb";
import { city, defaultZone, validZone } from "./lib/time";
import { supabase } from "./lib/supabase";
import { useOnline } from "./Pwa";

const key = "football-reforged.timezone";
function guestChoice() {
  try {
    const saved = localStorage.getItem(key);
    return validZone(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function useTimezone() {
  const online = useOnline();
  const [user, setUser] = useState<string | null | undefined>(
    supabase ? undefined : null,
  );
  const [choice, setChoice] = useState(guestChoice);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [detected] = useState(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  const version = useRef(0);
  useEffect(() => {
    const auth = supabase?.auth.onAuthStateChange((_, session) =>
      setUser(session?.user.id ?? null),
    );
    return () => auth?.data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    // Discard late responses from a previous account.
    const token = ++version.current;
    setError("");
    if (user && !online) {
      setBusy(false);
      return;
    }
    setChoice(user ? null : guestChoice());
    if (!user || !supabase) {
      setBusy(false);
      return;
    }
    setBusy(true);
    void supabase
      .from("profiles")
      .select("preferred_timezone")
      .eq("id", user)
      .single()
      .then(({ data, error }) => {
        if (token !== version.current) return;
        if (error)
          setError("Could not load your timezone. Choose again to retry.");
        else if (validZone(data?.preferred_timezone))
          setChoice(data.preferred_timezone);
        setBusy(false);
      });
    return () => {
      version.current++;
    };
  }, [user, online]);
  async function choose(zone: string) {
    if (busy || user === undefined || !validZone(zone)) return;
    setChoice(zone);
    setError("");
    if (user && supabase) {
      if (!online || !navigator.onLine) {
        setError(
          "Temporary choice. Your profile timezone will return on reconnect.",
        );
        return;
      }
      const token = version.current;
      setBusy(true);
      const { error } = await supabase
        .from("profiles")
        .update({ preferred_timezone: zone })
        .eq("id", user)
        .select("id")
        .single();
      if (token !== version.current) return;
      setBusy(false);
      if (error)
        setError(
          "Timezone changed for this visit only. Select again to retry saving.",
        );
    } else {
      try {
        localStorage.setItem(key, zone);
      } catch {
        setError("Storage unavailable. Timezone changed for this visit only.");
      }
    }
  }
  const zone = choice ?? defaultZone;
  const disabled = busy || user === undefined;
  return {
    zone,
    choose,
    disabled,
    error,
    offer:
      !disabled && !choice && validZone(detected) && detected !== zone
        ? detected
        : null,
  };
}
type Preference = ReturnType<typeof useTimezone>;

function options() {
  const zones = new Map<string, string>();
  for (const z of rawTimeZones) {
    for (const name of [z.name, ...z.group]) {
      if (validZone(name))
        zones.set(
          name,
          [
            z.countryName,
            ...(name === z.name ? z.mainCities : []),
            z.abbreviation,
          ].join(" "),
        );
    }
  }
  zones.set("UTC", "Universal Time");
  return Array.from(zones, ([id, keywords]) => {
    const offset = new Intl.DateTimeFormat("en", {
      timeZone: id,
      timeZoneName: "longOffset",
    })
      .formatToParts()
      .find((p) => p.type === "timeZoneName")!
      .value.replace("GMT", "UTC");
    const country = rawTimeZones.find(
      (z) => z.name === id || z.group.includes(id),
    )?.countryName;
    const label = city(id) + (country ? ", " + country : "");
    return {
      id,
      label,
      offset,
      search: [id, label, keywords, offset].join(" ").toLowerCase(),
    };
  }).sort((a, b) => a.label.localeCompare(b.label));
}

export function TimezonePicker({
  pref,
  closeMenu,
}: {
  pref: Preference;
  closeMenu: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const zones = useMemo(() => (open ? options() : []), [open]);
  const matches = zones.filter((z) =>
    query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((word) => z.search.includes(word)),
  );
  return (
    <>
      <button
        className="flex items-center gap-2 py-3 font-bold"
        aria-label={"Change timezone, " + pref.zone}
        disabled={pref.disabled}
        onClick={() => {
          setOpen(true);
          ref.current?.showModal();
        }}
      >
        <Globe2 size={17} />
        <span className="truncate max-w-24">{city(pref.zone)}</span>
      </button>
      <dialog
        ref={ref}
        aria-label="Fixture timezone"
        onClose={() => {
          setOpen(false);
          setQuery("");
        }}
      >
        <button
          className="float-right"
          aria-label="Close timezone selector"
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
        <h2>Fixture time</h2>
        <p className="mt-3 text-muted">
          Current offsets are shown below. Each match uses the offset on its
          kick-off date.
        </p>
        <input
          autoFocus
          aria-label="Search timezones"
          placeholder="City, country or UTC offset"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="max-h-[45vh] overflow-y-auto" key={query}>
          {!matches.length && <p>No matching timezone.</p>}
          {matches.map((z) => (
            <button
              key={z.id}
              aria-pressed={pref.zone === z.id}
              className="w-full text-left py-3 border-t border-line hover:bg-night aria-pressed:text-red-400"
              onClick={() => {
                pref.choose(z.id);
                ref.current?.close();
                closeMenu();
              }}
            >
              {z.label}
              <small className="block text-muted">
                {z.id} · {z.offset}
              </small>
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}

export function TimeNotice({ pref }: { pref: Preference }) {
  const local = pref.offer;
  return (
    <div className="text-muted text-sm mb-4">
      <p aria-live="polite">
        Times shown in {city(pref.zone)}
        {pref.zone === defaultZone ? " (EAT)" : ""}
      </p>
      {local && (
        <p>
          Your browser uses {city(local)}.{" "}
          <button
            className="text-white underline"
            onClick={() => pref.choose(local)}
          >
            Use local time
          </button>{" "}
          ·{" "}
          <button
            className="underline"
            onClick={() => pref.choose(defaultZone)}
          >
            Keep Nairobi
          </button>
        </p>
      )}
      {pref.error && <p role="alert">{pref.error}</p>}
    </div>
  );
}
