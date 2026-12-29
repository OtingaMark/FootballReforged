export function connection(url?: string, key?: string) {
  if (!url || !key)
    return {
      error: "Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY.",
    };
  const local = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(url);
  if (
    (!local && !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) ||
    !/^sb_publishable_[\w-]+$/.test(key)
  )
    return {
      error:
        "Invalid Supabase URL or publishable key. Online features disabled.",
    };
  return { url, key };
}
