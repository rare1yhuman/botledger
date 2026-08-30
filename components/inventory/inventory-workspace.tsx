"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useMemo, useState, useTransition } from "react";
import { AlertTriangle, Archive, Boxes, CheckCircle2, Clock3, History, MapPin, PackagePlus, Pencil, Plus, Search, UserRound } from "lucide-react";
import type { InventoryCatalogItem, InventoryItemDetails, UserRole } from "@/lib/types";
import { archiveInventoryItem, loadInventoryItemDetails } from "@/lib/actions/inventory";
import { cn, coverToneClasses, coverToneFromId, formatRelativeTime, isLowStock } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { CoverPattern } from "@/components/ui/cover-pattern";
import { FloatingAction } from "@/components/ui/floating-action";

function ModalFormLoading() {
  return <div className="space-y-4"><Skeleton className="h-16" /><Skeleton className="h-16" /><Skeleton className="h-24" /><Skeleton className="h-12" /></div>;
}

const CheckoutForm = dynamic(() => import("@/components/inventory/checkout-form").then((module) => module.CheckoutForm), { loading: ModalFormLoading });
const InventoryItemForm = dynamic(() => import("@/components/inventory/inventory-item-form").then((module) => module.InventoryItemForm), { loading: ModalFormLoading });
const ReturnControl = dynamic(() => import("@/components/inventory/return-control").then((module) => module.ReturnControl), { loading: () => <Skeleton className="h-10 w-40" /> });

