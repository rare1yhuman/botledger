import { createClient } from "@/lib/supabase/server";
import type { CustodyBalance, InventoryCatalogItem, InventoryItem } from "@/lib/types";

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
