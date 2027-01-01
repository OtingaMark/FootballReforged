import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database";
import { connection } from "./config";
const config = connection(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
);
export const backendError = config.error;
export const supabase = config.url
  ? createClient<Database>(config.url, config.key)
  : null;
if (backendError) console.warn(backendError);

// A preview must not inherit another site's OAuth redirect. Check the public
// provider settings only after this exact origin has been opted in.
export async function googleAvailable(signal: AbortSignal) {
  const productionOrigin = "https://footballreforged.netlify.app";
  const localOverride =
    import.meta.env.DEV && import.meta.env.VITE_GOOGLE_AUTH_ORIGIN === location.origin;
  const hostedOrigin = location.origin === productionOrigin;
  if (
    !config.url ||
    !isSecureContext ||
    (!hostedOrigin && !localOverride)
  )
    return false;
  try {
    const response = await fetch(config.url + "/auth/v1/settings", {
      headers: { apikey: config.key },
      redirect: "error",
      cache: "no-store",
      signal,
    });
    return response.ok && (await response.json()).external?.google === true;
  } catch {
    return false;
  }
}
