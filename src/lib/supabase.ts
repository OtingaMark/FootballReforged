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
