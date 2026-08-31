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

export const inventoryItemIdSchema = z.uuid();

const locationSchema = z.object({
  type: z.enum(["stock", "member", "robot", "discarded"]),
  id: z.uuid().nullable(),
});

function hasValidLocationShape(location: z.infer<typeof locationSchema>) {
  return location.type === "stock" || location.type === "discarded" ? location.id === null : location.id !== null;
}

export const inventoryMovementSchema = z.object({
  itemId: z.uuid(),
  quantity: z.number().int().positive().max(100_000),
  source: locationSchema,
  destination: locationSchema,
  reason: z.string().trim().max(250).optional().or(z.literal("")),
}).superRefine((movement, context) => {
  if (!hasValidLocationShape(movement.source) || movement.source.type === "discarded") {
    context.addIssue({ code: "custom", path: ["source"], message: "Choose a valid current location." });
  }
  if (!hasValidLocationShape(movement.destination)) {
    context.addIssue({ code: "custom", path: ["destination"], message: "Choose a valid destination." });
  }
  if (movement.source.type === movement.destination.type && movement.source.id === movement.destination.id) {
    context.addIssue({ code: "custom", path: ["destination"], message: "Choose a different destination." });
  }
});
