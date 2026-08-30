"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireProfile } from "@/lib/queries/auth";
import { projectSchema, taskSchema, updateSchema } from "@/lib/validation/projects";
import type { ActionResult, ProjectStatus, TaskStatus } from "@/lib/types";

export interface ProjectFormState extends ActionResult { id?: string }

function fail(error: { message: string; code?: string } | null): ActionResult {
  const code = ["PROJECT_HAS_OPEN_TASKS", "PROJECT_NOT_ACTIVE", "FORBIDDEN", "LAST_ADMIN"].find((value) => error?.message.includes(value));
  const messages: Record<string, string> = {
    PROJECT_HAS_OPEN_TASKS: "Complete or archive every open task before completing this project.",
    PROJECT_NOT_ACTIVE: "Reactivate this project before changing its tasks or updates.",
    FORBIDDEN: "You do not have permission to perform this action.",
  };
  return { ok: false, code: code ?? error?.code, error: code ? messages[code] : error?.message ?? "Something went wrong." };
}

export async function saveProject(_previous: ProjectFormState, formData: FormData): Promise<ProjectFormState> {
  const profile = await requireAdmin();
  const parsed = projectSchema.safeParse({ id: formData.get("id") || undefined, name: formData.get("name"), description: formData.get("description") });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  const supabase = await createClient();
  const values = { name: parsed.data.name, description: parsed.data.description || null };
  if (parsed.data.id) {
    const { error } = await supabase.from("projects").update({ ...values, updated_at: new Date().toISOString() }).eq("id", parsed.data.id);
    if (error) return fail(error);
  } else {
    const { data, error } = await supabase.from("projects").insert({ ...values, created_by: profile.id }).select("id").single();
    if (error) return fail(error);
    revalidatePath("/"); revalidatePath("/projects");
    return { ok: true, id: data.id };
  }
  revalidatePath("/"); revalidatePath("/projects"); revalidatePath(`/projects/${parsed.data.id}`);
  return { ok: true, id: parsed.data.id };
}

export async function setProjectStatus(projectId: string, status: ProjectStatus): Promise<ActionResult> {
  await requireAdmin();
  const parsed = projectSchema.shape.id.unwrap().safeParse(projectId);
  if (!parsed.success || !["active", "completed", "archived"].includes(status)) return { ok: false, error: "Invalid project status." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_project_status", { p_project_id: projectId, p_status: status });
  if (error) return fail(error);
  revalidatePath("/"); revalidatePath("/projects"); revalidatePath(`/projects/${projectId}`);
  return { ok: true };
}

export async function saveTask(_previous: ProjectFormState, formData: FormData): Promise<ProjectFormState> {
  const profile = await requireProfile();
  const parsed = taskSchema.safeParse({
    id: formData.get("id") || undefined,
    projectId: formData.get("projectId"),
    title: formData.get("title"),
    description: formData.get("description"),
    status: formData.get("status"),
    assigneeId: formData.get("assigneeId") || "",
    dueDate: formData.get("dueDate") || "",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  const supabase = await createClient();
  const values = {
    title: parsed.data.title,
    description: parsed.data.description || null,
    status: parsed.data.status,
    assignee_id: parsed.data.assigneeId || null,
    due_date: parsed.data.dueDate || null,
    updated_by: profile.id,
  };
  if (parsed.data.id) {
    const { error } = await supabase.from("project_tasks").update({ ...values, updated_at: new Date().toISOString() }).eq("id", parsed.data.id);
    if (error) return fail(error);
  } else {
    const { data, error } = await supabase.from("project_tasks").insert({ ...values, project_id: parsed.data.projectId, created_by: profile.id }).select("id").single();
    if (error) return fail(error);
    revalidatePath("/"); revalidatePath(`/projects/${parsed.data.projectId}`);
    return { ok: true, id: data.id };
  }
  revalidatePath("/"); revalidatePath(`/projects/${parsed.data.projectId}`);
  return { ok: true, id: parsed.data.id };
}

export async function updateTaskStatus(taskId: string, projectId: string, status: TaskStatus): Promise<ActionResult> {
  const profile = await requireProfile();
  if (!["todo", "in_progress", "done"].includes(status)) return { ok: false, error: "Invalid task status." };
  const supabase = await createClient();
  const { error } = await supabase.from("project_tasks").update({ status, updated_by: profile.id, updated_at: new Date().toISOString() }).eq("id", taskId).eq("project_id", projectId);
  if (error) return fail(error);
  revalidatePath("/"); revalidatePath(`/projects/${projectId}`);
  return { ok: true };
}

export async function archiveTask(taskId: string, projectId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("archive_project_task", { p_task_id: taskId, p_project_id: projectId });
  if (error) return fail(error);
  revalidatePath("/"); revalidatePath(`/projects/${projectId}`);
  return { ok: true };
}

export async function saveProjectUpdate(_previous: ProjectFormState, formData: FormData): Promise<ProjectFormState> {
  await requireProfile();
  const parsed = updateSchema.safeParse({ id: formData.get("id") || undefined, projectId: formData.get("projectId"), body: formData.get("body") });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  const supabase = await createClient();
  if (parsed.data.id) {
    const { error } = await supabase.from("project_updates").update({ body: parsed.data.body, updated_at: new Date().toISOString() }).eq("id", parsed.data.id).eq("project_id", parsed.data.projectId);
    if (error) return fail(error);
  } else {
    const { data, error } = await supabase.rpc("create_project_update", { p_project_id: parsed.data.projectId, p_body: parsed.data.body });
    if (error) return fail(error);
    revalidatePath("/"); revalidatePath(`/projects/${parsed.data.projectId}`);
    return { ok: true, id: typeof data === "string" ? data : undefined };
  }
  revalidatePath("/"); revalidatePath(`/projects/${parsed.data.projectId}`);
  return { ok: true, id: parsed.data.id };
}

export async function deleteProjectUpdate(updateId: string, projectId: string): Promise<ActionResult> {
  await requireProfile();
  const supabase = await createClient();
  const { error } = await supabase.from("project_updates").update({ deleted_at: new Date().toISOString() }).eq("id", updateId).eq("project_id", projectId);
  if (error) return fail(error);
  revalidatePath("/"); revalidatePath(`/projects/${projectId}`);
  return { ok: true };
}
