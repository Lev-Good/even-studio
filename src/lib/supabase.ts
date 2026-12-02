import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error(
    "חסרים VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY — ראו את .env.example",
  );
}

/**
 * Public Supabase client. The key below is the publishable/anon key: it is safe
 * to ship in the browser because row level security decides what it may do.
 */
export const supabase = createClient(url, anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
