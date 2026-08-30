import { createClient } from "@/lib/supabase/server";
import type { DashboardSnapshot } from "@/lib/types";

const emptySnapshot: DashboardSnapshot = {
  stats: { availableUnits: 0, lowStockItems: 0, itemsWithCurrentUser: 0, remainingTasks: 0 },
  activeBuilds: [],
  lowStock: [],
  currentCustody: [],
  recentUpdates: [],
};

export async function getDashboardData(): Promise<DashboardSnapshot> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_dashboard_snapshot");
  if (error || !data || typeof data !== "object") return emptySnapshot;
  return data as DashboardSnapshot;
}
