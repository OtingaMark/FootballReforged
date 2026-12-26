import { Temporal } from "@js-temporal/polyfill";

export const defaultZone = "Africa/Nairobi";
export const city = (zone: string) => zone.split("/").pop()!.replace(/_/g, " ");
export function validZone(zone: string | null): zone is string {
  if (!zone || !(zone === "UTC" || zone.includes("/"))) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

// Reject missing or repeated wall times. Imports with an explicit UTC instant
// can still schedule either occurrence of a repeated hour.
export function kickoffUTC(local: string, zone: string) {
  if (!validZone(zone) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(local))
    throw new RangeError("Expected local date and IANA zone");
  return Temporal.PlainDateTime.from(local)
    .toZonedDateTime(zone, { disambiguation: "reject" })
    .toInstant()
    .toString();
}
export function demoDate(days: number) {
  return Temporal.Now.plainDateISO(defaultZone).add({ days }).toString();
}
const formats = new Map<string, Intl.DateTimeFormat>();
export function displayTime(utc: string, zone: string) {
  if (!formats.has(zone))
    formats.set(
      zone,
      new Intl.DateTimeFormat("en-GB", {
        timeZone: zone,
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZoneName: "shortOffset",
      }),
    );
  return formats.get(zone)!.format(new Date(utc)).replace("GMT", "UTC");
}
export function countdown(utc: string, now: number) {
  const seconds = Math.ceil((Date.parse(utc) - now) / 1000);
  if (!(seconds > 0)) return null;
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
