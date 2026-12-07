
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase environment variables. Check Vercel settings.");
}

if (!/^https:\/\/[a-zA-Z0-9-]+\.supabase\.co$/.test(supabaseUrl)) {
  throw new Error("Invalid Supabase URL format. Check VITE_SUPABASE_URL.");
}

export const supabase = createClient(supabaseUrl, supabaseKey);
