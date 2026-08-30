import { Skeleton } from "@/components/ui/skeleton";

export function AppShellSkeleton() {
  return (
    <div className="app-shell" aria-label="Loading BotLedger">
      <aside className="sticky top-0 hidden h-screen flex-col border-r bg-[var(--surface)] p-3 md:flex">
        <Skeleton className="mx-2 mt-2 h-8 w-32" />
        <div className="mt-9 space-y-3">
          {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-11 w-full" />)}
        </div>
        <Skeleton className="mt-auto h-16 w-full" />
      </aside>
      <div className="min-w-0">
        <header className="flex h-14 items-center justify-between border-b bg-[var(--surface)] px-4 md:hidden">
          <Skeleton className="h-7 w-28" /><Skeleton className="h-9 w-9 rounded-full" />
        </header>
        <main className="main-content">
          <div className="page-container space-y-6">
            <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-9 w-56" /><Skeleton className="h-5 max-w-xl" /></div>
            <div className="stat-grid">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-28" />)}</div>
            <div className="grid gap-5 lg:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
          </div>
        </main>
      </div>
    </div>
  );
}
