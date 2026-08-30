import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, BatteryWarning, Boxes, CheckCircle2, ClipboardList, FolderKanban, PackageCheck, Radio } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClass } from "@/components/ui/button";
import { getDashboardData } from "@/lib/queries/dashboard";
import { requireProfile } from "@/lib/queries/auth";
import { formatRelativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const profile = await requireProfile();
  const { stats, activeBuilds, lowStock, currentCustody, recentUpdates } = await getDashboardData();

  return (
    <>
      <PageHeader eyebrow="Team overview" title={`Good to see you, ${profile.display_name.split(" ")[0]}`} description="Here’s what your team has in stock and what the robots need next." action={<Link href="/inventory?checkout=1" className={buttonClass()}><PackageCheck className="h-4 w-4" />Check out items</Link>} />
      <section className="stat-grid mb-6" aria-label="Team statistics">
        {[
          { label: "Available units", value: stats.availableUnits, icon: Boxes, alert: false },
          { label: "Low stock items", value: stats.lowStockItems, icon: BatteryWarning, alert: stats.lowStockItems > 0 },
          { label: "Items with me", value: stats.itemsWithCurrentUser, icon: PackageCheck, alert: false },
          { label: "Tasks remaining", value: stats.remainingTasks, icon: ClipboardList, alert: false },
        ].map(({ label, value, icon: Icon, alert }) => (
          <Card key={label}><CardContent className="p-4"><div className="flex items-center justify-between gap-3 text-muted"><p className="text-xs font-medium">{label}</p><Icon className={`h-4 w-4 ${alert ? "text-[var(--warning)]" : ""}`} /></div><p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p></CardContent></Card>
        ))}
      </section>

      <div className="wide-grid">
        <div className="space-y-5">
          <Card>
            <CardHeader><div><h2 className="font-semibold">Active builds</h2><p className="mt-1 text-sm text-muted">Progress from completed tasks.</p></div><Link href="/projects" className="text-sm font-medium text-[var(--primary)]">View all</Link></CardHeader>
            <CardContent>
              {activeBuilds.length ? <div className="space-y-4">{activeBuilds.map((project) => (
                <Link key={project.id} href={`/projects/${project.id}`} className="block rounded-lg border p-4 transition-colors hover:bg-[var(--muted-surface)]">
                  <div className="mb-4 flex items-start justify-between gap-3"><div><h3 className="font-semibold">{project.name}</h3><p className="mt-1 line-clamp-1 text-sm text-muted">{project.description || "No description yet"}</p></div><Badge tone={project.progress === 100 ? "success" : "primary"}>{project.remainingTasks} left</Badge></div>
                  <Progress value={project.progress} label="Build completion" />
                </Link>
              ))}</div> : <EmptyState icon={FolderKanban} title="No active builds" description="Create a robot project to start tracking tasks and progress." />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><div><h2 className="font-semibold">Low stock</h2><p className="mt-1 text-sm text-muted">Items at or below their alert threshold.</p></div></CardHeader>
            <CardContent>
              {lowStock.length ? <div className="divide-y">{lowStock.map((item) => (
                <Link key={item.id} href={`/inventory?item=${item.id}`} className="flex min-h-16 items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><div className="flex items-center gap-3"><BatteryWarning className="h-4 w-4 text-[var(--warning)]" /><div><p className="text-sm font-semibold">{item.name}</p><p className="text-xs text-muted">{item.category || "Uncategorized"}</p></div></div><div className="text-right"><p className="font-semibold tabular-nums">{item.availableQuantity}/{item.totalQuantity}</p><p className="text-xs text-muted">available</p></div></Link>
              ))}</div> : <div className="flex items-center gap-3 text-[var(--success)]"><CheckCircle2 className="h-5 w-5" /><p className="text-sm font-medium">All stocked items are above their alert levels.</p></div>}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader><div><h2 className="font-semibold">With me</h2><p className="mt-1 text-sm text-muted">Current item custody.</p></div><Link href="/my-items" aria-label="View my items"><ArrowRight className="h-5 w-5 text-muted" /></Link></CardHeader>
            <CardContent>
              {currentCustody.length ? <div className="space-y-3">{currentCustody.map((balance) => (
                <div key={balance.itemId} className="flex items-center justify-between rounded-lg border p-3"><div><p className="text-sm font-semibold">{balance.name}</p><p className="text-xs text-muted">{balance.storageLocation || "No location"}</p></div><Badge tone="neutral">× {balance.quantity}</Badge></div>
              ))}</div> : <EmptyState icon={PackageCheck} title="Nothing checked out" description="Items you take from stock will appear here." />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><div><h2 className="font-semibold">Recent updates</h2><p className="mt-1 text-sm text-muted">Latest notes across robot projects.</p></div><Radio className="h-5 w-5 text-muted" /></CardHeader>
            <CardContent>
              {recentUpdates.length ? <div className="space-y-4">{recentUpdates.map((update) => (
                <div key={update.id} className="border-l-2 border-[var(--primary)] pl-3"><div className="flex items-center gap-2"><Badge tone="primary">{update.progressSnapshot}%</Badge><span className="text-xs text-muted">{formatRelativeTime(update.createdAt)}</span></div><p className="mt-2 line-clamp-3 text-sm leading-6">{update.body}</p></div>
              ))}</div> : <EmptyState icon={Radio} title="No build updates" description="Project updates from your team will appear here." />}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