export function InventoryWorkspace({
  items,
  currentUserId,
  role,
  initiallyCheckout,
}: {
  items: InventoryCatalogItem[];
  currentUserId: string;
  role: UserRole;
  initiallyCheckout?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [checkoutOpen, setCheckoutOpen] = useState(Boolean(initiallyCheckout));
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState<string>();
  const [detailsByItem, setDetailsByItem] = useState<Record<string, InventoryItemDetails>>({});
  const [detailErrors, setDetailErrors] = useState<Record<string, string>>({});
  const [loadingItemId, setLoadingItemId] = useState<string>();
  const [archiving, startArchive] = useTransition();
  const [detailsPending, startDetailsLoad] = useTransition();
  const selected = items.find((item) => item.id === selectedId);
  const selectedDetails = selectedId ? detailsByItem[selectedId] : undefined;
  const selectedDetailError = selectedId ? detailErrors[selectedId] : undefined;
  const categories = Array.from(new Set(items.map((item) => item.category).filter(Boolean))) as string[];
  const filtered = useMemo(() => items.filter((item) => {
    const query = search.trim().toLowerCase();
    const matchesQuery = !query || [item.name, item.sku, item.category, item.storage_location].some((value) => value?.toLowerCase().includes(query));
    return matchesQuery && (category === "all" || item.category === category);
  }), [items, search, category]);

  function completed(text: string) {
    setCheckoutOpen(false);
    setCreateOpen(false);
    setEditing(false);
    setMessage(text);
    window.setTimeout(() => setMessage(undefined), 4000);
  }

  function loadDetails(itemId: string, force = false) {
    if (!force && detailsByItem[itemId]) return;
    setLoadingItemId(itemId);
    setDetailErrors((current) => {
      const next = { ...current };
      delete next[itemId];
      return next;
    });
    startDetailsLoad(async () => {
      const result = await loadInventoryItemDetails(itemId);
      if (result.ok && result.data) {
        setDetailsByItem((current) => ({ ...current, [itemId]: result.data! }));
      } else {
        setDetailErrors((current) => ({ ...current, [itemId]: result.error ?? "Could not load item activity." }));
      }
      setLoadingItemId((current) => current === itemId ? undefined : current);
    });
  }

  function openItem(itemId: string) {
    setSelectedId(itemId);
    setEditing(false);
    loadDetails(itemId);
  }

  function refreshDetails(itemId: string) {
    setDetailsByItem((current) => {
      const next = { ...current };
      delete next[itemId];
      return next;
    });
    loadDetails(itemId, true);
  }

  return (
    <>
      {message && <div role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-[var(--success-soft)] p-3 text-sm font-semibold text-[var(--success)]"><CheckCircle2 className="h-4 w-4" />{message}</div>}
      <div className="mb-3 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input className="pl-10" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search items, SKU, category, location…" aria-label="Search inventory" /></div>
        <Button className="hidden sm:inline-flex" onClick={() => setCheckoutOpen(true)}><PackagePlus className="h-4 w-4" />Check out</Button>
        {role === "admin" && <Button variant="secondary" onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" />Add item</Button>}
      </div>
      <div className="mb-5 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Filter by category">
        {["all", ...categories].map((value) => <button key={value} type="button" aria-pressed={category === value} onClick={() => setCategory(value)} className={cn("min-h-9 shrink-0 rounded-full border px-3.5 text-xs font-bold transition-colors", category === value ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]" : "bg-[var(--surface)] text-muted hover:text-[var(--foreground)]")}>{value === "all" ? "All parts" : value}</button>)}
      </div>

      {filtered.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const low = isLowStock(item);
            const coverTone = coverToneFromId(item.id);
            return (
              <button key={item.id} type="button" onClick={() => openItem(item.id)} className={cn("relative overflow-hidden rounded-[24px] border text-left transition-transform hover:-translate-y-0.5", coverToneClasses[coverTone])}>
                <div className="relative h-36 overflow-hidden border-b border-[var(--border)]">
                  {item.image_url ? <Image src={item.image_url} alt={item.name} fill sizes="(max-width: 640px) 90vw, (max-width: 1280px) 45vw, 30vw" className="object-cover" /> : <><CoverPattern variant={coverTone === "paper" ? "dots" : "contour"} /><Boxes className="absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2" /></>}
                  <span className="absolute right-2 top-2"><Badge tone={item.available_quantity === 0 ? "danger" : low ? "warning" : "success"}>{item.available_quantity === 0 ? "Out of stock" : low ? "Low stock" : "Available"}</Badge></span>
                </div>
                <div className="relative p-4"><h2 className="truncate font-bold">{item.name}</h2>
                  <p className="mt-1 text-xs text-muted">{item.category || "Uncategorized"}{item.sku ? ` · ${item.sku}` : ""}</p>
                  <div className="mt-5 flex items-end justify-between gap-4"><div><p className="text-2xl font-extrabold tabular-nums">{item.available_quantity}<span className="text-base font-medium text-muted"> / {item.total_quantity}</span></p><p className="text-xs text-muted">units available</p></div>{item.holderCount > 0 && <div className="flex items-center gap-1.5 text-xs font-medium text-muted"><UserRound className="h-4 w-4" />{item.holderCount} holder{item.holderCount === 1 ? "" : "s"}</div>}</div>
                </div>
              </button>
            );
          })}
        </div>
      ) : <Card><EmptyState icon={Boxes} title="No inventory matches" description={items.length ? "Try a different search or category." : "An admin can add the first catalog item."} /></Card>}

      <Modal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} title="Check out team items" description="Add everything you are taking in one accurate entry.">
        {checkoutOpen && <CheckoutForm items={items} onComplete={() => { setDetailsByItem({}); completed("Items checked out successfully."); }} />}
      </Modal>
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Add inventory item" description="Create a catalog entry and its starting stock.">
        {createOpen && <InventoryItemForm onSaved={() => completed("Inventory item added.")} />}
      </Modal>

      <Modal open={Boolean(selected && !editing)} onClose={() => setSelectedId(undefined)} title={selected?.name ?? "Item details"} description={selected?.sku ?? selected?.category ?? undefined} wide mobileMode="fullscreen">
        {selected && (
          <div className="space-y-6">
            {selected.image_url && <div className="relative h-56 overflow-hidden rounded-[24px] bg-[var(--muted-surface)] sm:h-72"><Image src={selected.image_url} alt={selected.name} fill sizes="(max-width: 640px) 92vw, 720px" className="object-cover" priority /></div>}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-[20px] bg-[var(--ink)] p-4 text-[var(--ink-foreground)]"><p className="text-xs font-medium opacity-60">Available</p><p className="mt-1 text-2xl font-extrabold">{selected.available_quantity}</p></div>
              <div className="rounded-[20px] bg-[var(--paper)] p-4 text-[var(--paper-foreground)]"><p className="text-xs font-medium opacity-60">Total owned</p><p className="mt-1 text-2xl font-extrabold">{selected.total_quantity}</p></div>
              <div className="rounded-[20px] bg-[var(--mist)] p-4 text-[var(--mist-foreground)]"><p className="text-xs font-medium opacity-60">Alert threshold</p><p className="mt-1 text-2xl font-extrabold">{selected.low_stock_threshold}</p></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border p-4"><div className="flex items-center gap-2 text-sm font-bold"><MapPin className="h-4 w-4 text-[var(--primary)]" />Storage location</div><p className="mt-2 text-sm text-muted">{selected.storage_location || "Not specified"}</p></div>
              <div className="rounded-xl border p-4"><div className="flex items-center gap-2 text-sm font-bold"><AlertTriangle className="h-4 w-4 text-[var(--primary)]" />Notes</div><p className="mt-2 text-sm text-muted">{selected.notes || "No handling notes"}</p></div>
            </div>

            {selectedDetailError && !selectedDetails ? <div role="alert" className="rounded-xl bg-[var(--danger-soft)] p-4 text-sm text-[var(--danger)]"><p>{selectedDetailError}</p><Button className="mt-3" variant="secondary" disabled={detailsPending} onClick={() => loadDetails(selected.id, true)}>Retry</Button></div> : (
              <>
                <section>
                  <h3 className="mb-3 flex items-center gap-2 font-semibold"><UserRound className="h-4 w-4" />Current holders</h3>
                  {!selectedDetails && loadingItemId === selected.id ? <div className="space-y-2"><Skeleton className="h-16" /><Skeleton className="h-16" /></div> : selectedDetails?.holders.length ? <div className="space-y-2">{selectedDetails.holders.map((holder) => <div key={holder.userId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"><div><p className="text-sm font-bold">{holder.displayName}</p><p className="text-xs text-muted">Holding {holder.quantity} unit{holder.quantity === 1 ? "" : "s"}</p></div>{(holder.userId === currentUserId || role === "admin") && <ReturnControl itemId={selected.id} max={holder.quantity} holderId={role === "admin" ? holder.userId : undefined} onComplete={() => { refreshDetails(selected.id); completed("Return recorded."); }} />}</div>)}</div> : <p className="rounded-xl bg-[var(--muted-surface)] p-4 text-sm text-muted">No units are currently checked out.</p>}
                </section>
                <section>
                  <h3 className="mb-3 flex items-center gap-2 font-semibold"><History className="h-4 w-4" />Recent history</h3>
                  {!selectedDetails && loadingItemId === selected.id ? <div className="space-y-3"><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /></div> : selectedDetails?.events.length ? <div className="space-y-3">{selectedDetails.events.map((event) => <div key={event.id} className="flex gap-3 border-l-2 border-[var(--border)] pl-3"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-muted" /><div><p className="text-sm"><span className="font-bold capitalize">{event.eventType}</span> · {event.quantity} unit{event.quantity === 1 ? "" : "s"}</p><p className="mt-0.5 text-xs text-muted">{event.actorName} · {formatRelativeTime(event.createdAt)}{event.reason ? ` · ${event.reason}` : ""}</p></div></div>)}</div> : <p className="text-sm text-muted">No history recorded.</p>}
                </section>
              </>
            )}

            {role === "admin" && <div className="flex flex-col gap-2 border-t pt-5 sm:flex-row"><Button variant="secondary" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" />Edit and adjust</Button><Button variant="danger" disabled={archiving} onClick={() => { if (!window.confirm(`Archive ${selected.name}?`)) return; startArchive(async () => { const result = await archiveInventoryItem(selected.id); if (!result.ok) setMessage(result.error); else { setSelectedId(undefined); setDetailsByItem((current) => { const next = { ...current }; delete next[selected.id]; return next; }); completed("Inventory item archived."); } }); }}><Archive className="h-4 w-4" />Archive</Button></div>}
          </div>
        )}
      </Modal>
      <Modal open={Boolean(selected && editing)} onClose={() => setEditing(false)} title={`Edit ${selected?.name ?? "item"}`} description="Stock adjustments are added to the permanent history.">
        {selected && editing && <InventoryItemForm key={selected.updated_at} item={selected} onSaved={() => { const itemId = selected.id; setSelectedId(undefined); setDetailsByItem((current) => { const next = { ...current }; delete next[itemId]; return next; }); completed("Inventory item updated."); }} />}
      </Modal>
      <FloatingAction icon={PackagePlus} label="Check out items" onClick={() => setCheckoutOpen(true)} />
    </>
  );
}
