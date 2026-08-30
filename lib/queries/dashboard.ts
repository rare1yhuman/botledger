import { createClient } from "@/lib/supabase/server";
import { calculateProgress, remainingTaskCount } from "@/lib/utils";
import type { CustodyBalance, InventoryItem, Project, ProjectTask, ProjectUpdate } from "@/lib/types";

export async function getDashboardData(userId: string) {
  const supabase = await createClient();
  const [itemsResult, custodyResult, projectsResult, updatesResult] = await Promise.all([
    supabase.from("inventory_items").select("*").eq("is_archived", false).order("name"),
    supabase.from("item_custody").select("*, inventory_items(id,name,category,storage_location)").eq("user_id", userId).gt("quantity", 0),
    supabase.from("projects").select("*").eq("status", "active").order("updated_at", { ascending: false }),
    supabase.from("project_updates").select("*").is("deleted_at", null).order("created_at", { ascending: false }).limit(5),
  ]);

  const projects = (projectsResult.data ?? []) as Project[];
  const projectIds = projects.map((project) => project.id);
  const { data: taskData } = projectIds.length
    ? await supabase.from("project_tasks").select("*").in("project_id", projectIds).is("archived_at", null)
    : { data: [] };
  const tasks = (taskData ?? []) as ProjectTask[];

  return {
    items: (itemsResult.data ?? []) as InventoryItem[],
    custody: (custodyResult.data ?? []) as unknown as CustodyBalance[],
    projects: projects.map((project) => {
      const projectTasks = tasks.filter((task) => task.project_id === project.id);
      return { ...project, tasks: projectTasks, progress: calculateProgress(projectTasks), remainingTasks: remainingTaskCount(projectTasks) };
    }),
    updates: (updatesResult.data ?? []) as ProjectUpdate[],
  };
}
