import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProjectDetailWorkspace } from "@/components/projects/project-detail-workspace";
import { requireProfile } from "@/lib/queries/auth";
import { getProject, getProjectDetail } from "@/lib/queries/projects";

export async function generateMetadata({ params }: { params: Promise<{ projectId: string }> }): Promise<Metadata> {
  const { projectId } = await params;
  const project = await getProject(projectId);
  return { title: project.name };
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ projectId: string }> }) {
  const profile = await requireProfile();
  const { projectId } = await params;
  const data = await getProjectDetail(projectId);
  return <><Link href="/projects" className="mb-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted hover:text-[var(--foreground)]"><ArrowLeft className="h-4 w-4" />All projects</Link><ProjectDetailWorkspace {...data} currentUserId={profile.id} role={profile.role} /></>;
}
