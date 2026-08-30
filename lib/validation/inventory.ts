import { z } from "zod";

export const inventoryItemSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, "Enter an item name.").max(100),
  sku: z.string().trim().max(50).optional().or(z.literal("")),
  category: z.string().trim().max(60).optional().or(z.literal("")),
  storageLocation: z.string().trim().max(100).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  totalQuantity: z.coerce.number().int().min(0).max(1_000_000),
  lowStockThreshold: z.coerce.number().int().min(0).max(1_000_000),
  adjustmentReason: z.string().trim().max(250).optional().or(z.literal("")),
});

export const checkoutLinesSchema = z
  .array(z.object({ itemId: z.uuid(), quantity: z.number().int().positive().max(100_000) }))
  .min(1, "Choose at least one item.")
  .max(25, "Check out no more than 25 item types at once.")
  .refine((lines) => new Set(lines.map((line) => line.itemId)).size === lines.length, "Each item can appear only once.");

export const returnItemSchema = z.object({ itemId: z.uuid(), quantity: z.number().int().positive() });
