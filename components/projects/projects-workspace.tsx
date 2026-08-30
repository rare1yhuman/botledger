"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, FolderKanban, Plus } from "lucide-react";
import type { ProjectWithProgress, UserRole } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { CoverPattern } from "@/components/ui/cover-pattern";
import { FloatingAction } from "@/components/ui/floating-action";
import { coverToneFromId } from "@/lib/utils";

const ProjectForm = dynamic(() => import("@/components/projects/project-form").then((module) => module.ProjectForm), {
  loading: () => <div className="space-y-4"><Skeleton className="h-16" /><Skeleton className="h-24" /><Skeleton className="h-12" /></div>,
});

export function ProjectsWorkspace({ projects, role }: { projects: ProjectWithProgress[]; role: UserRole }) {
  const [filter, setFilter] = useState<"active" | "completed" | "archived">("active");
  const [creating, setCreating] = useState(false);
  const visible = projects.filter((project) => project.status === filter);
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border bg-[var(--surface)] p-1">{(["active", "completed", "archived"] as const).map((status) => <button key={status} type="button" aria-pressed={filter === status} className={`min-h-9 rounded-full px-3.5 text-sm font-bold capitalize transition-colors ${filter === status ? "bg-[var(--primary)] text-[var(--on-primary)]" : "text-muted"}`} onClick={() => setFilter(status)}>{status}</button>)}</div>
        {role === "admin" && <Button className="hidden sm:inline-flex" onClick={() => setCreating(true)}><Plus className="h-4 w-4" />New project</Button>}
      </div>
      {visible.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visible.map((project) => <Link key={project.id} href={`/projects/${project.id}`}><Card tone={coverToneFromId(project.id)} className="h-full transition-transform hover:-translate-y-0.5">
        <div className="relative h-40 border-b border-[var(--border)]">
          {project.image_url ? <Image src={project.image_url} alt={project.name} fill sizes="(max-width: 768px) 92vw, (max-width: 1280px) 46vw, 31vw" className="object-cover" /> : <><CoverPattern variant={coverToneFromId(project.id) === "paper" ? "dots" : "contour"} /><FolderKanban className="absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2" /></>}
          <span className="absolute right-3 top-3"><Badge tone={project.status === "completed" ? "success" : project.status === "archived" ? "neutral" : "primary"}>{project.status}</Badge></span>
        </div>
        <CardContent><h2 className="text-lg font-extrabold tracking-tight">{project.name}</h2><p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted">{project.description || "No project description"}</p><div className="my-5"><Progress value={project.progress} label="Build completion" /></div><div className="flex items-center justify-between border-t pt-4 text-sm"><span className="font-medium text-muted">{project.remainingTasks} tasks left</span><ArrowRight className="h-4 w-4 text-muted" /></div></CardContent>
      </Card></Link>)}</div> : <Card><EmptyState icon={FolderKanban} title={`No ${filter} projects`} description={filter === "active" ? "Create a robot project and break the build into tasks." : `Projects marked ${filter} will appear here.`} /></Card>}
      <Modal open={creating} onClose={() => setCreating(false)} title="Create robot project" description="Give this build a clear name and goal.">{creating && <ProjectForm onSaved={() => setCreating(false)} />}</Modal>
      {role === "admin" && <FloatingAction icon={Plus} label="New project" onClick={() => setCreating(true)} />}
    </>
  );
}
