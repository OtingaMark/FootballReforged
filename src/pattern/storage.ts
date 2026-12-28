// Legacy multiplier scores and lesson flags are not comparable with Simple Mode.
export const key = "fr.pattern.simple.v1";
export function read(day = "") {
  const empty = { best: 0, sound: false, taught: false };
  try {
    const data = JSON.parse(
      localStorage.getItem(day ? key + "." + day : key) || "{}",
    );
    return {
      best: Number.isSafeInteger(data?.best) && data.best > 0 ? data.best : 0,
      sound: data?.sound === true,
      taught: data?.taught === true,
    };
  } catch {
    return empty;
  }
}
export function write(value: ReturnType<typeof read>, day = "") {
  try {
    localStorage.setItem(day ? key + "." + day : key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
