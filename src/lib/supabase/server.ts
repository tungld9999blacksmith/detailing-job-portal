import "server-only";
import { createClient } from "@supabase/supabase-js";

export function createServerSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Supabase server env vars are missing");

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}