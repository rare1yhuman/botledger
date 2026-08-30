import { createClient } from "@/lib/supabase/server";
import type { CustodyBalance, InventoryEvent, InventoryItem, Profile } from "@/lib/types";

export async function getInventoryData(includeArchived = false) {
  const supabase = await createClient();
  let itemsQuery = supabase.from("inventory_items").select("*").order("name");
  if (!includeArchived) itemsQuery = itemsQuery.eq("is_archived", false);
  const [itemsResult, custodyResult, eventsResult, profilesResult] = await Promise.all([
    itemsQuery,
    supabase.from("item_custody").select("*").gt("quantity", 0),
    supabase.from("inventory_events").select("*").order("created_at", { ascending: false }).limit(200),
    supabase.from("profiles").select("id,display_name,role,is_active,must_change_password,created_at").order("display_name"),
  ]);
  return {
    items: (itemsResult.data ?? []) as InventoryItem[],
    custody: (custodyResult.data ?? []) as CustodyBalance[],
    events: (eventsResult.data ?? []) as InventoryEvent[],
    profiles: (profilesResult.data ?? []) as Profile[],
  };
}

export async function getMyCustody(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("item_custody")
    .select("*, inventory_items(id,name,category,storage_location)")
    .eq("user_id", userId)
    .gt("quantity", 0)
    .order("updated_at", { ascending: false });
  return (data ?? []) as unknown as CustodyBalance[];
}
