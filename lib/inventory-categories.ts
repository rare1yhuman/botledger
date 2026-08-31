export const INVENTORY_CATEGORIES = [
  "Power",
  "Controllers",
  "Sensors",
  "Motors",
  "Mechanical",
  "Electronics",
  "Tools",
  "Other",
] as const;

export type InventoryCategory = (typeof INVENTORY_CATEGORIES)[number];

export function isInventoryCategory(value: string | null | undefined): value is InventoryCategory {
  return typeof value === "string" && INVENTORY_CATEGORIES.some((category) => category === value);
}
