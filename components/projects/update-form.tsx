"use client";

import { useActionState, useEffect } from "react";
import { Loader2, Send } from "lucide-react";
import { saveProjectUpdate, type ProjectFormState } from "@/lib/actions/projects";
import type { ProjectUpdate } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

export function UpdateForm({ projectId, update, onSaved }: { projectId: string; update?: ProjectUpdate; onSaved(): void }) {
  const [state, action, pending] = useActionState(saveProjectUpdate, { ok: false } as ProjectFormState);
  useEffect(() => { if (state.ok) onSaved(); }, [state.ok, onSaved]);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="projectId" value={projectId} />
      {update && <input type="hidden" name="id" value={update.id} />}
      {state.error && <p role="alert" className="rounded-xl bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]">{state.error}</p>}
      <Textarea name="body" defaultValue={update?.body ?? ""} placeholder="What changed on the robot? What is blocked or ready next?" required maxLength={3000} />
      <div className="flex items-center justify-between gap-3"><p className="text-xs text-muted">Current progress is saved with this update.</p><Button className="shrink-0 whitespace-nowrap" type="submit" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{update ? "Save" : "Post update"}</Button></div>
    </form>
  );
}
