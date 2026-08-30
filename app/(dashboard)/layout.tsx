import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { AppShellSkeleton } from "@/components/layout/app-shell-skeleton";
import { isSupabaseConfigured } from "@/lib/env";
import { requireProfile } from "@/lib/queries/auth";

export const dynamic = "force-dynamic";

async function AuthenticatedAppShell({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  return <AppShell profile={profile}>{children}</AppShell>;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/login");
  return <Suspense fallback={<AppShellSkeleton />}><AuthenticatedAppShell>{children}</AuthenticatedAppShell></Suspense>;
}
