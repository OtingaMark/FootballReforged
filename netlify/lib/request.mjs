// Count incoming bytes even when a client omits Content-Length. Avoid loading
// the entire body into a string before enforcing the endpoint's existing cap.
export async function readJson(request, limit) {
  if (Number(request.headers.get("content-length")) > limit)
    return { error: 413 };
  const reader = request.body?.getReader();
  if (!reader) return { error: 400 };
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let size = 0;
    let raw = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        return { error: 413 };
      }
      raw += decoder.decode(value, { stream: true });
    }
    const data = JSON.parse(raw + decoder.decode());
    if (!data || typeof data !== "object" || Array.isArray(data))
      return { error: 400 };
    return { data };
  } catch {
    return { error: 400 };
  } finally {
    reader.releaseLock();
  }
}
