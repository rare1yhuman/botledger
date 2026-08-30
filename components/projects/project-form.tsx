"use client";

import { useActionState, useEffect } from "react";
import Image from "next/image";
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
      <div>
        <Label htmlFor="project-image">Project photo <span className="font-normal text-muted">(optional)</span></Label>
        {project?.image_url && <div className="relative mb-3 h-36 overflow-hidden rounded-xl border bg-[var(--muted-surface)]"><Image src={project.image_url} alt={`Current photo of ${project.name}`} fill sizes="(max-width: 640px) 90vw, 560px" className="object-contain" /></div>}
        <Input id="project-image" name="image" type="file" accept="image/jpeg,image/png,image/webp,image/avif" />
        <p className="mt-1.5 text-xs text-muted">JPG, PNG, WebP, or AVIF · maximum 2 MB</p>
        {project?.image_path && <label className="mt-3 flex items-center gap-2 text-sm text-muted"><input type="checkbox" name="removeImage" className="h-4 w-4 rounded border" />Remove the current photo</label>}
      </div>
      <Button type="submit" className="w-full" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}{project ? "Save project" : "Create project"}</Button>
    </form>
  );
}
