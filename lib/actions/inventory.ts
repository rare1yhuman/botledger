"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireProfile } from "@/lib/queries/auth";
import { checkoutLinesSchema, inventoryItemSchema, returnItemSchema } from "@/lib/validation/inventory";
import type { ActionResult } from "@/lib/types";

function databaseError(error: { message: string; code?: string } | null): ActionResult {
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
  revalidatePath("/"); revalidatePath("/inventory"); revalidatePath("/my-items");
  return { ok: true };
}

export interface InventoryFormState extends ActionResult { itemId?: string }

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
  const supabase = await createClient();
  const input = parsed.data;
  if (input.id) {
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
    });
    if (error) return databaseError(error);
  } else {
    const { data, error } = await supabase.from("inventory_items").insert({
      name: input.name,
      sku: input.sku || null,
      category: input.category || null,
      storage_location: input.storageLocation || null,
      notes: input.notes || null,
      total_quantity: input.totalQuantity,
      available_quantity: input.totalQuantity,
      low_stock_threshold: input.lowStockThreshold,
    }).select("id").single();
    if (error) return databaseError(error);
    revalidatePath("/"); revalidatePath("/inventory");
    return { ok: true, itemId: data.id };
  }
  revalidatePath("/"); revalidatePath("/inventory");
  return { ok: true, itemId: input.id };
}

export async function archiveInventoryItem(itemId: string): Promise<ActionResult> {
  await requireAdmin();
  const parsed = returnItemSchema.shape.itemId.safeParse(itemId);
  if (!parsed.success) return { ok: false, error: "Invalid inventory item." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("archive_inventory_item", { p_item_id: parsed.data });
  if (error) return databaseError(error);
  revalidatePath("/"); revalidatePath("/inventory");
  return { ok: true };
}
