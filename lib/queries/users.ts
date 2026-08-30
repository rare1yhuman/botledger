import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export interface AdminUser extends Profile { email: string }

export async function getAdminUsers(): Promise<AdminUser[]> {
  const [admin, supabase] = [createAdminClient(), await createClient()];
  const [{ data: authData }, { data: profiles }] = await Promise.all([
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    supabase.from("profiles").select("*").order("display_name"),
  ]);
  const emailMap = new Map(authData.users.map((user) => [user.id, user.email ?? ""]));
  return ((profiles ?? []) as Profile[]).map((profile) => ({ ...profile, email: emailMap.get(profile.id) ?? "" }));
}
