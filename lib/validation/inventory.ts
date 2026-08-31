import { z } from "zod";
import { INVENTORY_CATEGORIES } from "@/lib/inventory-categories";

const optionalFormText = (maxLength: number) => z.preprocess(
  (value) => value == null ? "" : value,
  z.string().trim().max(maxLength),
);

export const inventoryItemSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, "Enter an item name.").max(100),
  category: z.enum(INVENTORY_CATEGORIES, { error: "Choose a category." }),
  notes: optionalFormText(500),
  totalQuantity: z.coerce.number().int().min(0).max(1_000_000),
  lowStockThreshold: z.coerce.number().int().min(0).max(1_000_000),
  adjustmentReason: optionalFormText(250),
});

export const checkoutLinesSchema = z
  .array(z.object({ itemId: z.uuid(), quantity: z.number().int().positive().max(100_000) }))
  .min(1, "Choose at least one item.")
  .max(25, "Check out no more than 25 item types at once.")
  .refine((lines) => new Set(lines.map((line) => line.itemId)).size === lines.length, "Each item can appear only once.");

export const returnItemSchema = z.object({ itemId: z.uuid(), quantity: z.number().int().positive() });
