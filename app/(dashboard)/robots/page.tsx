import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ProjectsWorkspace } from "@/components/projects/projects-workspace";
import { requireProfile } from "@/lib/queries/auth";
import { getProjectsData } from "@/lib/queries/projects";

export const metadata: Metadata = { title: "Robots" };

export default async function RobotsPage() {
  const profile = await requireProfile();
  const robots = await getProjectsData();
  return <><PageHeader eyebrow="Copycats robots" title="Robots" description="See each robot, its parts, and what work is left." /><ProjectsWorkspace projects={robots} role={profile.role} /></>;
}
