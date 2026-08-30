"use client";

import { useActionState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { saveProject, type ProjectFormState } from "@/lib/actions/projects";
import type { Project } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";

export function ProjectForm({ project, onSaved }: { project?: Project; onSaved(): void }) {
  const [state, action, pending] = useActionState(saveProject, { ok: false } as ProjectFormState);
  useEffect(() => { if (state.ok) onSaved(); }, [state.ok, onSaved]);
  return (
    <form action={action} className="space-y-4">
      {project && <input type="hidden" name="id" value={project.id} />}
      {state.error && <p role="alert" className="rounded-xl bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]">{state.error}</p>}
      <div><Label htmlFor="project-name">Project name</Label><Input id="project-name" name="name" defaultValue={project?.name} placeholder="2026 Autonomous Rover" required /></div>
      <div><Label htmlFor="project-description">Description</Label><Textarea id="project-description" name="description" defaultValue={project?.description ?? ""} placeholder="What the team is building and the goal for this robot…" /></div>
      <Button type="submit" className="w-full" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}{project ? "Save project" : "Create project"}</Button>
    </form>
  );
}
