"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Bot, Plus } from "lucide-react";
import type { ProjectStatus, ProjectWithProgress, UserRole } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

const ProjectForm = dynamic(() => import("@/components/projects/project-form").then((module) => module.ProjectForm), {
  loading: () => <div className="space-y-4"><Skeleton className="h-16" /><Skeleton className="h-24" /><Skeleton className="h-12" /></div>,
});

export function ProjectsWorkspace({ projects, role }: { projects: ProjectWithProgress[]; role: UserRole }) {
  const [filter, setFilter] = useState<ProjectStatus>("active");
  const [creating, setCreating] = useState(false);
  const filters: ProjectStatus[] = role === "admin" ? ["active", "completed", "archived"] : ["active", "completed"];
  const visible = projects.filter((project) => project.status === filter);
  const statusLabel = (status: ProjectStatus) => status === "active" ? "Building" : status === "completed" ? "Ready" : "Archived";

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex self-start rounded-lg border bg-[var(--surface)] p-1">
          {filters.map((status) => <button key={status} type="button" aria-pressed={filter === status} className={`min-h-9 rounded-md px-3 text-sm font-semibold transition-colors ${filter === status ? "bg-[var(--primary-soft)] text-[var(--primary)]" : "text-muted hover:bg-[var(--muted-surface)]"}`} onClick={() => setFilter(status)}>{statusLabel(status)}</button>)}
        </div>
        {role === "admin" && <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" />New robot</Button>}
      </div>

      {visible.length ? (
        <section className="section-panel" aria-label={`${statusLabel(filter)} robots`}>
          <div className="simple-list">
            {visible.map((project) => (
              <Link key={project.id} href={`/robots/${project.id}`} className="grid min-h-24 grid-cols-[64px_minmax(0,1fr)_20px] items-center gap-3 px-4 py-3 hover:bg-[var(--muted-surface)] sm:grid-cols-[72px_minmax(220px,1fr)_minmax(200px,0.65fr)_20px] sm:gap-4 sm:px-5">
                <span className="relative flex h-16 w-16 overflow-hidden rounded-lg bg-[var(--muted-surface)] sm:h-[72px] sm:w-[72px]">{project.image_url ? <Image src={project.image_url} alt="" fill sizes="72px" className="object-cover" /> : <Bot className="m-auto h-5 w-5 text-muted" />}</span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2"><span className="truncate font-semibold">{project.name}</span><Badge tone={project.status === "completed" ? "success" : project.status === "archived" ? "neutral" : "primary"}>{statusLabel(project.status)}</Badge></span>
                  <span className="mt-1 line-clamp-1 text-xs text-muted">{project.description || "No description yet"}</span>
                  <span className="mt-3 block sm:hidden"><Progress value={project.progress} label={`${project.remainingTasks} tasks left`} /></span>
                </span>
                <span className="hidden sm:block"><Progress value={project.progress} label={`${project.remainingTasks} tasks left`} /></span>
                <ArrowRight className="h-4 w-4 text-muted" />
              </Link>
            ))}
          </div>
        </section>
      ) : <section className="section-panel"><EmptyState icon={Bot} title={`No ${statusLabel(filter).toLowerCase()} robots`} description={filter === "active" ? "Create a robot and add the first task." : `Robots marked ${statusLabel(filter).toLowerCase()} will appear here.`} /></section>}

      <Modal open={creating} onClose={() => setCreating(false)} title="Create a robot" description="Give the robot a clear name and goal.">{creating && <ProjectForm onSaved={() => setCreating(false)} />}</Modal>
    </>
  );
}
