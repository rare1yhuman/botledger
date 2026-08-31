"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin, requireProfile } from "@/lib/queries/auth";
import { projectSchema, taskSchema, updateSchema } from "@/lib/validation/projects";
import type { ActionResult, ProjectStatus, TaskStatus } from "@/lib/types";

export interface ProjectFormState extends ActionResult { id?: string }

function fail(error: { message: string; code?: string } | null): ActionResult {
  const code = ["PROJECT_HAS_OPEN_TASKS", "PROJECT_NOT_ACTIVE", "ROBOT_HAS_PARTS", "FORBIDDEN", "LAST_ADMIN"].find((value) => error?.message.includes(value));
  const messages: Record<string, string> = {
    PROJECT_HAS_OPEN_TASKS: "Complete or archive every open task before marking this robot ready.",
    PROJECT_NOT_ACTIVE: "Move this robot back to Building before changing its tasks or updates.",
    ROBOT_HAS_PARTS: "Move every part off this robot before archiving it.",
    FORBIDDEN: "You do not have permission to perform this action.",
  };
  return { ok: false, code: code ?? error?.code, error: code ? messages[code] : error?.message ?? "Something went wrong." };
}

const MAX_PROJECT_IMAGE_BYTES = 2 * 1024 * 1024;
const PROJECT_IMAGE_TYPES = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
]);

function getProjectImage(formData: FormData): ActionResult<File | null> {
  const value = formData.get("image");
  if (!(value instanceof File) || value.size === 0) return { ok: true, data: null };
  if (value.size > MAX_PROJECT_IMAGE_BYTES) return { ok: false, error: "Choose an image smaller than 2 MB." };
  if (!PROJECT_IMAGE_TYPES.has(value.type)) return { ok: false, error: "Use a JPG, PNG, WebP, or AVIF image." };
  return { ok: true, data: value };
}

async function uploadProjectImage(file: File) {
  const extension = PROJECT_IMAGE_TYPES.get(file.type)!;
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await createAdminClient().storage.from("project-images").upload(path, await file.arrayBuffer(), {
    contentType: file.type,
    cacheControl: "3600",
    upsert: false,
  });
  return error ? { path: null, error } : { path, error: null };
}

async function removeProjectImage(path: string | null | undefined) {
  if (path) await createAdminClient().storage.from("project-images").remove([path]);
}

export async function saveProject(_previous: ProjectFormState, formData: FormData): Promise<ProjectFormState> {
  const profile = await requireAdmin();
  const parsed = projectSchema.safeParse({ id: formData.get("id") || undefined, name: formData.get("name"), description: formData.get("description") });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  const imageResult = getProjectImage(formData);
  if (!imageResult.ok) return { ok: false, error: imageResult.error };
  const supabase = await createClient();
  const values = { name: parsed.data.name, description: parsed.data.description || null };
  let uploadedImagePath: string | null = null;
  if (imageResult.data) {
    const upload = await uploadProjectImage(imageResult.data);
    if (upload.error || !upload.path) return fail(upload.error);
    uploadedImagePath = upload.path;
  }
  if (parsed.data.id) {
    const { data: existingProject, error: existingError } = await supabase.from("projects").select("image_path").eq("id", parsed.data.id).single();
    if (existingError) {
      await removeProjectImage(uploadedImagePath);
      return fail(existingError);
    }
    const nextImagePath = uploadedImagePath ?? (formData.get("removeImage") === "on" ? null : existingProject.image_path);
    const { error } = await supabase.from("projects").update({ ...values, image_path: nextImagePath, updated_at: new Date().toISOString() }).eq("id", parsed.data.id);
    if (error) {
      await removeProjectImage(uploadedImagePath);
      return fail(error);
    }
    if (existingProject.image_path && existingProject.image_path !== nextImagePath) await removeProjectImage(existingProject.image_path);
  } else {
    const { data, error } = await supabase.from("projects").insert({ ...values, image_path: uploadedImagePath, created_by: profile.id }).select("id").single();
    if (error) {
      await removeProjectImage(uploadedImagePath);
      return fail(error);
    }
    revalidatePath("/"); revalidatePath("/robots");
    return { ok: true, id: data.id };
  }
  revalidatePath("/"); revalidatePath("/robots"); revalidatePath(`/robots/${parsed.data.id}`);
  return { ok: true, id: parsed.data.id };
}

export async function setProjectStatus(projectId: string, status: ProjectStatus): Promise<ActionResult> {
  await requireAdmin();
  const parsed = projectSchema.shape.id.unwrap().safeParse(projectId);
  if (!parsed.success || !["active", "completed", "archived"].includes(status)) return { ok: false, error: "Invalid robot status." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_project_status", { p_project_id: projectId, p_status: status });
  if (error) return fail(error);
  revalidatePath("/"); revalidatePath("/robots"); revalidatePath(`/robots/${projectId}`);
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
    revalidatePath("/"); revalidatePath(`/robots/${parsed.data.projectId}`);
    return { ok: true, id: data.id };
  }
  revalidatePath("/"); revalidatePath(`/robots/${parsed.data.projectId}`);
  return { ok: true, id: parsed.data.id };
}

export async function updateTaskStatus(taskId: string, projectId: string, status: TaskStatus): Promise<ActionResult> {
  const profile = await requireProfile();
  if (!["todo", "in_progress", "done"].includes(status)) return { ok: false, error: "Invalid task status." };
  const supabase = await createClient();
  const { error } = await supabase.from("project_tasks").update({ status, updated_by: profile.id, updated_at: new Date().toISOString() }).eq("id", taskId).eq("project_id", projectId);
  if (error) return fail(error);
  revalidatePath("/"); revalidatePath(`/robots/${projectId}`);
  return { ok: true };
}

export async function archiveTask(taskId: string, projectId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("archive_project_task", { p_task_id: taskId, p_project_id: projectId });
  if (error) return fail(error);
  revalidatePath("/"); revalidatePath(`/robots/${projectId}`);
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
    revalidatePath("/"); revalidatePath(`/robots/${parsed.data.projectId}`);
    return { ok: true, id: typeof data === "string" ? data : undefined };
  }
  revalidatePath("/"); revalidatePath(`/robots/${parsed.data.projectId}`);
  return { ok: true, id: parsed.data.id };
}

export async function deleteProjectUpdate(updateId: string, projectId: string): Promise<ActionResult> {
  await requireProfile();
  const supabase = await createClient();
  const { error } = await supabase.from("project_updates").update({ deleted_at: new Date().toISOString() }).eq("id", updateId).eq("project_id", projectId);
  if (error) return fail(error);
  revalidatePath("/"); revalidatePath(`/robots/${projectId}`);
  return { ok: true };
}
