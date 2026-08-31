"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin, requireProfile } from "@/lib/queries/auth";
import { inventoryItemIdSchema, inventoryItemSchema, inventoryMovementSchema } from "@/lib/validation/inventory";
import type { ActionResult } from "@/lib/types";

function databaseError<T = undefined>(error: { message: string; code?: string } | null): ActionResult<T> {
  if (!error) return { ok: false, error: "Something went wrong." };
  const known = ["OUT_OF_STOCK", "INSUFFICIENT_CUSTODY", "INSUFFICIENT_SOURCE", "ACCOUNT_INACTIVE", "FORBIDDEN", "DUPLICATE_ITEM", "OUTSTANDING_CUSTODY", "SAME_LOCATION", "INVALID_LOCATION", "INVALID_QUANTITY", "ITEM_NOT_FOUND", "ITEM_ARCHIVED", "ROBOT_NOT_FOUND", "ROBOT_ARCHIVED"];
  const code = known.find((item) => error.message.includes(item));
  const messages: Record<string, string> = {
    OUT_OF_STOCK: "One or more items no longer have enough available stock.",
    INSUFFICIENT_CUSTODY: "You cannot return more than the quantity currently held.",
    ACCOUNT_INACTIVE: "This account is inactive.",
    FORBIDDEN: "You do not have permission to perform this action.",
    DUPLICATE_ITEM: "Each item can appear only once.",
    INSUFFICIENT_SOURCE: "There are not enough parts at that location.",
    OUTSTANDING_CUSTODY: "Move every assigned unit before archiving this part.",
    SAME_LOCATION: "Choose a different destination.",
    INVALID_LOCATION: "Choose a valid source and destination.",
    INVALID_QUANTITY: "Enter a valid quantity.",
    ITEM_NOT_FOUND: "This part no longer exists.",
    ITEM_ARCHIVED: "Archived parts cannot be moved.",
    ROBOT_NOT_FOUND: "This robot no longer exists.",
    ROBOT_ARCHIVED: "Parts cannot be moved to an archived robot.",
  };
  return { ok: false, code: code ?? error.code, error: code ? messages[code] : error.message };
}

export async function moveInventoryPart(input: unknown): Promise<ActionResult> {
  const profile = await requireProfile();
  const parsed = inventoryMovementSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  if (parsed.data.destination.type === "discarded" && profile.role !== "admin") {
    return { ok: false, code: "FORBIDDEN", error: "Only admins can throw parts away." };
  }

  const supabase = await createClient();
  const { source, destination } = parsed.data;
  const { error } = await supabase.rpc("move_inventory_part", {
    p_item_id: parsed.data.itemId,
    p_quantity: parsed.data.quantity,
    p_source_type: source.type,
    p_source_id: source.id,
    p_destination_type: destination.type,
    p_destination_id: destination.id,
    p_reason: parsed.data.reason || null,
  });
  if (error) return databaseError(error);

  revalidatePath("/");
  revalidatePath("/inventory");
  revalidatePath(`/inventory/${parsed.data.itemId}`);
  revalidatePath("/my-items");
  revalidatePath("/robots");
  if (source.type === "robot" && source.id) revalidatePath(`/robots/${source.id}`);
  if (destination.type === "robot" && destination.id) revalidatePath(`/robots/${destination.id}`);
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

export async function saveInventoryItem(
  _previous: InventoryFormState,
  formData: FormData,
): Promise<InventoryFormState> {
  await requireAdmin();
  const parsed = inventoryItemSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    category: formData.get("category"),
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
      .select("image_path,sku,storage_location")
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
      p_sku: existingItem.sku,
      p_category: input.category,
      p_storage_location: existingItem.storage_location,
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
      category: input.category,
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
  const parsed = inventoryItemIdSchema.safeParse(itemId);
  if (!parsed.success) return { ok: false, error: "Invalid inventory item." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("archive_inventory_item", { p_item_id: parsed.data });
  if (error) return databaseError(error);
  revalidatePath("/"); revalidatePath("/inventory"); revalidatePath(`/inventory/${parsed.data}`);
  return { ok: true };
}
