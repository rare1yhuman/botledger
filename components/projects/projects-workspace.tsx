"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, FolderKanban, Plus } from "lucide-react";
import type { ProjectWithProgress, UserRole } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Progress } from "@/components/ui/progress";
import { ProjectForm } from "@/components/projects/project-form";

export function ProjectsWorkspace({ projects, role }: { projects: ProjectWithProgress[]; role: UserRole }) {
  const router = useRouter();
  const [filter, setFilter] = useState<"active" | "completed" | "archived">("active");
  const [creating, setCreating] = useState(false);
  const visible = projects.filter((project) => project.status === filter);
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-[var(--muted-surface)] p-1">{(["active", "completed", "archived"] as const).map((status) => <button key={status} type="button" className={`min-h-9 rounded-lg px-3 text-sm font-semibold capitalize ${filter === status ? "bg-[var(--surface)] shadow-sm" : "text-muted"}`} onClick={() => setFilter(status)}>{status}</button>)}</div>
        {role === "admin" && <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" />New project</Button>}
      </div>
      {visible.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visible.map((project) => <Link key={project.id} href={`/projects/${project.id}`}><Card className="h-full transition-transform hover:-translate-y-0.5"><CardContent><div className="mb-5 flex items-start justify-between"><span className="rounded-xl bg-[var(--primary-soft)] p-3 text-[var(--primary)]"><FolderKanban className="h-5 w-5" /></span><Badge tone={project.status === "completed" ? "success" : project.status === "archived" ? "neutral" : "primary"}>{project.status}</Badge></div><h2 className="text-lg font-extrabold">{project.name}</h2><p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted">{project.description || "No project description"}</p><div className="my-5"><Progress value={project.progress} label="Build completion" /></div><div className="flex items-center justify-between border-t pt-4 text-sm"><span className="font-semibold text-muted">{project.remainingTasks} tasks left</span><ArrowRight className="h-4 w-4 text-[var(--primary)]" /></div></CardContent></Card></Link>)}</div> : <Card><EmptyState icon={FolderKanban} title={`No ${filter} projects`} description={filter === "active" ? "Create a robot project and break the build into tasks." : `Projects marked ${filter} will appear here.`} /></Card>}
      <Modal open={creating} onClose={() => setCreating(false)} title="Create robot project" description="Give this build a clear name and goal."><ProjectForm onSaved={() => { setCreating(false); router.refresh(); }} /></Modal>
    </>
  );
}
