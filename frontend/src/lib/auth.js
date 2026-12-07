
import { supabase } from "./supabase";

function requireSupabase() {
  if (!supabase) {
    throw new Error("Supabase is not configured. Check your environment variables.");
  }
}

export async function registerUser(
  fullName,
  email,
  password,
  studentDetails
) {
  requireSupabase();

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        full_name: fullName.trim(),
        roll_number: studentDetails.roll_number.trim(),
        degree: studentDetails.degree,
        department: studentDetails.department.trim(),
        batch: studentDetails.batch.trim(),
        year_of_study: Number(studentDetails.year_of_study)
      }
    }
  });

  if (error) throw error;

  return data;
}

export async function loginUser(email, password) {
  requireSupabase();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password
  });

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

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (error) throw error;

  return data;
}
