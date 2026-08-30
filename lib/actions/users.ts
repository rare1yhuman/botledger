"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/queries/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { memberSchema } from "@/lib/validation/users";
import type { ActionResult, UserRole } from "@/lib/types";

export interface MemberFormState extends ActionResult { temporaryPassword?: string }

export async function createMember(_previous: MemberFormState, formData: FormData): Promise<MemberFormState> {
  await requireAdmin();
  const parsed = memberSchema.safeParse({
    displayName: formData.get("displayName"),
    email: formData.get("email"),
    role: formData.get("role"),
    temporaryPassword: formData.get("temporaryPassword"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.temporaryPassword,
    email_confirm: true,
    user_metadata: { display_name: parsed.data.displayName },
    app_metadata: { role: parsed.data.role },
  });
  if (error || !data.user) return { ok: false, error: error?.message ?? "Could not create account." };
  const { error: profileError } = await admin.from("profiles").update({ display_name: parsed.data.displayName, role: parsed.data.role, is_active: true, must_change_password: true }).eq("id", data.user.id);
  if (profileError) return { ok: false, error: "The login was created, but its team profile could not be completed." };
  revalidatePath("/admin/users");
  return { ok: true, temporaryPassword: parsed.data.temporaryPassword };
}

export async function setMemberRole(userId: string, role: UserRole): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_member_role", { p_user_id: userId, p_role: role });
  if (error) return { ok: false, error: error.message.includes("LAST_ADMIN") ? "The team must always have at least one active admin." : error.message };
  const admin = createAdminClient();
  await admin.auth.admin.updateUserById(userId, { app_metadata: { role } });
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function setMemberActive(userId: string, active: boolean): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_member_active", { p_user_id: userId, p_active: active });
  if (error) {
    if (error.message.includes("OUTSTANDING_CUSTODY")) return { ok: false, error: "Return this member’s checked-out items before deactivating the account." };
    if (error.message.includes("LAST_ADMIN")) return { ok: false, error: "The team must always have at least one active admin." };
    return { ok: false, error: error.message };
  }
  const admin = createAdminClient();
  const { error: authError } = await admin.auth.admin.updateUserById(userId, { ban_duration: active ? "none" : "876000h" });
  if (authError) return { ok: false, error: "Profile changed, but the authentication account could not be updated." };
  revalidatePath("/admin/users");
  return { ok: true };
}
