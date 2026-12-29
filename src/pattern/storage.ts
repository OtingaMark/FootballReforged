// Legacy multiplier scores and lesson flags are not comparable with Simple Mode.
export const key = "fr.pattern.simple.v1";
// Preserve the old free-play score separately from the one-clear rules.
const bucket = (mode: string, owner?: string) =>
  owner
    ? key + ".member." + owner + "." + (mode || "lead-v2")
    : mode === "classic"
      ? key
      : key + "." + (mode || "lead-v2");
export function read(
  day = "",
  owner?: string,
): { best: number; taught: boolean; sound: boolean } {
  const empty = { best: 0, sound: false, taught: false };
  try {
    const data = JSON.parse(localStorage.getItem(bucket(day, owner)) || "{}");
    return {
      best:
        Number.isSafeInteger(data?.best) &&
        data.best > 0 &&
        data.best % 100 === 0
          ? data.best
          : 0,
      sound: data?.sound === true,
      taught: data?.taught === true,
    };
  } catch {
    return empty;
  }
}
export function write(
  value: ReturnType<typeof read>,
  day = "",
  owner?: string,
) {
  try {
    value = { ...value, best: Math.max(read(day, owner).best, value.best) };
    localStorage.setItem(bucket(day, owner), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
