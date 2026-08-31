import { describe, expect, it } from "vitest";
import { INVENTORY_CATEGORIES } from "@/lib/inventory-categories";
import { inventoryItemSchema, inventoryMovementSchema } from "@/lib/validation/inventory";

const battery = "8095d42b-a5de-4e21-a59d-f903553e8fa8";

describe("inventory validation", () => {
  it("accepts a valid catalog item", () => {
    expect(inventoryItemSchema.safeParse({ name: "LiPo Battery", category: "Power", totalQuantity: 4, lowStockThreshold: 1 }).success).toBe(true);
  });

  it("accepts a create-item form payload without the edit-only adjustment reason", () => {
    expect(inventoryItemSchema.safeParse({
      name: "LiPo Battery 4S",
      category: "Power",
      notes: "",
      totalQuantity: "0",
      lowStockThreshold: "0",
      adjustmentReason: null,
    }).success).toBe(true);
  });

  it("accepts every supported category", () => {
    for (const category of INVENTORY_CATEGORIES) {
      expect(inventoryItemSchema.safeParse({ name: "Part", category, totalQuantity: 1, lowStockThreshold: 0 }).success).toBe(true);
    }
  });

  it("requires a supported category", () => {
    expect(inventoryItemSchema.safeParse({ name: "Nano", totalQuantity: 1, lowStockThreshold: 0 }).success).toBe(false);
    expect(inventoryItemSchema.safeParse({ name: "Nano", category: "Legacy", totalQuantity: 1, lowStockThreshold: 0 }).success).toBe(false);
  });

  it("rejects fractional stock", () => {
    expect(inventoryItemSchema.safeParse({ name: "Nano", category: "Controllers", totalQuantity: 1.5, lowStockThreshold: 0 }).success).toBe(false);
  });

  it("accepts a valid stock-to-robot movement", () => {
    expect(inventoryMovementSchema.safeParse({
      itemId: battery,
      quantity: 2,
      source: { type: "stock", id: null },
      destination: { type: "robot", id: "60639b2c-4192-439c-b561-dc4ac5b49528" },
    }).success).toBe(true);
  });

  it("rejects malformed, identical, and discarded source locations", () => {
    expect(inventoryMovementSchema.safeParse({ itemId: battery, quantity: 1, source: { type: "stock", id: battery }, destination: { type: "member", id: battery } }).success).toBe(false);
    expect(inventoryMovementSchema.safeParse({ itemId: battery, quantity: 1, source: { type: "robot", id: battery }, destination: { type: "robot", id: battery } }).success).toBe(false);
    expect(inventoryMovementSchema.safeParse({ itemId: battery, quantity: 1, source: { type: "discarded", id: null }, destination: { type: "stock", id: null } }).success).toBe(false);
  });
});
