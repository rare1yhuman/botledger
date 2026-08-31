import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { InventoryWorkspace } from "@/components/inventory/inventory-workspace";
import { requireProfile } from "@/lib/queries/auth";
import { getInventoryData, getMovementOptions } from "@/lib/queries/inventory";

export const metadata: Metadata = { title: "Stock" };

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ move?: string; checkout?: string; create?: string; item?: string }> }) {
  const params = await searchParams;
  if (params.item) redirect(`/inventory/${encodeURIComponent(params.item)}`);
  const profile = await requireProfile();
  const [data, movementOptions] = await Promise.all([getInventoryData(profile.role === "admin"), getMovementOptions()]);
  return (
    <>
      <PageHeader eyebrow="Copycats inventory" title="Stock" description="See what is left, then record the parts you take." />
      <InventoryWorkspace {...data} robots={movementOptions.robots} currentUserId={profile.id} role={profile.role} initiallyMove={params.move === "1" || params.checkout === "1"} initiallyCreate={params.create === "1"} />
    </>
  );
}
