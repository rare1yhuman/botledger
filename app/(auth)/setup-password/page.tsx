import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NewPasswordForm } from "@/components/auth/auth-form";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Choose password" };
export const dynamic = "force-dynamic";

export default async function SetupPasswordPage() {
  if (!isSupabaseConfigured()) redirect("/login");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return (
    <Card tone="paper"><CardContent className="p-6 sm:p-8">
      <h1 className="text-4xl font-extrabold leading-none tracking-[-0.045em]">Choose a secure password</h1>
      <p className="mb-6 mt-1.5 text-sm text-muted">Complete your account setup before entering BotLedger.</p>
      <NewPasswordForm />
    </CardContent></Card>
  );
}
