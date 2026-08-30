import { Skeleton } from "@/components/ui/skeleton";

export default function InventoryItemLoading() {
  return <div className="space-y-5"><Skeleton className="h-10 w-32" /><Skeleton className="h-[420px]" /><div className="grid gap-5 lg:grid-cols-2"><Skeleton className="h-64" /><Skeleton className="h-64" /></div></div>;
}
