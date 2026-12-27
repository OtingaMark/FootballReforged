export const key = "fr.pattern.v1";
export function read() {
  const empty = { best: 0, sound: false, taught: false };
  try {
    const data = JSON.parse(localStorage.getItem(key) || "{}");
    return {
      best: Number.isSafeInteger(data?.best) && data.best > 0 ? data.best : 0,
      sound: data?.sound === true,
      taught: data?.taught === true,
    };
  } catch {
    return empty;
  }
}
export function write(value: ReturnType<typeof read>) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
