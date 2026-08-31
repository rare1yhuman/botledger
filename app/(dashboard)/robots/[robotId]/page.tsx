import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProjectDetailWorkspace } from "@/components/projects/project-detail-workspace";
import { requireProfile } from "@/lib/queries/auth";
import { getMovementOptions } from "@/lib/queries/inventory";
import { getProject, getProjectDetail } from "@/lib/queries/projects";

export async function generateMetadata({ params }: { params: Promise<{ robotId: string }> }): Promise<Metadata> {
  const { robotId } = await params;
  const robot = await getProject(robotId);
  return { title: robot.name };
}

export default async function RobotDetailPage({ params }: { params: Promise<{ robotId: string }> }) {
  const profile = await requireProfile();
  const { robotId } = await params;
  const [data, movementOptions] = await Promise.all([getProjectDetail(robotId), getMovementOptions()]);
  return <><Link href="/robots" className="mb-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted hover:text-[var(--foreground)]"><ArrowLeft className="h-4 w-4" />All robots</Link><ProjectDetailWorkspace {...data} movementItems={movementOptions.items} robots={movementOptions.robots} currentUserId={profile.id} role={profile.role} /></>;
}
