import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, BatteryWarning, CalendarDays, CheckCircle2, Clock3, FolderKanban, PackageCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClass } from "@/components/ui/button";
import { GettingStarted } from "@/components/dashboard/getting-started";
import { getDashboardData } from "@/lib/queries/dashboard";
import { requireProfile } from "@/lib/queries/auth";
import { formatDate, formatRelativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Home" };

function SectionTitle({ title, description, href }: { title: string; description: string; href?: string }) {
  return (
    <div className="section-heading">
      <div><h2 className="font-bold">{title}</h2><p className="mt-0.5 text-xs text-muted">{description}</p></div>
      {href && <Link href={href} className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-[var(--accent-strong)]">View all <ArrowRight className="h-3.5 w-3.5" /></Link>}
    </div>
  );
}

export default async function DashboardPage() {
  const profile = await requireProfile();
  const { activeBuilds, lowStock, currentCustody, recentUpdates, assignedTasks } = await getDashboardData(profile.id);
  const firstName = profile.display_name.split(" ")[0];

  return (
    <>
      <PageHeader eyebrow="Copycats · Grobots" title={`Hi ${firstName}, here’s today.`} description="Your parts, tasks, and builds in one place." action={<Link href="/inventory?checkout=1" className={buttonClass()}><PackageCheck className="h-4 w-4" />Check out a part</Link>} />
      <GettingStarted />

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="section-panel">
          <SectionTitle title="My next tasks" description="What you can move forward now" href="/projects" />
          <div className="simple-list">
            {assignedTasks.length ? assignedTasks.map((task) => (
              <Link key={task.id} href={`/projects/${task.projectId}`} className="flex min-h-18 items-center gap-3 px-5 py-3.5 hover:bg-[var(--muted-surface)]">
                {task.status === "in_progress" ? <Clock3 className="h-5 w-5 shrink-0 text-[var(--accent-strong)]" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-muted" />}
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{task.title}</p><p className="mt-0.5 truncate text-xs text-muted">{task.projectName}</p></div>
                {task.dueDate && <span className="flex items-center gap-1 text-xs text-muted"><CalendarDays className="h-3.5 w-3.5" />{formatDate(task.dueDate)}</span>}
              </Link>
            )) : <p className="px-5 py-6 text-sm text-muted">No open tasks are assigned to you.</p>}
          </div>
        </section>

        <section className="section-panel">
          <SectionTitle title="Parts with me" description="Return these when you are done" href="/my-items" />
          <div className="simple-list">
            {currentCustody.length ? currentCustody.map((item) => (
              <Link key={item.itemId} href={`/inventory/${item.itemId}`} className="flex min-h-18 items-center gap-3 px-5 py-3.5 hover:bg-[var(--muted-surface)]">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--muted-surface)]"><PackageCheck className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{item.name}</p><p className="mt-0.5 truncate text-xs text-muted">{item.storageLocation || "No location set"}</p></div>
                <Badge>× {item.quantity}</Badge>
              </Link>
            )) : <p className="px-5 py-6 text-sm text-muted">You do not have any checked-out parts.</p>}
          </div>
        </section>

        <section className="section-panel">
          <SectionTitle title="Active builds" description="Current team progress" href="/projects" />
          <div className="simple-list">
            {activeBuilds.length ? activeBuilds.map((project) => (
              <Link key={project.id} href={`/projects/${project.id}`} className="block px-5 py-4 hover:bg-[var(--muted-surface)]">
                <div className="mb-3 flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-semibold">{project.name}</p><p className="mt-0.5 truncate text-xs text-muted">{project.description || "Team build"}</p></div><Badge tone="primary">{project.remainingTasks} left</Badge></div>
                <Progress value={project.progress} />
              </Link>
            )) : <div className="px-5 py-6 text-sm text-muted"><FolderKanban className="mb-2 h-5 w-5" />No active builds yet.</div>}
          </div>
        </section>

        <section className="section-panel">
          <SectionTitle title="Recent updates" description="Latest notes from the team" />
          <div className="simple-list">
            {recentUpdates.length ? recentUpdates.map((update) => (
              <Link key={update.id} href={`/projects/${update.projectId}`} className="block px-5 py-4 hover:bg-[var(--muted-surface)]">
                <div className="flex items-center justify-between gap-3"><Badge tone="primary">{update.progressSnapshot}%</Badge><span className="text-xs text-muted">{formatRelativeTime(update.createdAt)}</span></div>
                <p className="mt-2 line-clamp-2 text-sm leading-6">{update.body}</p>
              </Link>
            )) : <p className="px-5 py-6 text-sm text-muted">No build updates have been posted.</p>}
          </div>
        </section>
      </div>

      {lowStock.length > 0 && (
        <Link href="/inventory" className="mt-5 flex items-center gap-3 rounded-[18px] border bg-[var(--warning-soft)] px-5 py-4 text-[var(--warning)]">
          <BatteryWarning className="h-5 w-5 shrink-0" /><p className="text-sm font-semibold">{lowStock.length} stock item{lowStock.length === 1 ? " needs" : "s need"} attention.</p><ArrowRight className="ml-auto h-4 w-4" />
        </Link>
      )}
    </>
  );
}
