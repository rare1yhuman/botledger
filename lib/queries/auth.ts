import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/env";

export const getCurrentSession = cache(async () => {
  if (!isSupabaseConfigured()) redirect("/login");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = typeof data?.claims?.sub === "string" ? data.claims.sub : undefined;
  return { supabase, userId: error ? undefined : userId };
});

export const requireProfile = cache(async (): Promise<Profile> => {
  const { supabase, userId } = await getCurrentSession();
  if (!userId) redirect("/login");
  const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", userId).single();
  if (error || !profile?.is_active) {
    await supabase.auth.signOut();
    redirect("/login");
  }
  if (profile.must_change_password) redirect("/setup-password");
  return profile as Profile;
});

export async function requireAdmin(): Promise<Profile> {
  const profile = await requireProfile();
  if (profile.role !== "admin") redirect("/inventory");
  return profile;
}
