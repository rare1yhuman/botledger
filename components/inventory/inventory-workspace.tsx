"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Boxes, CheckCircle2, MapPin, PackagePlus, Plus, Search } from "lucide-react";
import type { InventoryCatalogItem, UserRole } from "@/lib/types";
import { cn, isLowStock } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";

function FormLoading() {
  return <div className="space-y-4"><Skeleton className="h-16" /><Skeleton className="h-16" /><Skeleton className="h-24" /><Skeleton className="h-12" /></div>;
}

const CheckoutForm = dynamic(() => import("@/components/inventory/checkout-form").then((module) => module.CheckoutForm), { loading: FormLoading });
const InventoryItemForm = dynamic(() => import("@/components/inventory/inventory-item-form").then((module) => module.InventoryItemForm), { loading: FormLoading });

export function InventoryWorkspace({
  items,
  role,
  initiallyCheckout = false,
  initiallyCreate = false,
}: {
  items: InventoryCatalogItem[];
  role: UserRole;
  initiallyCheckout?: boolean;
  initiallyCreate?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [checkoutOpen, setCheckoutOpen] = useState(initiallyCheckout);
  const [createOpen, setCreateOpen] = useState(initiallyCreate);
  const [message, setMessage] = useState<string>();
  const categories = Array.from(new Set(items.map((item) => item.category).filter(Boolean))) as string[];
  const filtered = useMemo(() => items.filter((item) => {
    const query = search.trim().toLowerCase();
    const matchesQuery = !query || [item.name, item.sku, item.category, item.storage_location].some((value) => value?.toLowerCase().includes(query));
    return matchesQuery && (category === "all" || item.category === category);
  }), [items, search, category]);

  function completed(text: string) {
    setCheckoutOpen(false);
    setCreateOpen(false);
    setMessage(text);
    window.setTimeout(() => setMessage(undefined), 4000);
  }

  return (
    <>
      {message && <div role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-[var(--success-soft)] p-3 text-sm font-semibold text-[var(--success)]"><CheckCircle2 className="h-4 w-4" />{message}</div>}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input className="pl-10" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search parts or locations" aria-label="Search stock" /></div>
        <Button onClick={() => setCheckoutOpen(true)}><PackagePlus className="h-4 w-4" />Check out</Button>
        {role === "admin" && <Button variant="secondary" onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" />Add part</Button>}
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by category">
        {["all", ...categories].map((value) => (
          <button key={value} type="button" aria-pressed={category === value} onClick={() => setCategory(value)} className={cn("min-h-10 shrink-0 rounded-xl border px-3.5 text-xs font-semibold transition-colors", category === value ? "border-[var(--action-primary-bg)] bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]" : "bg-[var(--surface)] text-muted hover:bg-[var(--muted-surface)] hover:text-[var(--foreground)]")}>{value === "all" ? "All parts" : value}</button>
        ))}
      </div>

      {filtered.length ? (
        <section className="section-panel" aria-label="Stock catalogue">
          <div className="simple-list">
            {filtered.map((item) => {
              const low = isLowStock(item);
              return (
                <Link key={item.id} href={`/inventory/${item.id}`} className="grid min-h-24 grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 hover:bg-[var(--muted-surface)] sm:grid-cols-[72px_minmax(180px,1fr)_minmax(150px,0.8fr)_auto_auto] sm:gap-4 sm:px-5">
                  <span className="relative flex h-16 w-16 overflow-hidden rounded-xl bg-[var(--muted-surface)] sm:h-[72px] sm:w-[72px]">
                    {item.image_url ? <Image src={item.image_url} alt="" fill sizes="72px" className="object-cover" /> : <Boxes className="m-auto h-5 w-5 text-muted" />}
                  </span>
                  <span className="min-w-0"><span className="block truncate text-sm font-semibold">{item.name}</span><span className="mt-1 block truncate text-xs text-muted">{item.category || "Uncategorized"}{item.sku ? ` · ${item.sku}` : ""}</span><span className="mt-1 flex items-center gap-1 truncate text-xs text-muted sm:hidden"><MapPin className="h-3 w-3" />{item.storage_location || "No location"}</span></span>
                  <span className="hidden min-w-0 items-center gap-1.5 text-xs text-muted sm:flex"><MapPin className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{item.storage_location || "No location"}</span></span>
                  <span className="text-right"><span className="block text-base font-bold tabular-nums">{item.available_quantity}/{item.total_quantity}</span><span className="text-[11px] text-muted">available</span></span>
                  <span className="hidden items-center gap-2 sm:flex"><Badge tone={item.is_archived ? "neutral" : item.available_quantity === 0 ? "danger" : low ? "warning" : "success"}>{item.is_archived ? "Archived" : item.available_quantity === 0 ? "Out" : low ? "Low" : "Ready"}</Badge><ArrowRight className="h-4 w-4 text-muted" /></span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : <section className="section-panel"><EmptyState icon={Boxes} title="No parts found" description={items.length ? "Try another search or category." : "An admin can add the first part."} /></section>}

      <Modal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} title="Check out parts" description="Choose the parts you are taking.">
        {checkoutOpen && <CheckoutForm items={items} onComplete={() => completed("Parts checked out.")} />}
      </Modal>
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Add a part" description="Add it to the shared stock list.">
        {createOpen && <InventoryItemForm onSaved={() => completed("Part added.")} />}
      </Modal>
    </>
  );
}
