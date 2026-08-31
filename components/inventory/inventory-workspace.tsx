"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, Boxes, CheckCircle2, MapPin, PackagePlus, Plus, Search, XCircle } from "lucide-react";
import type { InventoryCatalogItem, UserRole } from "@/lib/types";
import { isLowStock, stockUrgencyRank } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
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
  const activeItems = items.filter((item) => !item.is_archived);
  const availableUnits = activeItems.reduce((total, item) => total + item.available_quantity, 0);
  const lowStockItems = activeItems.filter((item) => item.available_quantity > 0 && isLowStock(item)).length;
  const outOfStockItems = activeItems.filter((item) => item.available_quantity === 0).length;
  const categories = Array.from(new Set(items.map((item) => item.category).filter(Boolean))).sort() as string[];
  const filtered = useMemo(() => items.filter((item) => {
    const query = search.trim().toLowerCase();
    const matchesQuery = !query || [item.name, item.sku, item.category, item.storage_location].some((value) => value?.toLowerCase().includes(query));
    return matchesQuery && (category === "all" || item.category === category);
  }).sort((a, b) => stockUrgencyRank(a) - stockUrgencyRank(b) || a.name.localeCompare(b.name)), [items, search, category]);

  function completed(text: string) {
    setCheckoutOpen(false);
    setCreateOpen(false);
    setMessage(text);
    window.setTimeout(() => setMessage(undefined), 4000);
  }

  return (
    <>
      {message && <div role="status" className="mb-4 flex items-center gap-2 rounded-lg bg-[var(--success-soft)] p-3 text-sm font-semibold text-[var(--success)]"><CheckCircle2 className="h-4 w-4" />{message}</div>}

      <section className="mb-5 grid grid-cols-3 gap-2 sm:gap-3" aria-label="Stock summary">
        <div className="section-panel p-3 sm:p-4">
          <Boxes className="mb-3 h-5 w-5 text-[var(--primary)]" />
          <p className="text-2xl font-bold tabular-nums sm:text-3xl">{availableUnits}</p>
          <p className="mt-1 text-[11px] text-muted sm:text-xs">Units available</p>
        </div>
        <div className="section-panel p-3 sm:p-4">
          <AlertTriangle className="mb-3 h-5 w-5 text-[var(--warning)]" />
          <p className="text-2xl font-bold tabular-nums sm:text-3xl">{lowStockItems}</p>
          <p className="mt-1 text-[11px] text-muted sm:text-xs">Low stock</p>
        </div>
        <div className="section-panel p-3 sm:p-4">
          <XCircle className="mb-3 h-5 w-5 text-[var(--danger)]" />
          <p className="text-2xl font-bold tabular-nums sm:text-3xl">{outOfStockItems}</p>
          <p className="mt-1 text-[11px] text-muted sm:text-xs">Out of stock</p>
        </div>
      </section>

      <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_180px_auto_auto]">
        <div className="relative"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input className="pl-10" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search parts or locations" aria-label="Search stock" /></div>
        <Select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter stock by category">
          <option value="all">All categories</option>
          {categories.map((value) => <option key={value} value={value}>{value}</option>)}
        </Select>
        <Button onClick={() => setCheckoutOpen(true)}><PackagePlus className="h-4 w-4" />Check out</Button>
        {role === "admin" && <Button variant="secondary" onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" />Add part</Button>}
      </div>

      {filtered.length ? (
        <section className="section-panel" aria-label="Stock catalogue">
          <div className="simple-list">
            {filtered.map((item) => {
              const low = item.available_quantity > 0 && isLowStock(item);
              const tone = item.is_archived ? "neutral" : item.available_quantity === 0 ? "danger" : low ? "warning" : "success";
              const status = item.is_archived ? "Archived" : item.available_quantity === 0 ? "Out" : low ? "Low" : "Ready";
              return (
                <Link key={item.id} href={`/inventory/${item.id}`} className="grid min-h-22 grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 hover:bg-[var(--muted-surface)] sm:grid-cols-[64px_minmax(190px,1fr)_minmax(150px,0.7fr)_auto_20px] sm:gap-4 sm:px-5">
                  <span className="relative flex h-14 w-14 overflow-hidden rounded-lg bg-[var(--muted-surface)] sm:h-16 sm:w-16">
                    {item.image_url ? <Image src={item.image_url} alt="" fill sizes="64px" className="object-cover" /> : <Boxes className="m-auto h-5 w-5 text-muted" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{item.name}</span>
                    <span className="mt-1 block truncate text-xs text-muted">{item.category || "Uncategorized"}{item.sku ? ` · ${item.sku}` : ""}</span>
                    <span className="mt-1.5 inline-flex sm:hidden"><Badge tone={tone}>{status}</Badge></span>
                  </span>
                  <span className="hidden min-w-0 items-center gap-1.5 text-xs text-muted sm:flex"><MapPin className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{item.storage_location || "No location"}</span></span>
                  <span className="text-right">
                    <span className="block whitespace-nowrap text-lg font-bold tabular-nums">{item.available_quantity} of {item.total_quantity}</span>
                    <span className="mt-0.5 hidden items-center justify-end gap-2 text-[11px] text-muted sm:flex"><Badge tone={tone}>{status}</Badge>available</span>
                    <span className="text-[11px] text-muted sm:hidden">available</span>
                  </span>
                  <ArrowRight className="hidden h-4 w-4 text-muted sm:block" />
                </Link>
              );
            })}
          </div>
        </section>
      ) : <section className="section-panel"><EmptyState icon={Boxes} title="No parts found" description={items.length ? "Try another search or category." : "An admin can add the first part."} /></section>}

      <Modal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} title="Check out parts" description="Choose the parts you are taking.">
        {checkoutOpen && <CheckoutForm items={activeItems} onComplete={() => completed("Parts checked out.")} />}
      </Modal>
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Add a part" description="Add it to the shared stock list.">
        {createOpen && <InventoryItemForm onSaved={() => completed("Part added.")} />}
      </Modal>
    </>
  );
}
