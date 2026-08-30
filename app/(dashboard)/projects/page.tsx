import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ProjectsWorkspace } from "@/components/projects/projects-workspace";
import { requireProfile } from "@/lib/queries/auth";
import { getProjectsData } from "@/lib/queries/projects";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const profile = await requireProfile();
  const projects = await getProjectsData();
  return <><PageHeader eyebrow="Robot builds" title="Projects" description="Turn each autonomous robot into a clear list of work, progress, and team updates." /><ProjectsWorkspace projects={projects} role={profile.role} /></>;
}
