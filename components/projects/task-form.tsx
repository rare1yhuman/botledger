"use client";

import { useActionState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { saveTask, type ProjectFormState } from "@/lib/actions/projects";
import type { Profile, ProjectTask } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";

export function TaskForm({ projectId, task, profiles, onSaved }: { projectId: string; task?: ProjectTask; profiles: Profile[]; onSaved(): void }) {
  const [state, action, pending] = useActionState(saveTask, { ok: false } as ProjectFormState);
  useEffect(() => { if (state.ok) onSaved(); }, [state.ok, onSaved]);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="projectId" value={projectId} />
      {task && <input type="hidden" name="id" value={task.id} />}
      {state.error && <p role="alert" className="rounded-xl bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]">{state.error}</p>}
      <div><Label htmlFor="task-title">Task title</Label><Input id="task-title" name="title" defaultValue={task?.title} placeholder="Mount the LiDAR assembly" required /></div>
      <div><Label htmlFor="task-description">Details</Label><Textarea id="task-description" name="description" defaultValue={task?.description ?? ""} placeholder="Acceptance notes or useful context…" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><Label htmlFor="task-status">Status</Label><Select id="task-status" name="status" defaultValue={task?.status ?? "todo"}><option value="todo">To Do</option><option value="in_progress">In Progress</option><option value="done">Done</option></Select></div>
        <div><Label htmlFor="task-assignee">Assignee</Label><Select id="task-assignee" name="assigneeId" defaultValue={task?.assignee_id ?? ""}><option value="">Unassigned</option>{profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.display_name}</option>)}</Select></div>
      </div>
      <div><Label htmlFor="task-due">Due date <span className="font-normal text-muted">(optional)</span></Label><Input id="task-due" name="dueDate" type="date" defaultValue={task?.due_date ?? ""} /></div>
      <Button type="submit" className="w-full" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}{task ? "Save task" : "Add task"}</Button>
    </form>
  );
}
