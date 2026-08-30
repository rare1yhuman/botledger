import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { calculateProgress, remainingTaskCount } from "@/lib/utils";
import type { Profile, Project, ProjectTask, ProjectUpdate } from "@/lib/types";

export async function getProjectsData() {
  const supabase = await createClient();
  const [{ data: projectsData }, { data: tasksData }] = await Promise.all([
    supabase.from("projects").select("*").order("updated_at", { ascending: false }),
    supabase.from("project_tasks").select("*").is("archived_at", null),
  ]);
  const tasks = (tasksData ?? []) as ProjectTask[];
  return ((projectsData ?? []) as Project[]).map((project) => {
    const projectTasks = tasks.filter((task) => task.project_id === project.id);
    return { ...project, tasks: projectTasks, progress: calculateProgress(projectTasks), remainingTasks: remainingTaskCount(projectTasks) };
  });
}

export async function getProjectDetail(projectId: string) {
  const supabase = await createClient();
  const [projectResult, tasksResult, updatesResult, profilesResult] = await Promise.all([
    supabase.from("projects").select("*").eq("id", projectId).single(),
    supabase.from("project_tasks").select("*").eq("project_id", projectId).is("archived_at", null).order("created_at"),
    supabase.from("project_updates").select("*").eq("project_id", projectId).is("deleted_at", null).order("created_at", { ascending: false }),
    supabase.from("profiles").select("id,display_name,role,is_active,must_change_password,created_at").eq("is_active", true).order("display_name"),
  ]);
  if (!projectResult.data) notFound();
  const tasks = (tasksResult.data ?? []) as ProjectTask[];
  return {
    project: projectResult.data as Project,
    tasks,
    updates: (updatesResult.data ?? []) as ProjectUpdate[],
    profiles: (profilesResult.data ?? []) as Profile[],
    progress: calculateProgress(tasks),
    remainingTasks: remainingTaskCount(tasks),
  };
}
