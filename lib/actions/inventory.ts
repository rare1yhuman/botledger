"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin, requireProfile } from "@/lib/queries/auth";
import { checkoutLinesSchema, inventoryItemSchema, returnItemSchema } from "@/lib/validation/inventory";
import type { ActionResult, InventoryEventType, InventoryItemDetails } from "@/lib/types";

function databaseError<T = undefined>(error: { message: string; code?: string } | null): ActionResult<T> {
  if (!error) return { ok: false, error: "Something went wrong." };
  const known = ["OUT_OF_STOCK", "INSUFFICIENT_CUSTODY", "ACCOUNT_INACTIVE", "FORBIDDEN", "DUPLICATE_ITEM", "OUTSTANDING_CUSTODY"];
  const code = known.find((item) => error.message.includes(item));
  const messages: Record<string, string> = {
    OUT_OF_STOCK: "One or more items no longer have enough available stock.",
    INSUFFICIENT_CUSTODY: "You cannot return more than the quantity currently held.",
    ACCOUNT_INACTIVE: "This account is inactive.",
    FORBIDDEN: "You do not have permission to perform this action.",
    DUPLICATE_ITEM: "Each item can appear only once.",
    OUTSTANDING_CUSTODY: "Return all checked-out units before archiving this item.",
  };
  return { ok: false, code: code ?? error.code, error: code ? messages[code] : error.message };
}

export async function checkoutItems(lines: unknown): Promise<ActionResult> {
  await requireProfile();
  const parsed = checkoutLinesSchema.safeParse(lines);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  const supabase = await createClient();
  const { error } = await supabase.rpc("checkout_items", { p_lines: parsed.data });
  if (error) return databaseError(error);
  revalidatePath("/"); revalidatePath("/inventory"); revalidatePath("/my-items");
  parsed.data.forEach((line) => revalidatePath(`/inventory/${line.itemId}`));
  return { ok: true };
}

export async function returnItem(itemId: string, quantity: number, holderId?: string): Promise<ActionResult> {
  const profile = await requireProfile();
  const parsed = returnItemSchema.safeParse({ itemId, quantity });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  const supabase = await createClient();
  const functionName = holderId && holderId !== profile.id ? "admin_return_item" : "return_item";
  const args = functionName === "admin_return_item"
    ? { p_holder_id: holderId, p_item_id: parsed.data.itemId, p_quantity: parsed.data.quantity }
    : { p_item_id: parsed.data.itemId, p_quantity: parsed.data.quantity };
  const { error } = await supabase.rpc(functionName, args);
  if (error) return databaseError(error);
  revalidatePath("/"); revalidatePath("/inventory"); revalidatePath(`/inventory/${parsed.data.itemId}`); revalidatePath("/my-items");
  return { ok: true };
}

export interface InventoryFormState extends ActionResult { itemId?: string }

const MAX_PART_IMAGE_BYTES = 2 * 1024 * 1024;
const PART_IMAGE_TYPES = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
]);

function getPartImage(formData: FormData): ActionResult<File | null> {
  const value = formData.get("image");
  if (!(value instanceof File) || value.size === 0) return { ok: true, data: null };
  if (value.size > MAX_PART_IMAGE_BYTES) return { ok: false, error: "Choose an image smaller than 2 MB." };
  if (!PART_IMAGE_TYPES.has(value.type)) return { ok: false, error: "Use a JPG, PNG, WebP, or AVIF image." };
  return { ok: true, data: value };
}

async function uploadPartImage(file: File) {
  const admin = createAdminClient();
  const extension = PART_IMAGE_TYPES.get(file.type)!;
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await admin.storage.from("part-images").upload(path, await file.arrayBuffer(), {
    contentType: file.type,
    cacheControl: "3600",
    upsert: false,
  });
  return error ? { path: null, error } : { path, error: null };
}

async function removePartImage(path: string | null | undefined) {
  if (!path) return;
  await createAdminClient().storage.from("part-images").remove([path]);
}

