import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/env";

export const getCurrentSession = cache(async () => {
  if (!isSupabaseConfigured()) redirect("/login");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return { supabase, user: data.user };
});

export const requireProfile = cache(async (): Promise<Profile> => {
  const { supabase, user } = await getCurrentSession();
  if (!user) redirect("/login");
  const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (error || !profile?.is_active) {
    await supabase.auth.signOut();
    redirect("/login");
  }
  if (profile.must_change_password) redirect("/setup-password");
  return profile as Profile;
});

export async function requireAdmin(): Promise<Profile> {
  const profile = await requireProfile();
  if (profile.role !== "admin") redirect("/");
  return profile;
}
