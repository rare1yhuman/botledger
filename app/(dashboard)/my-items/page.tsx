import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound, LogOut, PackageCheck, Tag, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PartMovementButton } from "@/components/inventory/part-movement-button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { InstallButton } from "@/components/layout/install-button";
import { logoutAction } from "@/lib/actions/auth";
import { requireProfile } from "@/lib/queries/auth";
import { getMovementOptions, getMyCustody } from "@/lib/queries/inventory";

export const metadata: Metadata = { title: "Account" };

export default async function MyItemsPage() {
  const profile = await requireProfile();
  const [balances, movementOptions] = await Promise.all([getMyCustody(profile.id), getMovementOptions()]);
  const total = balances.reduce((sum, balance) => sum + balance.quantity, 0);

  return (
    <>
      <PageHeader eyebrow="Member account" title="Account" description="Move your parts and manage your login." action={<PartMovementButton source={{ type: "stock", id: null, label: "Stock" }} destination={{ type: "member", id: profile.id, label: "With me" }} items={movementOptions.items} robots={movementOptions.robots} currentUserId={profile.id} role={profile.role} label="Move part to me" title="Move part to me" variant="primary" />} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.6fr)]">
        <section className="section-panel">
          <div className="section-heading"><div><h2 className="font-bold">Parts with me</h2><p className="mt-0.5 text-xs text-muted">{total} unit{total === 1 ? "" : "s"} currently with you</p></div><PackageCheck className="h-5 w-5 text-[var(--primary)]" /></div>
          {balances.length ? <div className="simple-list">{balances.map((balance) => (
            <div key={balance.item_id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
              <Link href={`/inventory/${balance.item_id}`} className="min-w-0 flex-1">
                <span className="flex items-center gap-2"><span className="truncate text-sm font-semibold">{balance.inventory_items?.name}</span><Badge tone="primary">{balance.quantity} with me</Badge></span>
                <span className="mt-1.5 flex items-center gap-1.5 text-xs text-muted"><Tag className="h-3.5 w-3.5" />{balance.inventory_items?.category || "Uncategorized"}</span>
              </Link>
              <PartMovementButton source={{ type: "member", id: profile.id, label: "With me" }} item={{ id: balance.item_id, name: balance.inventory_items?.name ?? "Part", max: balance.quantity }} items={movementOptions.items} robots={movementOptions.robots} currentUserId={profile.id} role={profile.role} />
            </div>
          ))}</div> : <EmptyState icon={PackageCheck} title="No parts with you" description="Parts you move from Stock will appear here." action={<Link href="/inventory" className={buttonClass()}>Browse Stock</Link>} />}
        </section>

        <div className="space-y-5">
          <section className="section-panel p-5">
            <div className="flex items-center gap-3"><Avatar name={profile.display_name} /><div className="min-w-0"><div className="flex items-center gap-2"><h2 className="truncate font-bold">{profile.display_name}</h2><Badge tone={profile.role === "admin" ? "primary" : "neutral"}>{profile.role}</Badge></div><p className="mt-0.5 text-xs text-muted">Active Copycats account</p></div></div>
          </section>

          <section className="section-panel p-3">
            <div className="flex min-h-12 items-center justify-between gap-3 px-2"><div><p className="text-sm font-semibold">Appearance</p><p className="text-xs text-muted">Light or dark mode</p></div><ThemeToggle /></div>
            <div className="mt-2 space-y-2 border-t pt-3">
              <Link href="/reset-password" className={buttonClass({ variant: "secondary", className: "w-full justify-start" })}><KeyRound className="h-4 w-4" />Change password</Link>
              {profile.role === "admin" && <Link href="/admin/users" className={buttonClass({ variant: "secondary", className: "w-full justify-start" })}><Users className="h-4 w-4" />Team members</Link>}
              <InstallButton />
              <form action={logoutAction}><Button type="submit" variant="danger" className="w-full justify-start"><LogOut className="h-4 w-4" />Sign out</Button></form>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