export async function loadInventoryItemDetails(itemId: string): Promise<ActionResult<InventoryItemDetails>> {
  await requireProfile();
  const parsed = returnItemSchema.shape.itemId.safeParse(itemId);
  if (!parsed.success) return { ok: false, error: "Invalid inventory item." };

  const supabase = await createClient();
  const [holdersResult, eventsResult] = await Promise.all([
    supabase
      .from("item_custody")
      .select("user_id,quantity,profiles!item_custody_user_id_fkey(display_name)")
      .eq("item_id", parsed.data)
      .gt("quantity", 0)
      .order("updated_at", { ascending: false }),
    supabase
      .from("inventory_events")
      .select("id,event_type,quantity,total_before,total_after,reason,created_at,actor:profiles!inventory_events_actor_id_fkey(display_name)")
      .eq("item_id", parsed.data)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  if (holdersResult.error) return databaseError(holdersResult.error);
  if (eventsResult.error) return databaseError(eventsResult.error);

  const holders = (holdersResult.data ?? []).map((row) => {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return { userId: row.user_id, displayName: profile?.display_name ?? "Team member", quantity: row.quantity };
  });
  const events = (eventsResult.data ?? []).map((row) => {
    const actor = Array.isArray(row.actor) ? row.actor[0] : row.actor;
    return {
      id: row.id,
      eventType: row.event_type as InventoryEventType,
      quantity: row.quantity,
      totalBefore: row.total_before,
      totalAfter: row.total_after,
      actorName: actor?.display_name ?? "System",
      reason: row.reason,
      createdAt: row.created_at,
    };
  });

  return { ok: true, data: { holders, events } };
}

export async function saveInventoryItem(
  _previous: InventoryFormState,
  formData: FormData,
): Promise<InventoryFormState> {
  await requireAdmin();
  const parsed = inventoryItemSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    sku: formData.get("sku"),
    category: formData.get("category"),
    storageLocation: formData.get("storageLocation"),
    notes: formData.get("notes"),
    totalQuantity: formData.get("totalQuantity"),
    lowStockThreshold: formData.get("lowStockThreshold"),
    adjustmentReason: formData.get("adjustmentReason"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  const imageResult = getPartImage(formData);
  if (!imageResult.ok) return { ok: false, error: imageResult.error };
  const supabase = await createClient();
  const input = parsed.data;
  const image = imageResult.data;
  const removeImage = formData.get("removeImage") === "on";
  let uploadedImagePath: string | null = null;

  if (image) {
    const upload = await uploadPartImage(image);
    if (upload.error || !upload.path) return databaseError(upload.error);
    uploadedImagePath = upload.path;
  }

  if (input.id) {
    const { data: existingItem, error: existingError } = await supabase
      .from("inventory_items")
      .select("image_path")
      .eq("id", input.id)
      .single();
    if (existingError) {
      await removePartImage(uploadedImagePath);
      return databaseError(existingError);
    }
    const nextImagePath = uploadedImagePath ?? (removeImage ? null : existingItem.image_path);
    const { error } = await supabase.rpc("admin_update_inventory_item", {
      p_item_id: input.id,
      p_name: input.name,
      p_sku: input.sku || null,
      p_category: input.category || null,
      p_storage_location: input.storageLocation || null,
      p_notes: input.notes || null,
      p_new_total: input.totalQuantity,
      p_low_stock_threshold: input.lowStockThreshold,
      p_reason: input.adjustmentReason || "Inventory details updated",
      p_image_path: nextImagePath,
    });
    if (error) {
      await removePartImage(uploadedImagePath);
      return databaseError(error);
    }
    if (existingItem.image_path && existingItem.image_path !== nextImagePath) {
      await removePartImage(existingItem.image_path);
    }
  } else {
    const { data, error } = await supabase.from("inventory_items").insert({
      name: input.name,
      sku: input.sku || null,
      category: input.category || null,
      storage_location: input.storageLocation || null,
      notes: input.notes || null,
      image_path: uploadedImagePath,
      total_quantity: input.totalQuantity,
      available_quantity: input.totalQuantity,
      low_stock_threshold: input.lowStockThreshold,
    }).select("id").single();
    if (error) {
      await removePartImage(uploadedImagePath);
      return databaseError(error);
    }
    revalidatePath("/"); revalidatePath("/inventory");
    return { ok: true, itemId: data.id };
  }
  revalidatePath("/"); revalidatePath("/inventory"); revalidatePath(`/inventory/${input.id}`);
  return { ok: true, itemId: input.id };
}

export async function archiveInventoryItem(itemId: string): Promise<ActionResult> {
  await requireAdmin();
  const parsed = returnItemSchema.shape.itemId.safeParse(itemId);
  if (!parsed.success) return { ok: false, error: "Invalid inventory item." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("archive_inventory_item", { p_item_id: parsed.data });
  if (error) return databaseError(error);
  revalidatePath("/"); revalidatePath("/inventory"); revalidatePath(`/inventory/${parsed.data}`);
  return { ok: true };
}
