import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { InventoryWorkspace } from "@/components/inventory/inventory-workspace";
import { requireProfile } from "@/lib/queries/auth";
import { getInventoryData } from "@/lib/queries/inventory";

export const metadata: Metadata = { title: "Stock" };

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ checkout?: string; create?: string; item?: string }> }) {
  const params = await searchParams;
  if (params.item) redirect(`/inventory/${encodeURIComponent(params.item)}`);
  const profile = await requireProfile();
  const data = await getInventoryData(profile.role === "admin");
  return (
    <>
      <PageHeader eyebrow="Copycats inventory" title="Stock" description="See what is left, then record the parts you take." />
      <InventoryWorkspace {...data} role={profile.role} initiallyCheckout={params.checkout === "1"} initiallyCreate={params.create === "1"} />
    </>
  );
}
