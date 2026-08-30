import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, PackageCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClass } from "@/components/ui/button";
import { ReturnControl } from "@/components/inventory/return-control";
import { requireProfile } from "@/lib/queries/auth";
import { getMyCustody } from "@/lib/queries/inventory";
import { FloatingAction } from "@/components/ui/floating-action";
import { coverToneFromId } from "@/lib/utils";

export const metadata: Metadata = { title: "My items" };

export default async function MyItemsPage() {
  const profile = await requireProfile();
  const balances = await getMyCustody(profile.id);
  const total = balances.reduce((sum, balance) => sum + balance.quantity, 0);
  return (
    <>
      <PageHeader eyebrow="Personal custody" title="My items" description={`${total} unit${total === 1 ? "" : "s"} currently recorded with you.`} action={<Link href="/inventory?checkout=1" className={buttonClass({ className: "hidden sm:inline-flex" })}>Check out more</Link>} />
      {balances.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{balances.map((balance) => <Card key={balance.item_id} tone={coverToneFromId(balance.item_id)}><CardContent><div className="mb-4 flex items-start justify-between gap-3"><PackageCheck className="h-5 w-5 text-muted" /><Badge tone="neutral">Holding × {balance.quantity}</Badge></div><h2 className="font-bold">{balance.inventory_items?.name}</h2><p className="mt-1 text-sm text-muted">{balance.inventory_items?.category || "Uncategorized"}</p><div className="my-5 flex items-center gap-2 border-t pt-4 text-xs text-muted"><MapPin className="h-4 w-4" />{balance.inventory_items?.storage_location || "No storage location"}</div><ReturnControl itemId={balance.item_id} max={balance.quantity} /></CardContent></Card>)}</div> : <Card><EmptyState icon={PackageCheck} title="You have no checked-out items" description="Use inventory checkout to record batteries, controllers, tools, and other parts in your custody." action={<Link href="/inventory?checkout=1" className={buttonClass()}>Browse inventory</Link>} /></Card>}
      <FloatingAction href="/inventory?checkout=1" icon={PackageCheck} label="Check out more" />
    </>
  );
}
