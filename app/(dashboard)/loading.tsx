import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="space-y-6" aria-label="Loading page">
      <div className="space-y-3"><Skeleton className="h-4 w-24" /><Skeleton className="h-16 w-72 max-w-full" /><Skeleton className="h-5 max-w-xl" /></div>
      <div className="stat-grid">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-28" />)}</div>
      <div className="grid gap-5 lg:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
    </div>
  );
}
