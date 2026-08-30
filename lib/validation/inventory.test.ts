import { describe, expect, it } from "vitest";
import { checkoutLinesSchema, inventoryItemSchema } from "@/lib/validation/inventory";

const battery = "8095d42b-a5de-4e21-a59d-f903553e8fa8";

describe("inventory validation", () => {
  it("accepts a valid catalog item", () => {
    expect(inventoryItemSchema.safeParse({ name: "LiPo Battery", totalQuantity: 4, lowStockThreshold: 1 }).success).toBe(true);
  });

  it("accepts a create-item form payload without the edit-only adjustment reason", () => {
    expect(inventoryItemSchema.safeParse({
      name: "LiPo Battery 4S",
      sku: "BAT-LIPO-4S",
      category: "Power",
      storageLocation: "Electronics cabinet · Shelf 2",
      notes: "",
      totalQuantity: "0",
      lowStockThreshold: "0",
      adjustmentReason: null,
    }).success).toBe(true);
  });

  it("rejects fractional stock and duplicate checkout rows", () => {
    expect(inventoryItemSchema.safeParse({ name: "Nano", totalQuantity: 1.5, lowStockThreshold: 0 }).success).toBe(false);
    expect(checkoutLinesSchema.safeParse([{ itemId: battery, quantity: 1 }, { itemId: battery, quantity: 1 }]).success).toBe(false);
  });

  it("rejects zero and negative checkout quantities", () => {
    expect(checkoutLinesSchema.safeParse([{ itemId: battery, quantity: 0 }]).success).toBe(false);
    expect(checkoutLinesSchema.safeParse([{ itemId: battery, quantity: -1 }]).success).toBe(false);
  });
});
