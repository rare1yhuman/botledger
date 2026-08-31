import { cache } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { calculateProgress, remainingTaskCount } from "@/lib/utils";
import type { InventoryItem, Profile, Project, ProjectTask, ProjectUpdate, RobotInventoryPart } from "@/lib/types";

export async function getProjectsData() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("id,name,description,image_path,status,created_by,created_at,updated_at,project_tasks(id,project_id,title,description,status,assignee_id,due_date,archived_at,created_by,updated_by,created_at,updated_at)")
    .order("updated_at", { ascending: false });
  const projects = (data ?? []) as unknown as Array<Project & { project_tasks: ProjectTask[] }>;
  const imagePaths = projects.flatMap((project) => project.image_path ? [project.image_path] : []);
  const signedImages = imagePaths.length
    ? await supabase.storage.from("project-images").createSignedUrls(imagePaths, 60 * 60)
    : { data: [] };
  const imageUrls = new Map((signedImages.data ?? []).map((image) => [image.path, image.signedUrl]));
  return projects.map(({ project_tasks, ...project }) => {
    const projectTasks = project_tasks.filter((task) => task.archived_at === null);
    return {
      ...project,
      image_url: project.image_path ? imageUrls.get(project.image_path) ?? null : null,
      tasks: projectTasks,
      progress: calculateProgress(projectTasks),
      remainingTasks: remainingTaskCount(projectTasks),
    };
  });
}

export const getProject = cache(async (projectId: string): Promise<Project> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("id,name,description,image_path,status,created_by,created_at,updated_at")
    .eq("id", projectId)
    .single();
  if (!data) notFound();
  const signedImage = data.image_path
    ? await supabase.storage.from("project-images").createSignedUrl(data.image_path, 60 * 60)
    : null;
  return { ...data, image_url: signedImage?.data?.signedUrl ?? null } as Project;
});

export async function getProjectDetail(projectId: string) {
  const supabase = await createClient();
  const [project, tasksResult, updatesResult, profilesResult, partsResult] = await Promise.all([
    getProject(projectId),
    supabase.from("project_tasks").select("id,project_id,title,description,status,assignee_id,due_date,archived_at,created_by,updated_by,created_at,updated_at").eq("project_id", projectId).is("archived_at", null).order("created_at"),
    supabase.from("project_updates").select("id,project_id,author_id,body,progress_snapshot,completed_task_snapshot,total_task_snapshot,deleted_at,created_at,updated_at").eq("project_id", projectId).is("deleted_at", null).order("created_at", { ascending: false }),
    supabase.from("profiles").select("id,display_name,role,is_active,must_change_password,created_at").eq("is_active", true).order("display_name"),
    supabase.from("robot_parts").select("robot_id,item_id,quantity,updated_at,inventory_items!robot_parts_item_id_fkey(id,name,category,notes,image_path,total_quantity,available_quantity,low_stock_threshold,is_archived,created_at,updated_at)").eq("robot_id", projectId).gt("quantity", 0).order("updated_at", { ascending: false }),
  ]);
  const tasks = (tasksResult.data ?? []) as ProjectTask[];
  const partRows = partsResult.data ?? [];
  const partImagePaths = partRows.flatMap((part) => {
    const item = Array.isArray(part.inventory_items) ? part.inventory_items[0] : part.inventory_items;
    return item?.image_path ? [item.image_path] : [];
  });
  const signedPartImages = partImagePaths.length
    ? await supabase.storage.from("part-images").createSignedUrls(partImagePaths, 60 * 60)
    : { data: [] };
  const partImageUrls = new Map((signedPartImages.data ?? []).map((image) => [image.path, image.signedUrl]));
  const robotParts = partRows.flatMap((part) => {
    const item = Array.isArray(part.inventory_items) ? part.inventory_items[0] : part.inventory_items;
    if (!item) return [];
    return [{
      robot_id: part.robot_id,
      item_id: part.item_id,
      quantity: part.quantity,
      updated_at: part.updated_at,
      item: { ...item, image_url: item.image_path ? partImageUrls.get(item.image_path) ?? null : null } as InventoryItem & { image_url: string | null },
    } satisfies RobotInventoryPart];
  });
  return {
    project,
    tasks,
    updates: (updatesResult.data ?? []) as ProjectUpdate[],
    profiles: (profilesResult.data ?? []) as Profile[],
    robotParts,
  };
}
