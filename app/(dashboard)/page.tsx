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
import { formatRelativeTime, isLowStock } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const profile = await requireProfile();
  const { items, custody, projects, updates } = await getDashboardData(profile.id);
  const available = items.reduce((sum, item) => sum + item.available_quantity, 0);
  const lowStock = items.filter(isLowStock);
  const held = custody.reduce((sum, balance) => sum + balance.quantity, 0);
  const remaining = projects.reduce((sum, project) => sum + project.remainingTasks, 0);

  return (
    <>
      <PageHeader eyebrow="Team overview" title={`Good to see you, ${profile.display_name.split(" ")[0]}`} description="Here’s what your team has in stock and what the robots need next." action={<Link href="/inventory?checkout=1" className={buttonClass()}><PackageCheck className="h-4 w-4" />Check out items</Link>} />
      <section className="stat-grid mb-6" aria-label="Team statistics">
        {[
          { label: "Available units", value: available, icon: Boxes, tone: "primary" },
          { label: "Low stock items", value: lowStock.length, icon: BatteryWarning, tone: lowStock.length ? "warning" : "success" },
          { label: "Items with me", value: held, icon: PackageCheck, tone: "success" },
          { label: "Tasks remaining", value: remaining, icon: ClipboardList, tone: "neutral" },
        ].map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} className="shadow-none"><CardContent className="p-4 sm:p-5"><div className="mb-3 flex items-center justify-between"><span className={`rounded-xl p-2 ${tone === "primary" ? "bg-[var(--primary-soft)] text-[var(--primary)]" : tone === "warning" ? "bg-[var(--warning-soft)] text-[var(--warning)]" : tone === "success" ? "bg-[var(--success-soft)] text-[var(--success)]" : "bg-[var(--muted-surface)] text-muted"}`}><Icon className="h-4 w-4" /></span></div><p className="text-2xl font-extrabold tabular-nums">{value}</p><p className="mt-0.5 text-xs font-medium text-muted">{label}</p></CardContent></Card>
        ))}
      </section>

      <div className="wide-grid">
        <div className="space-y-5">
          <Card>
            <CardHeader><div><h2 className="font-extrabold">Active builds</h2><p className="mt-1 text-sm text-muted">Progress is calculated from completed tasks.</p></div><Link href="/projects" className="text-sm font-bold text-[var(--primary)]">View all</Link></CardHeader>
            <CardContent>
              {projects.length ? <div className="space-y-4">{projects.slice(0, 3).map((project) => (
                <Link key={project.id} href={`/projects/${project.id}`} className="block rounded-xl border p-4 transition-colors hover:bg-[var(--muted-surface)]">
                  <div className="mb-4 flex items-start justify-between gap-3"><div><h3 className="font-bold">{project.name}</h3><p className="mt-1 line-clamp-1 text-sm text-muted">{project.description || "No description yet"}</p></div><Badge tone={project.progress === 100 ? "success" : "primary"}>{project.remainingTasks} left</Badge></div>
                  <Progress value={project.progress} label="Build completion" />
                </Link>
              ))}</div> : <EmptyState icon={FolderKanban} title="No active builds" description="Create a robot project to start tracking tasks and progress." />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><div><h2 className="font-extrabold">Low stock</h2><p className="mt-1 text-sm text-muted">Items at or below their alert threshold.</p></div></CardHeader>
            <CardContent>
              {lowStock.length ? <div className="divide-y">{lowStock.slice(0, 5).map((item) => (
                <Link key={item.id} href={`/inventory?item=${item.id}`} className="flex min-h-16 items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><div className="flex items-center gap-3"><span className="rounded-xl bg-[var(--warning-soft)] p-2.5 text-[var(--warning)]"><BatteryWarning className="h-4 w-4" /></span><div><p className="text-sm font-bold">{item.name}</p><p className="text-xs text-muted">{item.category || "Uncategorized"}</p></div></div><div className="text-right"><p className="font-extrabold tabular-nums">{item.available_quantity}/{item.total_quantity}</p><p className="text-xs text-muted">available</p></div></Link>
              ))}</div> : <div className="flex items-center gap-3 rounded-xl bg-[var(--success-soft)] p-4 text-[var(--success)]"><CheckCircle2 className="h-5 w-5" /><p className="text-sm font-semibold">All stocked items are above their alert levels.</p></div>}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader><div><h2 className="font-extrabold">With me</h2><p className="mt-1 text-sm text-muted">Current item custody.</p></div><Link href="/my-items" aria-label="View my items"><ArrowRight className="h-5 w-5 text-muted" /></Link></CardHeader>
            <CardContent>
              {custody.length ? <div className="space-y-3">{custody.slice(0, 5).map((balance) => (
                <div key={balance.item_id} className="flex items-center justify-between rounded-xl bg-[var(--muted-surface)] p-3"><div><p className="text-sm font-bold">{balance.inventory_items?.name}</p><p className="text-xs text-muted">{balance.inventory_items?.storage_location || "No location"}</p></div><Badge tone="primary">× {balance.quantity}</Badge></div>
              ))}</div> : <EmptyState icon={PackageCheck} title="Nothing checked out" description="Items you take from stock will appear here." />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><div><h2 className="font-extrabold">Recent updates</h2><p className="mt-1 text-sm text-muted">Latest notes across robot projects.</p></div><Radio className="h-5 w-5 text-muted" /></CardHeader>
            <CardContent>
              {updates.length ? <div className="space-y-4">{updates.map((update) => (
                <div key={update.id} className="border-l-2 border-[var(--primary)] pl-3"><div className="flex items-center gap-2"><Badge tone="primary">{update.progress_snapshot}%</Badge><span className="text-xs text-muted">{formatRelativeTime(update.created_at)}</span></div><p className="mt-2 line-clamp-3 text-sm leading-6">{update.body}</p></div>
              ))}</div> : <EmptyState icon={Radio} title="No build updates" description="Project updates from your team will appear here." />}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
