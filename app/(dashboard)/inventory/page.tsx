import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { InventoryWorkspace } from "@/components/inventory/inventory-workspace";
import { requireProfile } from "@/lib/queries/auth";
import { getInventoryData } from "@/lib/queries/inventory";

export const metadata: Metadata = { title: "Inventory" };

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const profile = await requireProfile();
  const data = await getInventoryData(profile.role === "admin");
  const params = await searchParams;
  return (
    <>
      <PageHeader eyebrow="Shared stock" title="Inventory" description="See what is available, who has each item, and every stock movement." />
      <InventoryWorkspace {...data} currentUserId={profile.id} role={profile.role} initiallyCheckout={params.checkout === "1"} />
    </>
  );
}
