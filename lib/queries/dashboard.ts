import { createClient } from "@/lib/supabase/server";
import type { DashboardSnapshot } from "@/lib/types";

const emptySnapshot: DashboardSnapshot = {
  stats: { availableUnits: 0, lowStockItems: 0, itemsWithCurrentUser: 0, remainingTasks: 0 },
  activeBuilds: [],
  lowStock: [],
  currentCustody: [],
  recentUpdates: [],
  assignedTasks: [],
};

export async function getDashboardData(userId: string): Promise<DashboardSnapshot> {
  const supabase = await createClient();
  const [snapshotResult, tasksResult] = await Promise.all([
    supabase.rpc("get_dashboard_snapshot"),
    supabase
      .from("project_tasks")
      .select("id,project_id,title,status,due_date,updated_at,project:projects!inner(id,name,status)")
      .eq("assignee_id", userId)
      .is("archived_at", null)
      .neq("status", "done")
      .eq("project.status", "active")
      .order("due_date", { ascending: true, nullsFirst: false })
      .order("updated_at", { ascending: false })
      .limit(5),
  ]);

  const snapshot = !snapshotResult.error && snapshotResult.data && typeof snapshotResult.data === "object"
    ? snapshotResult.data as DashboardSnapshot
    : emptySnapshot;
  const assignedTasks = ((tasksResult.data ?? []) as unknown as Array<{
    id: string;
    project_id: string;
    title: string;
    status: "todo" | "in_progress";
    due_date: string | null;
    project: { name: string } | Array<{ name: string }>;
  }>).map((task) => ({
    id: task.id,
    projectId: task.project_id,
    projectName: (Array.isArray(task.project) ? task.project[0] : task.project)?.name ?? "Build",
    title: task.title,
    status: task.status,
    dueDate: task.due_date,
  }));

  return { ...snapshot, assignedTasks };
}
