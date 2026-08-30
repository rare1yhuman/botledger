import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { TeamWorkspace } from "@/components/auth/team-workspace";
import { requireAdmin } from "@/lib/queries/auth";
import { getAdminUsers } from "@/lib/queries/users";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const profile = await requireAdmin();
  const users = await getAdminUsers();
  return <><PageHeader eyebrow="Administration" title="Team members" description="Create private logins, set roles, and control access without losing activity history." /><TeamWorkspace users={users} currentUserId={profile.id} /></>;
}
