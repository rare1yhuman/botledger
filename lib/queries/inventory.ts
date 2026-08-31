import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import type { CustodyBalance, InventoryCatalogItem, InventoryEventType, InventoryItem, InventoryItemWorkspace, InventoryLocationType, MovementItem, RobotOption } from "@/lib/types";

export async function getMovementOptions(): Promise<{ items: MovementItem[]; robots: RobotOption[] }> {
  const supabase = await createClient();
  const [itemsResult, robotsResult] = await Promise.all([
    supabase.from("inventory_items").select("id,name,available_quantity").eq("is_archived", false).gt("available_quantity", 0).order("name"),
    supabase.from("projects").select("id,name,status").neq("status", "archived").order("name"),
  ]);
  return {
    items: (itemsResult.data ?? []).map((item) => ({ id: item.id, name: item.name, availableQuantity: item.available_quantity })),
    robots: (robotsResult.data ?? []) as RobotOption[],
  };
}

export async function getInventoryData(includeArchived = false) {
  const supabase = await createClient();
  let itemsQuery = supabase.from("inventory_items").select("id,name,category,notes,image_path,total_quantity,available_quantity,low_stock_threshold,is_archived,created_at,updated_at,item_custody(user_id)").order("name");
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
    .select("*, inventory_items(id,name,category)")
    .eq("user_id", userId)
    .gt("quantity", 0)
    .order("updated_at", { ascending: false });
  return (data ?? []) as unknown as CustodyBalance[];
}

export async function getInventoryItemWorkspace(itemId: string): Promise<InventoryItemWorkspace> {
  const supabase = await createClient();
  const [itemResult, holdersResult, robotsResult, eventsResult, discardedResult] = await Promise.all([
    supabase.from("inventory_items").select("id,name,category,notes,image_path,total_quantity,available_quantity,low_stock_threshold,is_archived,created_at,updated_at,item_custody(user_id)").eq("id", itemId).single(),
    supabase.from("item_custody").select("user_id,quantity,profiles!item_custody_user_id_fkey(display_name)").eq("item_id", itemId).gt("quantity", 0).order("updated_at", { ascending: false }),
    supabase.from("robot_parts").select("robot_id,quantity,projects!robot_parts_robot_id_fkey(name)").eq("item_id", itemId).gt("quantity", 0).order("updated_at", { ascending: false }),
    supabase.from("inventory_events").select("id,event_type,quantity,total_before,total_after,reason,source_type,source_id,destination_type,destination_id,created_at,actor:profiles!inventory_events_actor_id_fkey(display_name)").eq("item_id", itemId).order("created_at", { ascending: false }).limit(20),
    supabase.from("inventory_events").select("quantity").eq("item_id", itemId).eq("event_type", "discard"),
  ]);
  if (itemResult.error || !itemResult.data) notFound();

  const row = itemResult.data as unknown as InventoryItem & { item_custody?: Array<{ user_id: string }> };
  const signedImage = row.image_path ? await supabase.storage.from("part-images").createSignedUrl(row.image_path, 60 * 60) : null;
  const holders = (holdersResult.data ?? []).map((holder) => {
    const profile = Array.isArray(holder.profiles) ? holder.profiles[0] : holder.profiles;
    return { userId: holder.user_id, displayName: profile?.display_name ?? "Team member", quantity: holder.quantity };
  });
  const robots = (robotsResult.data ?? []).map((balance) => {
    const robot = Array.isArray(balance.projects) ? balance.projects[0] : balance.projects;
    return { robotId: balance.robot_id, robotName: robot?.name ?? "Robot", quantity: balance.quantity };
  });
  const eventRows = eventsResult.data ?? [];
  const memberIds = Array.from(new Set(eventRows.flatMap((event) => [
    event.source_type === "member" ? event.source_id : null,
    event.destination_type === "member" ? event.destination_id : null,
  ]).filter((value): value is string => Boolean(value))));
  const robotIds = Array.from(new Set(eventRows.flatMap((event) => [
    event.source_type === "robot" ? event.source_id : null,
    event.destination_type === "robot" ? event.destination_id : null,
  ]).filter((value): value is string => Boolean(value))));
  const [movementProfiles, movementRobots] = await Promise.all([
    memberIds.length ? supabase.from("profiles").select("id,display_name").in("id", memberIds) : Promise.resolve({ data: [] }),
    robotIds.length ? supabase.from("projects").select("id,name").in("id", robotIds) : Promise.resolve({ data: [] }),
  ]);
  const memberNames = new Map((movementProfiles.data ?? []).map((profile) => [profile.id, profile.display_name]));
  const robotNames = new Map((movementRobots.data ?? []).map((robot) => [robot.id, robot.name]));
  function locationLabel(type: InventoryLocationType | null, id: string | null) {
    if (!type) return null;
    if (type === "stock") return "Stock";
    if (type === "discarded") return "Thrown away";
    if (type === "member") return id ? memberNames.get(id) ?? "Team member" : "Team member";
    return id ? robotNames.get(id) ?? "Robot" : "Robot";
  }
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
      sourceType: event.source_type as InventoryLocationType | null,
      sourceLabel: locationLabel(event.source_type as InventoryLocationType | null, event.source_id),
      destinationType: event.destination_type as InventoryLocationType | null,
      destinationLabel: locationLabel(event.destination_type as InventoryLocationType | null, event.destination_id),
      createdAt: event.created_at,
    };
  });

  return {
    ...row,
    holderCount: row.item_custody?.length ?? 0,
    image_url: signedImage?.data?.signedUrl ?? null,
    holders,
    robots,
    discardedQuantity: (discardedResult.data ?? []).reduce((total, event) => total + event.quantity, 0),
    events,
  };
}
