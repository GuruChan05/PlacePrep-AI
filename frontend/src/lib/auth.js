import { supabase } from "./supabase";

function requireSupabase() {
  if (!supabase) throw new Error("Supabase is not configured. Copy .env.example to .env and add your project values.");
}

export async function registerUser(fullName, email, password) {
  requireSupabase();
  const { data, error } = await supabase.auth.signUp({
    email, password, options: { data: { full_name: fullName } }
  });
  if (error) throw error;
  return data;
}

export async function loginUser(email, password) {
  requireSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function logoutUser() {
  requireSupabase();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getProfile(userId) {
  requireSupabase();
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).single();
  if (error) throw error;
  return data;
}
