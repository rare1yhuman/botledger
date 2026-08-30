import type { Metadata } from "next";
import { InventoryItemDetail } from "@/components/inventory/inventory-item-detail";
import { requireProfile } from "@/lib/queries/auth";
import { getInventoryItemWorkspace } from "@/lib/queries/inventory";

export const metadata: Metadata = { title: "Part details" };

export default async function InventoryItemPage({ params }: { params: Promise<{ itemId: string }> }) {
  const [{ itemId }, profile] = await Promise.all([params, requireProfile()]);
  const item = await getInventoryItemWorkspace(itemId);
  return <InventoryItemDetail item={item} currentUserId={profile.id} role={profile.role} />;
}
