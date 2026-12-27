import { createClient } from "@supabase/supabase-js";

// Supabase publishable keys are designed for browser use. RLS is the security boundary.
// Environment values can override these defaults for staging/production projects.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://qrtmitjwfwenvyvascwz.supabase.co";
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_NhDurcfPa8EFOWcDr_bKUA_evDAqnW9";

export const isOfflinePreview = import.meta.env.MODE === "offline";
export const isSupabaseConfigured = !isOfflinePreview && Boolean(supabaseUrl && supabasePublishableKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    })
  : null;
