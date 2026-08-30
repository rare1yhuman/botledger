import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import type { CustodyBalance, InventoryCatalogItem, InventoryEventType, InventoryItem, InventoryItemWorkspace } from "@/lib/types";

export async function getInventoryData(includeArchived = false) {
  const supabase = await createClient();
  let itemsQuery = supabase.from("inventory_items").select("id,name,sku,category,storage_location,notes,image_path,total_quantity,available_quantity,low_stock_threshold,is_archived,created_at,updated_at,item_custody(user_id)").order("name");
  if (!includeArchived) itemsQuery = itemsQuery.eq("is_archived", false);
  const { data } = await itemsQuery;
  const rows = (data ?? []) as unknown as Array<InventoryItem & { item_custody?: Array<{ user_id: string }> }>;
  const imagePaths = rows.flatMap((item) => item.image_path ? [item.image_path] : []);
  const signedImages = imagePaths.length
    ? await supabase.storage.from("part-images").createSignedUrls(imagePaths, 60 * 60)
    : { data: [] };
  const imageUrls = new Map((signedImages.data ?? []).map((image) => [image.path, image.signedUrl]));
  return {
    items: rows.map(({ item_custody, ...item }) => ({
      ...item,
      holderCount: item_custody?.length ?? 0,
      image_url: item.image_path ? imageUrls.get(item.image_path) ?? null : null,
    })) as InventoryCatalogItem[],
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

export async function getInventoryItemWorkspace(itemId: string): Promise<InventoryItemWorkspace> {
  const supabase = await createClient();
  const [itemResult, holdersResult, eventsResult] = await Promise.all([
    supabase.from("inventory_items").select("id,name,sku,category,storage_location,notes,image_path,total_quantity,available_quantity,low_stock_threshold,is_archived,created_at,updated_at,item_custody(user_id)").eq("id", itemId).single(),
    supabase.from("item_custody").select("user_id,quantity,profiles!item_custody_user_id_fkey(display_name)").eq("item_id", itemId).gt("quantity", 0).order("updated_at", { ascending: false }),
    supabase.from("inventory_events").select("id,event_type,quantity,total_before,total_after,reason,created_at,actor:profiles!inventory_events_actor_id_fkey(display_name)").eq("item_id", itemId).order("created_at", { ascending: false }).limit(20),
  ]);
  if (itemResult.error || !itemResult.data) notFound();

  const row = itemResult.data as unknown as InventoryItem & { item_custody?: Array<{ user_id: string }> };
  const signedImage = row.image_path ? await supabase.storage.from("part-images").createSignedUrl(row.image_path, 60 * 60) : null;
  const holders = (holdersResult.data ?? []).map((holder) => {
    const profile = Array.isArray(holder.profiles) ? holder.profiles[0] : holder.profiles;
    return { userId: holder.user_id, displayName: profile?.display_name ?? "Team member", quantity: holder.quantity };
  });
  const events = (eventsResult.data ?? []).map((event) => {
    const actor = Array.isArray(event.actor) ? event.actor[0] : event.actor;
    return {
      id: event.id,
      eventType: event.event_type as InventoryEventType,
      quantity: event.quantity,
      totalBefore: event.total_before,
      totalAfter: event.total_after,
      actorName: actor?.display_name ?? "System",
      reason: event.reason,
      createdAt: event.created_at,
    };
  });

  return {
    ...row,
    holderCount: row.item_custody?.length ?? 0,
    image_url: signedImage?.data?.signedUrl ?? null,
    holders,
    events,
  };
}
